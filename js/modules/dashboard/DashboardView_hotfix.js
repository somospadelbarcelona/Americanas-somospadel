
// ═══════════════════════════════════════════════════════════════════════════
// 🎾 HELPERS GLOBALES DE INSCRIPCIÓN Y NAVEGACIÓN A EVENTOS DESDE EL DASHBOARD
// ═══════════════════════════════════════════════════════════════════════════
if (typeof window !== 'undefined') {
    window.handleEventJoin = async function (eventId, type = 'americana', playtomicUrl = '') {
        try { window.PlayerView?.haptic?.(20); } catch (_) {}
        if (playtomicUrl && playtomicUrl.trim().length > 0) {
            window.open(playtomicUrl.trim(), '_blank');
            return;
        }
        const currentUser = (window.Store ? window.Store.getState('currentUser') : null) || window.currentUser || (window.EventsController?.state?.currentUser);
        if (!currentUser) {
            if (window.PremiumModal?.alert) {
                window.PremiumModal.alert({ title: "🔒 ACCESO", message: "Inicia sesión para inscribirte en el evento." });
            } else {
                alert("Inicia sesión para inscribirte en el evento.");
            }
            return;
        }
        if (window.EventsController && typeof window.EventsController.joinEvent === 'function') {
            if (!window.EventsController.state.currentUser) {
                window.EventsController.state.currentUser = currentUser;
            }
            await window.EventsController.joinEvent(eventId, type);
        } else if (window.Router) {
            window.Router.navigate(type === 'entreno' ? 'entrenos' : 'americanas');
        }
    };

    window.handleEventCardClick = function (eventId, type = 'americana', playtomicUrl = '') {
        try { window.PlayerView?.haptic?.(10); } catch (_) {}
        if (window.EventsController && (window.EventsController.showInscritosModal || window.EventsController.openInscritosModal)) {
            const fn = window.EventsController.showInscritosModal || window.EventsController.openInscritosModal;
            fn.call(window.EventsController, eventId, type);
        } else if (window.Router) {
            window.Router.navigate(type === 'entreno' ? 'entrenos' : 'americanas');
        }
    };

    window.handleEventWaitlist = async function (eventId, type = 'americana', playtomicUrl = '') {
        try { window.PlayerView?.haptic?.(20); } catch (_) {}
        if (playtomicUrl && playtomicUrl.trim().length > 0) {
            window.open(playtomicUrl.trim(), '_blank');
            return;
        }
        if (window.EventsController && typeof window.EventsController.joinWaitlist === 'function') {
            const currentUser = (window.Store ? window.Store.getState('currentUser') : null) || window.currentUser;
            if (currentUser && !window.EventsController.state.currentUser) {
                window.EventsController.state.currentUser = currentUser;
            }
            await window.EventsController.joinWaitlist(eventId, type);
        } else if (window.Router) {
            window.Router.navigate(type === 'entreno' ? 'entrenos' : 'americanas');
        }
    };
}
(function () {
    // VISUAL VERIFICATION
    setTimeout(() => console.log("%c 🚀 DASHBOARD ENGINE V9: CLEAN MODE ", "background: #CCFF00; color: #000; font-size: 14px; padding: 4px; font-weight: bold;"), 1000);

    function formatPlayerShortName(name) {
        if (!name) return '';
        const parts = name.trim().split(/\s+/);
        if (parts.length > 1) {
            return `${parts[0]} ${parts[1].charAt(0)}.`;
        }
        return parts[0];
    }

    window.SomosPadelNewsEngine = {
        get templates() {
            if (window.NewsCatalog && Array.isArray(window.NewsCatalog.articles) && window.NewsCatalog.articles.length > 0) {
                return window.NewsCatalog.articles;
            }
            return this._defaultTemplates || [];
        },
        _defaultTemplates: [
            {
                title: "La Teoría del Centro: el Secreto de los Pros",
                category: "💡 CONSEJOS",
                catColor: "#f59e0b",
                imageUrl: "img/blog_court_night.png",
                emoji: "🎯",
                imgGrad: "linear-gradient(135deg, #fb923c 0%, #f97316 100%)",
                snippet: "Reducir los ángulos del rival y provocar dudas en la pareja contraria jugando al medio.",
                contentTemplate: "El centro de la pista es el área más segura y eficaz para jugar en pádel. Al dirigir la bola al centro, reduces drásticamente los ángulos de rebote del rival, evitas que abran la bola a las paredes y generas dudas de comunicación entre la pareja contraria. <br><br>El jugador <strong>{PLAYER1}</strong> nos compartía su truco esta semana: <em>'Si juegas al centro con margen, obligas al rival a levantar la bola, dejándote una volea cómoda'</em>. Su compañero <strong>{PLAYER2}</strong> destaca la importancia de buscar globos profundos por el centro para recuperar la posición en la red sin regalar ángulos laterales.",
                readTime: "3 min"
            },
            {
                title: "Suela Omni vs. Suela Clay: ¿Qué zapatillas elegir?",
                category: "👟 MATERIAL",
                catColor: "#fb923c",
                imageUrl: "img/blog_court_night.png",
                emoji: "👟",
                imgGrad: "linear-gradient(135deg, #ffe066 0%, #facc15 100%)",
                snippet: "Analizamos las diferencias de agarre y durabilidad en pistas con mucha o poca arena.",
                contentTemplate: "Elegir el calzado correcto es fundamental para evitar resbalones y lesiones en el pádel. La suela Clay (o espiga) ofrece el máximo agarre, especialmente en pistas con bastante arena, permitiendo deslizar con control. Por otro lado, la suela Omni (con pequeños puntos) es ideal para pistas más secas o con menos arena. <br><br><strong>{PLAYER1}</strong> comentaba tras su último torneo: <em>'Desde que cambié a zapatillas con suela Clay, siento mucha más seguridad en las arrancadas hacia la red y mis tobillos sufren menos'</em>. Su compañero <strong>{PLAYER2}</strong> añade que la duración de la suela Clay suele ser mayor en pistas de césped artificial moderno.",
                readTime: "2 min"
            },
            {
                title: "Cómo prevenir la Epicondilitis o codo de tenista",
                category: "💪 SALUD",
                catColor: "#ef4444",
                imageUrl: "img/blog_racket_ball.png",
                emoji: "💪",
                imgGrad: "linear-gradient(135deg, #f87171 0%, #ef4444 100%)",
                snippet: "Ejercicios de estiramiento y consejos sobre la elección del peso de tu pala.",
                contentTemplate: "La epicondilitis se produce por la sobrecarga de los tendones del codo debido a impactos repetitivos. Para prevenirla, es vital realizar un buen calentamiento de articulaciones y estiramientos específicos al terminar. <br><br><em>'Añadir un overgrip extra a mi pala me ayudó a relajar el agarre de la mano y alivió las molestias'</em>, nos aconseja <strong>{PLAYER1}</strong>. Su compañero <strong>{PLAYER2}</strong> recalca la importancia de no jugar con pelotas húmedas o excesivamente pesadas, ya que aumentan la vibración transmitida al brazo.",
                readTime: "3 min"
            },
            {
                title: "Nutrición y energía para Americanas de larga duración",
                category: "🍎 NUTRICIÓN",
                catColor: "#22c55e",
                imageUrl: "img/blog_ball_glass.png",
                emoji: "🍎",
                imgGrad: "linear-gradient(135deg, #4ade80 0%, #22c55e 100%)",
                snippet: "Pautas de hidratación y alimentación antes y durante competiciones de más de 2 horas.",
                contentTemplate: "Jugar una americana de más de dos horas exige rendimiento físico constante. Es recomendable consumir hidratos de carbono complejos unas horas antes y asegurar una buena hidratación previa. <br><br><strong>{PLAYER1}</strong> suele llevar plátanos y frutos secos en su bolsa: <em>'Una pequeña dosis de potasio y energía a mitad de la americana evita los calambres en las últimas partidas'</em>. Su compañero <strong>{PLAYER2}</strong> coincide en que la clave es hidratarse a pequeños sorbos en cada cambio de pista, incluso si no se siente sed inmediata.",
                readTime: "3 min"
            },
            {
                title: "El Globo: El golpe táctico más subestimado del pádel",
                category: "💡 CONSEJOS",
                catColor: "#38bdf8",
                imageUrl: "img/pista_padel_azul.png",
                emoji: "🎈",
                imgGrad: "linear-gradient(135deg, #38bdf8 0%, #0ea5e9 100%)",
                snippet: "Por qué tirar un buen globo es más efectivo para ganar la red que buscar un remate arriesgado.",
                contentTemplate: "Muchos jugadores asocian el pádel con remates espectaculares, pero tácticamente el globo es el golpe más importante de este deporte. Un globo alto y profundo obliga a los rivales a abandonar la red y nos da tiempo para colocarnos en posición de ataque. <br><br><strong>{PLAYER1}</strong> nos explicaba su táctica: <em>'Un buen globo al rincón del rival suele abrir el centro de la pista para definir la siguiente bola con una volea cómoda'</em>. Su compañero <strong>{PLAYER2}</strong> nos recuerda que es mejor fallar un globo por alto (dando tiempo de reacción) que tirarlo plano y corto, facilitando el remate cómodo de los contrarios.",
                readTime: "2 min"
            },
            {
                title: "Fair Play: Cómo gestionar los cantos de bola dudosos",
                category: "🤝 COMUNIDAD",
                catColor: "#a855f7",
                imageUrl: "img/blog_club_lounge.png",
                emoji: "🤝",
                imgGrad: "linear-gradient(135deg, #c084fc 0%, #a855f7 100%)",
                snippet: "Consejos de convivencia y reglamento amistoso para mantener el buen ambiente en el club.",
                contentTemplate: "El pádel es un deporte social y el buen ambiente es la seña de identidad de nuestras americanas en SomosPadel. En partidos sin árbitro, es habitual que surjan dudas sobre botes. Lo más deportivo es repetir el punto ('dos bolas') ante cualquier discrepancia. <br><br>El jugador <strong>{PLAYER1}</strong> destaca: <em>'Venimos a disfrutar y a hacer deporte; un punto dudoso no vale la pena si genera mal ambiente en la pista'</em>. Su compañero <strong>{PLAYER2}</strong> añade que mantener una actitud positiva y aplaudir los buenos golpes de los rivales hace que la experiencia del torneo sea mucho mejor para todos.",
                readTime: "2 min"
            },
            {
                title: "Palas Blandas vs. Palas Duras: ¿EVA o FOAM?",
                category: "👟 MATERIAL",
                catColor: "#fb923c",
                imageUrl: "img/blog_racket_ball.png",
                emoji: "🎾",
                imgGrad: "linear-gradient(135deg, #fdba74 0%, #f97316 100%)",
                snippet: "Analizamos qué tipo de goma de pala se adapta mejor a tu estilo de juego.",
                contentTemplate: "Las palas blandas (con núcleo de FOAM o EVA Soft) ofrecen más salida de bola y absorben vibraciones, ideales para evitar lesiones. Las palas duras (con EVA de alta densidad) ofrecen mayor control y potencia si tienes fuerza de pegada. <br><br><strong>{PLAYER1}</strong> prefiere las blandas: <em>'Para defender en el fondo son comodísimas, despachan la bola sin esfuerzo'</em>. En cambio, <strong>{PLAYER2}</strong> opta por pala dura: <em>'Me da la precisión exacta en las voleas rápidas en la red y mayor control de dirección'</em>.",
                readTime: "2 min"
            },
            {
                title: "La Posición en la Red: Dónde ganar los puntos",
                category: "💡 CONSEJOS",
                catColor: "#f59e0b",
                imageUrl: "img/blog_action_smash.png",
                emoji: "⚡",
                imgGrad: "linear-gradient(135deg, #fcd34d 0%, #f59e0b 100%)",
                snippet: "El pádel se gana en la red. Aprende la posición correcta para voleas ganadoras.",
                contentTemplate: "El pádel se gana en la red. Quien controla la posición central en la red tiene una ventaja enorme. Sitúate a un metro y medio de la red, y realiza el split-step obligatorio en el momento del impacto rival. <br><br><strong>{PLAYER1}</strong> aconseja: <em>'Si te pegas demasiado a la red, te pasarán con globos simples. Mantén la distancia adecuada'</em>. Su compañero <strong>{PLAYER2}</strong> nos recuerda que la cabeza de la pala debe estar siempre arriba a la altura del pecho para poder reaccionar a voleas rápidas al cuerpo.",
                readTime: "2 min"
            },
            {
                title: "El Efecto Cortado: El golpe que confunde al rival",
                category: "💡 CONSEJOS",
                catColor: "#f59e0b",
                imageUrl: "img/blog_ball_glass.png",
                emoji: "🔄",
                imgGrad: "linear-gradient(135deg, #a78bfa 0%, #7c3aed 100%)",
                snippet: "Un golpe cortado con slice hace que la bola patine en el cristal y caiga rápidamente.",
                contentTemplate: "El golpe cortado (slice) es fundamental en el juego de red. Hace que la bola patine y no levante tras botar, especialmente contra las paredes. Al volear, entra siempre de arriba a abajo. <br><br><strong>{PLAYER1}</strong> comenta: <em>'Una volea cortada profunda a la reja lateral es letal por su bote totalmente aleatorio'</em>. Su pareja <strong>{PLAYER2}</strong> añade que en bolas muy bajas es preferible jugar plano para no arriesgar un fallo directo en la red.",
                readTime: "3 min"
            },
            {
                title: "Calentamiento Dinámico: Prepárate para rendir al 100%",
                category: "💪 SALUD",
                catColor: "#ef4444",
                imageUrl: "img/blog_court_night.png",
                emoji: "🔥",
                imgGrad: "linear-gradient(135deg, #fca5a5 0%, #ef4444 100%)",
                snippet: "Entrar en calor antes de golpear evita lesiones y mejora tu velocidad de arranque.",
                contentTemplate: "Entrar en calor antes de golpear evita tirones musculares y mejora tu reactividad desde el primer punto. Dedica 5 minutos a carrera continua, desplazamientos laterales y rotación de articulaciones. <br><br><em>'Yo solía entrar frío a la pista hasta que me lesioné el gemelo por una arrancada brusca'</em>, confiesa <strong>{PLAYER1}</strong>. Su compañero <strong>{PLAYER2}</strong> coincide: <em>'Hacer unas sombras de golpes antes de empezar el peloteo te conecta físicamente'</em>.",
                readTime: "2 min"
            },
            {
                title: "Hidratación Inteligente: Qué beber antes y durante el partido",
                category: "🍎 NUTRICIÓN",
                catColor: "#22c55e",
                imageUrl: "img/blog_ball_glass.png",
                emoji: "💧",
                imgGrad: "linear-gradient(135deg, #6ee7b7 0%, #22c55e 100%)",
                snippet: "La deshidratación reduce la fuerza y la concentración. Aprende a hidratarte adecuadamente.",
                contentTemplate: "La deshidratación reduce la concentración y la fuerza muscular. Beber solo agua no es suficiente en días calurosos porque perdemos electrolitos vitales por el sudor. <br><br><strong>{PLAYER1}</strong> nos da su fórmula: <em>'Mezclar agua con bebida isotónica en relación 1:1 me mantiene fresco y con energía sin pesadez estomacal'</em>. Su compañero <strong>{PLAYER2}</strong> recalca que debemos beber pequeños sorbos en cada cambio de pista sin esperar a sentir sed.",
                readTime: "2 min"
            },
            {
                title: "Comunicación en Pareja: Hablar en pista salva puntos",
                category: "🤝 COMUNIDAD",
                catColor: "#a855f7",
                imageUrl: "img/blog_player_victory.png",
                emoji: "🗣️",
                imgGrad: "linear-gradient(135deg, #d8b4fe 0%, #a855f7 100%)",
                snippet: "Cantar la posición de los rivales y coordinar coberturas de pista salva sets.",
                contentTemplate: "Cantar la posición de los rivales cuando tu compañero va a golpear un globo de espaldas es vital. Utiliza comandos cortos como: 'Vienen', 'Atrás' o 'Centro'. <br><br><strong>{PLAYER1}</strong> destaca: <em>'Mi juego mejoró muchísimo cuando aprendí a hablarle a mi compañero entre puntos'</em>. Su compañero <strong>{PLAYER2}</strong> concluye: <em>'Una pareja coordinada que se comunica bien puede ganarle a dos individualistas de mayor nivel'</em>.",
                readTime: "3 min"
            }
        ],

        async getRealPlayers() {
            try {
                const db = window.db || firebase.firestore();
                const snapshot = await db.collection('players').limit(15).get();
                if (!snapshot.empty) {
                    return snapshot.docs.map(doc => {
                        const data = doc.data();
                        return data.name || data.displayName || "Alejandro Coscolín";
                    });
                }
            } catch (e) {
                console.warn("Fallo al leer jugadores reales para noticias, usando fallbacks reales:", e);
            }
            return ["Alejandro Coscolín", "Bernat Pecharromán", "Alberto Javier Martín", "Jordi Díaz", "Carlos Jiménez", "Jordi Díaz"];
        },

        async generateWithGemini(key, player1, player2, usedCategories = []) {
            const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${key}`;
            
            const categories = [
                { name: '💡 CONSEJOS', color: '#f59e0b', emoji: '💡' },
                { name: '👟 MATERIAL', color: '#fb923c', emoji: '👟' },
                { name: '💪 SALUD & BIENESTAR', color: '#ef4444', emoji: '💪' },
                { name: '🍎 NUTRICIÓN', color: '#22c55e', emoji: '🍎' },
                { name: '🤝 COMUNIDAD', color: '#a855f7', emoji: '🤝' },
                { name: '🧠 MENTAL', color: '#38bdf8', emoji: '🧠' },
                { name: '🏫 CLINIC', color: '#ec4899', emoji: '🏫' },
                { name: '📡 REGLAMENTO', color: '#0ea5e9', emoji: '📡' },
                { name: '🏆 TORNEOS', color: '#facc15', emoji: '🏆' },
                { name: '📈 RANKING', color: '#34d399', emoji: '📈' }
            ];
            // Seleccionar una categoría que NO se haya usado recientemente
            const freshCategories = categories.filter(c => !usedCategories.includes(c.name));
            const pool = freshCategories.length > 0 ? freshCategories : categories;
            const chosenCategory = pool[Math.floor(Math.random() * pool.length)];
            console.log(`🎨 [NewsEngine] Categoría seleccionada (evitando repetidas): ${chosenCategory.name}`);

            const prompt = `
            Eres un periodista deportivo e instructor de élite de la comunidad SomosPadel BCN.
            Tu tarea es redactar un artículo de blog/noticia fascinante en español sobre pádel.
            Debes devolver ÚNICAMENTE un objeto JSON estructurado con los siguientes campos (no incluyas comentarios ni marcas markdown, solo el JSON):
            
            {
              "title": "Un título de alta conversión y llamativo relacionado con el tema",
              "snippet": "Resumen corto de 1-2 líneas de gancho para el lector",
              "category": "${chosenCategory.name}",
              "catColor": "${chosenCategory.color}",
              "emoji": "${chosenCategory.emoji}",
              "imageUrl": "Elige exactamente una de estas rutas relativas de imagen según el tema del artículo:
                           - Para Táctica/Clinic/Juego: img/blog_action_smash.png
                           - Para Comunidad/Parejas/Twister: img/blog_padel_twister_team.jpg
                           - Para Material/Equipamiento/Palas: img/blog_racket_ball.png
                           - Para Salud/Fisio/Prevención: img/blog_padel_health.jpg
                           - Para Nutrición/Hidratación: img/blog_padel_nutrition.jpg
                           - Para Torneos/Campeonatos/Podium: img/blog_padel_trophy.jpg
                           - Para Pistas y Club: img/pista_padel_azul.png",
              "imgGrad": "Un gradiente lineal CSS sutil para la cabecera (ej: linear-gradient(135deg, #fb923c 0%, #f97316 100%))",
              "content": "El cuerpo del artículo en formato HTML. Debe ser extenso (mínimo 300 palabras), estructurado e incluir:
                          1. Introducción emocionante.
                          2. Un bloque con fondo traslúcido y borde sutil (background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.08); padding:16px; border-radius:18px; margin-bottom:18px;) titulado '🎯 ¿Por qué es fundamental?'.
                          3. Guía paso a paso numerada (1, 2, 3) con títulos y descripciones cortas.
                          4. Ejemplos prácticos nombrando a dos jugadores reales del club para simular su participación: '${player1}' y '${player2}'. Invéntate opiniones o consejos ingeniosos entre comillas de cada uno sobre el tema.
                          5. Una sección '❌ Errores Comunes a Evitar'.
                          6. Un bloque final con degradado sutil (con borde coloreado) titulado '💡 El Secreto del Coach' con un consejo avanzado de alto nivel.",
              "readTime": "3 min"
            }
            `;

            const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: prompt }] }],
                    generationConfig: { responseMimeType: "application/json", temperature: 0.7 }
                })
            });

            if (!response.ok) {
                throw new Error(`Gemini HTTP Error ${response.status}`);
            }

            const data = await response.json();
            const jsonText = data.candidates[0].content.parts[0].text;
            const parsed = JSON.parse(jsonText);

            const finalImg = (parsed.imageUrl && parsed.imageUrl.startsWith('img/')) 
                ? parsed.imageUrl 
                : (chosenCategory.imageUrl || 'img/blog_action_smash.png');

            return {
                title: parsed.title,
                category: parsed.category || chosenCategory.name,
                catColor: parsed.catColor || chosenCategory.color,
                imageUrl: finalImg,
                snippet: parsed.snippet,
                content: parsed.content,
                date: 'Hoy',
                readTime: parsed.readTime || '3 min',
                emoji: parsed.emoji || chosenCategory.emoji,
                imgGrad: parsed.imgGrad || 'linear-gradient(135deg, #1e293b, #0f172a)',
                timestamp: firebase.firestore.FieldValue.serverTimestamp(),
                viewsCount: 0,
                lastReaderName: 'Ninguno'
            };
        },

        async getRecentCategories(db, limit = 5) {
            try {
                const snapshot = await db.collection('blog_posts')
                    .orderBy('timestamp', 'desc')
                    .limit(limit)
                    .get();
                if (!snapshot.empty) {
                    return snapshot.docs.map(doc => doc.data().category || '').filter(Boolean);
                }
            } catch (e) {
                console.warn('[NewsEngine] No se pudieron obtener categorías recientes:', e);
            }
            return [];
        },

        async checkAndGenerateNews() {
            // ─── SISTEMA DE GENERACIÓN CADA 8 HORAS ───────────────────────────────────
            // Franjas horarias del día: 00-08h (slot 0), 08-16h (slot 1), 16-24h (slot 2)
            // Cada franja genera 1 noticia con ID único. Máximo: 3 noticias/día.
            const INTERVAL_HOURS = 8;

            try {
                const db = window.db || firebase.firestore();
                const now = new Date();
                const todayStr = now.toISOString().split('T')[0]; // "2026-06-13"
                const currentSlot = Math.floor(now.getHours() / INTERVAL_HOURS); // 0, 1 ó 2
                const slotKey = `${todayStr}-slot${currentSlot}`; // ej: "2026-06-13-slot1"

                // ── 1. Verificar si ya se generó para este slot en este dispositivo
                const localLastSlot = localStorage.getItem('somospadel_last_news_slot');
                if (localLastSlot === slotKey) {
                    console.log(`⏳ [NewsEngine] Noticia ya generada para el slot actual (${slotKey}). Saltando.`);
                    return;
                }

                // ── 2. Verificar en Firestore (para sincronizar todos los dispositivos)
                try {
                    const controlDoc = await db.collection('system_metadata').doc('blog_control').get();
                    if (controlDoc.exists && controlDoc.data().lastSlot === slotKey) {
                        console.log(`⏳ [NewsEngine] Slot ${slotKey} ya generado en Firestore. Actualizando local y saltando.`);
                        localStorage.setItem('somospadel_last_news_slot', slotKey);
                        return;
                    }
                } catch (err) {
                    console.warn("[NewsEngine] No se pudo verificar Firestore, continuando:", err);
                }

                // ── 3. ¡Hay que generar! ───────────────────────────────────────────────
                const slotLabel = ['🌅 Mañana (00-08h)', '☀️ Tarde (08-16h)', '🌙 Noche (16-24h)'][currentSlot];
                console.log(`📰 [NewsEngine] Generando noticia para franja ${slotLabel} — Slot: ${slotKey}`);

                const players = await this.getRealPlayers();
                const p1Idx = Math.floor(Math.random() * players.length);
                let p2Idx = Math.floor(Math.random() * players.length);
                if (p2Idx === p1Idx) p2Idx = (p1Idx + 1) % players.length;
                const player1 = players[p1Idx];
                const player2 = players[p2Idx];

                const savedKey = localStorage.getItem('somospadel_gemini_api_key') || '';
                let newPost = null;
                let genTitle = '';

                // Obtener categorías recientes para evitar repeticiones
                const recentCategories = await this.getRecentCategories(db, 6);
                console.log(`📊 [NewsEngine] Categorías recientes: ${recentCategories.join(', ') || 'ninguna'}`);

                // ── Intentar generar con Gemini IA ────────────────────────────────────
                if (savedKey) {
                    try {
                        console.log("🧠 [NewsEngine] Generando con Gemini IA...");
                        newPost = await this.generateWithGemini(savedKey, player1, player2, recentCategories);
                        genTitle = newPost.title;
                    } catch (geminiErr) {
                        console.warn("⚠️ [NewsEngine] Gemini falló, usando plantillas:", geminiErr);
                    }
                }

                // ── Fallback: motor de plantillas deduplicadas ────────────────────────
                if (!newPost) {
                    console.log("📡 [NewsEngine] Usando motor de plantillas deduplicadas...");

                    let publishedTitles = [];
                    try {
                        const snapshot = await db.collection('blog_posts')
                            .orderBy('timestamp', 'desc')
                            .limit(30)
                            .get();
                        if (!snapshot.empty) {
                            publishedTitles = snapshot.docs.map(doc => doc.data().title || '');
                        }
                    } catch (fsErr) {
                        console.warn("Fallo al consultar posts para deduplicar:", fsErr);
                    }

                    const unusedByTitle = this.templates.filter(t => !publishedTitles.includes(t.title));
                    const freshByCategory = unusedByTitle.filter(t => !recentCategories.includes(t.category));

                    let selectedTemplate;
                    if (freshByCategory.length > 0) {
                        selectedTemplate = freshByCategory[Math.floor(Math.random() * freshByCategory.length)];
                        console.log(`🎯 [NewsEngine] Plantilla nueva (título + categoría): "${selectedTemplate.title}"`);
                    } else if (unusedByTitle.length > 0) {
                        selectedTemplate = unusedByTitle[Math.floor(Math.random() * unusedByTitle.length)];
                        console.log(`🔄 [NewsEngine] Plantilla con título nuevo: "${selectedTemplate.title}"`);
                    } else {
                        const notRecentCat = this.templates.filter(t => !recentCategories.includes(t.category));
                        const pool = notRecentCat.length > 0 ? notRecentCat : this.templates;
                        selectedTemplate = pool[Math.floor(Math.random() * pool.length)];
                        console.log(`♻️ [NewsEngine] Reutilizando (categoría no reciente): "${selectedTemplate.title}"`);
                    }

                    const content = selectedTemplate.contentTemplate
                        .replace(/{PLAYER1}/g, player1)
                        .replace(/{PLAYER2}/g, player2);

                    newPost = {
                        title: selectedTemplate.title,
                        category: selectedTemplate.category,
                        catColor: selectedTemplate.catColor,
                        imageUrl: selectedTemplate.imageUrl,
                        snippet: selectedTemplate.snippet,
                        content: content,
                        date: 'Hoy',
                        readTime: selectedTemplate.readTime,
                        emoji: selectedTemplate.emoji || '📰',
                        imgGrad: selectedTemplate.imgGrad || 'linear-gradient(135deg, #1e293b, #0f172a)',
                        timestamp: firebase.firestore.FieldValue.serverTimestamp(),
                        viewsCount: 0,
                        lastReaderName: 'Ninguno'
                    };
                    genTitle = selectedTemplate.title;
                }

                // ── ID único por slot: garantiza que no sobreescribe noticias previas ──
                const safeTitle = genTitle.toLowerCase()
                    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
                    .replace(/[^a-z0-9]+/g, '-').slice(0, 35);
                const postId = `auto-post-${slotKey}-${safeTitle}`;
                newPost.id = postId;

                // ── Publicar en Firestore ──────────────────────────────────────────────
                try {
                    await db.collection('blog_posts').doc(postId).set(newPost);
                    console.log(`✅ [NewsEngine] Noticia publicada: "${genTitle}" [${slotLabel}]`);

                    // Actualizar control con slot actual
                    await db.collection('system_metadata').doc('blog_control').set({
                        lastSlot: slotKey,
                        lastGeneratedDate: todayStr,
                        lastPostId: postId,
                        lastPostTitle: genTitle,
                        intervalHours: INTERVAL_HOURS,
                        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                    });
                } catch (fsErr) {
                    console.warn("Fallo al guardar en Firestore:", fsErr);
                }

                // Guardar slot en localStorage para no regenerar en este dispositivo
                localStorage.setItem('somospadel_last_news_slot', slotKey);

            } catch (e) {
                console.error("Fallo general en SomosPadelNewsEngine:", e);
            }
        },

        getDeterministicFallbackPosts() {
            if (window.NewsCatalog && typeof window.NewsCatalog.getFullCatalog === 'function') {
                return window.NewsCatalog.getFullCatalog();
            }
            const today = new Date();
            const posts = [];
            const tList = this.templates;
            for (let i = 0; i < Math.min(12, tList.length); i++) {
                const targetDate = new Date(today);
                targetDate.setDate(today.getDate() - i);
                const daySeed = targetDate.getDate() + targetDate.getMonth() * 31 + targetDate.getFullYear() + i;
                const templateIdx = daySeed % tList.length;
                const template = tList[templateIdx];
                
                let dateStr = "Hoy";
                if (i === 1) dateStr = "Ayer";
                else if (i > 1) dateStr = `Hace ${i} días`;
                
                const fallbackPlayers = ["Alejandro Coscolín", "Bernat Pecharromán", "Alberto Javier Martín", "Jordi Díaz", "Carlos Jiménez", "Abraham Rosell", "Silvia Serrano", "Toni Millan"];
                const p1 = fallbackPlayers[daySeed % fallbackPlayers.length];
                const p2 = fallbackPlayers[(daySeed + 2) % fallbackPlayers.length];
                
                const title = template.title;
                const snippet = template.snippet;
                const content = (template.contentTemplate || template.content || '')
                    .replace(/{PLAYER1}/g, p1)
                    .replace(/{PLAYER2}/g, p2);

                posts.push({
                    id: `auto-post-${targetDate.getFullYear()}-${targetDate.getMonth() + 1}-${targetDate.getDate()}-${i}`,
                    title: title,
                    category: template.category,
                    catColor: template.catColor,
                    imageUrl: template.imageUrl,
                    snippet: template.snippet,
                    content: content,
                    date: dateStr,
                    readTime: template.readTime,
                    emoji: template.emoji || '📰',
                    imgGrad: template.imgGrad || 'linear-gradient(135deg, #1e293b, #0f172a)',
                    timestamp: targetDate.getTime() - (i * 86400000)
                });
            }
            return posts;
        }
    };

    class DashboardView {
        constructor() {
            this.matchUnsub = null;
            this._isRendering = false;
            this._lastRenderTime = 0;
            this._userSyncDebounce = null;

            // Global Navigation Helper for News
            window.dashNavigate = (route, source = 'news') => {
                console.log(`🏁 [GLOBAL NAV] From: ${source}, Route: ${route}`);
                try {
                    // Close story modal if open (critical for navigation from stories)
                    if (window.StoryFeedWidget && typeof window.StoryFeedWidget.hideStory === 'function') {
                        window.StoryFeedWidget.hideStory();
                    }
                    if (route.startsWith('http')) {
                        window.open(route, '_blank');
                    } else if (window.Router) {
                        window.Router.navigate(route);
                    } else {
                        console.error("Router not found");
                    }
                } catch (e) {
                    console.error("Navigation failed:", e);
                }
            };

            // Helper to show weather details on click
            window.showWeatherDetails = () => {
                console.log("🌦️ [Weather Details] Navegando a clima & radar...");
                if (window.Router) {
                    window.Router.navigate('clima');
                } else if (window.EventsController) {
                    window.EventsController.setTab('meteo');
                }
            };

            // Helpers para el banner de descubrimiento del nuevo Radar y Clima
            window.dismissRadarNotice = (e) => {
                if (e) {
                    try { e.stopPropagation(); } catch (_) {}
                }
                try { localStorage.setItem('sp_radar_relocated_notice_v1', 'true'); } catch (_) {}
                const card = document.getElementById('sp-radar-announcement-card');
                if (card) {
                    card.style.opacity = '0';
                    card.style.transform = 'translateY(-10px)';
                    card.style.transition = 'all 0.25s ease';
                    setTimeout(() => card.remove(), 260);
                }
            };

            window.openRadarFromNotice = (e) => {
                window.dismissRadarNotice(e);
                if (window.Router) {
                    window.Router.navigate('clima');
                } else if (window.EventsController) {
                    window.EventsController.setTab('meteo');
                }
            };

            // Helper para cerrar y descartar el banner de notificaciones push
            window.dismissPushBanner = (e) => {
                if (e) {
                    try { e.stopPropagation(); } catch (_) {}
                }
                try { localStorage.setItem('sp_push_banner_dismissed_v1', 'true'); } catch (_) {}
                const card = document.getElementById('sp-push-discovery-card');
                if (card) {
                    card.style.opacity = '0';
                    card.style.transform = 'translateY(-10px)';
                    card.style.transition = 'all 0.25s ease';
                    setTimeout(() => card.remove(), 260);
                }
            };

            window.copyLitCollaboratorCoupon = (btnEl = null) => {
                const code = 'LITXSomosPádelBCN';
                const url = 'https://litsalt.com';
                if (window.ProShopPartnersWidget && typeof window.ProShopPartnersWidget.copyCouponAndOpen === 'function') {
                    window.ProShopPartnersWidget.copyCouponAndOpen(code, url, btnEl);
                    return;
                }
                try {
                    navigator.clipboard?.writeText(code);
                } catch (_) {}
                if (btnEl) {
                    const orig = btnEl.innerHTML;
                    btnEl.innerHTML = '<i class="fas fa-check"></i> ¡Copiado!';
                    setTimeout(() => { btnEl.innerHTML = orig; }, 2200);
                }
                if (window.NotificationService?.show) {
                    window.NotificationService.show(`🎟️ Cupón ${code} copiado al portapapeles`, 'success');
                }
                window.open(url, '_blank', 'noopener,noreferrer');
            };

            window.shareLitCollaboratorWhatsApp = () => {
                const text = '🔥 *Ventaja SomosPadel BCN × LIT* 🔥\n\nTienes *10 € de descuento* en cualquier pedido en *litsalt.com* (sin compra mínima, válido para compras únicas, no acumulable).\n\n🎟️ Código exclusivo: *LITXSomosPádelBCN*\n🌐 https://litsalt.com';
                window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
            };

            window.openLitCollaboratorFlyerModal = () => {
                const existing = document.getElementById('sp-lit-flyer-modal');
                if (existing) existing.remove();

                const overlay = document.createElement('div');
                overlay.id = 'sp-lit-flyer-modal';
                overlay.setAttribute('role', 'dialog');
                overlay.setAttribute('aria-modal', 'true');
                overlay.setAttribute('aria-label', 'Flyer promocional LIT SomosPadel BCN');
                overlay.style.cssText = 'position:fixed;inset:0;z-index:100060;background:rgba(2,6,23,0.86);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:16px;';

                overlay.innerHTML = `
                    <div style="position:relative;width:100%;max-width:410px;background:#0f172a;border:1.5px solid rgba(204,255,0,0.5);border-radius:22px;padding:14px;box-shadow:0 24px 64px rgba(0,0,0,0.65);display:flex;flex-direction:column;gap:12px;">
                        <button type="button" id="sp-lit-flyer-close" aria-label="Cerrar flyer LIT"
                            style="position:absolute;top:10px;right:10px;z-index:3;width:36px;height:36px;border-radius:50%;border:1px solid rgba(255,255,255,0.25);background:rgba(15,23,42,0.85);color:#ffffff;font-size:1rem;cursor:pointer;display:flex;align-items:center;justify-content:center;">
                            <i class="fas fa-times"></i>
                        </button>
                        <div style="border-radius:16px;overflow:hidden;border:1px solid rgba(204,255,0,0.25);background:#020617;">
                            <img src="img/flyer-lit-somospadel.png?v=1" alt="Flyer LIT 10 € de descuento SomosPadel BCN"
                                style="width:100%;max-height:66vh;object-fit:contain;display:block;">
                        </div>
                        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                            <button type="button"
                                onclick="window.PlayerView?.haptic?.(20); window.copyLitCollaboratorCoupon && window.copyLitCollaboratorCoupon(this);"
                                style="flex:1;min-width:170px;background:linear-gradient(135deg,#CCFF00 0%,#a3e600 100%);color:#0f172a;border:none;border-radius:12px;padding:11px 14px;font-size:0.82rem;font-weight:950;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:7px;">
                                <i class="fas fa-copy"></i> Copiar código e ir a LIT
                            </button>
                            <button type="button"
                                onclick="window.PlayerView?.haptic?.(15); window.shareLitCollaboratorWhatsApp && window.shareLitCollaboratorWhatsApp();"
                                style="background:#25D366;color:#ffffff;border:none;border-radius:12px;padding:11px 14px;font-size:0.8rem;font-weight:900;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;">
                                <i class="fab fa-whatsapp"></i> Compartir
                            </button>
                        </div>
                    </div>
                `;

                const closeModal = () => {
                    overlay.remove();
                    document.removeEventListener('keydown', onKey);
                };
                const onKey = (e) => {
                    if (e.key === 'Escape') closeModal();
                };
                overlay.addEventListener('click', (e) => {
                    if (e.target === overlay) closeModal();
                });
                document.body.appendChild(overlay);
                document.getElementById('sp-lit-flyer-close')?.addEventListener('click', closeModal);
                document.addEventListener('keydown', onKey);
            };

            window.goToPromoFlyerSlide = (idx) => {
                const track = document.getElementById('sp-promo-flyers-track');
                const carousel = document.getElementById('sp-promo-flyers-carousel');
                if (!track || !carousel) return;
                const slides = carousel.querySelectorAll('.sp-promo-flyer-slide');
                const total = slides.length;
                if (total <= 0) return;

                const safeIdx = ((Number(idx) % total) + total) % total;
                window._spPromoFlyersIdx = safeIdx;
                track.style.transform = `translateX(-${safeIdx * 100}%)`;

                const dots = carousel.querySelectorAll('.sp-promo-flyer-dot');
                dots.forEach((dot, i) => {
                    const active = i === safeIdx;
                    dot.style.width = active ? '22px' : '7px';
                    dot.style.background = active ? '#CCFF00' : 'rgba(148, 163, 184, 0.45)';
                    dot.setAttribute('aria-selected', active ? 'true' : 'false');
                });
            };

            window.initPromoFlyersCarousel = () => {
                if (window._spPromoFlyersTimer) {
                    clearInterval(window._spPromoFlyersTimer);
                    window._spPromoFlyersTimer = null;
                }
                const carousel = document.getElementById('sp-promo-flyers-carousel');
                const track = document.getElementById('sp-promo-flyers-track');
                if (!carousel || !track) return;

                const slides = carousel.querySelectorAll('.sp-promo-flyer-slide');
                if (slides.length <= 1) return;

                const startAutoplay = () => {
                    if (window._spPromoFlyersTimer) clearInterval(window._spPromoFlyersTimer);
                    window._spPromoFlyersTimer = setInterval(() => {
                        if (!document.getElementById('sp-promo-flyers-carousel')) {
                            clearInterval(window._spPromoFlyersTimer);
                            window._spPromoFlyersTimer = null;
                            return;
                        }
                        const nextIdx = (Number(window._spPromoFlyersIdx || 0) + 1) % slides.length;
                        window.goToPromoFlyerSlide(nextIdx);
                    }, 5500);
                };

                window.goToPromoFlyerSlide(Number(window._spPromoFlyersIdx || 0) % slides.length);
                startAutoplay();

                if (!carousel.dataset.spCarouselBound) {
                    carousel.dataset.spCarouselBound = '1';
                    let touchStartX = 0;

                    carousel.addEventListener('mouseenter', () => {
                        if (window._spPromoFlyersTimer) {
                            clearInterval(window._spPromoFlyersTimer);
                            window._spPromoFlyersTimer = null;
                        }
                    });
                    carousel.addEventListener('mouseleave', () => {
                        startAutoplay();
                    });
                    carousel.addEventListener('touchstart', (e) => {
                        if (e.touches && e.touches[0]) touchStartX = e.touches[0].clientX;
                        if (window._spPromoFlyersTimer) {
                            clearInterval(window._spPromoFlyersTimer);
                            window._spPromoFlyersTimer = null;
                        }
                    }, { passive: true });
                    carousel.addEventListener('touchend', (e) => {
                        if (e.changedTouches && e.changedTouches[0]) {
                            const dx = e.changedTouches[0].clientX - touchStartX;
                            if (Math.abs(dx) > 40) {
                                const cur = Number(window._spPromoFlyersIdx || 0);
                                window.goToPromoFlyerSlide(dx < 0 ? cur + 1 : cur - 1);
                            }
                        }
                        startAutoplay();
                    }, { passive: true });
                }
            };

            // Handlers para abrir popups modales minimizados
            window.showSocialModal = () => this.showSocialModal();
            window.openSocialModal = () => this.showSocialModal();
            window.closeSocialModal = () => {
                const overlay = document.getElementById('sp-social-modal-overlay');
                if (overlay) {
                    overlay.style.opacity = '0';
                    overlay.style.transition = 'opacity 0.2s ease';
                    setTimeout(() => overlay.remove(), 210);
                }
            };
            window.openPushModal = () => this.showPushNotificationPopup();

            // Escuchar cambios de permiso push en tiempo real para refrescar banner
            if (!this._pushPermissionListenerAttached) {
                this._pushPermissionListenerAttached = true;
                window.addEventListener('sp_push_permission_changed', () => {
                    try {
                        this.renderPushDiscoveryBanner();
                    } catch (_) {}
                });
            }

            // Helpers de Categoría y Centro de Juego
            window.getEventCategoryTheme = (evt) => this.getEventCategoryTheme(evt);
            window.filterCommandCenterCategory = (cat) => this.filterCommandCenterCategory(cat);

            // REAL-TIME EVENT SYNC: Escucha modificaciones de americanas / entrenos
            if (!this._eventModifiedListenerAttached) {
                this._eventModifiedListenerAttached = true;
                window.addEventListener('eventModified', (evt) => {
                    console.log('⚡ [DashboardView] Evento modificado en tiempo real:', evt.detail);
                    delete window._lastEventsData;
                    window._ccEventsFetchedRecently = false;
                    if (window.clearDatabaseCache) {
                        window.clearDatabaseCache('americanas');
                        window.clearDatabaseCache('entrenos');
                    }
                    if (window.CacheService) {
                        window.CacheService.remove('americanas', 'all');
                        window.CacheService.remove('entrenos', 'all');
                        window.CacheService.remove('database', 'all_americanas');
                        window.CacheService.remove('database', 'all_entrenos');
                    }
                    // DEBOUNCE: evita ráfagas de renders si llegan varios eventModified seguidos
                    clearTimeout(this._eventModifiedDebounce);
                    this._eventModifiedDebounce = setTimeout(() => {
                        if (window.Router && window.Router.currentRoute === 'dashboard') {
                            const currentUser = window.Store ? window.Store.getState('currentUser') : null;
                            if (currentUser && typeof this.buildContext === 'function') {
                                this.buildContext(currentUser).then(freshContext => {
                                    this.renderLiveWidget(freshContext, true);
                                }).catch(() => {
                                    this.renderLiveWidget(window._lastDashboardContext || {}, true);
                                });
                            } else {
                                this.renderLiveWidget(window._lastDashboardContext || {}, true);
                            }
                            // Sincronizar carruseles de americanas con sus carteles en tiempo real
                            if (window.AmericanaService && typeof window.AmericanaService.getAllActiveEvents === 'function') {
                                window.AmericanaService.getAllActiveEvents({ forceRefresh: true }).then(evs => {
                                    if (evs && evs.length > 0) this.updateDynamicCarousels(evs);
                                }).catch(() => {});
                            } else if (window.EventsController?.state?.americanas?.length > 0) {
                                this.updateDynamicCarousels([
                                    ...(window.EventsController.state.americanas || []),
                                    ...(window.EventsController.state.entrenos || [])
                                ]);
                            }
                        }
                    }, 400);
                });
            }

            if (!this._americanasSyncAttached) {
                this._americanasSyncAttached = true;
                const onEventsUpdated = () => {
                    if (window.Router && window.Router.currentRoute === 'dashboard') {
                        if (window.AmericanaService && typeof window.AmericanaService.getAllActiveEvents === 'function') {
                            window.AmericanaService.getAllActiveEvents({ forceRefresh: true }).then(evs => {
                                if (evs && evs.length > 0) this.updateDynamicCarousels(evs);
                            }).catch(() => {});
                        } else if (window.EventsController?.state?.americanas?.length > 0) {
                            this.updateDynamicCarousels([
                                ...(window.EventsController.state.americanas || []),
                                ...(window.EventsController.state.entrenos || [])
                            ]);
                        }
                    }
                };
                window.addEventListener('americanasUpdated', onEventsUpdated);
                window.addEventListener('entrenosUpdated', onEventsUpdated);
            }

            if (window.Store) {
                this.unsubDashboard = window.Store.subscribe('dashboardData', (data) => {
                    if (window.Router && window.Router.currentRoute === 'dashboard') {
                        this.render(data);
                    }
                });
            }

            // AUTO-REFRESH MOTOR: Renovación inteligente cada 5 minutos
            this.refreshInterval = setInterval(() => {
                if (window.Router && window.Router.currentRoute === 'dashboard') {
                    console.log("🔄 [AI Motor] Renovando noticias y eventos en tiempo real...");
                    this.renderLiveWidget();
                }
            }, 5 * 60 * 1000); // 5 min

            // USER SYNC MOTOR: Ensure widgets refresh when user data arrives
            if (window.Store) {
                this.unsubUser = window.Store.subscribe('currentUser', (user) => {
                    if (!user || !window.Router || window.Router.currentRoute !== 'dashboard') return;

                    // GUARD: si el uid no cambió, no re-renderizar (AuthService emite el mismo user en cada snapshot)
                    const incomingUid = user.id || user.uid || user.email || '';
                    if (incomingUid && incomingUid === this._lastSyncedUserUid) {
                        return;
                    }
                    this._lastSyncedUserUid = incomingUid;

                    const now = Date.now();
                    // Evitar doble ejecución en login si render() está activo o terminó hace menos de 500ms
                    if (this._isRendering || (now - (this._lastRenderTime || 0) < 500)) {
                        console.log("⚡ [DashboardView] Skipping currentUser subscription sync: render already in progress or recent (<500ms)");
                        return;
                    }

                    clearTimeout(this._userSyncDebounce);
                    this._userSyncDebounce = setTimeout(() => {
                        const currentNow = Date.now();
                        if (this._isRendering || (currentNow - (this._lastRenderTime || 0) < 500)) return;

                        console.log("👤 [DashboardView] User synced, refreshing live content...");
                        if (window.PadelFutCard && typeof window.PadelFutCard.hydratePromoWidgets === 'function') {
                            window.PadelFutCard.hydratePromoWidgets(user);
                        }
                        this.buildContext(user).then(context => this.loadLiveWidgetContent(context)).catch(err => {
                            console.warn("[DashboardView] Error in synced user context refresh:", err);
                        });
                    }, 300);
                });
            }

            // Inicializar escucha de eventos push para navegación directa al Journal
            this.initJournalPushNavigation();

        }

        async render(data) {
            console.log("📊 [DashboardView] Rendering started...", data);
            const container = document.getElementById('content-area');
            if (!container) return;

            this._isRendering = true;
            this._lastRenderTime = Date.now();

            try {
                // Invalida variables temporales de eventos comunitarios
                window._ccEventsFetchedRecently = false;
                delete window._lastEventsData;

                // 1. Get Real User Data
                const user = window.Store ? window.Store.getState('currentUser') : null;
                const userLevel = user ? (user.level || "3.5") : "3.5";
                const userFirstName = user ? ((user.name || user.displayName || 'Jugador').split(' ')[0]) : 'Jugador';

                // Soft Refresh if elements already exist in the DOM (prevents flickering and keeps WebGL/Three.js context alive)
                const isAlreadyRendered = document.getElementById('sp-playtomic-user-name') !== null;
            if (isAlreadyRendered) {
                console.log("⚡ [DashboardView] Already rendered, performing soft refresh...");
                try {
                    // Update user stats and greeting dynamically
                    const nameEl = document.getElementById('sp-playtomic-user-name');
                    if (nameEl) nameEl.innerText = userFirstName;
                    const lvlEl = document.getElementById('user-level-val');
                    if (lvlEl) lvlEl.innerText = userLevel;
                    const rnkEl = document.getElementById('user-ranking-val');
                    if (rnkEl) rnkEl.innerText = `#${user ? (user.ranking_pos || user.rank || '—') : '—'}`;
                    const mtcEl = document.getElementById('user-matches-val');
                    if (mtcEl) mtcEl.innerText = user ? (user.total_matches || '0') : '0';

                    // Update Campaign Banner Visibility
                    const bannerEl = document.getElementById('season-campaign-banner-root');
                    if (bannerEl) {
                        const isSyncActive = window.SeasonCampaignService ? window.SeasonCampaignService.isCampaignActiveSync() : false;
                        bannerEl.style.display = isSyncActive ? 'block' : 'none';
                    }

                    // Build fresh context and load dynamic widgets
                    const context = await this.buildContext(user);
                    await this.loadLiveWidgetContent(context);

                    // Refresh News Blog
                    const blogRoot = document.getElementById('blog-news-widget-root');
                    if (blogRoot) {
                        blogRoot.innerHTML = this.renderBlogWidget();
                    }
                    const promoRoot = document.getElementById('dashboard-organizers-promo-root');
                    if (promoRoot) {
                        promoRoot.innerHTML = this.renderClubOrganizersPromo();
                    }

                    // Refresh Stories, Open Matches & Pro Shop / Partners
                    if (window.StoryFeedWidget) {
                        window.StoryFeedWidget.render('story-feed-root');
                    }
                    if (window.OpenMatchesWidget) {
                        window.OpenMatchesWidget.render('open-matches-widget-root');
                    }
                    if (window.ProShopPartnersWidget) {
                        window.ProShopPartnersWidget.render('proshop-partners-widget-root');
                    }
                    if (window.initPromoFlyersCarousel) {
                        window.initPromoFlyersCarousel();
                    }
                    if (window.PadelFutCard && typeof window.PadelFutCard.hydratePromoWidgets === 'function') {
                        window.PadelFutCard.hydratePromoWidgets(user);
                    }

                    // Refresh Real Events Tracks (Americanas & Entrenos)
                    this.hydrateRealEventsTracks();
                } catch (err) {
                    console.error("❌ Soft Refresh error:", err);
                }
                return;
            }

            // Header is updated globally by AppInstance in app.js on user change.
            // We just ensure we have visibility on the level here.

            // 2. Render IMMEDIATE SHELL (Experience-Focused — Clean Layered Hierarchy 2026)
            const userLevelFormatted = Number.isFinite(parseFloat(userLevel)) ? parseFloat(userLevel).toFixed(2) : '3.50';
            const userStreak = user ? Number(user.streak || user.winStreak || 0) : 0;
            const userHasTeam = !!(user && (user.team || user.teamId || user.equipo || (Array.isArray(user.equipos) && user.equipos.length > 0)));
            const futCardData = (window.PadelFutCard && typeof window.PadelFutCard.calculateCardData === 'function')
                ? window.PadelFutCard.calculateCardData(user ? { user } : {})
                : null;
            const futOvrLabel = futCardData ? futCardData.ovr : Math.min(99, Math.max(60, Math.round(42 + (parseFloat(userLevelFormatted) * 10.2))));
            const futHomePromoHtml = (window.PadelFutCard && typeof window.PadelFutCard.renderHomePromoCard === 'function')
                ? window.PadelFutCard.renderHomePromoCard(user)
                : '';

            container.innerHTML = `
                <!-- MAIN DASHBOARD SCROLL CONTENT -->
                <div class="dashboard-v2-container sp-home-shell fade-in full-width-mobile">

                    <!-- ════════ CABECERA SUPERIOR UNIFICADA (SALUDO + ESTADO VIVO + ACCESOS RÁPIDOS) ════════ -->
                    <div class="sp-home-top-surface">
                        <!-- BLOQUE 1: SALUDO + ESTADO ELO VIVO + MENSAJES Y NOTIFICACIONES -->
                        <div class="sp-greeting-row">
                            <div class="sp-greeting-left">
                                <div class="sp-greeting-avatar" aria-hidden="true">
                                    ${userFirstName.charAt(0).toUpperCase()}
                                </div>
                                <div style="min-width: 0;">
                                    <h1 class="sp-greeting-title">
                                        ¡Hola, <span id="sp-playtomic-user-name">${userFirstName}</span>! 👋
                                    </h1>
                                    <div class="sp-greeting-pills">
                                        <span class="sp-status-pill pill-elo">
                                            <i class="fas fa-bolt" style="font-size: 0.56rem;"></i> Nivel ${userLevelFormatted}
                                        </span>
                                        ${userStreak > 0
                                            ? `<span class="sp-status-pill pill-streak">🔥 Racha ${userStreak}</span>`
                                            : `<span class="sp-status-pill pill-club">SomosPadel BCN</span>`
                                        }
                                        <button type="button"
                                            id="sp-greeting-fut-pill"
                                            class="sp-status-pill haptic-feedback"
                                            onclick="window.PlayerView?.haptic?.(20); window.HomeAnalytics?.track?.('fut_card_promo_click', { source: 'home_greeting_pill' }); window.PadelFutCard && window.PadelFutCard.open();"
                                            style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); color: #FACC15; border: 1px solid rgba(250, 204, 21, 0.55); cursor: pointer; font-weight: 900; box-shadow: 0 2px 8px rgba(15, 23, 42, 0.14);">
                                            🎴 Carta · OVR ${futOvrLabel}
                                        </button>
                                    </div>
                                    <span id="user-level-val" style="display: none;">${userLevel}</span>
                                </div>
                            </div>

                            <!-- ACCESOS RÁPIDOS DE MENSAJES Y NOTIFICACIONES EN LA LÍNEA DE SALUDO -->
                            <div class="sp-greeting-actions" aria-label="Mensajes y notificaciones">
                                <button type="button"
                                    class="header-notif-btn haptic-feedback sp-chat-header-btn"
                                    id="btn-header-chat"
                                    title="Mis Mensajes"
                                    aria-label="Abrir mis mensajes"
                                    onclick="if(window.ChatView) window.ChatView.openInbox();">
                                    <i class="fas fa-comment-dots" id="chat-header-icon" style="color: #0f172a;"></i>
                                    <span id="chat-unread-badge" class="notif-header-badge sp-unread-chat-badge" style="display: none; background: #CCFF00; color: #0a0f1d; border: 1.5px solid #0f172a;">0</span>
                                </button>
                                <button type="button"
                                    class="header-notif-btn haptic-feedback"
                                    id="btn-header-notifications"
                                    title="Centro de Notificaciones"
                                    aria-label="Abrir centro de notificaciones"
                                    onclick="if(window.NotificationUi) window.NotificationUi.toggle();">
                                    <i class="fas fa-bell" id="notif-bell-icon"></i>
                                    <span id="notif-badge" class="notif-header-badge" style="display: none;">0</span>
                                </button>
                            </div>
                        </div>

                        <!-- BLOQUE 2: ACCESOS RÁPIDOS LIMPIOS (4 VERTICALES CLAVE SIN RUIDO) -->
                        <div class="sp-quick-dock" role="navigation" aria-label="Accesos rápidos" hidden aria-hidden="true" style="display: none;">
                            <div class="sp-quick-pod haptic-feedback"
                                onclick="window.PlayerView?.haptic?.(20); window.HomeAnalytics?.track('quick_action_click', { target: 'americanas' }); window.Router && window.Router.navigate('americanas');">
                                <div class="sp-quick-icon-ring ring-americanas">
                                    <div class="sp-quick-icon-inner">
                                        <img src="img/icon_story_americanas.png?v=3" alt="Americanas" decoding="async">
                                    </div>
                                </div>
                                <span class="sp-quick-label">Americanas</span>
                                <span class="sp-quick-sub">Torneos</span>
                            </div>

                            <div class="sp-quick-pod haptic-feedback"
                                onclick="window.PlayerView?.haptic?.(20); window.HomeAnalytics?.track('quick_action_click', { target: 'entrenos' }); window.Router && window.Router.navigate('entrenos');">
                                <div class="sp-quick-icon-ring ring-entrenos">
                                    <div class="sp-quick-icon-inner">
                                        <img src="img/icon_story_entrenos.png?v=3" alt="Entrenos" decoding="async">
                                    </div>
                                </div>
                                <span class="sp-quick-label">Entrenos</span>
                                <span class="sp-quick-sub">Academy</span>
                            </div>

                            <div class="sp-quick-pod haptic-feedback"
                                onclick="window.PlayerView?.haptic?.(20); window.HomeAnalytics?.track('quick_action_click', { target: 'equipos' }); window.openMyTeam ? window.openMyTeam() : (window.Router && window.Router.navigate('equipos'));">
                                <div class="sp-quick-icon-ring ring-equipos">
                                    <div class="sp-quick-icon-inner">
                                        <img src="img/icon_story_equipo.png?v=3" alt="Equipos" decoding="async">
                                    </div>
                                </div>
                                <span class="sp-quick-label">Equipos</span>
                                <span class="sp-quick-sub">Liga 2027</span>
                            </div>

                            <div class="sp-quick-pod haptic-feedback"
                                onclick="window.PlayerView?.haptic?.(20); window.HomeAnalytics?.track('quick_action_click', { target: 'tienda' }); window.Router && window.Router.navigate('tienda');">
                                <div class="sp-quick-icon-ring ring-tienda">
                                    <div class="sp-quick-icon-inner" style="background: linear-gradient(135deg, #064e3b 0%, #0f172a 100%); color: #34d399;">
                                        <i class="fas fa-store"></i>
                                    </div>
                                </div>
                                <span class="sp-quick-label">Tienda</span>
                                <span class="sp-quick-sub">Club Pro</span>
                            </div>
                        </div>
                    </div><!-- /sp-home-top-surface -->

                    <!-- ════════ CUERPO DEL FEED (SECCIONES EN CAPAS CONTRASTADAS) ════════ -->
                    <div class="sp-home-feed-body">

                    <!-- ════════ BLOQUE 2.2: CARRUSEL AUTOMÁTICO DE FLYERS DESTACADOS ════════ -->
                    <div id="sp-promo-flyers-carousel" style="position: relative; margin-bottom: 6px;">
                        <div style="overflow: hidden; border-radius: 18px;">
                            <div id="sp-promo-flyers-track" style="display: flex; transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1); will-change: transform;">

                                <!-- SLIDE 1: 5º OPEN SOMOS PÁDEL BCN -->
                                <div class="sp-promo-flyer-slide" style="min-width: 100%; width: 100%; flex-shrink: 0; box-sizing: border-box;">
                                    <div id="sp-5open-flyer-card" style="
                                        position: relative;
                                        border-radius: 18px;
                                        overflow: hidden;
                                        background: linear-gradient(135deg, #05112b 0%, #0b2a66 56%, #06183d 100%);
                                        border: 1.5px solid rgba(255, 234, 0, 0.55);
                                        box-shadow: 0 10px 24px rgba(5, 17, 43, 0.22), 0 0 0 1px rgba(56, 189, 248, 0.16) inset;
                                        padding: 12px;
                                        margin-bottom: 0;
                                        height: 100%;
                                        box-sizing: border-box;
                                        display: flex;
                                        align-items: stretch;
                                        gap: 12px;
                                        animation: floatUp 0.35s ease-out forwards;
                                    ">
                        <!-- Halo decorativo sutil -->
                        <div aria-hidden="true" style="
                            position: absolute;
                            top: -35px;
                            right: -25px;
                            width: 130px;
                            height: 130px;
                            border-radius: 50%;
                            background: radial-gradient(circle, rgba(255, 234, 0, 0.22) 0%, rgba(255, 234, 0, 0) 70%);
                            pointer-events: none;
                        "></div>

                        <!-- Miniatura clicable del flyer completo -->
                        <div role="button"
                             tabindex="0"
                             aria-label="Ampliar cartel 5º Open Somos Pádel BCN"
                             onclick="window.PlayerView?.haptic?.(15); window.openOpenTournamentFlyerModal && window.openOpenTournamentFlyerModal();"
                             style="
                                position: relative;
                                width: 92px;
                                min-width: 92px;
                                border-radius: 12px;
                                overflow: hidden;
                                border: 1.5px solid rgba(255, 234, 0, 0.65);
                                background: #020817;
                                cursor: pointer;
                                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4);
                                flex-shrink: 0;
                             ">
                            <img src="img/flyer-5-open-somospadel.jpg"
                                 alt="Cartel 5º Open Somos Pádel BCN"
                                 decoding="async"
                                 style="width: 100%; height: 100%; object-fit: cover; display: block;">
                            <span style="
                                position: absolute;
                                left: 0;
                                right: 0;
                                bottom: 0;
                                background: rgba(2, 8, 23, 0.84);
                                color: #FFEA00;
                                font-size: 0.56rem;
                                font-weight: 900;
                                text-align: center;
                                padding: 3px 2px;
                                letter-spacing: 0.3px;
                            ">
                                <i class="fas fa-search-plus"></i> VER FLYER
                            </span>
                        </div>

                        <!-- Información clave y botón Apúntate aquí -->
                        <div style="position: relative; z-index: 2; flex: 1; min-width: 0; display: flex; flex-direction: column; justify-content: space-between;">
                            <div>
                                <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-bottom: 5px;">
                                    <span style="
                                        background: #FFEA00;
                                        color: #05112b;
                                        font-size: 0.60rem;
                                        font-weight: 950;
                                        padding: 2px 7px;
                                        border-radius: 6px;
                                        letter-spacing: 0.4px;
                                        text-transform: uppercase;
                                    ">
                                        🏆 5º OPEN
                                    </span>
                                    <span style="
                                        background: rgba(56, 189, 248, 0.22);
                                        color: #e0f2fe;
                                        border: 1px solid rgba(56, 189, 248, 0.4);
                                        font-size: 0.60rem;
                                        font-weight: 800;
                                        padding: 2px 7px;
                                        border-radius: 6px;
                                    ">
                                        📅 2 ENE 2027
                                    </span>
                                </div>

                                <h3 style="
                                    margin: 0 0 3px;
                                    font-size: 0.98rem;
                                    font-weight: 950;
                                    color: #ffffff;
                                    line-height: 1.15;
                                    letter-spacing: -0.2px;
                                ">
                                    5º Open Somos Pádel BCN
                                </h3>

                                <div style="
                                    font-size: 0.72rem;
                                    font-weight: 850;
                                    color: #fde047;
                                    line-height: 1.25;
                                    margin-bottom: 3px;
                                ">
                                    🍖 Jamón ganadores · 🎁 Premio finalistas
                                </div>

                                <div style="
                                    font-size: 0.66rem;
                                    font-weight: 600;
                                    color: #cbd5e1;
                                    line-height: 1.25;
                                ">
                                    Barcelona Pádel El Prat · 13:30h–20:00h · 27€
                                </div>
                            </div>

                            <div style="display: flex; align-items: center; gap: 6px; margin-top: 9px; flex-wrap: wrap;">
                                <a href="https://forms.gle/pq34v6D8ehwL2EHw6"
                                   target="_blank"
                                   rel="noopener noreferrer"
                                   onclick="window.PlayerView?.haptic?.(25); window.HomeAnalytics?.track('open_5_signup_click', { source: 'home_flyer_card' });"
                                   style="
                                        flex: 1;
                                        min-width: 118px;
                                        background: linear-gradient(135deg, #FFEA00 0%, #CCFF00 100%);
                                        color: #05112b;
                                        border: none;
                                        border-radius: 10px;
                                        padding: 8px 12px;
                                        font-size: 0.78rem;
                                        font-weight: 950;
                                        text-decoration: none;
                                        display: inline-flex;
                                        align-items: center;
                                        justify-content: center;
                                        gap: 6px;
                                        box-shadow: 0 4px 12px rgba(255, 234, 0, 0.32);
                                        white-space: nowrap;
                                   ">
                                    <i class="fas fa-pen-to-square"></i> Apúntate aquí
                                </a>
                                <button type="button"
                                        onclick="window.PlayerView?.haptic?.(15); window.openOpenTournamentFlyerModal && window.openOpenTournamentFlyerModal();"
                                        style="
                                            background: rgba(255, 255, 255, 0.12);
                                            color: #ffffff;
                                            border: 1px solid rgba(255, 255, 255, 0.28);
                                            border-radius: 10px;
                                            padding: 8px 10px;
                                            font-size: 0.73rem;
                                            font-weight: 800;
                                            cursor: pointer;
                                            white-space: nowrap;
                                        ">
                                    Ver cartel
                                </button>
                            </div>
                        </div>
                    </div>
                                </div><!-- /slide 1 -->

                                <!-- SLIDE 2: COLABORADOR OFICIAL LIT -->
                                <div class="sp-promo-flyer-slide" style="min-width: 100%; width: 100%; flex-shrink: 0; box-sizing: border-box;">
                                    <div id="sp-lit-flyer-card" style="
                                        position: relative;
                                        border-radius: 18px;
                                        overflow: hidden;
                                        background: linear-gradient(135deg, #09101f 0%, #132238 58%, #09101f 100%);
                                        border: 1.5px solid rgba(204, 255, 0, 0.55);
                                        box-shadow: 0 10px 24px rgba(9, 16, 31, 0.22), 0 0 0 1px rgba(204, 255, 0, 0.12) inset;
                                        padding: 12px;
                                        margin-bottom: 0;
                                        height: 100%;
                                        box-sizing: border-box;
                                        display: flex;
                                        align-items: stretch;
                                        gap: 12px;
                                        animation: floatUp 0.38s ease-out forwards;
                                    ">
                        <div aria-hidden="true" style="
                            position: absolute;
                            top: -35px;
                            right: -25px;
                            width: 130px;
                            height: 130px;
                            border-radius: 50%;
                            background: radial-gradient(circle, rgba(204, 255, 0, 0.2) 0%, rgba(204, 255, 0, 0) 70%);
                            pointer-events: none;
                        "></div>

                        <!-- Miniatura clicable del flyer LIT -->
                        <div role="button"
                             tabindex="0"
                             aria-label="Ampliar flyer promocional LIT SomosPadel BCN"
                             onclick="window.PlayerView?.haptic?.(15); window.openLitCollaboratorFlyerModal && window.openLitCollaboratorFlyerModal();"
                             style="
                                position: relative;
                                width: 92px;
                                min-width: 92px;
                                border-radius: 12px;
                                overflow: hidden;
                                border: 1.5px solid rgba(204, 255, 0, 0.65);
                                background: #020817;
                                cursor: pointer;
                                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4);
                                flex-shrink: 0;
                             ">
                            <img src="img/flyer-lit-somospadel.png?v=1"
                                 alt="Flyer LIT 10 € de descuento SomosPadel BCN"
                                 decoding="async"
                                 style="width: 100%; height: 100%; object-fit: cover; display: block;">
                            <span style="
                                position: absolute;
                                left: 0;
                                right: 0;
                                bottom: 0;
                                background: rgba(2, 8, 23, 0.86);
                                color: #CCFF00;
                                font-size: 0.56rem;
                                font-weight: 900;
                                text-align: center;
                                padding: 3px 2px;
                                letter-spacing: 0.3px;
                            ">
                                <i class="fas fa-search-plus"></i> VER FLYER
                            </span>
                        </div>

                        <!-- Información del cupón y acciones -->
                        <div style="position: relative; z-index: 2; flex: 1; min-width: 0; display: flex; flex-direction: column; justify-content: space-between;">
                            <div>
                                <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-bottom: 5px;">
                                    <span style="
                                        background: #CCFF00;
                                        color: #09101f;
                                        font-size: 0.60rem;
                                        font-weight: 950;
                                        padding: 2px 7px;
                                        border-radius: 6px;
                                        letter-spacing: 0.4px;
                                        text-transform: uppercase;
                                    ">
                                        ⚡ COLABORADOR OFICIAL
                                    </span>
                                    <span style="
                                        background: rgba(16, 185, 129, 0.2);
                                        color: #6ee7b7;
                                        border: 1px solid rgba(16, 185, 129, 0.4);
                                        font-size: 0.60rem;
                                        font-weight: 900;
                                        padding: 2px 7px;
                                        border-radius: 6px;
                                    ">
                                        🎟️ -10 € DTO
                                    </span>
                                </div>

                                <h3 style="
                                    margin: 0 0 3px;
                                    font-size: 0.96rem;
                                    font-weight: 950;
                                    color: #ffffff;
                                    line-height: 1.15;
                                    letter-spacing: -0.2px;
                                ">
                                    LIT · 10 € de descuento exclusivo
                                </h3>

                                <div style="
                                    font-size: 0.66rem;
                                    font-weight: 600;
                                    color: #cbd5e1;
                                    line-height: 1.25;
                                    margin-bottom: 5px;
                                ">
                                    Sin compra mínima · Compras únicas · No acumulable
                                </div>

                                <div style="
                                    display: inline-flex;
                                    align-items: center;
                                    gap: 5px;
                                    background: rgba(255, 255, 255, 0.08);
                                    border: 1px dashed rgba(204, 255, 0, 0.45);
                                    border-radius: 7px;
                                    padding: 3px 8px;
                                    font-size: 0.66rem;
                                    color: #e2e8f0;
                                    font-weight: 700;
                                    max-width: 100%;
                                    overflow: hidden;
                                    text-overflow: ellipsis;
                                    white-space: nowrap;
                                ">
                                    <span>Código:</span>
                                    <code style="font-family: monospace; font-weight: 900; color: #CCFF00;">LITXSomosPádelBCN</code>
                                </div>
                            </div>

                            <div style="display: flex; align-items: center; gap: 6px; margin-top: 9px; flex-wrap: wrap;">
                                <button type="button"
                                        onclick="window.PlayerView?.haptic?.(25); window.copyLitCollaboratorCoupon && window.copyLitCollaboratorCoupon(this);"
                                        style="
                                            flex: 1;
                                            min-width: 126px;
                                            background: linear-gradient(135deg, #CCFF00 0%, #a3e600 100%);
                                            color: #09101f;
                                            border: none;
                                            border-radius: 10px;
                                            padding: 8px 12px;
                                            font-size: 0.76rem;
                                            font-weight: 950;
                                            cursor: pointer;
                                            display: inline-flex;
                                            align-items: center;
                                            justify-content: center;
                                            gap: 6px;
                                            box-shadow: 0 4px 12px rgba(204, 255, 0, 0.28);
                                            white-space: nowrap;
                                        ">
                                    <i class="fas fa-copy"></i> Copiar e ir a LIT
                                </button>
                                <button type="button"
                                        aria-label="Compartir cupón LIT por WhatsApp"
                                        onclick="window.PlayerView?.haptic?.(15); window.shareLitCollaboratorWhatsApp && window.shareLitCollaboratorWhatsApp();"
                                        style="
                                            background: rgba(37, 211, 102, 0.18);
                                            color: #4ade80;
                                            border: 1px solid rgba(37, 211, 102, 0.4);
                                            border-radius: 10px;
                                            padding: 8px 10px;
                                            font-size: 0.76rem;
                                            font-weight: 850;
                                            cursor: pointer;
                                            display: inline-flex;
                                            align-items: center;
                                            justify-content: center;
                                            gap: 5px;
                                            white-space: nowrap;
                                        ">
                                    <i class="fab fa-whatsapp"></i>
                                </button>
                            </div>
                        </div>
                    </div>
                                </div><!-- /slide 2 -->

                            </div><!-- /sp-promo-flyers-track -->
                        </div>

                        <!-- Indicadores del carrusel -->
                        <div style="display: flex; align-items: center; justify-content: center; gap: 6px; margin-top: 7px;" role="tablist" aria-label="Selector de flyers destacados">
                            <button type="button" class="sp-promo-flyer-dot" data-slide="0" aria-label="Ver flyer 1: 5º Open Somos Pádel BCN" aria-selected="true"
                                onclick="window.goToPromoFlyerSlide && window.goToPromoFlyerSlide(0);"
                                style="width: 22px; height: 7px; border-radius: 999px; border: none; padding: 0; cursor: pointer; background: #CCFF00; transition: all 0.25s ease;"></button>
                            <button type="button" class="sp-promo-flyer-dot" data-slide="1" aria-label="Ver flyer 2: Descuento LIT" aria-selected="false"
                                onclick="window.goToPromoFlyerSlide && window.goToPromoFlyerSlide(1);"
                                style="width: 7px; height: 7px; border-radius: 999px; border: none; padding: 0; cursor: pointer; background: rgba(148, 163, 184, 0.45); transition: all 0.25s ease;"></button>
                        </div>
                    </div><!-- /sp-promo-flyers-carousel -->

                    <!-- ════════ BLOQUE 2.4: ESCAPARATE PRO CARTA FUT 26 ════════ -->
                    <div id="sp-fut-home-promo-root" style="margin-bottom: 4px; animation: floatUp 0.38s ease-out forwards;">
                        ${futHomePromoHtml}
                    </div>

                    <!-- Contenedor oculto de notificaciones push (gestión modal) -->
                    <div id="push-notification-promo-banner-root" style="display: none !important;"></div>

                    <!-- ════════ BLOQUE 3: HERO BANNER DINÁMICO (ADAPTADO AL ESTADO DEL JUGADOR) ════════ -->
                    <div id="season-campaign-banner-root" style="margin-bottom: 4px; animation: floatUp 0.4s ease-out forwards;">
                        <div style="
                            position: relative;
                            border-radius: 20px;
                            overflow: hidden;
                            box-shadow: 0 6px 20px rgba(0,0,0,0.08);
                            border: 1px solid #e5e7eb;
                            background: #111827;
                            min-height: 184px;
                            display: flex;
                            flex-direction: column;
                            justify-content: flex-end;
                            padding: 18px 20px;
                        ">
                            <!-- Imagen real de las pistas del club -->
                            <img src="img/cem_tennis_hospitalet.png" alt="Pistas SomosPadel" decoding="async" style="
                                position: absolute;
                                inset: 0;
                                width: 100%;
                                height: 100%;
                                object-fit: cover;
                                filter: brightness(0.80);
                            " onerror="this.src='img/americana-pro.png';">

                            <!-- Scrim sutil para máxima legibilidad -->
                            <div style="
                                position: absolute;
                                inset: 0;
                                background: linear-gradient(180deg, rgba(15,23,42,0.12) 0%, rgba(15,23,42,0.65) 55%, rgba(15,23,42,0.92) 100%);
                            "></div>

                            <!-- Contenido del Banner Dinámico -->
                            <div style="position: relative; z-index: 2; color: #ffffff;">
                                <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px; flex-wrap: wrap;">
                                    <span style="
                                        background: #CCFF00;
                                        color: #000000;
                                        font-size: 0.66rem;
                                        font-weight: 900;
                                        padding: 3px 8px;
                                        border-radius: 6px;
                                        letter-spacing: 0.5px;
                                        text-transform: uppercase;
                                    ">
                                        ${userHasTeam ? '✅ EQUIPO ACTIVO · LIGA 2027' : '🏆 LIGA SUMMAPADEL 2027'}
                                    </span>
                                    <span style="
                                        background: rgba(255,255,255,0.2);
                                        color: #ffffff;
                                        font-size: 0.64rem;
                                        font-weight: 700;
                                        padding: 3px 8px;
                                        border-radius: 6px;
                                        backdrop-filter: blur(4px);
                                    ">
                                        ${userHasTeam ? 'TEMPORADA EN CURSO' : 'PLAZAS LIMITADAS'}
                                    </span>
                                </div>
                                <h2 style="
                                    margin: 0 0 4px;
                                    font-size: 1.26rem;
                                    font-weight: 900;
                                    color: #ffffff;
                                    letter-spacing: -0.3px;
                                    line-height: 1.22;
                                ">
                                    ${userHasTeam ? 'Tu equipo te espera en pista' : 'Únete a los Equipos Oficiales'}
                                </h2>
                                <p style="
                                    margin: 0 0 13px;
                                    font-size: 0.78rem;
                                    color: rgba(255,255,255,0.92);
                                    font-weight: 500;
                                    line-height: 1.38;
                                ">
                                    ${userHasTeam ? 'Consulta convocatorias, alineaciones y resultados de tu equipo.' : 'Compite defendiendo nuestros colores en el mejor ambiente de club.'}
                                </p>
                                <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                                    ${userHasTeam ? `
                                        <button type="button"
                                            onclick="window.HomeAnalytics?.track('hero_cta_click', { action: 'my_team' }); window.openMyTeam ? window.openMyTeam() : (window.Router && window.Router.navigate('equipos'));"
                                            style="background: #CCFF00; color: #111827; border: none; border-radius: 10px; padding: 9px 16px; font-size: 0.80rem; font-weight: 900; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; box-shadow: 0 2px 8px rgba(0,0,0,0.2);">
                                            <i class="fas fa-shield-alt"></i> Ver Mi Equipo
                                        </button>
                                    ` : `
                                        <button type="button"
                                            onclick="window.HomeAnalytics?.track('hero_cta_click', { action: 'pre_register' }); window.SeasonCampaignView && window.SeasonCampaignView.openModal('equipos');"
                                            style="background: #CCFF00; color: #111827; border: none; border-radius: 10px; padding: 9px 16px; font-size: 0.80rem; font-weight: 900; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; box-shadow: 0 2px 8px rgba(0,0,0,0.2);">
                                            <i class="fas fa-rocket"></i> Pre-inscribirme
                                        </button>
                                    `}
                                    <button type="button"
                                        onclick="window.HomeAnalytics?.track('hero_cta_click', { action: 'view_flyer' }); window.openSeasonFlyerModal();"
                                        style="
                                            background: rgba(255,255,255,0.18);
                                            color: #ffffff;
                                            border: 1px solid rgba(255,255,255,0.35);
                                            border-radius: 10px;
                                            padding: 9px 14px;
                                            font-size: 0.80rem;
                                            font-weight: 800;
                                            cursor: pointer;
                                            backdrop-filter: blur(6px);
                                        ">
                                        Ver Cartel
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- ════════ BLOQUE 4: SECCIÓN AMERICANAS + CARRUSEL HORIZONTAL ════════ -->
                    <div class="sp-home-section sp-section-card-americanas" style="
                        background: #ffffff;
                        border: 1px solid #dbe4ee;
                        border-top: 3px solid #a3e635;
                        border-radius: 22px;
                        box-shadow: 0 4px 16px rgba(15, 23, 42, 0.05);
                        overflow: hidden;
                    ">
                        <div class="sp-section-header" style="
                            display: flex;
                            align-items: center;
                            justify-content: space-between;
                            padding: 14px 14px 12px;
                            gap: 10px;
                            background: linear-gradient(135deg, #f7fee7 0%, #ffffff 72%);
                            border-bottom: 1px solid #ecfccb;
                        ">
                            <div style="display: flex; align-items: center; gap: 10px; min-width: 0;">
                                <div class="sp-section-icon-box" style="
                                    width: 40px;
                                    height: 40px;
                                    border-radius: 12px;
                                    background: linear-gradient(135deg, #0F172A 0%, #1e293b 100%);
                                    display: flex;
                                    align-items: center;
                                    justify-content: center;
                                    color: #CCFF00;
                                    font-size: 1.05rem;
                                    box-shadow: 0 4px 12px rgba(15, 23, 42, 0.16);
                                    border: 1.5px solid rgba(204, 255, 0, 0.55);
                                    flex-shrink: 0;
                                ">
                                    <i class="fas fa-trophy"></i>
                                </div>
                                <div style="min-width: 0;">
                                    <div style="display: flex; align-items: center; gap: 7px; flex-wrap: wrap;">
                                        <h3 style="
                                            margin: 0;
                                            font-size: 1.18rem;
                                            font-weight: 950;
                                            color: #0F172A;
                                            letter-spacing: -0.4px;
                                            font-family: 'Outfit', -apple-system, sans-serif;
                                            line-height: 1.15;
                                        ">
                                            Americanas
                                        </h3>
                                        <span style="
                                            display: inline-flex;
                                            align-items: center;
                                            gap: 4px;
                                            background: #ecfccb;
                                            color: #365314;
                                            border: 1px solid #bef264;
                                            padding: 2px 7px;
                                            border-radius: 6px;
                                            font-size: 0.58rem;
                                            font-weight: 900;
                                            letter-spacing: 0.5px;
                                            text-transform: uppercase;
                                            font-family: 'Montserrat', sans-serif;
                                        ">
                                            <i class="fas fa-bolt" style="color: #ea580c; font-size: 0.52rem;"></i>
                                            NON-STOP 2H
                                        </span>
                                        <span id="americanas-compat-pill" class="sp-match-count-pill" style="display: none;"></span>
                                    </div>
                                    <div style="font-size: 0.72rem; color: #475569; font-weight: 600; margin-top: 3px; line-height: 1.3;">
                                        Torneos continuos con rotación de pista y puntos
                                    </div>
                                </div>
                            </div>
                            <button type="button" onclick="window.Router && window.Router.navigate('americanas')" class="haptic-feedback" style="
                                display: inline-flex;
                                align-items: center;
                                gap: 6px;
                                padding: 6px 10px 6px 12px;
                                border-radius: 99px;
                                background: #ffffff;
                                border: 1.5px solid #cbd5e1;
                                color: #0F172A;
                                font-size: 0.70rem;
                                font-weight: 850;
                                font-family: 'Montserrat', sans-serif;
                                cursor: pointer;
                                transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
                                box-shadow: 0 2px 6px rgba(15, 23, 42, 0.05);
                                white-space: nowrap;
                                flex-shrink: 0;
                            ">
                                <span>Ver todas</span>
                                <span style="
                                    width: 18px;
                                    height: 18px;
                                    border-radius: 50%;
                                    background: #0F172A;
                                    color: #CCFF00;
                                    display: flex;
                                    align-items: center;
                                    justify-content: center;
                                    font-size: 0.56rem;
                                ">
                                    <i class="fas fa-arrow-right"></i>
                                </span>
                            </button>
                        </div>

                        <!-- Carrusel swipe horizontal de Americanas -->
                        <div style="background: #f8fafc; padding: 12px 12px 4px;">
                            <div id="americanas-horizontal-track" style="
                                display: flex;
                                gap: 12px;
                                overflow-x: auto;
                                scroll-snap-type: x mandatory;
                                padding: 2px 2px 12px;
                                margin: 0;
                                -webkit-overflow-scrolling: touch;
                                scrollbar-width: none;
                            ">
                                ${this.getTrackInitialHtml('americana')}
                            </div>
                        </div>
                    </div>

                    <!-- ════════ BLOQUE 4.5: JOURNAL LIVE (1 LÍNEA ENTRE AMERICANAS Y ENTRENOS) ════════ -->
                    <div id="sp-journal-top-ticker-root" class="sp-journal-inline-strip"></div>

                    <!-- ════════ BLOQUE 5: ENTRENOS ════════ -->
                    <div class="sp-home-section sp-section-card-entrenos" style="
                        background: #ffffff;
                        border: 1px solid #dbe4ee;
                        border-top: 3px solid #0ea5e9;
                        border-radius: 22px;
                        box-shadow: 0 4px 16px rgba(15, 23, 42, 0.05);
                        overflow: hidden;
                    ">
                        <div class="sp-section-header" style="
                            display: flex;
                            align-items: center;
                            justify-content: space-between;
                            padding: 14px 14px 12px;
                            gap: 10px;
                            background: linear-gradient(135deg, #f0f9ff 0%, #ffffff 72%);
                            border-bottom: 1px solid #e0f2fe;
                        ">
                            <div style="display: flex; align-items: center; gap: 10px; min-width: 0;">
                                <div class="sp-section-icon-box" style="
                                    width: 40px;
                                    height: 40px;
                                    border-radius: 12px;
                                    background: linear-gradient(135deg, #0F172A 0%, #1e293b 100%);
                                    display: flex;
                                    align-items: center;
                                    justify-content: center;
                                    color: #00D2FF;
                                    font-size: 1.05rem;
                                    box-shadow: 0 4px 12px rgba(15, 23, 42, 0.16);
                                    border: 1.5px solid rgba(0, 210, 255, 0.55);
                                    flex-shrink: 0;
                                ">
                                    <i class="fas fa-bullseye"></i>
                                </div>
                                <div style="min-width: 0;">
                                    <div style="display: flex; align-items: center; gap: 7px; flex-wrap: wrap;">
                                        <h3 style="
                                            margin: 0;
                                            font-size: 1.18rem;
                                            font-weight: 950;
                                            color: #0F172A;
                                            letter-spacing: -0.4px;
                                            font-family: 'Outfit', -apple-system, sans-serif;
                                            line-height: 1.15;
                                        ">
                                            Entrenos
                                        </h3>
                                        <span style="
                                            display: inline-flex;
                                            align-items: center;
                                            gap: 4px;
                                            background: #e0f2fe;
                                            color: #0369a1;
                                            border: 1px solid #7dd3fc;
                                            padding: 2px 7px;
                                            border-radius: 6px;
                                            font-size: 0.58rem;
                                            font-weight: 900;
                                            letter-spacing: 0.5px;
                                            text-transform: uppercase;
                                            font-family: 'Montserrat', sans-serif;
                                        ">
                                            <i class="fas fa-graduation-cap" style="font-size: 0.52rem;"></i>
                                            ACADEMY PRO
                                        </span>
                                        <span id="entrenos-compat-pill" class="sp-match-count-pill" style="display: none;"></span>
                                    </div>
                                    <div style="font-size: 0.72rem; color: #475569; font-weight: 600; margin-top: 3px; line-height: 1.3;">
                                        Clínics técnicos y sesiones guiadas por coaches
                                    </div>
                                </div>
                            </div>
                            <button type="button" onclick="window.Router && window.Router.navigate('entrenos')" class="haptic-feedback" style="
                                display: inline-flex;
                                align-items: center;
                                gap: 6px;
                                padding: 6px 10px 6px 12px;
                                border-radius: 99px;
                                background: #ffffff;
                                border: 1.5px solid #cbd5e1;
                                color: #0F172A;
                                font-size: 0.70rem;
                                font-weight: 850;
                                font-family: 'Montserrat', sans-serif;
                                cursor: pointer;
                                transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
                                box-shadow: 0 2px 6px rgba(15, 23, 42, 0.05);
                                white-space: nowrap;
                                flex-shrink: 0;
                            ">
                                <span>Ver todos</span>
                                <span style="
                                    width: 18px;
                                    height: 18px;
                                    border-radius: 50%;
                                    background: #0F172A;
                                    color: #00D2FF;
                                    display: flex;
                                    align-items: center;
                                    justify-content: center;
                                    font-size: 0.56rem;
                                ">
                                    <i class="fas fa-arrow-right"></i>
                                </span>
                            </button>
                        </div>

                        <!-- Carrusel swipe horizontal de Entrenos -->
                        <div style="background: #f8fafc; padding: 12px 12px 4px;">
                            <div id="entrenos-horizontal-track" style="
                                display: flex;
                                gap: 12px;
                                overflow-x: auto;
                                scroll-snap-type: x mandatory;
                                padding: 2px 2px 12px;
                                margin: 0;
                                -webkit-overflow-scrolling: touch;
                                scrollbar-width: none;
                            ">
                                ${this.getTrackInitialHtml('entreno')}
                            </div>
                        </div>
                    </div>

                    <!-- 📰 SOMOSPÁDEL JOURNAL 2.0 — PADEL PULSE MAGAZINE (POSICIÓN PROTAGONISTA) -->
                    <div id="blog-news-widget-root" style="margin-bottom: 0; animation: floatUp 0.55s ease-out forwards;"></div>

                    <!-- ⑤ ACTIVIDAD RECIENTE -->
                    <div id="activity-feed-root" style="
                        background: #ffffff;
                        border: 1px solid #dbe4ee;
                        border-top: 3px solid #10b981;
                        border-radius: 22px;
                        margin-bottom: 0;
                        overflow: hidden;
                        box-shadow: 0 4px 16px rgba(15, 23, 42, 0.05);
                        animation: floatUp 0.6s ease-out forwards;
                    ">
                        <div style="
                            font-weight: 900;
                            font-size: 0.92rem;
                            color: #0f172a;
                            letter-spacing: -0.2px;
                            display: flex;
                            align-items: center;
                            gap: 9px;
                            padding: 13px 16px;
                            background: linear-gradient(135deg, #ecfdf5 0%, #ffffff 72%);
                            border-bottom: 1px solid #d1fae5;
                        ">
                            <span style="
                                width: 28px;
                                height: 28px;
                                border-radius: 9px;
                                background: #0f172a;
                                color: #34d399;
                                display: inline-flex;
                                align-items: center;
                                justify-content: center;
                                font-size: 0.78rem;
                            ">
                                <i class="fas fa-rss"></i>
                            </span>
                            <span>Actividad de Jugadores</span>
                        </div>
                        <div id="activity-feed-content" style="display: flex; flex-direction: column; gap: 10px; padding: 14px 16px;"></div>
                    </div>

                    <!-- STORIES TRASLADADO AL HEADER -->
                    <div id="story-feed-root" style="display: none !important;"></div>

                    <!-- 🛍️ PRO SHOP & PARTNERS OFICIALES -->
                    <div id="proshop-partners-widget-root" style="margin-bottom: 0; animation: floatUp 0.65s ease-out forwards;"></div>

                    <!-- ⑨ POWER LEVEL -->
                    <div id="power-level-root" style="margin-bottom: 0; animation: floatUp 0.7s ease-out forwards;"></div>

                    </div><!-- /sp-home-feed-body -->
                </div>

            <style>
                @keyframes slowTicker { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }
                .ticker-container { width: 100%; overflow: hidden; position: relative; }
                .ticker-content { display: flex; gap: 12px; animation: slowTicker 25s linear infinite; width: max-content; padding: 10px 0; }
                .ticker-content:hover { animation-play-state: paused; }
                .dashboard-v2-container ::-webkit-scrollbar { display: none; }
                .sp-action-pod:active { transform: scale(0.92); }
            </style>
        `;

            // Control de Visibilidad de la Campaña de Temporada (Activación desde Admin)
            try {
                const bannerEl = document.getElementById('season-campaign-banner-root');
                if (bannerEl) {
                    const isSyncActive = window.SeasonCampaignService ? window.SeasonCampaignService.isCampaignActiveSync() : false;
                    bannerEl.style.display = isSyncActive ? 'block' : 'none';

                    if (window.SeasonCampaignService && typeof window.SeasonCampaignService.isCampaignActive === 'function') {
                        window.SeasonCampaignService.isCampaignActive().then(isActive => {
                            if (bannerEl) bannerEl.style.display = isActive ? 'block' : 'none';
                        }).catch(() => {});
                    }
                }
            } catch (e) {
                console.warn('[DashboardView] Error checking campaign visibility:', e);
            }

            // 4. ASYNC LOADING OF DATA-DEPENDENT COMPONENTS
            try {
                // INSTANT PAINT (0ms): Pintar ActionGrid inmediatamente con el contexto inicial rápido/persistido
                const fastContext = this.getFastInitialContext(user);
                const actionGridRoot = document.getElementById('action-grid-root');
                if (actionGridRoot && window.ActionGrid) {
                    actionGridRoot.innerHTML = window.ActionGrid.render(fastContext);
                }

                // INSTANT PAINT (0ms): Next Best Action IA en modo WOW hacia la ticketera superior
                try {
                    const cachedRaw = localStorage.getItem('sp_cached_active_events_v2');
                    const cachedEvents = cachedRaw ? JSON.parse(cachedRaw) : [];
                    this.renderNextBestAction(Array.isArray(cachedEvents) ? cachedEvents : []);
                } catch (_) {
                    this.renderNextBestAction([]);
                }

                // LAZY BELOW-THE-FOLD: Diferir Blog y Actividad hasta que el usuario se acerque (mejora LCP/TTI en 4G)
                const mountBelowFold = (el, mountFn) => {
                    if (!el) return;
                    if (typeof IntersectionObserver === 'function') {
                        const io = new IntersectionObserver((entries, obs) => {
                            if (entries.some(e => e.isIntersecting)) {
                                obs.disconnect();
                                mountFn();
                            }
                        }, { rootMargin: '260px 0px' });
                        io.observe(el);
                    } else {
                        mountFn();
                    }
                };

                // INSTANT PAINT (0ms): Journal Live Ticker arriba + Magazine 2.0 montado de inmediato
                if (window.JournalExperience && typeof window.JournalExperience.mountTopTicker === 'function') {
                    window.JournalExperience.mountTopTicker();
                }

                const blogRoot = document.getElementById('blog-news-widget-root');
                if (blogRoot && !blogRoot.dataset.lazyLoaded) {
                    blogRoot.dataset.lazyLoaded = '1';
                    blogRoot.innerHTML = this.renderBlogWidget();
                }

                const activityContainer = document.getElementById('activity-feed-content');
                mountBelowFold(activityContainer, () => {
                    if (activityContainer && !activityContainer.dataset.lazyLoaded) {
                        activityContainer.dataset.lazyLoaded = '1';
                        this.renderActivityFeed().then(html => {
                            if (activityContainer.innerHTML !== html) {
                                activityContainer.innerHTML = html;
                            }
                        }).catch(e => {
                            console.error("Activity Feed lazy render error:", e);
                        });
                    }
                });

                // Telemetría ligera de visita a la Home
                if (window.HomeAnalytics) {
                    window.HomeAnalytics.track('home_view', { hasTeam: userHasTeam });
                }

                // INSTANT PAINT (0ms): Promo Organizadores
                const promoRoot = document.getElementById('dashboard-organizers-promo-root');
                if (promoRoot) {
                    promoRoot.innerHTML = this.renderClubOrganizersPromo();
                }

                // INSTANT PAINT (0ms): Escaparate Pro Shop & Partners Oficiales
                try {
                    if (window.ProShopPartnersWidget) {
                        window.ProShopPartnersWidget.render('proshop-partners-widget-root');
                    }
                    if (window.initPromoFlyersCarousel) {
                        window.initPromoFlyersCarousel();
                    }
                    if (window.PadelFutCard && typeof window.PadelFutCard.hydratePromoWidgets === 'function') {
                        window.PadelFutCard.hydratePromoWidgets(user);
                    }
                } catch (e) {
                    console.error("Error rendering ProShopPartnersWidget:", e);
                }

                // INSTANT PAINT (0ms): Sincronizar badges de notificaciones y mensajes en la fila de saludo
                try {
                    const drawerBadge = document.getElementById('drawer-notif-badge');
                    const greetingNotifBadge = document.getElementById('notif-badge');
                    if (drawerBadge && greetingNotifBadge && drawerBadge.style.display !== 'none' && drawerBadge.textContent.trim() && drawerBadge.textContent.trim() !== '0') {
                        greetingNotifBadge.textContent = drawerBadge.textContent;
                        greetingNotifBadge.style.display = 'inline-block';
                    }
                    if (window.NotificationUi && typeof window.NotificationUi.updateBadge === 'function') {
                        window.NotificationUi.updateBadge();
                    }
                } catch (_) {}

                // INSTANT PAINT (0ms): Hidratar tracks de Americanas y Entrenos con eventos reales de Firestore
                this.hydrateRealEventsTracks();

                // Build context (Might take time)
                const context = await this.buildContext(user);

                // phase 3: load dynamic contents
                this.loadLiveWidgetContent(context);

                // 2026 UPDATE: Init Header Ticker Sync
                this.initHeaderTickerSync();

                window.scrollTo(0, 0);

                // Deep-linking para noticias del día y artículos del Journal (?article=ID, ?articleId=ID, ?journal=ID, ?post=ID)
                const urlParams = new URLSearchParams(window.location.search);
                const sharePostId = urlParams.get('article') || this.getArticleIdFromUrl() || window._pendingArticleModalId;
                if (sharePostId) {
                    window._pendingArticleModalId = null;
                    setTimeout(() => {
                        this.openArticleModal(sharePostId);
                    }, 650); // Tiempo óptimo para inyección en el DOM y carga de Firestore
                }

                // PRO CONTENT (AGENDA) REMOVED PER USER REQUEST

            } catch (err) {
                console.error("Dashboard Render Error:", err);
            }

            // 4. INIT HEADER TICKER SYNC
            try {
                this.initHeaderTickerSync();
            } catch (e) {
                console.error("Error running initHeaderTickerSync:", e);
            }

            // 5. FORCE LOAD NETWORK PULSE & STORIES
            try {
                if (window.StoryFeedWidget) {
                    window.StoryFeedWidget.render('story-feed-root');
                }
            } catch (e) {
                console.error("Error rendering StoryFeedWidget:", e);
            }

        } catch (renderError) {
            console.error("❌ [DashboardView] Fatal render error:", renderError);
        } finally {
            this._isRendering = false;
            this._lastRenderTime = Date.now();
        }
    }

        initHeaderTickerSync() {
            // REDUNDANT: Handled by core/SmartTicker.js
            console.log("📺 [DashboardView] Ticker management delegated to SmartTicker.js for premium TV experience.");
        }

        toggleWeatherDetails(safeCityId) {
            const details = document.getElementById(`weather-details-${safeCityId}`);
            const insight = document.getElementById(`weather-insight-${safeCityId}`);
            const btn = document.getElementById(`weather-btn-${safeCityId}`);
            
            if (details && btn) {
                if (details.style.display === 'none') {
                    details.style.display = 'flex';
                    if (insight) insight.style.display = 'block';
                    btn.innerHTML = `Ver menos <i class="fas fa-chevron-up" id="weather-icon-${safeCityId}"></i>`;
                } else {
                    details.style.display = 'none';
                    if (insight) insight.style.display = 'none';
                    btn.innerHTML = `Ver más <i class="fas fa-chevron-down" id="weather-icon-${safeCityId}"></i>`;
                }
            }
        }

        toggleActivityFeed() {
            const container = document.getElementById('activity-extended-container');
            const btn = document.getElementById('activity-toggle-btn');
            
            if (container && btn) {
                if (container.style.display === 'none') {
                    container.style.display = 'flex';
                    btn.innerHTML = `Ver menos <i class="fas fa-chevron-up" id="activity-toggle-icon"></i>`;
                } else {
                    container.style.display = 'none';
                    btn.innerHTML = `Ver más <i class="fas fa-chevron-down" id="activity-toggle-icon"></i>`;
                }
            }
        }

        showShareMenu(postId, title, explicitImgUrl) {
            const shareUrl = `${window.location.origin}${window.location.pathname}?post=${postId}`;
            const shareText = `¡Mira esta noticia en SomosPadel BCN! 🎾\n\n"${title}"\n\n`;
            
            // Si ya existe un menú de compartir previo, lo eliminamos
            const existingShare = document.getElementById('blog-share-menu-modal');
            if (existingShare) existingShare.remove();
            
            const shareModal = document.createElement('div');
            shareModal.id = 'blog-share-menu-modal';
            shareModal.style = `
                position: fixed; inset: 0; z-index: 999999999 !important;
                background: rgba(0,0,0,0.85); backdrop-filter: blur(12px);
                -webkit-backdrop-filter: blur(12px);
                display: flex; align-items: center; justify-content: center;
                padding: 20px; font-family: 'Outfit', sans-serif;
                animation: fadeIn 0.25s ease-out;
            `;
            
            shareModal.innerHTML = `
                <div style="background: #090f1e; border: 1px solid rgba(255,255,255,0.12); border-radius: 28px; width: 100%; max-width: 360px; padding: 24px; box-shadow: 0 30px 70px rgba(0,0,0,0.85); position: relative; text-align: center; animation: slideUp 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);">
                    
                    <!-- Botón de Cerrar del Menú de Compartir -->
                    <button id="share-modal-close-btn" 
                            style="position: absolute; top: 16px; right: 16px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1); color: white; border-radius: 50%; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.2s;"
                            onmouseover="this.style.background='rgba(255,255,255,0.15)'"
                            onmouseout="this.style.background='rgba(255,255,255,0.06)'">
                        <i class="fas fa-times" style="font-size: 0.8rem;"></i>
                    </button>
                    
                    <div style="margin-bottom: 22px;">
                        <span style="font-size: 2.5rem; filter: drop-shadow(0 4px 10px rgba(0,0,0,0.3));">📢</span>
                        <h4 style="color: white; font-weight: 950; font-size: 1.25rem; margin: 12px 0 6px 0; letter-spacing: -0.4px;">Compartir Noticia</h4>
                        <p style="color: rgba(255,255,255,0.5); font-size: 0.78rem; line-height: 1.4; margin: 0; padding: 0 10px;">Selecciona el canal para compartir la noticia junto con su fotografía oficial.</p>
                    </div>
                    
                    <!-- Lista de Opciones Premium -->
                    <div style="display: flex; flex-direction: column; gap: 12px;">
                        
                        <!-- WhatsApp Option con Foto -->
                        <button id="share-btn-whatsapp"
                                style="background: rgba(37, 211, 102, 0.12); border: 1.5px solid rgba(37, 211, 102, 0.35); color: #25D366; font-weight: 850; font-size: 0.88rem; padding: 13px 16px; border-radius: 16px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 10px; transition: all 0.25s cubic-bezier(0.175, 0.885, 0.32, 1.275); box-shadow: 0 4px 15px rgba(37, 211, 102, 0.15);"
                                onmouseover="this.style.background='rgba(37, 211, 102, 0.25)';this.style.borderColor='#25D366';this.style.transform='scale(1.03) translateY(-1px)';"
                                onmouseout="this.style.background='rgba(37, 211, 102, 0.12)';this.style.borderColor='rgba(37, 211, 102, 0.35)';this.style.transform='scale(1) translateY(0)';">
                            <i class="fab fa-whatsapp" style="font-size: 1.25rem;"></i>
                            <span>Compartir con Foto por WhatsApp</span>
                        </button>
                        
                        <!-- Instagram Option -->
                        <button id="share-btn-instagram"
                                style="background: rgba(225, 48, 108, 0.1); border: 1px solid rgba(225, 48, 108, 0.25); color: #E1306C; font-weight: 800; font-size: 0.85rem; padding: 12px 16px; border-radius: 16px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 10px; transition: all 0.25s cubic-bezier(0.175, 0.885, 0.32, 1.275);"
                                onmouseover="this.style.background='rgba(225, 48, 108, 0.2)';this.style.borderColor='#E1306C';this.style.transform='scale(1.03) translateY(-1px)';"
                                onmouseout="this.style.background='rgba(225, 48, 108, 0.1)';this.style.borderColor='rgba(225, 48, 108, 0.25)';this.style.transform='scale(1) translateY(0)';">
                            <i class="fab fa-instagram" style="font-size: 1.2rem;"></i>
                            <span>Compartir en Instagram</span>
                        </button>
                        
                        <!-- Copiar Enlace Option -->
                        <button id="share-btn-copy"
                                style="background: rgba(59, 130, 246, 0.1); border: 1px solid rgba(59, 130, 246, 0.25); color: #3b82f6; font-weight: 800; font-size: 0.85rem; padding: 12px 16px; border-radius: 16px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 10px; transition: all 0.25s cubic-bezier(0.175, 0.885, 0.32, 1.275);"
                                onmouseover="this.style.background='rgba(59, 130, 246, 0.2)';this.style.borderColor='#3b82f6';this.style.transform='scale(1.03) translateY(-1px)';"
                                onmouseout="this.style.background='rgba(59, 130, 246, 0.1)';this.style.borderColor='rgba(59, 130, 246, 0.25)';this.style.transform='scale(1) translateY(0)';">
                            <i class="fas fa-link" style="font-size: 1rem;"></i>
                            <span>Copiar Enlace de Noticia</span>
                        </button>

                        <!-- Compartir Nativo -->
                        <button id="native-share-btn"
                                style="background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.12); color: white; font-weight: 800; font-size: 0.85rem; padding: 12px 16px; border-radius: 16px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 10px; transition: all 0.25s cubic-bezier(0.175, 0.885, 0.32, 1.275);"
                                onmouseover="this.style.background='rgba(255, 255, 255, 0.08)';this.style.transform='scale(1.03) translateY(-1px)';"
                                onmouseout="this.style.background='rgba(255, 255, 255, 0.04)';this.style.transform='scale(1) translateY(0)';">
                            <i class="fas fa-share-alt" style="font-size: 1rem;"></i>
                            <span>Otras aplicaciones</span>
                        </button>
                    </div>
                </div>
            `;
            
            document.body.appendChild(shareModal);
            
            // Asignamos manejadores de eventos directos sin dependencias globales
            const closeBtn = shareModal.querySelector('#share-modal-close-btn');
            if (closeBtn) {
                closeBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    shareModal.remove();
                });
            }

            const waBtn = shareModal.querySelector('#share-btn-whatsapp');
            if (waBtn) {
                waBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    shareModal.remove();
                    this.shareToWhatsApp(postId, title, e, explicitImgUrl);
                });
            }

            const igBtn = shareModal.querySelector('#share-btn-instagram');
            if (igBtn) {
                igBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.actionShare('instagram', shareUrl, '');
                });
            }

            const copyBtn = shareModal.querySelector('#share-btn-copy');
            if (copyBtn) {
                copyBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.actionShare('copy', shareUrl, '');
                });
            }

            const nativeBtn = shareModal.querySelector('#native-share-btn');
            if (nativeBtn) {
                nativeBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    shareModal.remove();
                    this.shareToWhatsApp(postId, title, e, explicitImgUrl);
                });
            }
            
            // Cerrar menú de compartir si se hace clic fuera de la tarjeta
            shareModal.onclick = (e) => {
                if (e.target === shareModal) shareModal.remove();
            };
        }

        async actionShare(type, url, textDecoded) {
            const text = decodeURIComponent(textDecoded);
            
            // Eliminar modal de compartir al ejecutar acción
            const menu = document.getElementById('blog-share-menu-modal');
            if (menu) menu.remove();
            
            if (type === 'whatsapp') {
                const waUrl = `https://wa.me/?text=${encodeURIComponent(text + url)}`;
                window.open(waUrl, '_blank');
            } else if (type === 'instagram') {
                try {
                    await navigator.clipboard.writeText(url);
                    if (window.PremiumModal) {
                        window.PremiumModal.alert({
                            title: '📸 ENLACE COPIADO',
                            message: '<b>Hemos copiado el enlace al portapapeles.</b><br><br>Ahora abriremos Instagram para que puedas crear una Story o enviárselo por mensaje directo a tus amigos y compañeros de SomosPadel. 🎾',
                            type: 'success'
                        });
                    } else {
                        alert('¡Enlace copiado! Abre Instagram para pegarlo en tus Stories.');
                    }
                    setTimeout(() => {
                        window.open('https://www.instagram.com', '_blank');
                    }, 600);
                } catch (e) {
                    console.warn("Fallo al copiar para Instagram share:", e);
                }
            } else if (type === 'copy') {
                try {
                    await navigator.clipboard.writeText(url);
                    if (window.PremiumModal) {
                        window.PremiumModal.alert({
                            title: '📋 COPIADO AL PORTAPAPELES',
                            message: 'El enlace directo a la noticia ha sido guardado con éxito. ¡Listo para pegar en cualquier chat! 🎾',
                            type: 'success'
                        });
                    } else {
                        alert('¡Enlace copiado al portapapeles!');
                    }
                } catch (e) {
                    console.warn("Fallo al copiar enlace:", e);
                }
            } else if (type === 'native') {
                try {
                    await navigator.share({
                        title: 'SomosPadel BCN',
                        text: text,
                        url: url
                    });
                } catch (e) {
                    console.warn('Native share cancelled:', e);
                }
            }
        }

        // ─── SOMOS PÁDEL JOURNAL: MÉTODOS SOCIALES & FAVORITOS ───
        shareBlogPost(postId, title, explicitImgUrl) {
            this.showShareMenu(postId, title, explicitImgUrl);
        }

        async shareToWhatsApp(postId, title, event, explicitImgUrl) {
            if (event) {
                event.stopPropagation();
                event.preventDefault();
            }

            // Indicador visual en el botón si existe
            const clickedBtn = event ? (event.currentTarget || (event.target && event.target.closest ? event.target.closest('button') : null)) : null;
            const originalBtnHtml = clickedBtn ? clickedBtn.innerHTML : null;
            if (clickedBtn) {
                clickedBtn.innerHTML = '<i class="fas fa-spinner fa-spin" style="font-size: 0.85rem; color: #25D366;"></i>';
                clickedBtn.disabled = true;
            }

            try {
                const cleanTitle = (title || 'Noticia de Pádel').replace(/["']/g, '');
                const shareUrl = `${window.location.origin}${window.location.pathname}?post=${postId}`;

                // 1. Resolver ruta relativa de la imagen de la noticia
                let imgPath = explicitImgUrl || 
                              (this.currentImagesMap && this.currentImagesMap[postId]) ||
                              (this.cachedBlogPosts && this.cachedBlogPosts.find(p => p.id === postId)?.imageUrl);
                
                if (!imgPath && window.NewsCatalog) {
                    const cleanPostId = (postId || '').replace(/^news_\d{4}-\d{2}-\d{2}_/, '');
                    const found = window.NewsCatalog.articles.find(a => a.id === postId || a.id === cleanPostId);
                    if (found && found.imageUrl) imgPath = found.imageUrl;
                }

                if (!imgPath || typeof imgPath !== 'string' || imgPath.includes('unsplash')) {
                    imgPath = 'img/blog_padel_twister_team.jpg';
                }

                // URL absoluta de la imagen para que sea accesible públicamente y por scrapers
                const absoluteImgUrl = new URL(imgPath, window.location.href).href;

                // Actualizar meta tags og para bots en caso de SPA
                try {
                    let ogImg = document.querySelector('meta[property="og:image"]');
                    if (ogImg) ogImg.setAttribute('content', absoluteImgUrl);
                    let ogTitle = document.querySelector('meta[property="og:title"]');
                    if (ogTitle) ogTitle.setAttribute('content', `${cleanTitle} | SomosPadel BCN`);
                } catch (_) {}

                // 2. Intentar obtener el archivo de imagen (Blob -> File) para compartir nativo
                let imageFile = null;
                try {
                    const resp = await fetch(imgPath);
                    if (resp.ok) {
                        const blob = await resp.blob();
                        const isPng = imgPath.toLowerCase().endsWith('.png');
                        const ext = isPng ? 'png' : 'jpg';
                        const mime = blob.type || (isPng ? 'image/png' : 'image/jpeg');
                        const filename = `SomosPadel_${(postId || 'noticia').slice(0, 20)}.${ext}`;
                        imageFile = new File([blob], filename, { type: mime });
                    }
                } catch (fetchErr) {
                    console.warn("No se pudo descargar la imagen local como archivo:", fetchErr);
                }

                const shareText = `🎾 *SOMOS PÁDEL BCN - REVISTA OFICIAL*\n\n` +
                                  `👉 *"${cleanTitle}"*\n\n` +
                                  `📲 *Lee la crónica interactiva en la App:*\n${shareUrl}`;

                // 3. ESTRATEGIA A: Web Share API con archivo adjunto (Móviles iOS / Android con WhatsApp)
                // Permite a WhatsApp adjuntar la foto real a pantalla completa en el chat con el pie de texto
                if (imageFile && navigator.canShare && navigator.canShare({ files: [imageFile] })) {
                    try {
                        await navigator.share({
                            title: `${cleanTitle} | SomosPadel BCN`,
                            text: shareText,
                            files: [imageFile]
                        });
                        this.showJournalToast('¡Noticia con imagen lista para enviar a WhatsApp!', 'fab fa-whatsapp');
                        return;
                    } catch (shareErr) {
                        if (shareErr.name === 'AbortError') {
                            // Usuario cerró el menú nativo de compartir
                            return;
                        }
                        console.warn("Fallo Web Share API con archivo, probando alternativa wa.me:", shareErr);
                    }
                }

                // 4. ESTRATEGIA B: Fallback para WhatsApp Web / Desktop / Navegadores sin Web Share Files
                // Intentamos copiar la imagen al portapapeles para que al abrir WhatsApp solo tenga que pulsar Ctrl+V
                let copiedToClipboard = false;
                if (imageFile && navigator.clipboard && window.ClipboardItem) {
                    try {
                        await navigator.clipboard.write([
                            new ClipboardItem({ [imageFile.type]: imageFile })
                        ]);
                        copiedToClipboard = true;
                    } catch (_) {}
                }

                // Formatear texto con enlace interactivo y enlace a la foto HD
                const fullWaText = `${shareText}\n\n📸 *Fotografía de la noticia:*\n${absoluteImgUrl}`;
                const waUrl = `https://wa.me/?text=${encodeURIComponent(fullWaText)}`;

                if (copiedToClipboard) {
                    this.showJournalToast('📸 ¡Foto copiada! Pégala en tu chat con Ctrl+V', 'fas fa-camera');
                } else {
                    this.showJournalToast('Abriendo WhatsApp con noticia e imagen...', 'fab fa-whatsapp');
                }

                window.open(waUrl, '_blank');

            } catch (err) {
                console.error("Error al compartir en WhatsApp:", err);
                const fallbackUrl = `https://wa.me/?text=${encodeURIComponent('🎾 SOMOS PÁDEL BCN - ' + (title || 'Noticia') + ': ' + window.location.href)}`;
                window.open(fallbackUrl, '_blank');
            } finally {
                if (clickedBtn && originalBtnHtml) {
                    clickedBtn.innerHTML = originalBtnHtml;
                    clickedBtn.disabled = false;
                }
            }
        }

        getSavedBlogPosts() {
            try {
                const raw = localStorage.getItem('somospadel_saved_posts');
                return raw ? JSON.parse(raw) : [];
            } catch (e) {
                return [];
            }
        }

        isPostSaved(postId) {
            const saved = this.getSavedBlogPosts();
            return saved.includes(postId);
        }

        toggleSaveBlogPost(postId, event) {
            if (event) {
                event.stopPropagation();
                event.preventDefault();
            }
            try {
                let saved = this.getSavedBlogPosts();
                const wasSaved = saved.includes(postId);
                if (wasSaved) {
                    saved = saved.filter(id => id !== postId);
                    this.showJournalToast('Noticia eliminada de guardados', 'fas fa-bookmark');
                } else {
                    saved.push(postId);
                    this.showJournalToast('¡Guardado en tus tácticas favoritas!', 'fas fa-star');
                }
                localStorage.setItem('somospadel_saved_posts', JSON.stringify(saved));

                // Actualizar iconos reactivos en la vista
                document.querySelectorAll(`.journal-bookmark-btn[data-post-id="${postId}"]`).forEach(btn => {
                    const icon = btn.querySelector('i');
                    if (icon) {
                        if (!wasSaved) {
                            icon.className = 'fas fa-bookmark';
                            btn.style.color = '#CCFF00';
                            btn.style.borderColor = '#CCFF00';
                        } else {
                            icon.className = 'far fa-bookmark';
                            btn.style.color = '#ffffff';
                            btn.style.borderColor = 'rgba(255,255,255,0.25)';
                        }
                    }
                });

                // Si estamos en la pestaña FAVORITOS, refrescar lista
                const filterContainer = document.querySelector('.blog-categories-filter');
                const favBtn = filterContainer ? filterContainer.querySelector('.blog-filter-btn.active') : null;
                if (favBtn && favBtn.textContent.includes('GUARDADOS')) {
                    this.renderBlogPostsHTML(this.cachedBlogPosts || [], 'FAVORITOS');
                }
            } catch (err) {
                console.error("Error al gestionar favoritos:", err);
            }
        }

        showJournalToast(message, iconClass = 'fas fa-check-circle') {
            const existingToast = document.getElementById('journal-floating-toast');
            if (existingToast) existingToast.remove();

            const toast = document.createElement('div');
            toast.id = 'journal-floating-toast';
            toast.style = `
                position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%) translateY(20px);
                background: #090f1e; border: 1.5px solid #CCFF00; color: #ffffff;
                padding: 10px 20px; border-radius: 30px; font-family: 'Outfit', sans-serif;
                font-size: 0.75rem; font-weight: 850; display: flex; align-items: center; gap: 8px;
                box-shadow: 0 10px 25px rgba(0,0,0,0.6), 0 0 15px rgba(204,255,0,0.3);
                z-index: 999999999; opacity: 0; transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
                pointer-events: none;
            `;
            toast.innerHTML = `<i class="${iconClass}" style="color: #CCFF00; font-size: 0.9rem;"></i> <span>${message}</span>`;
            document.body.appendChild(toast);

            requestAnimationFrame(() => {
                toast.style.opacity = '1';
                toast.style.transform = 'translateX(-50%) translateY(0)';
            });

            setTimeout(() => {
                toast.style.opacity = '0';
                toast.style.transform = 'translateX(-50%) translateY(15px)';
                setTimeout(() => toast.remove(), 300);
            }, 2400);
        }

        renderClubOrganizersPromo() {
            return `
                <div class="dashboard-organizer-card" style="
                    background: #ffffff;
                    border: 1.5px solid #cbd5e1;
                    border-left: 6px solid #CCFF00;
                    border-top: 2.5px solid #00C4FF;
                    border-radius: 18px;
                    padding: 13px 16px;
                    position: relative;
                    overflow: hidden;
                    box-shadow: 0 4px 18px rgba(15, 23, 42, 0.06), 0 0 14px rgba(204, 255, 0, 0.18);
                    font-family: 'Outfit', sans-serif;
                ">
                    <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;">
                        <!-- Left: Info & Title -->
                        <div style="flex: 1; min-width: 200px;">
                            <div style="display: flex; align-items: center; gap: 6px; margin-bottom: 2px;">
                                <span style="background: #e0f2fe; color: #0369a1; border: 1px solid #7dd3fc; font-size: 0.60rem; font-weight: 950; padding: 2px 7px; border-radius: 6px; text-transform: uppercase; letter-spacing: 0.6px;">
                                    👑 CLUBES & ORGANIZADORES
                                </span>
                                <span style="font-size: 0.62rem; color: #64748b; font-weight: 700;">• +1.500 Jugadores</span>
                            </div>
                            <div style="font-size: 0.94rem; font-weight: 950; color: #0f172a; letter-spacing: -0.2px; line-height: 1.25;">
                                ¿Organizas Americanas en Barcelona?
                            </div>
                            <div style="font-size: 0.72rem; color: #475569; font-weight: 600; margin-top: 1px;">
                                Publica torneos con Torre de Control y marcador en vivo.
                            </div>
                        </div>

                        <!-- Right: Compact Action Buttons -->
                        <div style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;">
                            <button onclick="window.renderClubBenefitsModal ? window.renderClubBenefitsModal() : (window.EventsController && window.EventsController.renderClubBenefitsModal())"
                                    style="
                                        background: #f1f5f9;
                                        border: 1px solid #cbd5e1;
                                        color: #0f172a;
                                        padding: 8px 12px;
                                        border-radius: 12px;
                                        font-weight: 900;
                                        font-size: 0.74rem;
                                        cursor: pointer;
                                        display: inline-flex;
                                        align-items: center;
                                        gap: 5px;
                                        letter-spacing: 0.2px;
                                        transition: all 0.2s ease;
                                        font-family: 'Outfit', sans-serif;
                                    "
                                    onmouseover="this.style.background='#e2e8f0'; this.style.borderColor='#94a3b8';"
                                    onmouseout="this.style.background='#f1f5f9'; this.style.borderColor='#cbd5e1';">
                                <i class="fas fa-info-circle" style="font-size: 0.8rem; color: #0284c7;"></i>
                                <span>Ventajas</span>
                            </button>
                            <a href="https://wa.me/34649219350?text=¡Hola%20Alex!%20Soy%20organizador/club%20de%20pádel%20y%20me%20gustaría%20publicar%20mis%20americanas%20en%20SomosPadel%20BCN." 
                               target="_blank" 
                               rel="noopener noreferrer" 
                               style="
                                   background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%);
                                   color: #ffffff;
                                   padding: 8px 14px;
                                   border-radius: 12px;
                                   font-weight: 1000;
                                   font-size: 0.76rem;
                                   text-decoration: none;
                                   display: inline-flex;
                                   align-items: center;
                                   gap: 6px;
                                   box-shadow: 0 3px 12px rgba(34, 197, 94, 0.35);
                                   letter-spacing: 0.2px;
                                   transition: all 0.2s ease;
                               "
                               onmouseover="this.style.transform='scale(1.04)';"
                               onmouseout="this.style.transform='scale(1)';">
                                <i class="fab fa-whatsapp" style="font-size: 0.95rem;"></i>
                                <span>Publicar</span>
                            </a>
                        </div>
                    </div>
                </div>
            `;
        }

        _getWeeklyCoachVeraPill() {
            const lessons = [
                {
                    id: 'coach_vera_tip_0',
                    title: '🎾 Píldora Táctica Semanal: Cómo ganar el Punto de Oro sin regalar la red',
                    snippet: '3 reglas de oro al saque y al resto para dominar el Punto de Oro en tus Americanas.',
                    content: 'En nuestras Americanas un Punto de Oro cambia toda la clasificación. La mayoría de parejas lo pierde por precipitarse, no por falta de nivel.\n\n🔑 3 reglas de Coach Vera para dominarlo esta semana:\n1. Al resto, prioriza el globo profundo al revés rival o bola baja al centro: nunca regales una volea cómoda.\n2. Si sacas, sube con el primer golpe controlado al medio para cerrar ángulos.\n3. Habla con tu pareja ANTES del punto: decidid quién cubre el medio y quién cruza.\n\n💡 Pruébalo en pista en tu próxima Americana SomosPadel. ¡Nos vemos en el 20x10!'
                },
                {
                    id: 'coach_vera_tip_1',
                    title: '🎾 Píldora Táctica Semanal: Bandeja vs Víbora — Cuándo usar cada golpe',
                    snippet: 'Aprende a elegir entre control y ataque para no perder la red y sumar más puntos ELO.',
                    content: 'Subir a la red es solo la mitad del trabajo; mantenerla es lo que te hace subir en el Ranking ELO.\n\n⚡ Cuándo elegir cada una:\n• Bandeja (control): úsala cuando te tiren un globo profundo y estés algo forzado. Busca profundidad y poco rebote para no perder la red.\n• Víbora (ataque): resérvala para globos cortos donde llegas perfilado y cómodo. Busca la reja o el cristal lateral con efecto.\n\n🎯 Regla de oro en SomosPadel: si dudas, bandeja segura y a seguir mandando en la red.'
                },
                {
                    id: 'coach_vera_tip_2',
                    title: '🎾 Píldora Táctica Semanal: Los 3 errores que te cuestan puntos en el cristal',
                    snippet: 'Corrige tu giro de hombros y el tiempo de impacto en defensa para darle la vuelta al partido.',
                    content: 'Defender bien el cristal es la diferencia entre sufrir un partido y darle la vuelta en 5 minutos.\n\n🛡️ Corrige esto en tu próxima partida:\n1. No pegues de frente a la bola: gira hombros en cuanto veas que viene profunda.\n2. Deja que la bola baje y salga del cristal antes de impactar (no te precipites).\n3. Cuando estés ahogado, tira un globo alto al centro: te da 3 segundos para recolocarte.\n\n🔥 Ponlo en práctica esta semana en las pistas de Barcelona con la comunidad SomosPadel.'
                }
            ];
            const weekNum = Math.floor(Date.now() / (1000 * 60 * 60 * 24 * 7));
            const chosen = lessons[weekNum % lessons.length];
            return {
                ...chosen,
                category: '🎾 TÁCTICA PRO',
                catColor: '#00E5FF',
                emoji: '🎾',
                imgGrad: 'linear-gradient(135deg, #0284c7 0%, #06b6d4 100%)',
                image: 'img/blog_action_smash.png',
                imageUrl: 'img/blog_action_smash.png',
                author: 'Coach Vera · SomosPadel BCN',
                date: 'Esta semana',
                readTime: '2 min'
            };
        }

        renderBlogWidget() {
            // Fetch async, inject into shell
            setTimeout(async () => {
                const container = document.getElementById('dynamic-blog-posts-container');
                if (!container) return;
                try {
                    const coachPill = this._getWeeklyCoachVeraPill();

                    // 1. Obtener Edición Diaria fresca (6 noticias nuevas hoy + catálogo rotado) de inmediato (0ms)
                    let posts = [];
                    if (window.NewsCatalog && typeof window.NewsCatalog.getFullCatalog === 'function') {
                        posts = [...window.NewsCatalog.getFullCatalog()];
                    } else if (window.SomosPadelNewsEngine) {
                        posts = [...window.SomosPadelNewsEngine.getDeterministicFallbackPosts()];
                    }

                    // Destacar la Píldora Táctica Semanal de Coach Vera en posición visible
                    if (!posts.some(p => p.id === coachPill.id)) {
                        posts.unshift(coachPill);
                    }

                    // Pintar inmediatamente (0ms) para que el usuario vea noticias frescas del día desde el primer instante
                    if (posts.length > 0) {
                        this.cachedBlogPosts = posts;
                        this.renderBlogPostsHTML(posts, 'ALL');
                    }

                    // 2. Enriquecer con Firestore en segundo plano de forma protegida (hasta 20 noticias recientes)
                    try {
                        const db = window.db || firebase.firestore();
                        if (db) {
                            const snapshot = await db.collection('blog_posts').orderBy('timestamp', 'desc').limit(20).get();
                            if (!snapshot.empty) {
                                const remotePosts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                                const hasRemoteTactics = remotePosts.some(rp => String(rp.category || '').toUpperCase().includes('TÁCTICA PRO'));
                                const basePosts = hasRemoteTactics ? posts.filter(p => p.id !== coachPill.id) : posts;
                                const existingTitles = new Set(basePosts.map(p => (p.title || '').trim().toLowerCase()));
                                const toAdd = [];
                                remotePosts.forEach(rp => {
                                    const t = (rp.title || '').trim().toLowerCase();
                                    if (t && !existingTitles.has(t)) {
                                        toAdd.push(rp);
                                        existingTitles.add(t);
                                    }
                                });
                                if (toAdd.length > 0) {
                                    // Si hay crónica de Americana en Firestore, va 1ª en Portada y Coach Vera justo 2ª
                                    const withoutCoach = basePosts.filter(p => p.id !== coachPill.id);
                                    posts = hasRemoteTactics
                                        ? [...toAdd, ...withoutCoach]
                                        : [toAdd[0], coachPill, ...toAdd.slice(1), ...withoutCoach];
                                    this.cachedBlogPosts = posts;
                                    this.renderBlogPostsHTML(posts, 'ALL');
                                }
                            }
                        }
                    } catch (firestoreErr) {
                        console.warn("[DashboardView] Firestore blog sync opcional:", firestoreErr);
                    }

                } catch (err) {
                    console.error("Fallo al inyectar blog posts dinámicos:", err);
                    if (window.NewsCatalog && typeof window.NewsCatalog.getFullCatalog === 'function') {
                        const fallbackPosts = window.NewsCatalog.getFullCatalog();
                        this.cachedBlogPosts = fallbackPosts;
                        this.renderBlogPostsHTML(fallbackPosts, 'ALL');
                    }
                }
            }, 20);

            // Usar SomosPádel Journal 2.0 (Padel Pulse Magazine) si está disponible
            if (window.JournalExperience && typeof window.JournalExperience.renderMagazineShell === 'function') {
                return window.JournalExperience.renderMagazineShell();
            }

            const todayFormatted = new Intl.DateTimeFormat('es-ES', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric'
            }).format(new Date());

            return `
                <section class="blog-widget-main-container sp-lv-paper" aria-label="SomosPádel Journal — Diario del Club">
                    <!-- Cintillo superior de prensa -->
                    <div class="sp-lv-topbar">
                        <span>EDICIÓN BARCELONA · PÁDEL</span>
                        <span class="sp-lv-live-tag"><span class="sp-lv-live-dot"></span> ÚLTIMA HORA</span>
                    </div>

                    <!-- Cabecera clásica tipo La Vanguardia -->
                    <header class="sp-lv-masthead">
                        <h2 class="sp-lv-title">SOMOSPÁDEL JOURNAL</h2>
                        <div class="sp-lv-motto">«La vanguardia del pádel en Barcelona · Crónicas, táctica y competición»</div>
                    </header>

                    <!-- Fecha y datos de edición -->
                    <div class="sp-lv-edition-strip">
                        <span>${todayFormatted}</span>
                        <span style="text-transform: uppercase; letter-spacing: 0.4px; color: #00205b; font-weight: 800;">Diario Oficial</span>
                    </div>

                    <!-- Secciones del periódico -->
                    <nav class="blog-categories-filter sp-lv-sections" aria-label="Secciones del Journal">
                        <button type="button" onclick="window.DashboardView.filterBlogCategory('ALL')" class="blog-filter-btn sp-lv-tab active">Portada</button>
                        <button type="button" onclick="window.DashboardView.filterBlogCategory('NOVEDADES')" class="blog-filter-btn sp-lv-tab">Novedades</button>
                        <button type="button" onclick="window.DashboardView.filterBlogCategory('TORNEOS')" class="blog-filter-btn sp-lv-tab">Torneos</button>
                        <button type="button" onclick="window.DashboardView.filterBlogCategory('CONSEJOS')" class="blog-filter-btn sp-lv-tab">Táctica</button>
                        <button type="button" onclick="window.DashboardView.filterBlogCategory('RANKING')" class="blog-filter-btn sp-lv-tab">Ranking</button>
                        <button type="button" onclick="window.DashboardView.filterBlogCategory('FAVORITOS')" class="blog-filter-btn sp-lv-tab">Guardados</button>
                    </nav>

                    <div id="dynamic-blog-posts-container" style="position: relative; z-index: 2;">
                        <div style="text-align: center; padding: 26px 14px; color: #64748b; font-family: 'Source Serif 4', Georgia, serif; font-size: 0.80rem; font-style: italic;">
                            <i class="fas fa-circle-notch fa-spin" style="color: #00205b; font-size: 1rem; margin-bottom: 8px; display: block;"></i>
                            Maquetando la edición de hoy de SomosPádel Journal…
                        </div>
                    </div>
                </section>
            `;
        }

        filterBlogCategory(category) {
            const filterContainer = document.querySelector('.blog-categories-filter');
            if (filterContainer) {
                const buttons = filterContainer.querySelectorAll('.blog-filter-btn');
                buttons.forEach(btn => {
                    const btnOnclick = btn.getAttribute('onclick') || '';
                    if (btnOnclick.includes(`'${category}'`)) {
                        btn.classList.add('active');
                    } else {
                        btn.classList.remove('active');
                    }
                });
            }

            if (window.HomeAnalytics) {
                window.HomeAnalytics.track('journal_section_click', { section: category });
            }

            // Renderizar filtrado
            this.renderBlogPostsHTML(this.cachedBlogPosts || [], category);
        }

        renderBlogPostsHTML(posts, categoryFilter) {
            if (window.JournalExperience && typeof window.JournalExperience.renderMagazinePosts === 'function') {
                window.JournalExperience.renderMagazinePosts(posts, categoryFilter, this);
                return;
            }
            const container = document.getElementById('dynamic-blog-posts-container');
            if (!container) return;

            // Filtrar posts según categoría
            let filtered = posts;
            if (categoryFilter === 'FAVORITOS') {
                const savedIds = this.getSavedBlogPosts();
                filtered = posts.filter(post => savedIds.includes(post.id));
            } else if (categoryFilter !== 'ALL') {
                filtered = posts.filter(post => {
                    const postCat = (post.category || '').toUpperCase();
                    return postCat.includes(categoryFilter) ||
                           postCat.replace(/[^A-ZÁÉÍÓÚÑ]/g, '').includes(categoryFilter);
                });
            }

            if (filtered.length === 0) {
                const emptyMsg = categoryFilter === 'FAVORITOS'
                    ? `<span style="font-family: 'Playfair Display', Georgia, serif; font-size: 1rem; font-weight: 700; display: block; color: #0f172a;">Tu hemeroteca personal está vacía</span>
                       <span style="font-size: 0.74rem; color: #475569; display: block; margin-top: 5px; max-width: 280px; margin-left: auto; margin-right: auto;">Pulsa el marcador en cualquier crónica para conservarla en tu archivo personal.</span>`
                    : `<span style="font-family: 'Playfair Display', Georgia, serif; font-size: 1rem; font-weight: 700; display: block; color: #0f172a;">Sin crónicas en esta sección</span>
                       <span style="font-size: 0.74rem; color: #475569; display: block; margin-top: 5px;">La redacción está preparando nuevos análisis y resultados.</span>`;

                container.innerHTML = `
                    <div class="blog-animate-fade-in" style="text-align: center; padding: 34px 16px; color: #64748b; background: #ffffff; border: 1px solid #e2dfd7; border-radius: 4px;">
                        <i class="${categoryFilter === 'FAVORITOS' ? 'far fa-bookmark' : 'far fa-newspaper'}" style="font-size: 1.8rem; color: #00205b; margin-bottom: 10px; display: block;"></i>
                        ${emptyMsg}
                    </div>
                `;
                return;
            }

            const visiblePosts = filtered.slice(0, 4);

            const postImagesMap = window.NewsCatalog
                ? window.NewsCatalog.assignUniquePhotos(visiblePosts)
                : (() => {
                    const pool = [
                        'img/blog_action_smash.png',
                        'img/blog_court_night.png',
                        'img/blog_racket_ball.png',
                        'img/blog_ball_glass.png',
                        'img/blog_player_victory.png',
                        'img/blog_club_lounge.png',
                        'img/pista_padel_azul.png'
                    ];
                    const assigned = {};
                    visiblePosts.forEach((post, idx) => {
                        assigned[post.id] = post.imageUrl || pool[idx % pool.length];
                    });
                    return assigned;
                })();

            this.currentImagesMap = { ...this.currentImagesMap, ...postImagesMap };

            const featured = visiblePosts[0];
            const rest = visiblePosts.slice(1);
            const isFeaturedSaved = this.isPostSaved(featured.id);
            const featuredCat = (featured.category || 'ACTUALIDAD').replace(/^[^\p{L}\p{N}]+/u, '').trim() || 'ACTUALIDAD';
            const safeFeaturedTitle = (featured.title || '').replace(/'/g, "\\'");

            // 📰 1. NOTICIA DE APERTURA (PORTADA DE PERIÓDICO)
            const featuredCard = `
                <article onclick="window.HomeAnalytics?.track('journal_article_open', { id: '${featured.id}', slot: 'lead' }); window.DashboardView.openBlogPost('${featured.id}')"
                         class="sp-lv-lead blog-animate-fade-in">
                    <div class="sp-lv-kicker">
                        <span>PORTADA</span>
                        <span style="color: #94a3b8;">·</span>
                        <span class="sp-lv-kicker-cat">${featuredCat}</span>
                    </div>

                    <h3 class="sp-lv-lead-headline">${featured.title}</h3>
                    <p class="sp-lv-lead-deck">${featured.snippet || ''}</p>

                    <figure class="sp-lv-lead-figure">
                        <div class="sp-lv-lead-img-wrap">
                            <img src="${postImagesMap[featured.id]}" alt="${safeFeaturedTitle}" loading="lazy" decoding="async"
                                 class="sp-lv-lead-img"
                                 onerror="this.onerror=null; this.src='img/pista_padel_azul.png';">
                        </div>
                        <figcaption class="sp-lv-caption">
                            <span>Redacción SomosPádel · Barcelona</span>
                            <span class="sp-lv-icon-actions" onclick="event.stopPropagation()">
                                <button type="button"
                                        onclick="window.DashboardView.shareToWhatsApp('${featured.id}', '${safeFeaturedTitle}', event, '${postImagesMap[featured.id]}')"
                                        class="sp-lv-mini-btn wa"
                                        title="Compartir por WhatsApp">
                                    <i class="fab fa-whatsapp"></i>
                                </button>
                                <button type="button"
                                        onclick="window.DashboardView.toggleSaveBlogPost('${featured.id}', event)"
                                        class="sp-lv-mini-btn journal-bookmark-btn"
                                        data-post-id="${featured.id}"
                                        style="color: ${isFeaturedSaved ? '#b45309' : '#334155'};"
                                        title="${isFeaturedSaved ? 'Quitar de guardados' : 'Guardar en hemeroteca'}">
                                    <i class="${isFeaturedSaved ? 'fas' : 'far'} fa-bookmark"></i>
                                </button>
                            </span>
                        </figcaption>
                    </figure>

                    <div class="sp-lv-byline-row">
                        <span><strong class="sp-lv-byline">${featured.date || 'Hoy'}</strong> · ${featured.readTime || '3 min'} de lectura</span>
                        <span class="sp-lv-read-link">Leer crónica <i class="fas fa-arrow-right" style="font-size: 0.56rem;"></i></span>
                    </div>
                </article>`;

            // 📰 2. NOTICIAS SECUNDARIAS (ESTILO PORTADA MÓVIL LA VANGUARDIA)
            const compactCards = rest.map((post, index) => {
                const isSaved = this.isPostSaved(post.id);
                const catName = (post.category || 'ACTUALIDAD').replace(/^[^\p{L}\p{N}]+/u, '').trim() || 'ACTUALIDAD';
                const safeTitle = (post.title || '').replace(/'/g, "\\'");
                return `
                    <article onclick="window.HomeAnalytics?.track('journal_article_open', { id: '${post.id}', slot: 'brief' }); window.DashboardView.openBlogPost('${post.id}')"
                             class="sp-lv-brief blog-animate-fade-in"
                             style="animation-delay: ${(index + 1) * 0.04}s;">
                        <div class="sp-lv-brief-body">
                            <div class="sp-lv-brief-kicker">
                                <span>${catName}</span>
                            </div>
                            <h4 class="sp-lv-brief-title">${post.title}</h4>
                            <div class="sp-lv-brief-meta">
                                <span>${post.date || 'Hoy'}</span>
                                <span>·</span>
                                <span>${post.readTime || '3 min'}</span>
                            </div>
                        </div>

                        <div class="sp-lv-brief-thumb-col">
                            <img src="${postImagesMap[post.id]}" alt="${safeTitle}" loading="lazy" decoding="async"
                                 class="sp-lv-brief-thumb"
                                 onerror="this.onerror=null; this.src='img/pista_padel_azul.png';">
                            <div class="sp-lv-icon-actions" onclick="event.stopPropagation()">
                                <button type="button"
                                        onclick="window.DashboardView.shareToWhatsApp('${post.id}', '${safeTitle}', event, '${postImagesMap[post.id]}')"
                                        class="sp-lv-mini-btn wa"
                                        title="Compartir por WhatsApp">
                                    <i class="fab fa-whatsapp"></i>
                                </button>
                                <button type="button"
                                        onclick="window.DashboardView.toggleSaveBlogPost('${post.id}', event)"
                                        class="sp-lv-mini-btn journal-bookmark-btn"
                                        data-post-id="${post.id}"
                                        style="color: ${isSaved ? '#b45309' : '#334155'};"
                                        title="${isSaved ? 'Quitar de guardados' : 'Guardar en hemeroteca'}">
                                    <i class="${isSaved ? 'fas' : 'far'} fa-bookmark"></i>
                                </button>
                            </div>
                        </div>
                    </article>
                `;
            }).join('');

            // 📚 3. BOTÓN DE HEMEROTECA EDITORIAL
            const historyButtonHtml = `
                <div class="blog-animate-fade-in">
                    <button type="button"
                            onclick="window.HomeAnalytics?.track('journal_archive_open'); window.DashboardView.openBlogHistory()"
                            id="blog-history-open-btn"
                            class="sp-lv-archive-btn">
                        <i class="fas fa-newspaper" style="font-size: 0.78rem;"></i>
                        <span>Explorar Hemeroteca Completa (35+ Crónicas)</span>
                    </button>
                </div>
            `;

            container.innerHTML = featuredCard + `<div class="sp-lv-brief-list">${compactCards}</div>` + historyButtonHtml;
        }

        async openBlogHistory() {
            try {
                const btn = document.getElementById('blog-history-open-btn');
                if (btn) btn.innerHTML = `<i class="fas fa-spinner fa-spin" style="font-size: 0.6rem;"></i> CARGANDO HISTÓRICO...`;

                const db = window.db || firebase.firestore();
                let posts = [];
                try {
                    const snapshot = await db.collection('blog_posts').orderBy('timestamp', 'desc').get();
                    if (!snapshot.empty) {
                        posts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                    }
                } catch (dbErr) {
                    console.warn("Fallo al leer histórico de Firestore, usando fallbacks:", dbErr);
                }

                // Enriquecer el histórico con todo el catálogo masivo sin repetición de títulos
                if (window.NewsCatalog && typeof window.NewsCatalog.getFullCatalog === 'function') {
                    const catalogPosts = window.NewsCatalog.getFullCatalog();
                    const existingTitles = new Set(posts.map(p => (p.title || '').trim().toLowerCase()));
                    catalogPosts.forEach(catPost => {
                        const t = (catPost.title || '').trim().toLowerCase();
                        if (!existingTitles.has(t)) {
                            posts.push(catPost);
                            existingTitles.add(t);
                        }
                    });
                } else if (posts.length === 0) {
                    posts = window.SomosPadelNewsEngine ? window.SomosPadelNewsEngine.getDeterministicFallbackPosts() : [];
                }

                if (btn) btn.innerHTML = `<i class="fas fa-history" style="font-size: 0.6rem; color: #4d7c0f;"></i> VER MÁS NOTICIAS (HISTÓRICO)`;

                const historyModal = document.createElement('div');
                historyModal.id = 'blog-history-modal';
                historyModal.style = `
                    position: fixed; inset: 0; z-index: 99999999 !important;
                    background: rgba(15, 23, 42, 0.75); backdrop-filter: blur(14px);
                    -webkit-backdrop-filter: blur(14px);
                    display: flex; align-items: center; justify-content: center;
                    padding: 16px; font-family: 'Outfit', sans-serif;
                    box-sizing: border-box;
                    animation: fadeIn 0.25s ease-out;
                `;

                const renderListItems = (filterText = '') => {
                    const filtered = posts.filter(p => {
                        const term = filterText.toLowerCase();
                        return (p.title || '').toLowerCase().includes(term) ||
                               (p.snippet || '').toLowerCase().includes(term) ||
                               (p.category || '').toLowerCase().includes(term);
                    });

                    if (filtered.length === 0) {
                        return `<div style="text-align: center; padding: 40px 20px; color: #94a3b8;">
                                    <span style="font-size: 2rem; display: block; margin-bottom: 10px;">🔍</span>
                                    <span style="font-weight: 700; font-size: 0.85rem;">No se encontraron noticias que coincidan.</span>
                                </div>`;
                    }

                    // Fototeca deduplicada HD: cada fila tendrá una foto distinta y de altísima calidad
                    const rowImagesMap = window.NewsCatalog 
                        ? window.NewsCatalog.assignUniquePhotos(filtered)
                        : {};

                    this.currentImagesMap = { ...this.currentImagesMap, ...rowImagesMap };

                    return filtered.map((post, idx) => {
                        const img = rowImagesMap[post.id] || post.imageUrl || 'img/blog_action_smash.png';
                        const catClean = (post.category || 'REVISTA').replace(/^[^\s]+\s/, '');
                        return `
                            <div onclick="document.getElementById('blog-history-modal').remove(); window.DashboardView.openBlogPost('${post.id}')"
                                 class="history-news-row-card"
                                 style="display: flex; gap: 14px; align-items: center; padding: 12px; border-radius: 16px; cursor: pointer; background: #ffffff; border: 1px solid rgba(15,23,42,0.06); transition: all 0.2s ease; margin-bottom: 10px; box-shadow: 0 4px 10px rgba(0,0,0,0.01);"
                                 onmouseover="this.style.background='#f8fafc';this.style.borderColor='rgba(15,23,42,0.12)';this.style.transform='translateX(3px)';"
                                 onmouseout="this.style.background='#ffffff';this.style.borderColor='rgba(15,23,42,0.06)';this.style.transform='translateX(0)';"
                            >
                                <div style="width: 60px; height: 60px; border-radius: 10px; background-image: url('${img}'); background-size: cover; background-position: center; flex-shrink: 0; box-shadow: 0 2px 6px rgba(0,0,0,0.04); border: 1px solid rgba(0,0,0,0.05);"></div>
                                <div style="flex: 1; min-width: 0;">
                                    <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 3px;">
                                        <span style="font-size: 0.5rem; font-weight: 950; letter-spacing: 0.5px; color: #4d7c0f; text-transform: uppercase; background: rgba(204,255,0,0.15); border: 1px solid rgba(204,255,0,0.3); padding: 1.5px 6px; border-radius: 4px;">${catClean}</span>
                                        <span style="font-size: 0.55rem; color: #64748b; font-weight: 700; display: flex; align-items: center; gap: 3px;"><i class="far fa-clock" style="font-size: 0.45rem;"></i>${post.readTime || '3 min'}</span>
                                    </div>
                                    <h4 style="margin: 0 0 2px 0; color: #0f172a; font-weight: 850; font-size: 0.82rem; line-height: 1.25; letter-spacing: -0.2px; font-family: 'Outfit'; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${post.title}</h4>
                                    <p style="margin: 0; color: #64748b; font-size: 0.65rem; font-weight: 500; line-height: 1.3; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${post.snippet}</p>
                                </div>
                                <div style="flex-shrink: 0; color: #cbd5e1; font-size: 0.65rem;"><i class="fas fa-chevron-right"></i></div>
                            </div>
                        `;
                    }).join('');
                };

                historyModal.innerHTML = `
                    <div style="background: #090f1e; border: 1px solid rgba(255,255,255,0.12); border-radius: 28px; width: 100%; max-width: 480px; max-height: 85vh; display: flex; flex-direction: column; box-shadow: 0 30px 70px rgba(0,0,0,0.85); position: relative; animation: slideUp 0.3s cubic-bezier(0.34, 1.56, 0.64, 1); overflow: hidden; box-sizing: border-box;">
                        <div style="padding: 20px 24px 14px 24px; border-bottom: 1px solid rgba(255,255,255,0.08); position: relative; display: flex; flex-direction: column; gap: 8px;">
                            <button id="history-modal-close-btn" 
                                    style="position: absolute; top: 18px; right: 18px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1); color: white; border-radius: 50%; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.25s;"
                                    onmouseover="this.style.background='rgba(255,255,255,0.15)'"
                                    onmouseout="this.style.background='rgba(255,255,255,0.06)'">
                                <i class="fas fa-times" style="font-size: 0.8rem;"></i>
                            </button>
                            
                            <div style="display: flex; align-items: center; gap: 8px;">
                                <i class="fas fa-newspaper" style="font-size: 1.1rem; color: #CCFF00;"></i>
                                <h4 style="color: white; font-weight: 950; font-size: 1.15rem; margin: 0; letter-spacing: -0.4px;">Archivo de Noticias</h4>
                            </div>
                            <p style="color: rgba(255,255,255,0.5); font-size: 0.7rem; line-height: 1.3; margin: 0;">Consulta y busca todos los artículos, consejos de juego y guías oficiales de SomosPadel BCN.</p>
                        </div>
                        
                        <div style="padding: 12px 20px; background: rgba(255,255,255,0.02); border-bottom: 1px solid rgba(255,255,255,0.05); display: flex; align-items: center; gap: 10px;">
                            <i class="fas fa-search" style="color: rgba(255,255,255,0.4); font-size: 0.8rem;"></i>
                            <input id="news-search-input" 
                                   type="text" 
                                   placeholder="Buscar por título, categoría o palabra clave..." 
                                   style="background: transparent; border: none; outline: none; color: white; font-size: 0.78rem; font-weight: 600; width: 100%; font-family: 'Inter';"
                            />
                        </div>
                        
                        <div id="history-items-container" 
                             style="padding: 20px; overflow-y: auto; flex: 1; background: #f1f5f9; min-height: 180px;">
                            ${renderListItems()}
                        </div>
                        
                        <div style="padding: 14px 20px; border-top: 1px solid rgba(255,255,255,0.08); background: #090f1e; text-align: center;">
                            <span style="font-size: 0.58rem; color: rgba(255,255,255,0.4); font-weight: 700; letter-spacing: 0.8px;">SOMOSPADEL BCN JOURNAL OFICIAL</span>
                        </div>
                    </div>
                `;

                document.body.appendChild(historyModal);

                const searchInput = historyModal.querySelector('#news-search-input');
                const itemsContainer = historyModal.querySelector('#history-items-container');
                if (searchInput && itemsContainer) {
                    searchInput.addEventListener('input', (e) => {
                        itemsContainer.innerHTML = renderListItems(e.target.value);
                    });
                }

                const closeBtn = historyModal.querySelector('#history-modal-close-btn');
                if (closeBtn) {
                    closeBtn.addEventListener('click', (e) => {
                        e.stopPropagation();
                        historyModal.remove();
                    });
                }

                historyModal.onclick = (e) => {
                    if (e.target === historyModal) historyModal.remove();
                };

            } catch (err) {
                console.error("Fallo al abrir histórico de noticias:", err);
            }
        }

        openTacticalWarRoom() {
            return;
            try {
                // Si ya existe el modal, lo eliminamos primero
                const existingModal = document.getElementById('tactical-war-room-modal');
                if (existingModal) existingModal.remove();

                const modal = document.createElement('div');
                modal.id = 'tactical-war-room-modal';
                modal.style = `
                    position: fixed; inset: 0; z-index: 999999999 !important;
                    background: rgba(15, 23, 42, 0.85); backdrop-filter: blur(20px);
                    -webkit-backdrop-filter: blur(20px);
                    display: flex; align-items: center; justify-content: center;
                    padding: 20px; font-family: 'Outfit', sans-serif;
                    animation: fadeIn 0.25s ease-out;
                    box-sizing: border-box;
                `;

                modal.innerHTML = `
                    <div style="
                        background: #090f1e; 
                        border: 1px solid rgba(255, 255, 255, 0.12); 
                        border-radius: 28px; 
                        width: 100%; 
                        max-width: 900px; 
                        height: 90vh; 
                        max-height: 700px;
                        display: flex; 
                        flex-direction: column; 
                        box-shadow: 0 30px 70px rgba(0,0,0,0.85); 
                        position: relative; 
                        animation: slideUp 0.3s cubic-bezier(0.34, 1.56, 0.64, 1); 
                        overflow: hidden; 
                        box-sizing: border-box;
                    ">
                        
                        <!-- Cabecera -->
                        <div style="padding: 18px 24px; border-bottom: 1px solid rgba(255, 255, 255, 0.08); position: relative; display: flex; align-items: center; justify-content: space-between; flex-shrink: 0; background: rgba(15, 23, 42, 0.4);">
                            <div style="display: flex; align-items: center; gap: 10px;">
                                <i class="fas fa-cubes" style="font-size: 1.25rem; color: #CCFF00; filter: drop-shadow(0 0 8px rgba(204,255,0,0.4));"></i>
                                <div>
                                    <h4 style="color: white; font-weight: 950; font-size: 1.1rem; margin: 0; letter-spacing: -0.3px; text-transform: uppercase;">War Room 3D Táctico</h4>
                                    <p style="color: rgba(255,255,255,0.4); font-size: 0.62rem; margin: 2px 0 0 0; font-weight: 600;">SIMULADOR ESTRATÉGICO DE POSICIONAMIENTO EN PISTA</p>
                                </div>
                            </div>
                            
                            <button id="warroom-modal-close-btn" 
                                    style="background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1); color: white; border-radius: 50%; width: 34px; height: 34px; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.25s;"
                                    onmouseover="this.style.background='rgba(255,255,255,0.15)'"
                                    onmouseout="this.style.background='rgba(255,255,255,0.06)'">
                                <i class="fas fa-times" style="font-size: 0.85rem;"></i>
                            </button>
                        </div>
                        
                        <!-- Panel Principal -->
                        <div style="display: flex; flex: 1; min-height: 0; flex-direction: row; box-sizing: border-box;" class="warroom-body-responsive">
                            
                            <!-- Izquierda: Canvas del simulador -->
                            <div style="flex: 1.4; position: relative; background: #070b16; min-height: 250px; display: flex; flex-direction: column;">
                                <div id="three-warroom-canvas" style="position: absolute; inset: 0; width: 100%; height: 100%;"></div>
                                
                                <!-- Indicador de la cámara actual -->
                                <div style="position: absolute; top: 12px; left: 12px; background: rgba(0,0,0,0.8); backdrop-filter: blur(8px); padding: 5px 10px; border-radius: 6px; border: 1px solid rgba(255,255,255,0.1); pointer-events: none; display: flex; align-items: center; gap: 6px;">
                                    <span style="width: 6px; height: 6px; background: #CCFF00; border-radius: 50%; box-shadow: 0 0 6px #CCFF00;"></span>
                                    <span id="tactical-camera-info" style="font-size: 0.55rem; font-weight: 900; color: white; letter-spacing: 0.8px; text-transform: uppercase;">VISTA 3D ORBITAL</span>
                                </div>

                                <!-- HUD de ayuda táctil -->
                                <div style="position: absolute; bottom: 12px; left: 12px; right: 12px; background: rgba(0,0,0,0.7); backdrop-filter: blur(8px); padding: 6px 10px; border-radius: 8px; pointer-events: none; text-align: center; border: 1px solid rgba(255,255,255,0.05);">
                                    <span style="font-size: 0.58rem; color: rgba(255,255,255,0.7); font-weight: 600;">
                                        <i class="fas fa-info-circle" style="color: #CCFF00; margin-right: 4px;"></i> Arrastra los jugadores. Desliza sobre el fondo para orbitar la cámara.
                                    </span>
                                </div>
                            </div>
                            
                            <!-- Derecha: Controles y consejos tácticos -->
                            <div style="flex: 1; border-left: 1px solid rgba(255,255,255,0.08); background: #0b1122; display: flex; flex-direction: column; box-sizing: border-box; overflow-y: auto;">
                                
                                <!-- Tarjeta de Controles -->
                                <div style="padding: 20px; border-bottom: 1px solid rgba(255,255,255,0.05);">
                                    <div style="font-size: 0.62rem; font-weight: 950; color: #CCFF00; letter-spacing: 1.5px; text-transform: uppercase; margin-bottom: 12px;">CÁMARA Y CONTROLES</div>
                                    
                                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 10px;">
                                        <button id="btn-camera-3d" style="background: rgba(204, 255, 0, 0.1); border: 1px solid rgba(204, 255, 0, 0.3); color: #CCFF00; font-weight: 850; font-size: 0.7rem; padding: 10px; border-radius: 12px; cursor: pointer; font-family: 'Outfit'; display: flex; align-items: center; justify-content: center; gap: 6px; transition: all 0.2s;">
                                            <i class="fas fa-globe"></i> VISTA 3D
                                        </button>
                                        <button id="btn-camera-2d" style="background: rgba(255, 255, 255, 0.03); border: 1px solid rgba(255, 255, 255, 0.08); color: rgba(255, 255, 255, 0.6); font-weight: 850; font-size: 0.7rem; padding: 10px; border-radius: 12px; cursor: pointer; font-family: 'Outfit'; display: flex; align-items: center; justify-content: center; gap: 6px; transition: all 0.2s;">
                                            <i class="fas fa-layer-group"></i> PIZARRA 2D
                                        </button>
                                    </div>
                                    
                                    <button id="btn-reset-tactics" style="width: 100%; background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.1); color: white; font-weight: 800; font-size: 0.72rem; padding: 10px; border-radius: 12px; cursor: pointer; font-family: 'Outfit'; display: flex; align-items: center; justify-content: center; gap: 6px; transition: all 0.2s;" onmouseover="this.style.background='rgba(255,255,255,0.08)'" onmouseout="this.style.background='rgba(255,255,255,0.05)'">
                                        <i class="fas fa-redo"></i> REINICIAR POSICIONES
                                    </button>
                                </div>
                                
                                <!-- Tarjeta de Consejos -->
                                <div style="padding: 20px; flex: 1; display: flex; flex-direction: column; gap: 12px;">
                                    <div style="font-size: 0.62rem; font-weight: 950; color: #CCFF00; letter-spacing: 1.5px; text-transform: uppercase;">CONSEJERO TÁCTICO</div>
                                    
                                    <!-- Contenedor dinámico de consejos -->
                                    <div style="background: rgba(255, 255, 255, 0.02); border: 1px solid rgba(255, 255, 255, 0.05); border-radius: 16px; padding: 15px; display: flex; flex-direction: column; gap: 8px; flex: 1;">
                                        <div id="war-room-coach-title" style="color: white; font-weight: 900; font-size: 0.85rem; display: flex; align-items: center; gap: 6px;">
                                            Cargando análisis...
                                        </div>
                                        <div id="war-room-coach-text" style="color: rgba(255, 255, 255, 0.6); font-size: 0.68rem; line-height: 1.45; font-weight: 600;">
                                            Mueve a los jugadores en la pista para iniciar el análisis estratégico de huecos y posicionamiento en tiempo real.
                                        </div>
                                    </div>
                                </div>
                                
                                <!-- Leyenda de colores -->
                                <div style="padding: 15px 20px; border-top: 1px solid rgba(255,255,255,0.05); background: rgba(0,0,0,0.15); display: flex; flex-direction: column; gap: 6px;">
                                    <div style="display: flex; align-items: center; gap: 8px; font-size: 0.62rem; color: rgba(255,255,255,0.7); font-weight: 600;">
                                        <span style="width: 8px; height: 8px; background: #CCFF00; border-radius: 50%;"></span>
                                        <span>Fichas Amarillas: Tu Pareja</span>
                                    </div>
                                    <div style="display: flex; align-items: center; gap: 8px; font-size: 0.62rem; color: rgba(255,255,255,0.7); font-weight: 600;">
                                        <span style="width: 8px; height: 8px; background: #ef4444; border-radius: 50%;"></span>
                                        <span>Fichas Rojas: Rival 1 & 2</span>
                                    </div>
                                    <div style="display: flex; align-items: center; gap: 8px; font-size: 0.62rem; color: rgba(255,255,255,0.7); font-weight: 600;">
                                        <span style="width: 8px; height: 8px; background: rgba(234, 179, 8, 0.4); border: 1px solid #eab308; border-radius: 50%;"></span>
                                        <span>Círculo Amarillo: Tu Brecha Defensiva</span>
                                    </div>
                                    <div style="display: flex; align-items: center; gap: 8px; font-size: 0.62rem; color: rgba(255,255,255,0.7); font-weight: 600;">
                                        <span style="width: 8px; height: 8px; background: rgba(239, 68, 68, 0.4); border: 1px solid #ef4444; border-radius: 50%;"></span>
                                        <span>Círculo Rojo: Zona Recomendada de Ataque</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- CSS Responsivo local -->
                    <style>
                        @media (max-width: 768px) {
                            .warroom-body-responsive {
                                flex-direction: column !important;
                            }
                            #three-warroom-canvas {
                                height: 300px !important;
                            }
                            .warroom-body-responsive > div:last-child {
                                border-left: none !important;
                                border-top: 1px solid rgba(255,255,255,0.08) !important;
                            }
                        }
                    </style>
                `;

                document.body.appendChild(modal);

                // Inicializar la pizarra interactiva 3D con carga diferida y segura de Three.js
                if (window.TacticalCourt3D) {
                    const startSimulator = () => {
                        setTimeout(() => {
                            if (document.getElementById('three-warroom-canvas') && window.TacticalCourt3D) {
                                window.TacticalCourt3D.init('three-warroom-canvas');
                            }
                        }, 50);
                    };

                    if (!window.THREE) {
                        console.log("🌐 [WarRoom] Cargando Three.js dinámicamente...");
                        window.loadExternalScript('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', 'THREE')
                            .then(() => {
                                console.log("✅ [WarRoom] Three.js cargado dinámicamente con éxito para el simulador.");
                                startSimulator();
                            })
                            .catch(err => console.error("❌ [WarRoom] Error al cargar Three.js para TacticalCourt3D:", err));
                    } else {
                        startSimulator();
                    }
                }

                // Configurar cierre y limpieza de memoria WebGL
                const closeModal = () => {
                    if (window.TacticalCourt3D && typeof window.TacticalCourt3D.destroy === 'function') {
                        window.TacticalCourt3D.destroy();
                    }
                    modal.remove();
                };

                const closeBtn = modal.querySelector('#warroom-modal-close-btn');
                if (closeBtn) {
                    closeBtn.onclick = closeModal;
                }
                modal.onclick = (e) => {
                    if (e.target === modal) closeModal();
                };

                // Eventos de cámara
                const btn3d = modal.querySelector('#btn-camera-3d');
                const btn2d = modal.querySelector('#btn-camera-2d');
                const btnReset = modal.querySelector('#btn-reset-tactics');

                if (btn3d && btn2d) {
                    btn3d.onclick = () => {
                        window.TacticalCourt3D.changeCamera('3d');
                        btn3d.style.background = 'rgba(204, 255, 0, 0.1)';
                        btn3d.style.borderColor = 'rgba(204, 255, 0, 0.3)';
                        btn3d.style.color = '#CCFF00';
                        btn2d.style.background = 'rgba(255, 255, 255, 0.03)';
                        btn2d.style.borderColor = 'rgba(255, 255, 255, 0.08)';
                        btn2d.style.color = 'rgba(255, 255, 255, 0.6)';
                    };

                    btn2d.onclick = () => {
                        window.TacticalCourt3D.changeCamera('2d');
                        btn2d.style.background = 'rgba(204, 255, 0, 0.1)';
                        btn2d.style.borderColor = 'rgba(204, 255, 0, 0.3)';
                        btn2d.style.color = '#CCFF00';
                        btn3d.style.background = 'rgba(255, 255, 255, 0.03)';
                        btn3d.style.borderColor = 'rgba(255, 255, 255, 0.08)';
                        btn3d.style.color = 'rgba(255, 255, 255, 0.6)';
                    };
                }

                if (btnReset) {
                    btnReset.onclick = () => {
                        window.TacticalCourt3D.resetPlayers();
                    };
                }

            } catch (err) {
                console.error("Fallo al abrir War Room Táctico:", err);
            }
        }

        getArticleIdFromUrl() {
            // 1. Revisar query string de window.location.search (?article=..., ?articleId=..., ?journal=..., ?post=...)
            try {
                const urlParams = new URLSearchParams(window.location.search || '');
                const fromSearch = urlParams.get('article') || 
                                   urlParams.get('articleId') || 
                                   urlParams.get('journal') || 
                                   urlParams.get('post');
                if (fromSearch) return decodeURIComponent(fromSearch).trim();
            } catch (_) {}

            // 2. Revisar hash de window.location.hash (#dashboard?article=..., #journal?article=..., etc.)
            try {
                const hash = window.location.hash || '';
                if (hash.includes('?')) {
                    const hashParams = new URLSearchParams(hash.substring(hash.indexOf('?') + 1));
                    const fromHash = hashParams.get('article') || 
                                     hashParams.get('articleId') || 
                                     hashParams.get('journal') || 
                                     hashParams.get('post');
                    if (fromHash) return decodeURIComponent(fromHash).trim();
                }
                const match = hash.match(/[?&#](?:article|articleId|journal|post)=([^&#]+)/i);
                if (match && match[1]) {
                    return decodeURIComponent(match[1]).trim();
                }
            } catch (_) {}

            return null;
        }

        initJournalPushNavigation() {
            if (typeof window === 'undefined') return;

            // Escuchar mensajes del Service Worker cuando el usuario pulsa una notificación push
            if (navigator.serviceWorker && !window._spJournalSwListenerAttached) {
                window._spJournalSwListenerAttached = true;
                navigator.serviceWorker.addEventListener('message', (event) => {
                    if (!event.data) return;
                    console.log('📬 [App] Mensaje push recibido del Service Worker:', event.data);

                    if (event.data.type === 'NOTIFICATION_CLICKED') {
                        const data = event.data.data || {};
                        const articleId = event.data.articleId || data.articleId || data.article || data.post;
                        const url = event.data.url || data.url || '';

                        let resolvedArticleId = articleId;
                        if (!resolvedArticleId && url) {
                            const m = url.match(/[?&#](?:article|articleId|journal|post)=([^&#]+)/i);
                            if (m && m[1]) resolvedArticleId = decodeURIComponent(m[1]).trim();
                        }

                        if (resolvedArticleId) {
                            console.log('📰 [App] Abriendo artículo tras clic en push:', resolvedArticleId);
                            this.openArticleModal(resolvedArticleId);
                        }
                    }
                });
            }

            // Escuchar cambios de hash dinámicos para abrir artículos
            if (!window._spJournalHashListenerAttached) {
                window._spJournalHashListenerAttached = true;
                window.addEventListener('hashchange', () => {
                    const articleId = this.getArticleIdFromUrl();
                    if (articleId) {
                        this.openArticleModal(articleId);
                    }
                });
            }
        }

        async openArticle(articleId) {
            return this.openArticleModal(articleId);
        }

        async openArticleModal(articleId) {
            if (!articleId) return;
            console.log(`📰 [DashboardView] Solicitud de apertura de artículo Journal: ${articleId}`);

            // Si el usuario está en otra sección distinta a dashboard/journal/blog, navegar al dashboard
            if (window.Router && window.Router.currentRoute && !['dashboard', 'journal', 'blog'].includes(window.Router.currentRoute)) {
                window._pendingArticleModalId = articleId;
                window.Router.navigate('dashboard');
                return;
            }

            // Si el render del dashboard aún no ha finalizado o el DOM está cargando, poner en cola
            if (this._isRendering || !document.getElementById('content-area')) {
                window._pendingArticleModalId = articleId;
                return;
            }

            return this.openBlogPost(articleId);
        }

        async openBlogPost(postId) {
            try {
                const db = window.db || firebase.firestore();
                let post = null;
                let viewsCount = 1;
                let lastReaderName = 'Ninguno';

                // Get Current User
                const user = window.Store ? window.Store.getState('currentUser') : null;
                const currentUserName = user ? (user.name || user.displayName || 'Jugador Pro') : 'Invitado Pro';

                try {
                    const doc = await db.collection('blog_posts').doc(postId).get();
                    if (doc.exists) {
                        post = doc.data();
                        
                        // Increment views & set reader real-time in Firestore
                        viewsCount = (post.viewsCount || 0) + 1;
                        lastReaderName = currentUserName;

                        // Non-blocking update to keep speed ultra-fast
                        db.collection('blog_posts').doc(postId).update({
                            viewsCount: viewsCount,
                            lastReaderName: lastReaderName,
                            lastReaderTimestamp: firebase.firestore.FieldValue.serverTimestamp()
                        }).catch(e => console.warn("Fallo al actualizar Firestore views:", e));
                    }
                } catch (e) {
                    console.warn("Fallo al conectar con Firestore para blog stats:", e);
                }

                // Buscar primero en la caché en vivo de la Home (incluye Píldora Semanal Coach Vera y crónicas)
                if (!post && Array.isArray(this.cachedBlogPosts)) {
                    post = this.cachedBlogPosts.find(p => p && p.id === postId) || null;
                }

                // Fallback local if Firestore failed or is offline or post is local
                if (!post) {
                    const coachPill = this._getWeeklyCoachVeraPill();
                    const fallbackPosts = {
                        [coachPill.id]: coachPill,
                        'torneo-primavera': {
                            category: '🏆 AMERICANAS',
                            catColor: '#CCFF00',
                            imageUrl: 'img/blog_padel_trophy.jpg',
                            title: 'Gran Americana Especial de Temporada',
                            content: 'Llega la gran cita de SomosPadel Barcelona en las pistas de El Prat. Categorías masculina, femenina y mixta equilibradas por nivel ELO, rotaciones dinámicas y tercer tiempo en comunidad. ¡Reserva tu plaza en la sección Eventos!',
                            date: 'Hoy',
                            readTime: '2 min',
                            emoji: '🎾',
                            imgGrad: 'linear-gradient(135deg, #CCFF00 0%, #84cc16 100%)'
                        },
                        'ranking-actualizado': {
                            category: '📊 RANKING',
                            catColor: '#38bdf8',
                            imageUrl: 'img/americana-night.png',
                            title: 'Ranking Actualizado: Top 5 de la Temporada',
                            content: 'El ranking de la temporada se ha recalculado tras la última jornada de liga. Los nuevos puntos ya están asignados y podrás consultar tu posición actualizada en la sección Ranking. ¡Enhorabuena a los que han subido posiciones esta semana y ánimo a los que luchan por el ascenso!',
                            date: 'Ayer',
                            readTime: '2 min',
                            emoji: '🏅',
                            imgGrad: 'linear-gradient(135deg, #38bdf8 0%, #0ea5e9 100%)'
                        },
                        'tactica-centro': {
                            category: '💡 CONSEJOS',
                            catColor: '#f59e0b',
                            imageUrl: 'img/blog_ball_glass.png',
                            title: 'Táctica: Jugar al Centro de la Pista',
                            content: 'Jugar por el centro de la pista es una de las tácticas más eficaces en el pádel. Al dirigir la bola al centro, reduces drásticamente los ángulos de rebote del rival, evitas que abran la bola a las paredes y generas dudas de comunicación entre la pareja contraria. Es ideal para situaciones bajo presión o globos difíciles. ¡Probadlo en vuestro próximo partido!',
                            date: 'Hace 3 días',
                            readTime: '3 min',
                            emoji: '⚡',
                            imgGrad: 'linear-gradient(135deg, #fb923c 0%, #f97316 100%)'
                        },
                        'modos-juego-pareja-fija-vs-twister': {
                            category: '🎮 MODOS DE JUEGO',
                            catColor: '#CCFF00',
                            imageUrl: 'img/blog_padel_twister_team.jpg',
                            title: 'Pareja Fija vs Twister Individual: ¿En qué formato anotarte según tus objetivos?',
                            content: 'En SomosPadel Barcelona contamos con dos formatos estelares diseñados para cubrir cualquier aspiración: Pareja Fija (en tándem, subís y bajáis juntos de pista según ganes o pierdas, puntuación conjunta y sincronía para torneos) y Twister Individual (inscripción individual sin necesidad de pareja previa, cambio de compañero en cada ronda, y podio por diferencial individual de juegos). ¡Ambos formatos garantizan la máxima emoción!',
                            date: 'Hoy',
                            readTime: '4 min',
                            emoji: '🎮',
                            imgGrad: 'linear-gradient(135deg, #0284c7 0%, #db2777 100%)'
                        },
                        'modos-juego-twister-individual-guia': {
                            category: '💡 CONSEJOS',
                            catColor: '#ec4899',
                            imageUrl: 'img/blog_padel_twister_team.jpg',
                            title: 'Guía Táctica Twister: Cómo Adaptarte al Instante a una Nueva Pareja',
                            content: 'Jugar una americana en formato Twister Individual exige compenetración express. Acuerda con tu nueva pareja en 30 segundos los roles de drive y revés, la cobertura del centro en globos rivales y mantén un refuerzo positivo constante. La versatilidad para jugar en ambos lados es la llave del triunfo en las rotaciones individuales.',
                            date: 'Hoy',
                            readTime: '3 min',
                            emoji: '🌪️',
                            imgGrad: 'linear-gradient(135deg, #ec4899 0%, #8b5cf6 100%)'
                        },
                        'modos-juego-suizo-americana-entreno': {
                            category: '🎮 MODOS DE JUEGO',
                            catColor: '#ef4444',
                            imageUrl: 'img/pista_padel_azul.png',
                            title: 'Sistema Suizo en SomosPadel: 6 Rondas Express, Puntos Individuales y Reagrupación por Pistas',
                            content: 'La 3ª modalidad de SomosPadel Barcelona: el Sistema Suizo (Americana Suiza y Entreno Suizo). Duración 2h, 6 rondas express de juego efectivo (al sonar el silbato concluye el punto). Formato individual con cambio de pareja. Puntos individuales = juegos ganados. Reagrupación tras cada ronda: Top 4 a Pista 1, siguientes a Pista 2, restantes a Pista 3, sin repetir compañero. Campeón: más juegos sumados.',
                            date: 'Hoy',
                            readTime: '4 min',
                            emoji: '🇨🇭',
                            imgGrad: 'linear-gradient(135deg, #ef4444 0%, #0f172a 100%)'
                        }
                    };
                    post = fallbackPosts[postId];
                }

                // Buscar en catálogo masivo si no estaba en Firestore ni en los básicos
                const cleanPostId = (postId || '').replace(/^news_\d{4}-\d{2}-\d{2}_/, '');
                if (!post && window.NewsCatalog && typeof window.NewsCatalog.getFullCatalog === 'function') {
                    const allCat = window.NewsCatalog.getFullCatalog();
                    post = allCat.find(p => 
                        p.id === postId || 
                        p.id === cleanPostId || 
                        postId.includes(p.id) || 
                        (cleanPostId && cleanPostId.includes(p.id)) || 
                        p.id.includes(postId) || 
                        (cleanPostId && p.id.includes(cleanPostId))
                    );
                }

                // Buscar en los posts cacheados activos en pantalla si aún no se encontró
                if (!post && this.cachedBlogPosts && Array.isArray(this.cachedBlogPosts)) {
                    post = this.cachedBlogPosts.find(p => 
                        p.id === postId || 
                        p.id === cleanPostId || 
                        (p.title && postId && p.title.toLowerCase() === postId.toLowerCase())
                    );
                }

                if (!post) return;

                // Formateo de contenido para máxima calidad editorial (párrafos, bullets y consejos)
                let formattedContent = post.content || post.contentTemplate || post.body || '';
                if (!formattedContent && post.snippet) formattedContent = post.snippet;
                if (typeof formattedContent === 'string' && formattedContent.includes('\n\n')) {
                    formattedContent = formattedContent.split('\n\n').map(par => `<p style="margin: 0 0 16px 0; line-height: 1.8;">${par.replace(/\n/g, '<br>')}</p>`).join('');
                } else if (typeof formattedContent === 'string' && !formattedContent.startsWith('<p')) {
                    formattedContent = `<p style="margin: 0 0 16px 0; line-height: 1.8;">${formattedContent.replace(/\n/g, '<br>')}</p>`;
                }

                // Drop-cap editorial clásica tipo La Vanguardia en la primera letra del primer párrafo
                const catColor = post.catColor || '#00205b';
                if (formattedContent && typeof formattedContent === 'string') {
                    formattedContent = formattedContent.replace(/<p([^>]*)>([A-Za-zÁÉÍÓÚáéíóúÑñ])/, (match, pAttrs, firstChar) => {
                        return `<p${pAttrs}><span style="float: left; font-size: 3.1rem; line-height: 0.78; font-weight: 900; color: #00205b; margin: 4px 10px 0 0; font-family: 'Playfair Display', Georgia, serif;">${firstChar}</span>`;
                    });
                }

                // Resolver la mejor imagen de fondo para la cabecera (Imagen diaria IA o Fototeca Curada HD 100% Pádel)
                let articleImg = (this.currentImagesMap && this.currentImagesMap[postId]) || 
                                 (this.currentImagesMap && this.currentImagesMap[cleanPostId]) || 
                                 post.freshImageUrl ||
                                 post.imageUrl;

                const isPadelImage = (url) => {
                    if (window.NewsCatalog && typeof window.NewsCatalog.isValidJournalImage === 'function') {
                        return window.NewsCatalog.isValidJournalImage(url);
                    }
                    return url && typeof url === 'string' && (url.startsWith('img/') || url.startsWith('https://image.pollinations.ai/')) && !url.includes('unsplash');
                };

                if ((!articleImg || !isPadelImage(articleImg)) && window.NewsCatalog) {
                    const assigned = window.NewsCatalog.assignUniquePhotos([post], { preferFreshDaily: true, maxFreshAiSlots: 1 });
                    articleImg = assigned[post.id] || assigned[cleanPostId];
                }
                if (!articleImg || !isPadelImage(articleImg)) {
                    articleImg = post.fallbackImageUrl || 'img/blog/padel_night_tournament.jpg';
                }

                // Detectar si el post tiene acción interactiva integrada
                const isGameModesPost = (postId && postId.includes('modos-juego')) ||
                    (post.title && (post.title.toLowerCase().includes('pareja fija') || post.title.toLowerCase().includes('twister') || post.title.toLowerCase().includes('suizo') || post.title.toLowerCase().includes('suiza') || post.title.toLowerCase().includes('modos de juego')));
                const isTeamsPost = (postId && postId.includes('equipos-2027')) || (post.title && post.title.toLowerCase().includes('pre-inscripciones abiertas liga 2027'));
                const isRankingPost = (postId && postId.includes('doble-ranking')) || (post.title && post.title.toLowerCase().includes('doble ranking'));
                const isFutPost = (postId && postId.includes('cartas-fut')) || (post.title && post.title.toLowerCase().includes('cartas de jugador 3d'));
                const isWeatherPost = (postId && postId.includes('radar-meteorologico')) || (post.title && post.title.toLowerCase().includes('radar meteorol'));

                let interactiveActionHtml = '';
                if (isGameModesPost) {
                    interactiveActionHtml = `
                        <div style="margin: 24px 0 20px; background: #f8fafc; border: 1.5px solid #e2e8f0; border-radius: 20px; padding: 20px; text-align: center; box-shadow: 0 4px 14px rgba(0,0,0,0.04);">
                            <div style="display: inline-flex; align-items: center; gap: 6px; background: #f7fee7; border: 1px solid #d9f99d; padding: 3px 10px; border-radius: 999px; font-size: 0.62rem; font-weight: 900; color: #4d7c0f; letter-spacing: 0.6px; margin-bottom: 10px;">
                                <i class="fas fa-sparkles"></i> GUÍA & COMPARADOR OFICIAL
                            </div>
                            <div style="font-size: 1.8rem; margin-bottom: 6px;">🎮 👥 🌪️ 🇨🇭</div>
                            <div style="font-size: 1.05rem; font-weight: 950; color: #0f172a; margin-bottom: 6px;">Modos de Competición Interactivos</div>
                            <div style="font-size: 0.82rem; color: #64748b; margin-bottom: 16px; line-height: 1.5;">
                                Consulta las reglas oficiales, rotación por pistas, sistema de puntuación y desempates en nuestra guía interactiva.
                            </div>
                            <button id="blog-modal-modes-action-btn" 
                                    style="background: #CCFF00; color: #0f172a; border: 1px solid #bbf400; font-weight: 950; font-size: 0.84rem; padding: 12px 24px; border-radius: 14px; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; box-shadow: 0 4px 18px rgba(204, 255, 0, 0.4); transition: all 0.2s ease;"
                                    onmouseover="this.style.transform='scale(1.05) translateY(-1px)';"
                                    onmouseout="this.style.transform='scale(1) translateY(0)';"
                                    onmousedown="this.style.transform='scale(0.97)';">
                                <i class="fas fa-gamepad"></i> ABRIR MODOS DE JUEGO
                            </button>
                        </div>
                    `;
                } else if (isTeamsPost) {
                    interactiveActionHtml = `
                        <div style="margin: 24px 0 20px; background: #f8fafc; border: 1.5px solid #e2e8f0; border-radius: 20px; padding: 20px; text-align: center; box-shadow: 0 4px 14px rgba(0,0,0,0.04);">
                            <div style="display: inline-flex; align-items: center; gap: 6px; background: #f7fee7; border: 1px solid #d9f99d; padding: 3px 10px; border-radius: 999px; font-size: 0.62rem; font-weight: 900; color: #4d7c0f; letter-spacing: 0.6px; margin-bottom: 10px;">
                                <i class="fas fa-shield-halved"></i> EQUIPOS DE CLUB 2027
                            </div>
                            <div style="font-size: 1.8rem; margin-bottom: 6px;">🏆 🛡️ 🇪🇸</div>
                            <div style="font-size: 1.05rem; font-weight: 950; color: #0f172a; margin-bottom: 6px;">Pre-Inscripción Liga Catalana 2027</div>
                            <div style="font-size: 0.82rem; color: #64748b; margin-bottom: 16px; line-height: 1.5;">
                                Consulta las convocatorias de nuestros 8 equipos oficiales y reserva tu prueba de nivel para la próxima temporada.
                            </div>
                            <button id="blog-modal-teams-action-btn" 
                                    style="background: #CCFF00; color: #0f172a; border: 1px solid #bbf400; font-weight: 950; font-size: 0.84rem; padding: 12px 24px; border-radius: 14px; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; box-shadow: 0 4px 18px rgba(204, 255, 0, 0.4); transition: all 0.2s ease;"
                                    onmouseover="this.style.transform='scale(1.05) translateY(-1px)';"
                                    onmouseout="this.style.transform='scale(1) translateY(0)';"
                                    onmousedown="this.style.transform='scale(0.97)';">
                                <i class="fas fa-users"></i> IR A SECCIÓN DE EQUIPOS
                            </button>
                        </div>
                    `;
                } else if (isRankingPost) {
                    interactiveActionHtml = `
                        <div style="margin: 24px 0 20px; background: #f0f9ff; border: 1.5px solid #bae6fd; border-radius: 20px; padding: 20px; text-align: center; box-shadow: 0 4px 14px rgba(0,0,0,0.04);">
                            <div style="display: inline-flex; align-items: center; gap: 6px; background: #e0f2fe; border: 1px solid #bae6fd; padding: 3px 10px; border-radius: 999px; font-size: 0.62rem; font-weight: 900; color: #0284c7; letter-spacing: 0.6px; margin-bottom: 10px;">
                                <i class="fas fa-ranking-star"></i> CLASIFICACIÓN EN TIEMPO REAL
                            </div>
                            <div style="font-size: 1.8rem; margin-bottom: 6px;">📊 🥇 🥈 🥉</div>
                            <div style="font-size: 1.05rem; font-weight: 950; color: #0f172a; margin-bottom: 6px;">Doble Ranking Élite en Inicio</div>
                            <div style="font-size: 0.82rem; color: #64748b; margin-bottom: 16px; line-height: 1.5;">
                                Alterna al instante entre el ranking de Entrenamientos y Americanas para revisar el Top 10 del circuito.
                            </div>
                            <button id="blog-modal-ranking-action-btn" 
                                    style="background: #38bdf8; color: #0f172a; border: 1px solid #0284c7; font-weight: 950; font-size: 0.84rem; padding: 12px 24px; border-radius: 14px; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; box-shadow: 0 4px 18px rgba(56, 189, 248, 0.4); transition: all 0.2s ease;"
                                    onmouseover="this.style.transform='scale(1.05) translateY(-1px)';"
                                    onmouseout="this.style.transform='scale(1) translateY(0)';"
                                    onmousedown="this.style.transform='scale(0.97)';">
                                <i class="fas fa-chart-line"></i> VER TOP 10 EN INICIO
                            </button>
                        </div>
                    `;
                } else if (isFutPost) {
                    interactiveActionHtml = `
                        <div style="margin: 24px 0 20px; background: #fefce8; border: 1.5px solid #fef08a; border-radius: 20px; padding: 20px; text-align: center; box-shadow: 0 4px 14px rgba(0,0,0,0.04);">
                            <div style="display: inline-flex; align-items: center; gap: 6px; background: #fef9c3; border: 1px solid #fde047; padding: 3px 10px; border-radius: 999px; font-size: 0.62rem; font-weight: 900; color: #a16207; letter-spacing: 0.6px; margin-bottom: 10px;">
                                <i class="fas fa-id-card-clip"></i> CARTA DIGITAL EXCLUSIVA
                            </div>
                            <div style="font-size: 1.8rem; margin-bottom: 6px;">🃏 ⚡ 💎</div>
                            <div style="font-size: 1.05rem; font-weight: 950; color: #0f172a; margin-bottom: 6px;">Tu Carta FUT Holográfica 3D</div>
                            <div style="font-size: 0.82rem; color: #64748b; margin-bottom: 16px; line-height: 1.5;">
                                Consulta tu valoración global OVR, atributos de ataque y defensa, y compártela directamente con tu grupo.
                            </div>
                            <button id="blog-modal-fut-action-btn" 
                                    style="background: #facc15; color: #0f172a; border: 1px solid #eab308; font-weight: 950; font-size: 0.84rem; padding: 12px 24px; border-radius: 14px; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; box-shadow: 0 4px 18px rgba(250, 204, 21, 0.4); transition: all 0.2s ease;"
                                    onmouseover="this.style.transform='scale(1.05) translateY(-1px)';"
                                    onmouseout="this.style.transform='scale(1) translateY(0)';"
                                    onmousedown="this.style.transform='scale(0.97)';">
                                <i class="fas fa-id-card"></i> ABRIR MI PERFIL DE JUGADOR
                            </button>
                        </div>
                    `;
                } else if (isWeatherPost) {
                    interactiveActionHtml = `
                        <div style="margin: 24px 0 20px; background: #f0f9ff; border: 1.5px solid #bae6fd; border-radius: 20px; padding: 20px; text-align: center; box-shadow: 0 4px 14px rgba(0,0,0,0.04);">
                            <div style="display: inline-flex; align-items: center; gap: 6px; background: #e0f2fe; border: 1px solid #bae6fd; padding: 3px 10px; border-radius: 999px; font-size: 0.62rem; font-weight: 900; color: #0284c7; letter-spacing: 0.6px; margin-bottom: 10px;">
                                <i class="fas fa-satellite-dish"></i> RADAR METEOROLÓGICO TÁCTICO
                            </div>
                            <div style="font-size: 1.8rem; margin-bottom: 6px;">🌦️ 💨 🎾</div>
                            <div style="font-size: 1.05rem; font-weight: 950; color: #0f172a; margin-bottom: 6px;">Predicción de Pista en Vivo</div>
                            <div style="font-size: 0.82rem; color: #64748b; margin-bottom: 16px; line-height: 1.5;">
                                Consulta en tiempo real el radar Doppler, viento, probabilidad de lluvia y velocidad de bola para adaptar tu táctica.
                            </div>
                            <button id="blog-modal-weather-action-btn" 
                                    style="background: #38bdf8; color: #0f172a; border: 1px solid #0284c7; font-weight: 950; font-size: 0.84rem; padding: 12px 24px; border-radius: 14px; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; box-shadow: 0 4px 18px rgba(56, 189, 248, 0.4); transition: all 0.2s ease;"
                                    onmouseover="this.style.transform='scale(1.05) translateY(-1px)';"
                                    onmouseout="this.style.transform='scale(1) translateY(0)';"
                                    onmousedown="this.style.transform='scale(0.97)';">
                                <i class="fas fa-satellite-dish"></i> ABRIR RADAR METEOROLÓGICO
                            </button>
                        </div>
                    `;
                }

                // Generar recuentos de reacciones locales realistas para feedback de la comunidad
                const safeReactKey = (type) => `sp_blog_react_${postId}_${type}`;
                const getInitialReactCount = (type, offset) => {
                    const saved = localStorage.getItem(safeReactKey(type));
                    if (saved !== null) return parseInt(saved, 10);
                    const hashVal = (postId || '').split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
                    return offset + (hashVal % 15);
                };
                const fireCount = getInitialReactCount('fire', 28);
                const topCount = getInitialReactCount('top', 19);
                const brutalCount = getInitialReactCount('brutal', 34);

                const isVoted = (type) => localStorage.getItem(`sp_blog_voted_${postId}_${type}`) === 'true';

                const modal = document.createElement('div');
                modal.id = 'blog-post-modal';
                modal.style = `
                    position: fixed; inset: 0; z-index: 999999999 !important;
                    background: rgba(15, 23, 42, 0.5); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
                    display: flex; align-items: center; justify-content: center;
                    padding: 16px; font-family: 'Outfit', sans-serif;
                    animation: fadeIn 0.3s cubic-bezier(0.16, 1, 0.3, 1);
                `;
                
                modal.innerHTML = `
                    <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 28px; width: 100%; max-width: 530px; max-height: 92vh; display: flex; flex-direction: column; box-shadow: 0 25px 70px rgba(0,0,0,0.18), inset 0 1px 0 rgba(255,255,255,0.8); position: relative; overflow: hidden; animation: slideUp 0.35s cubic-bezier(0.16, 1, 0.3, 1);">
                        
                        <!-- Reading Progress Bar at the top edge -->
                        <div id="blog-modal-progress-bar" style="position: absolute; top: 0; left: 0; width: 0%; height: 4px; background: linear-gradient(90deg, #84cc16, #CCFF00); z-index: 1000; transition: width 0.08s ease-out;"></div>

                        <!-- Sticky Frosted Glass Top Navigation Bar -->
                        <div style="position: absolute; top: 14px; left: 14px; right: 14px; z-index: 999; display: flex; align-items: center; justify-content: space-between; pointer-events: none;">
                            <!-- Left Controls Pill -->
                            <div style="display: flex; align-items: center; gap: 4px; background: rgba(255, 255, 255, 0.92); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px); padding: 5px 8px; border-radius: 999px; border: 1px solid #e2e8f0; box-shadow: 0 4px 14px rgba(0,0,0,0.1); pointer-events: auto;">
                                <button id="blog-modal-share-btn"
                                        style="background: transparent; border: none; color: #475569; width: 34px; height: 34px; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);"
                                        onmouseover="this.style.background='rgba(56, 189, 248, 0.15)';this.style.color='#0284c7';this.style.transform='scale(1.15)';"
                                        onmouseout="this.style.background='transparent';this.style.color='#475569';this.style.transform='scale(1)';"
                                        title="Compartir Noticia">
                                    <i class="fas fa-share-nodes" style="font-size: 0.95rem;"></i>
                                </button>

                                <button id="blog-modal-whatsapp-btn"
                                        style="background: transparent; border: none; color: #16a34a; width: 34px; height: 34px; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);"
                                        onmouseover="this.style.background='rgba(37, 211, 102, 0.18)';this.style.transform='scale(1.15)';"
                                        onmouseout="this.style.background='transparent';this.style.transform='scale(1)';"
                                        title="Compartir por WhatsApp">
                                    <i class="fab fa-whatsapp" style="font-size: 1.05rem;"></i>
                                </button>

                                <button id="blog-modal-save-btn"
                                        style="background: transparent; border: none; color: ${this.isPostSaved(postId) ? '#65a30d' : '#64748b'}; width: 34px; height: 34px; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);"
                                        onmouseover="this.style.background='#f1f5f9';this.style.transform='scale(1.15)';"
                                        onmouseout="this.style.background='transparent';this.style.transform='scale(1)';"
                                        title="${this.isPostSaved(postId) ? 'Guardado en favoritas' : 'Guardar en favoritas'}">
                                    <i class="${this.isPostSaved(postId) ? 'fas' : 'far'} fa-bookmark" style="font-size: 0.95rem;"></i>
                                </button>
                            </div>

                            <!-- Right Close Button -->
                            <button id="blog-modal-close-btn"
                                    style="background: rgba(255, 255, 255, 0.92); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px); border: 1px solid #e2e8f0; color: #0f172a; width: 42px; height: 42px; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1); box-shadow: 0 4px 14px rgba(0,0,0,0.1); pointer-events: auto;"
                                    onmouseover="this.style.background='#f1f5f9';this.style.borderColor='#cbd5e1';this.style.color='#0f172a';this.style.transform='scale(1.1) rotate(90deg)';"
                                    onmouseout="this.style.background='rgba(255, 255, 255, 0.92)';this.style.borderColor='#e2e8f0';this.style.color='#0f172a';this.style.transform='scale(1) rotate(0deg)';"
                                    title="Cerrar Noticia">
                                <i class="fas fa-times" style="font-size: 1rem; font-weight: 900;"></i>
                            </button>
                        </div>

                        <!-- Content Scrollable Body -->
                        <div id="blog-post-content-area" style="position: relative; z-index: 2; overflow-y: auto; -webkit-overflow-scrolling: touch; flex: 1; scroll-behavior: smooth; background: #ffffff;">
                            
                            <!-- Cinematic Hero Image Header -->
                            <div style="background-image: url('${articleImg}'); background-size: cover; background-position: center; height: 235px; position: relative; overflow: hidden; flex-shrink: 0;">
                                <!-- Smooth gradient overlay a blanco -->
                                <div style="position: absolute; inset: 0; background: linear-gradient(180deg, rgba(15, 23, 42, 0.15) 0%, rgba(255, 255, 255, 0.5) 70%, #ffffff 100%);"></div>

                                <!-- Live Category & Read Time Pills -->
                                <div style="position: absolute; bottom: 18px; left: 20px; display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                                    <span style="display: inline-flex; align-items: center; gap: 6px; font-size: 0.62rem; font-weight: 900; letter-spacing: 0.8px; color: #000000; background: ${catColor}; padding: 4px 10px; border-radius: 999px; text-transform: uppercase; box-shadow: 0 2px 10px ${catColor}50;">
                                        <i class="fas fa-bolt" style="font-size: 0.6rem;"></i>
                                        ${post.category || 'REVISTA SOMOSPADEL'}
                                    </span>
                                    <span style="display: inline-flex; align-items: center; gap: 5px; font-size: 0.65rem; color: #0f172a; background: rgba(255,255,255,0.92); backdrop-filter: blur(8px); padding: 4px 10px; border-radius: 999px; border: 1px solid #e2e8f0; font-weight: 700;">
                                        <i class="far fa-clock" style="color: #0284c7;"></i> ${post.readTime || '3 MIN'} LECTURA
                                    </span>
                                </div>

                                <!-- 3D Holographic Emoji Floating Badge -->
                                <div class="blog-modal-emoji-badge" style="position: absolute; bottom: 14px; right: 20px; width: 48px; height: 48px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 1.7rem; background: #ffffff; border: 2px solid #e2e8f0; box-shadow: 0 8px 24px rgba(0,0,0,0.12); z-index: 2; animation: badgePop 0.45s cubic-bezier(0.175, 0.885, 0.32, 1.275) both 0.15s;">
                                    ${post.emoji || '🎾'}
                                </div>
                            </div>

                            <!-- Editorial Article Container (Estilo Periódico La Vanguardia) -->
                            <div style="padding: 18px 24px 28px; background: #fdfcf9;">
                                <!-- Editorial Meta Subheader -->
                                <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; padding-bottom: 8px; border-bottom: 1px solid #d8d4ca; font-size: 0.68rem; color: #475569; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;">
                                    <span style="display: flex; align-items: center; gap: 6px; color: #00205b; font-weight: 900;">
                                        <i class="fas fa-newspaper"></i>
                                        <span>SomosPádel Journal · Barcelona</span>
                                    </span>
                                    <span style="display: flex; align-items: center; gap: 5px;">
                                        <i class="far fa-calendar-alt"></i>
                                        <span>${post.date || 'Edición 2026-2027'}</span>
                                    </span>
                                </div>

                                <!-- Article Headline -->
                                <h2 style="color: #0f172a; font-family: 'Playfair Display', Georgia, 'Times New Roman', serif; font-weight: 900; font-size: 1.56rem; line-height: 1.18; margin: 0 0 14px 0; letter-spacing: -0.3px;">
                                    ${post.title}
                                </h2>

                                <!-- Visual Accent Divider (Filete doble de prensa) -->
                                <div style="border-top: 2px solid #00205b; border-bottom: 1px solid #cbd5e1; height: 4px; width: 72px; margin-bottom: 18px;"></div>

                                <!-- Formatted Editorial Content -->
                                <div class="sp-editorial-body sp-lv-article-body" style="margin: 0 0 24px 0; word-break: break-word;">
                                    ${formattedContent}
                                </div>

                                <!-- Interactive Action Module (if any) -->
                                ${interactiveActionHtml}

                                <!-- Community Reactions Interactive Bar -->
                                <div style="margin: 24px 0 20px; padding: 16px 18px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 20px;">
                                    <div style="font-size: 0.70rem; font-weight: 900; color: #64748b; letter-spacing: 0.8px; text-transform: uppercase; margin-bottom: 12px; display: flex; align-items: center; justify-content: space-between;">
                                        <span>¿QUÉ TE HA PARECIDO ESTA CRÓNICA?</span>
                                        <span style="color: #65a30d; font-size: 0.65rem; font-weight: 950;">SOMOSPADEL FEEDBACK</span>
                                    </div>
                                    <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px;">
                                        <button id="blog-react-btn-fire"
                                                style="background: ${isVoted('fire') ? '#fff7ed' : '#ffffff'}; border: 1px solid ${isVoted('fire') ? '#ea580c' : '#e2e8f0'}; color: #0f172a; padding: 9px 8px; border-radius: 14px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px; font-size: 0.78rem; font-weight: 800; box-shadow: 0 1px 3px rgba(0,0,0,0.03); transition: all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);">
                                            <span>🔥</span>
                                            <span style="color: #334155; font-size: 0.72rem;">Me sirve</span>
                                            <span id="blog-react-count-fire" style="color: #ea580c; font-weight: 950; font-size: 0.76rem;">${fireCount}</span>
                                        </button>

                                        <button id="blog-react-btn-top"
                                                style="background: ${isVoted('top') ? '#f7fee7' : '#ffffff'}; border: 1px solid ${isVoted('top') ? '#84cc16' : '#e2e8f0'}; color: #0f172a; padding: 9px 8px; border-radius: 14px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px; font-size: 0.78rem; font-weight: 800; box-shadow: 0 1px 3px rgba(0,0,0,0.03); transition: all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);">
                                            <span>👏</span>
                                            <span style="color: #334155; font-size: 0.72rem;">Top</span>
                                            <span id="blog-react-count-top" style="color: #65a30d; font-weight: 950; font-size: 0.76rem;">${topCount}</span>
                                        </button>

                                        <button id="blog-react-btn-brutal"
                                                style="background: ${isVoted('brutal') ? '#f0f9ff' : '#ffffff'}; border: 1px solid ${isVoted('brutal') ? '#0284c7' : '#e2e8f0'}; color: #0f172a; padding: 9px 8px; border-radius: 14px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px; font-size: 0.78rem; font-weight: 800; box-shadow: 0 1px 3px rgba(0,0,0,0.03); transition: all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);">
                                            <span>💡</span>
                                            <span style="color: #334155; font-size: 0.72rem;">Brutal</span>
                                            <span id="blog-react-count-brutal" style="color: #0284c7; font-weight: 950; font-size: 0.76rem;">${brutalCount}</span>
                                        </button>
                                    </div>
                                </div>

                                <!-- Bloque de Firma y Aval del Coach SomosPadel Academy -->
                                <div style="margin: 22px 0 18px; padding: 16px; background: linear-gradient(135deg, #f7fee7 0%, #f8fafc 100%); border: 1px solid #d9f99d; border-radius: 20px; display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; box-shadow: 0 4px 16px rgba(0,0,0,0.04);">
                                    <div style="display: flex; align-items: center; gap: 12px;">
                                        <div style="width: 44px; height: 44px; border-radius: 50%; background: linear-gradient(135deg, #CCFF00 0%, #10b981 100%); display: flex; align-items: center; justify-content: center; color: #0f172a; font-size: 1.2rem; font-weight: 950; box-shadow: 0 4px 16px rgba(132,204,22,0.3); flex-shrink: 0;">
                                            <i class="fas fa-medal"></i>
                                        </div>
                                        <div>
                                            <div style="font-size: 0.86rem; font-weight: 950; color: #0f172a; letter-spacing: 0.2px;">Alex Coscolín</div>
                                            <div style="font-size: 0.70rem; color: #4d7c0f; font-weight: 800; letter-spacing: 0.5px;">HEAD COACH & DIRECCIÓN TÉCNICA</div>
                                            <div style="font-size: 0.65rem; color: #64748b;">SomosPádel Barcelona Academy</div>
                                        </div>
                                    </div>
                                    <button id="blog-modal-coach-wa-btn"
                                            style="background: #25D366; color: #ffffff; border: none; font-weight: 950; font-size: 0.76rem; padding: 10px 16px; border-radius: 12px; cursor: pointer; display: inline-flex; align-items: center; gap: 7px; box-shadow: 0 4px 14px rgba(37,211,102,0.25); transition: all 0.2s ease;"
                                            onmouseover="this.style.transform='scale(1.05) translateY(-1px)';"
                                            onmouseout="this.style.transform='scale(1) translateY(0)';"
                                            title="Enviar por WhatsApp a mi pareja de pádel">
                                        <i class="fab fa-whatsapp" style="font-size: 0.98rem;"></i> COMPARTIR CON MI PAREJA
                                    </button>
                                </div>

                                <!-- Editorial Footer & Clean Signature -->
                                <div style="display: flex; justify-content: space-between; align-items: center; padding-top: 18px; border-top: 1px solid #e2e8f0; font-size: 0.70rem; color: #94a3b8; font-weight: 700;">
                                    <span>Publicado: ${post.date || 'Recientemente'}</span>
                                    <span style="color: #4d7c0f; font-weight: 950; letter-spacing: 0.8px; display: flex; align-items: center; gap: 5px;">
                                        <i class="fas fa-check-circle" style="color: #65a30d; font-size: 0.75rem;"></i> SOMOSPADEL BCN JOURNAL
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                    <style>
                        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
                        @keyframes slideUp { from { transform: translateY(32px) scale(0.97); opacity: 0; } to { transform: translateY(0) scale(1); opacity: 1; } }
                        @keyframes badgePop {
                            from { transform: scale(0) rotate(-20deg); opacity: 0; }
                            to { transform: scale(1) rotate(0deg); opacity: 1; }
                        }
                        .sp-editorial-body p { margin-bottom: 14px; }
                        .sp-editorial-body strong { color: #0f172a; font-weight: 800; }
                        .sp-editorial-body ul { margin: 10px 0 14px 20px; padding: 0; }
                        .sp-editorial-body li { margin-bottom: 6px; }
                        #blog-post-content-area::-webkit-scrollbar { width: 5px; }
                        #blog-post-content-area::-webkit-scrollbar-track { background: #f8fafc; }
                        #blog-post-content-area::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
                        #blog-post-content-area::-webkit-scrollbar-thumb:hover { background: #84cc16; }
                    </style>
                `;
                document.body.appendChild(modal);

                // Potenciar lector con Audio-Crónica (TTS), ajuste de fuente, XP de lectura y Sigue Leyendo
                if (window.JournalExperience && typeof window.JournalExperience.enhanceReaderModal === 'function') {
                    window.JournalExperience.enhanceReaderModal(modal, post, formattedContent);
                }

                // Sincronizar barra de progreso de lectura superior con el scroll del usuario
                const contentArea = modal.querySelector('#blog-post-content-area');
                const progressBar = modal.querySelector('#blog-modal-progress-bar');
                if (contentArea && progressBar) {
                    contentArea.addEventListener('scroll', () => {
                        const scrollTop = contentArea.scrollTop;
                        const scrollHeight = contentArea.scrollHeight - contentArea.clientHeight;
                        const progress = scrollHeight > 0 ? (scrollTop / scrollHeight) * 100 : 0;
                        progressBar.style.width = `${Math.min(100, Math.max(0, progress))}%`;
                    });
                }

                // Asignar manejadores de eventos directos
                const closeBtn = modal.querySelector('#blog-modal-close-btn');
                if (closeBtn) {
                    closeBtn.addEventListener('click', (e) => {
                        e.stopPropagation();
                        modal.remove();
                    });
                }

                const shareBtn = modal.querySelector('#blog-modal-share-btn');
                if (shareBtn) {
                    shareBtn.addEventListener('click', (e) => {
                        e.stopPropagation();
                        this.shareBlogPost(postId, post.title, articleImg);
                    });
                }

                const waBtn = modal.querySelector('#blog-modal-whatsapp-btn');
                if (waBtn) {
                    waBtn.addEventListener('click', (e) => {
                        e.stopPropagation();
                        this.shareToWhatsApp(postId, post.title, e, articleImg);
                    });
                }

                const coachWaBtn = modal.querySelector('#blog-modal-coach-wa-btn');
                if (coachWaBtn) {
                    coachWaBtn.addEventListener('click', (e) => {
                        e.stopPropagation();
                        this.shareToWhatsApp(postId, post.title, e, articleImg);
                    });
                }

                const saveBtn = modal.querySelector('#blog-modal-save-btn');
                if (saveBtn) {
                    saveBtn.addEventListener('click', (e) => {
                        e.stopPropagation();
                        this.toggleSaveBlogPost(postId, e);
                        const isNowSaved = this.isPostSaved(postId);
                        saveBtn.style.color = isNowSaved ? '#CCFF00' : '#cbd5e1';
                        const icon = saveBtn.querySelector('i');
                        if (icon) icon.className = isNowSaved ? 'fas fa-bookmark' : 'far fa-bookmark';
                    });
                }

                // Lógica de reacciones de la comunidad interactivas
                const setupReaction = (btnId, countId, type, color, bgRgba) => {
                    const btn = modal.querySelector(btnId);
                    const countEl = modal.querySelector(countId);
                    if (!btn || !countEl) return;

                    btn.addEventListener('click', (e) => {
                        e.stopPropagation();
                        const votedKey = `sp_blog_voted_${postId}_${type}`;
                        const countKey = safeReactKey(type);
                        let currentCount = parseInt(countEl.textContent, 10) || 0;
                        const alreadyVoted = localStorage.getItem(votedKey) === 'true';

                        if (!alreadyVoted) {
                            currentCount += 1;
                            localStorage.setItem(votedKey, 'true');
                            localStorage.setItem(countKey, currentCount.toString());
                            btn.style.background = bgRgba;
                            btn.style.borderColor = color;
                            btn.style.transform = 'scale(1.15)';
                            setTimeout(() => { btn.style.transform = 'scale(1)'; }, 200);
                        } else {
                            currentCount = Math.max(0, currentCount - 1);
                            localStorage.removeItem(votedKey);
                            localStorage.setItem(countKey, currentCount.toString());
                            btn.style.background = 'rgba(255, 255, 255, 0.04)';
                            btn.style.borderColor = 'rgba(255, 255, 255, 0.1)';
                        }
                        countEl.textContent = currentCount;
                    });
                };

                setupReaction('#blog-react-btn-fire', '#blog-react-count-fire', 'fire', '#ff6b00', 'rgba(255, 107, 0, 0.22)');
                setupReaction('#blog-react-btn-top', '#blog-react-count-top', 'top', '#CCFF00', 'rgba(204, 255, 0, 0.22)');
                setupReaction('#blog-react-btn-brutal', '#blog-react-count-brutal', 'brutal', '#38bdf8', 'rgba(56, 189, 248, 0.22)');

                const modesBtn = modal.querySelector('#blog-modal-modes-action-btn');
                if (modesBtn) {
                    modesBtn.addEventListener('click', (e) => {
                        e.stopPropagation();
                        modal.remove();
                        if (typeof window.showGameModesModal === 'function') {
                            const targetTab = (postId && (postId.includes('suiz') || postId.includes('swiss')))
                                ? 'suizo'
                                : ((postId && postId.includes('twister')) ? 'twister' : 'pareja');
                            window.showGameModesModal(targetTab);
                        }
                    });
                }

                const teamsBtn = modal.querySelector('#blog-modal-teams-action-btn');
                if (teamsBtn) {
                    teamsBtn.addEventListener('click', (e) => {
                        e.stopPropagation();
                        modal.remove();
                        if (window.Router && typeof window.Router.navigate === 'function') {
                            window.Router.navigate('teams');
                        }
                    });
                }

                const rankingBtn = modal.querySelector('#blog-modal-ranking-action-btn');
                if (rankingBtn) {
                    rankingBtn.addEventListener('click', (e) => {
                        e.stopPropagation();
                        modal.remove();
                        const top10El = document.querySelector('.top10-elite-card-container') || document.getElementById('dsbl-nav-inicio');
                        if (top10El) {
                            top10El.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        }
                    });
                }

                const futBtn = modal.querySelector('#blog-modal-fut-action-btn');
                if (futBtn) {
                    futBtn.addEventListener('click', (e) => {
                        e.stopPropagation();
                        modal.remove();
                        if (window.Router && typeof window.Router.navigate === 'function') {
                            window.Router.navigate('profile');
                        }
                    });
                }

                const weatherBtn = modal.querySelector('#blog-modal-weather-action-btn');
                if (weatherBtn) {
                    weatherBtn.addEventListener('click', (e) => {
                        e.stopPropagation();
                        modal.remove();

                        // 1. Abrir de inmediato el Radar Meteorológico Táctico en Vivo
                        if (window.EventWeatherModal && typeof window.EventWeatherModal.open === 'function') {
                            window.EventWeatherModal.open({ court: 'El Prat', name: 'SomosPádel Club Barcelona' });
                            return;
                        }

                        // 2. Navegar a la pestaña Clima & Radar de eventos
                        if (window.Router && typeof window.Router.navigate === 'function') {
                            window.Router.navigate('clima');
                        } else if (window.EventsController && typeof window.EventsController.setTab === 'function') {
                            window.EventsController.setTab('meteo');
                        } else if (typeof window.showWeatherDetails === 'function') {
                            window.showWeatherDetails();
                        } else {
                            const weatherCard = document.querySelector('.weather-card-container') || document.querySelector('.weather-intel-badge');
                            if (weatherCard) {
                                weatherCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
                            }
                        }
                    });
                }

                // Cerrar modal al hacer click fuera de la tarjeta de contenido para UX impecable
                modal.onclick = (e) => {
                    if (e.target === modal) {
                        modal.remove();
                    }
                };
            } catch (err) {
                console.error("Error al abrir blog post:", err);
            }
        }

        renderWeatherCard(city, temp, icon, details = {}, isPropitious = true) {
            const safeCityId = city.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "-");
            const intel = details.intel || { score: 100, ballSpeed: '--', recommendation: 'Sincronizando meteorología...', gripStatus: '--' };
            const statusLabel = isPropitious ? 'ÓPTIMO' : 'ADVERSO';
            const statusColor = isPropitious ? '#00E36D' : '#FF2D55';
            const rainProb = parseInt(details.rain) || 0;
            const isRaining = rainProb > 30;

            let cardBg = 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)';
            let weatherOverlay = '';

            if (isRaining) {
                cardBg = 'linear-gradient(135deg, #1e1b4b 0%, #0f172a 100%)';
                weatherOverlay = `
                <div style="position: absolute; inset: 0; pointer-events: none; opacity: 0.4;">
                    <div style="
                            position: absolute; inset: -100% 0 0 0;
                            background-image: linear-gradient(to bottom, rgba(59,130,246,0) 0%, rgba(59,130,246,0.4) 50%, rgba(59,130,246,0) 100%);
                            background-size: 2px 50px;
                            animation: rainFall 0.6s linear infinite;
                        "></div>
                    </div>
                `;
            } else if (isPropitious) {
                cardBg = 'linear-gradient(135deg, #3f6212 0%, #022c22 100%)';
                weatherOverlay = `<div style="position: absolute; top: -60px; right: -60px; width: 250px; height: 250px; background: radial-gradient(circle, rgba(253, 224, 71, 0.15) 0%, transparent 70%); filter: blur(20px); animation: sunPulse 6s ease-in-out infinite; pointer-events: none;"></div>`;
            } else {
                cardBg = 'linear-gradient(135deg, #334155 0%, #0f172a 100%)';
            }

            return `
                <style>
                    @keyframes rainFall { 0% { transform: translateY(0); } 100% { transform: translateY(100%); } }
                    @keyframes sunPulse { 0%, 100% { transform: scale(1); opacity: 0.5; } 50% { transform: scale(1.2); opacity: 0.8; } }
                    @keyframes textSlideIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
                </style>
                <div style="
                    background: ${cardBg}; background-size: 200% 200%; animation: cardShine 10s ease infinite;
                    border: 1px solid rgba(255,255,255,0.1); border-radius: 32px; padding: 24px 20px;
                    display: flex; flex-direction: column; gap: 12px; box-shadow: 0 20px 40px rgba(0,0,0,0.6);
                    position: relative; overflow: hidden; min-height: auto;
                ">
                    ${weatherOverlay}
                    <div style="display: flex; justify-content: space-between; align-items: flex-start; position: relative; z-index: 2;">
                        <div style="font-size: 3.5rem; line-height: 1; filter: drop-shadow(0 5px 15px rgba(0,0,0,0.3)); animation: weatherFloat 5s ease-in-out infinite;">${icon}</div>
                        <div style="text-align: right;">
                            <div style="background: rgba(0,0,0,0.3); color: ${statusColor}; padding: 6px 14px; border-radius: 12px; font-size: 0.65rem; font-weight: 950; border: 1px solid ${statusColor}40; margin-bottom: 6px; box-shadow: 0 0 15px ${statusColor}20; backdrop-filter: blur(4px);">${statusLabel}</div>
                            <div style="font-size: 0.6rem; color: white; opacity: 0.6; font-weight: 800; letter-spacing: 1px;">SCORE ${intel.score}%</div>
                        </div>
                    </div>
                    <div style="position: relative; z-index: 2; margin-top: 10px; animation: textSlideIn 0.5s ease-out; display: flex; justify-content: space-between; align-items: flex-end;">
                        <div>
                            <div style="color: white; font-weight: 950; font-size: 2.8rem; line-height: 0.9; letter-spacing: -2px; text-shadow: 0 5px 10px rgba(0,0,0,0.5);">${temp}</div>
                            <div style="color: rgba(255,255,255,0.7); font-size: 0.8rem; font-weight: 900; text-transform: uppercase; letter-spacing: 2px; margin-top: 5px;">${city}</div>
                        </div>
                        <button onclick="event.stopPropagation(); window.DashboardView.toggleWeatherDetails('${safeCityId}')" 
                                id="weather-btn-${safeCityId}" 
                                style="background: rgba(255,255,255,0.12); border: 1px solid rgba(255,255,255,0.25); color: white; border-radius: 12px; padding: 6px 12px; font-size: 0.65rem; font-weight: 900; cursor: pointer; display: flex; align-items: center; gap: 4px; transition: all 0.2s; backdrop-filter: blur(4px);">
                            Ver más <i class="fas fa-chevron-down" id="weather-icon-${safeCityId}"></i>
                        </button>
                    </div>
                    <div id="weather-details-${safeCityId}" style="display: none; flex-direction: column; gap: 10px; margin-top: 15px; background: rgba(255, 255, 255, 0.05); border-radius: 20px; padding: 15px; border: 1px solid rgba(255,255,255,0.05); position: relative; z-index: 2; backdrop-filter: blur(5px); animation: textSlideIn 0.7s ease-out;">
                        <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(255,255,255,0.05); padding-bottom: 8px;">
                            <span style="font-size: 0.55rem; color: rgba(255,255,255,0.6); font-weight: 800; text-transform: uppercase; display:flex; align-items:center; gap:6px;"><i class="fas fa-bolt" style="color:#fbbf24;"></i> VELOCIDAD BOLA</span>
                            <span style="font-size: 0.7rem; color: #fbbf24; font-weight: 950; text-shadow: 0 0 10px rgba(251, 191, 36, 0.3);">${intel.ballSpeed}</span>
                        </div>
                        <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(255,255,255,0.05); padding-bottom: 8px;">
                            <span style="font-size: 0.55rem; color: rgba(255,255,255,0.6); font-weight: 800; text-transform: uppercase; display:flex; align-items:center; gap:6px;"><i class="fas fa-wind" style="color:#0ea5e9;"></i> VIENTO</span>
                            <span style="font-size: 0.7rem; color: white; font-weight: 900;">${details.wind || '--'}</span>
                        </div>
                        <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(255,255,255,0.05); padding-bottom: 8px;">
                            <span style="font-size: 0.55rem; color: rgba(255,255,255,0.6); font-weight: 800; text-transform: uppercase; display:flex; align-items:center; gap:6px;"><i class="fas fa-tint" style="color:#38bdf8;"></i> HUMEDAD</span>
                            <span style="font-size: 0.7rem; color: white; font-weight: 900;">${details.hum || '--'}</span>
                        </div>
                        <div style="display: flex; justify-content: space-between; align-items: center;">
                            <span style="font-size: 0.55rem; color: rgba(255,255,255,0.6); font-weight: 800; text-transform: uppercase; display:flex; align-items:center; gap:6px;"><i class="fas fa-hand-rock" style="color:#00E36D;"></i> AGARRE PISTA</span>
                            <span style="font-size: 0.7rem; color: #00E36D; font-weight: 950;">${intel.gripStatus || 'ÓPTIMO'}</span>
                        </div>
                    </div>
                    <div id="weather-insight-${safeCityId}" style="display: none; margin-top: 12px; padding: 12px 14px; background: rgba(0,0,0,0.2); border-radius: 16px; border-left: 3px solid ${statusColor}; animation: textSlideIn 0.8s ease-out;">
                        <div style="display: flex; align-items: center; gap: 6px; margin-bottom: 5px;">
                            <i class="fas fa-brain" style="font-size: 0.65rem; color: ${statusColor}; opacity: 0.9;"></i>
                            <span style="font-size: 0.55rem; font-weight: 950; color: ${statusColor}; letter-spacing: 0.5px; text-transform: uppercase;">INSIGHT TÁCTICO</span>
                        </div>
                        <p style="margin: 0; font-size: 0.7rem; color: rgba(255,255,255,0.7); font-weight: 600; line-height: 1.4;">
                            ${intel.recommendation.replace('la IA', 'el sistema').replace('predictivo', 'estimado')}
                        </p>
                    </div>
                </div>
            `;
        }

        renderAgendaWidget(myEvents) {
            if (myEvents.length === 0) {
                return `
                <div style="min-width: 100%; background: var(--bg-card); border-radius: 32px; padding: 50px 30px; text-align: center; border: 1px solid var(--border-subtle); box-shadow: var(--shadow-lg);">
                        <div style="width: 80px; height: 80px; background: var(--bg-app); border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 25px; border: 1px solid var(--border-subtle);">
                            <i class="fas fa-calendar-plus" style="font-size: 2.2rem; color: #cbd5e1;"></i>
                        </div>
                        <h3 style="color: var(--text-primary); font-weight: 950; font-size: 1.25rem; margin-bottom: 10px; letter-spacing: -0.5px;">SIN PLANES PRÓXIMOS</h3>
                        <p style="color: var(--text-secondary); font-size: 0.85rem; margin-bottom: 25px; font-weight: 600; line-height: 1.5;">Apúntate a una americana para<br>empezar a sumar en el ranking.</p>
                        <button onclick="Router.navigate('entrenos')" class="btn-3d primary" style="width: auto; padding: 14px 28px;">EXPLORAR EVENTOS</button>
                    </div >
                `;
            }

            return myEvents.map(am => `
                <div class="agenda-card" onclick="window.ControlTowerView?.prepareLoad('${am.id}'); Router.navigate('live');" style="min-width: 280px; background: var(--bg-card); border-radius: 32px; border: 1px solid var(--border-subtle); padding: 24px; scroll-snap-align: center; position: relative; box-shadow: var(--shadow-md); transition: all 0.2s; cursor: pointer;">
                    <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; pointer-events: none;">
                        <div style="color: var(--brand-neon); background: var(--brand-navy); padding: 4px 12px; border-radius: 10px; font-size: 0.7rem; font-weight: 950; letter-spacing: 1px; text-transform: uppercase;">${this.formatDateShort(am.date)}</div>
                        ${am.status === 'live' ?
                    `<div style="background: rgba(255, 45, 85, 0.2); color: #FF2D55; padding: 4px 10px; border-radius: 8px; font-size: 0.6rem; font-weight: 900; animation: blink 1s infinite; border: 1px solid #FF2D55;">EN VIVO 🔴</div>` :
                    `<div style="background: rgba(6, 182, 212, 0.1); color: var(--brand-accent); padding: 4px 10px; border-radius: 8px; font-size: 0.6rem; font-weight: 900;">CONFIRMADO</div>`
                }
                    </div>
                    <h4 style="margin: 0; color: var(--text-primary); font-size: 1.3rem; font-weight: 950; letter-spacing: -0.5px; line-height: 1.2; pointer-events: none;">${this.formatEventName(am.name, am)}</h4>
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 25px; padding-top: 15px; border-top: 1px solid var(--border-subtle); pointer-events: none;">
                        <span style="color: var(--text-secondary); font-size: 0.85rem; font-weight: 800;"><i class="far fa-clock" style="color: var(--brand-neon); margin-right: 8px;"></i> ${am.time}</span>
                        <div style="width: 36px; height: 36px; background: var(--brand-navy); border-radius: 12px; display: flex; align-items: center; justify-content: center; color: white; font-size: 0.9rem; box-shadow: var(--shadow-sm);">
                            <i class="fas fa-chevron-right"></i>
                        </div>
                    </div>
                </div>`
            ).join('');
        }

        renderSmartHero(context, userLevel) {
            // SLIDE: VIBRANT GLASS HERO
            let pillText = "INSCRIPCIÓN ABIERTA";
            let btnText = "APUNTARME AHORA";
            let btnClass = "primary";
            let logoText = "AMERICANAS";
            let explainerText = "¡Quedan pocas plazas! No te quedes fuera hoy.";
            let heroImage = "img/ball_hero.jpg";
            let overlayColor = "linear-gradient(135deg, rgba(15, 23, 42, 0.95), rgba(30, 64, 175, 0.7))";

            if (context.status === 'UPCOMING_EVENT') {
                pillText = "ESTÁS INSCRITO";
                btnText = "VER DETALLES";
                btnClass = "navy";
                logoText = "MI PLAZA";
                explainerText = "¡Prepárate! Tu próximo reto está a punto de empezar.";
                overlayColor = "linear-gradient(135deg, rgba(2, 6, 23, 0.95), rgba(6, 182, 212, 0.7))";
            } else if (context.status === 'FINISHED') {
                pillText = "EVENTO FINALIZADO";
                btnText = "VER RESUMEN";
                btnClass = "secondary";
                logoText = "HISTORY";
                explainerText = "Consulta los resultados y revive los mejores momentos.";
                overlayColor = "linear-gradient(135deg, rgba(31, 41, 55, 0.95), rgba(107, 114, 128, 0.7))";
            } else if (context.status === 'LIVE_MATCH') {
                pillText = "¡ESTÁS EN PISTA!";
                btnText = "MARCADOR EN VIVO";
                btnClass = "primary";
                logoText = "LIVE NOW";
                explainerText = "Tu partido está en progreso. ¡A por todas!";
                overlayColor = "linear-gradient(135deg, rgba(225, 29, 72, 0.95), rgba(204, 255, 0, 0.4))";
            }

            return `
                <div class="vibrant-hero-card" onclick="Router.navigate('live')" style="background: ${overlayColor}; backdrop-filter: var(--backdrop-blur); border-radius: 32px; border: 1px solid rgba(255, 255, 255, 0.1); padding: 0; margin-bottom: 30px; overflow: hidden; box-shadow: var(--shadow-xl); position: relative;">
                    <div style="height: 160px; background: url('${heroImage}') center/cover; position: relative;">
                        <div style="position: absolute; inset: 0; background: linear-gradient(to bottom, transparent, rgba(0,0,0,0.6));"></div>
                        <div style="position: absolute; top: 20px; left: 20px; background: var(--brand-neon); padding: 6px 16px; border-radius: 12px; font-weight: 950; color: #000; font-size: 0.75rem; box-shadow: var(--shadow-neon); letter-spacing: 1px;">
                            ${pillText}
                        </div>
                    </div>

                    <div style="padding: 28px; color: white;">
                        <div style="display: flex; justify-content: space-between; align-items: flex-start;">
                            <div>
                                <h4 style="margin: 0; font-size: 0.8rem; font-weight: 900; color: var(--brand-neon); text-transform: uppercase; letter-spacing: 2px;">${logoText}</h4>
                                <h2 style="margin: 8px 0 0; font-size: 1.8rem; font-weight: 950; line-height: 1.1; letter-spacing: -0.5px;">${context.eventName || 'Americana Hoy'}</h2>
                            </div>
                            <div style="text-align: right;">
                                <div style="font-size: 1.3rem; font-weight: 950; color: var(--brand-neon);">${context.eventTime || context.matchTime || '18:00'}</div>
                                <div style="font-size: 0.75rem; font-weight: 700; opacity: 0.7; letter-spacing: 1px;">${context.matchDay || 'HOY'}</div>
                            </div>
                        </div>

                        <p style="margin: 20px 0 25px; font-size: 0.95rem; color: rgba(255,255,255,0.9); line-height: 1.5; font-weight: 500;">
                            ${explainerText}
                        </p>

                        <button class="btn-3d ${btnClass}" style="margin-top: 0; font-size: 1.1rem; height: 60px;">
                            ${btnText} <i class="fas fa-chevron-right" style="margin-left: 10px; font-size: 0.9rem;"></i>
                        </button>
                    </div>
                </div>`;
        }

        /**
         * SISTEMA CROMÁTICO INTELIGENTE POR CATEGORÍA DE EVENTO
         * Retorna la identidad visual deportiva premium según la naturaleza de la actividad
         * @param {Object} evt 
         * @returns {Object} Tema completo con colores, gradientes, bordes, badges e iconos
         */
        getEventCategoryTheme(evt) {
            if (!evt) {
                return {
                    categoryName: 'open',
                    badgeText: '🏆 OPEN',
                    badgeBg: '#0284c7',
                    badgeTextColor: '#ffffff',
                    badgeShadow: 'box-shadow: 0 0 14px rgba(2, 132, 199, 0.5);',
                    iconHtml: '<i class="fas fa-trophy" style="color: #38bdf8;"></i>',
                    cardBg: 'linear-gradient(145deg, #071629 0%, #0e2746 100%)',
                    cardBorder: '1px solid rgba(56, 189, 248, 0.3)',
                    ctaColor: '#38bdf8',
                    targetRoute: 'americanas',
                    accentColor: '#38bdf8'
                };
            }

            const type = (evt.type || evt.event_type || evt.eventType || '').toLowerCase();
            const name = (evt.name || evt.title || evt.eventName || evt.tournamentName || '').toLowerCase();
            const format = (evt.format || evt.mode || '').toLowerCase();
            const cat = (evt.category || '').toLowerCase();
            const gender = (evt.gender || evt.sexo || '').toLowerCase();
            const combined = `${type} ${name} ${format} ${cat} ${gender}`;

            // 1. 🎾 Entreno / Pozo / Clase Técnica
            if (
                type === 'entreno' || type === 'pozo' || type === 'clase' ||
                combined.includes('entreno') || combined.includes('entrenamiento') ||
                combined.includes('pozo') || combined.includes('clase') ||
                combined.includes('tecnica') || combined.includes('técnica')
            ) {
                const isFem = combined.includes('femenin') || combined.includes('chicas') || cat === 'female' || gender === 'f';
                const isMix = combined.includes('mixt') || cat === 'mixed' || gender === 'mxt';
                const isMasc = combined.includes('masculin') || combined.includes('chicos') || cat === 'male' || gender === 'm';

                if (isFem) {
                    return {
                        categoryName: 'entreno',
                        badgeText: '🌸 ENTRENO FEM',
                        badgeBg: '#d946ef',
                        badgeTextColor: '#ffffff',
                        badgeShadow: 'box-shadow: 0 0 14px rgba(217, 70, 239, 0.5);',
                        iconHtml: '<i class="fas fa-crown" style="color: #d946ef;"></i>',
                        cardBg: 'linear-gradient(145deg, #190a24 0%, #2a0e3a 100%)',
                        cardBorder: '1px solid rgba(217, 70, 239, 0.3)',
                        ctaColor: '#f472b6',
                        targetRoute: 'entrenos',
                        accentColor: '#d946ef'
                    };
                }
                if (isMix) {
                    return {
                        categoryName: 'entreno',
                        badgeText: '⚡ ENTRENO MIXTO',
                        badgeBg: '#f97316',
                        badgeTextColor: '#ffffff',
                        badgeShadow: 'box-shadow: 0 0 14px rgba(249, 115, 22, 0.5);',
                        iconHtml: '<i class="fas fa-bolt" style="color: #f97316;"></i>',
                        cardBg: 'linear-gradient(145deg, #1f1205 0%, #331e08 100%)',
                        cardBorder: '1px solid rgba(249, 115, 22, 0.3)',
                        ctaColor: '#fb923c',
                        targetRoute: 'entrenos',
                        accentColor: '#f97316'
                    };
                }
                if (isMasc) {
                    return {
                        categoryName: 'entreno',
                        badgeText: '🎾 ENTRENO MASC',
                        badgeBg: '#0284c7',
                        badgeTextColor: '#ffffff',
                        badgeShadow: 'box-shadow: 0 0 14px rgba(2, 132, 199, 0.5);',
                        iconHtml: '<i class="fas fa-trophy" style="color: #38bdf8;"></i>',
                        cardBg: 'linear-gradient(145deg, #071629 0%, #0e2746 100%)',
                        cardBorder: '1px solid rgba(56, 189, 248, 0.3)',
                        ctaColor: '#38bdf8',
                        targetRoute: 'entrenos',
                        accentColor: '#38bdf8'
                    };
                }

                return {
                    categoryName: 'entreno',
                    badgeText: '🎾 ENTRENO',
                    badgeBg: '#ef4444',
                    badgeTextColor: '#ffffff',
                    badgeShadow: 'box-shadow: 0 0 14px rgba(239, 68, 68, 0.5);',
                    iconHtml: '<i class="fas fa-fire-alt" style="color: #ef4444;"></i>',
                    cardBg: 'linear-gradient(145deg, #18080c 0%, #2a0c14 100%)',
                    cardBorder: '1px solid rgba(239, 68, 68, 0.3)',
                    ctaColor: '#ff7a59',
                    targetRoute: 'entrenos',
                    accentColor: '#ef4444'
                };
            }

            // 5. ⭐ Torneo Especial / Master / Express
            if (
                combined.includes('master') || combined.includes('especial') ||
                combined.includes('express') || combined.includes('oro') ||
                combined.includes('pro') || combined.includes('final') ||
                combined.includes('champions') || combined.includes('nocturna')
            ) {
                return {
                    categoryName: 'especial',
                    badgeText: '⭐ MASTER',
                    badgeBg: '#CCFF00',
                    badgeTextColor: '#0a192f',
                    badgeShadow: 'box-shadow: 0 0 14px rgba(204, 255, 0, 0.4);',
                    iconHtml: '<i class="fas fa-medal" style="color: #CCFF00;"></i>',
                    cardBg: 'linear-gradient(145deg, #1a1804 0%, #2d2a07 100%)',
                    cardBorder: '1px solid rgba(204, 255, 0, 0.3)',
                    ctaColor: '#CCFF00',
                    targetRoute: 'americanas',
                    accentColor: '#CCFF00'
                };
            }

            // 2. 🌸 Americana / Torneo Femenino
            if (
                combined.includes('femenin') || combined.includes('chicas') ||
                combined.includes('women') || combined.includes('fem') ||
                gender === 'f' || gender === 'femenino'
            ) {
                return {
                    categoryName: 'femenino',
                    badgeText: '🌸 FEMENINO',
                    badgeBg: '#d946ef',
                    badgeTextColor: '#ffffff',
                    badgeShadow: 'box-shadow: 0 0 14px rgba(217, 70, 239, 0.5);',
                    iconHtml: '<i class="fas fa-crown" style="color: #d946ef;"></i>',
                    cardBg: 'linear-gradient(145deg, #190a24 0%, #2a0e3a 100%)',
                    cardBorder: '1px solid rgba(217, 70, 239, 0.3)',
                    ctaColor: '#f472b6',
                    targetRoute: 'americanas',
                    accentColor: '#d946ef'
                };
            }

            // 3. ⚡ Americana / Torneo Mixto
            if (
                combined.includes('mixt') || combined.includes('mix') ||
                gender === 'mxt' || gender === 'mixto'
            ) {
                return {
                    categoryName: 'mixto',
                    badgeText: '⚡ MIXTO',
                    badgeBg: '#f97316',
                    badgeTextColor: '#ffffff',
                    badgeShadow: 'box-shadow: 0 0 14px rgba(249, 115, 22, 0.5);',
                    iconHtml: '<i class="fas fa-bolt" style="color: #f97316;"></i>',
                    cardBg: 'linear-gradient(145deg, #1f1205 0%, #331e08 100%)',
                    cardBorder: '1px solid rgba(249, 115, 22, 0.3)',
                    ctaColor: '#fb923c',
                    targetRoute: 'americanas',
                    accentColor: '#f97316'
                };
            }

            // 4. 🏆 Americana / Torneo Masculino u Open
            const isMasc = combined.includes('masculin') || combined.includes('chicos') || combined.includes('men') || gender === 'm' || gender === 'masculino';
            return {
                categoryName: isMasc ? 'masculino' : 'open',
                badgeText: isMasc ? '🏆 MASCULINO' : '🏆 OPEN',
                badgeBg: '#0284c7',
                badgeTextColor: '#ffffff',
                badgeShadow: 'box-shadow: 0 0 14px rgba(2, 132, 199, 0.5);',
                iconHtml: '<i class="fas fa-trophy" style="color: #38bdf8;"></i>',
                cardBg: 'linear-gradient(145deg, #071629 0%, #0e2746 100%)',
                cardBorder: '1px solid rgba(56, 189, 248, 0.3)',
                ctaColor: '#38bdf8',
                targetRoute: 'americanas',
                accentColor: '#38bdf8'
            };
        }

        /**
         * Manejador de filtrado y navegación rápida por categorías en el Centro de Juego
         * @param {string} cat 'todos' | 'entrenos' | 'americanas' | 'partidas'
         */
        filterCommandCenterCategory(cat) {
            if (window._ccActiveFilter === cat && cat !== 'todos') {
                // Segundo toque: navegación directa al listado completo
                const route = (cat === 'entrenos') ? 'entrenos' : 'americanas';
                window.dashNavigate(route, 'chips_double_tap');
                return;
            }
            if (cat === 'partidas') {
                window.dashNavigate('entrenos', 'chips');
                return;
            }
            window._ccActiveFilter = cat;
            if (typeof window.filterPizarraTactics === 'function') {
                const btn = document.querySelector(`.pizarra-filter-pill[data-filter="${cat}"]`);
                window.filterPizarraTactics(cat, btn);
            } else if (window.DashboardView && typeof window.DashboardView.renderLiveWidget === 'function') {
                window.DashboardView.renderLiveWidget(window._lastDashboardContext || {}, true);
            }
        }

        async renderLiveWidget(context = {}, force = false) {
            try {
                if (!document.getElementById('live-scroller-inner')) return '';
                // Ensure global helpers exist
                window._lastDashboardContext = context || {};
                window.getEventCategoryTheme = (evt) => this.getEventCategoryTheme(evt);
                window.filterCommandCenterCategory = (cat) => this.filterCommandCenterCategory(cat);

                if (!window.showWeatherDetails) {
                    window.showWeatherDetails = function() {
                        if (window.Router) {
                            window.Router.navigate('clima');
                        } else if (window.EventsController) {
                            window.EventsController.setTab('meteo');
                        }
                    };
                }

                if (force) {
                    delete window._lastEventsData;
                    window._ccEventsFetchedRecently = false;
                }

                // 1. DATA GATHERING (INTEL)
                let allEvents = [];
                let weatherData = [];

                if (!force && window._lastEventsData && window._lastWeatherData && window._ccEventsFetchedRecently) {
                    allEvents = window._lastEventsData;
                    weatherData = window._lastWeatherData;
                } else {
                    if (window.clearDatabaseCache) {
                        window.clearDatabaseCache('americanas');
                        window.clearDatabaseCache('entrenos');
                    }
                    // NOTE: window.DatabaseService no existe — ya cubierto por clearDatabaseCache arriba
                    if (window.CacheService) {
                        window.CacheService.remove('americanas', 'all');
                        window.CacheService.remove('entrenos', 'all');
                        window.CacheService.remove('database', 'all_americanas');
                        window.CacheService.remove('database', 'all_entrenos');
                    }
                    [allEvents, weatherData] = await Promise.all([
                        window.AmericanaService ? window.AmericanaService.getAllActiveEvents() : [],
                        window.WeatherService ? window.WeatherService.getDashboardWeather() : []
                    ]);
                    window._lastEventsData = allEvents;
                    window._lastWeatherData = weatherData;
                    window._ccEventsFetchedRecently = true;
                    setTimeout(() => { window._ccEventsFetchedRecently = false; }, 30000); // 30s cache
                }

                // Weather data extraction for subtle micro-pill
                const w = (weatherData && weatherData[0]) ? weatherData[0] : null;
                const weatherTemp = (w && w.temp !== undefined && w.temp !== '--') ? `${w.temp}°C` : '24°C';
                const weatherIcon = (w && w.icon) ? w.icon : '☀️';
                const weatherCity = (w && w.name) ? w.name : 'EL PRAT';

                const isFinishedEvt = (e) => {
                    if (!e) return true;
                    const st = (e.status || '').toLowerCase().trim();
                    if (['finished', 'finalizado', 'completed', 'cancelled'].includes(st)) return true;
                    if (window.EventService && typeof window.EventService.isEventFinished === 'function') {
                        return window.EventService.isEventFinished(e);
                    }
                    return false;
                };

                const normalizeDate = (d) => {
                    if (!d) return '9999-99-99';
                    if (d.includes('/')) {
                        const parts = d.split('/').map(p => p.trim());
                        if (parts.length >= 2) {
                            const day = parts[0].padStart(2, '0');
                            const month = parts[1].padStart(2, '0');
                            const year = parts[2] ? (parts[2].length === 2 ? '20' + parts[2] : parts[2]) : String(new Date().getFullYear());
                            return `${year}-${month}-${day}`;
                        }
                    }
                    return d;
                };

                // Open active events sorted by date (todos los eventos activos sin filtros restrictivos)
                const openEvents = allEvents
                    .filter(a => !isFinishedEvt(a))
                    .sort((a, b) => {
                        const dateA = normalizeDate(a.date);
                        const dateB = normalizeDate(b.date);
                        return new Date(dateA + 'T' + (a.time || '00:00')) - new Date(dateB + 'T' + (b.time || '00:00'));
                    });

                let stripHtml = '';

                // Global Pizarra Táctica Helpers (Vertical 3-Event Display & Filter)
                window.togglePizarraAllEvents = function(btn) {
                    window._pizarraExpanded = !window._pizarraExpanded;
                    const extras = document.querySelectorAll('.pizarra-extra-card');
                    const icon = document.getElementById('pizarra-expand-icon');
                    const textSpan = document.getElementById('pizarra-expand-text');
                    const activeCat = window._ccActiveFilter || 'todos';

                    extras.forEach(card => {
                        const cardCat = card.getAttribute('data-category') || '';
                        const cardType = card.getAttribute('data-type') || '';
                        const isUser = card.getAttribute('data-is-user') === 'true';

                        let matches = (activeCat === 'todos') ||
                                      (activeCat === 'mi_pista' && isUser) ||
                                      (activeCat === 'entrenos' && (cardCat === 'entrenos' || cardType === 'entreno')) ||
                                      (activeCat === 'americanas' && (cardCat === 'americanas' || cardType === 'americana'));

                        card.style.display = (window._pizarraExpanded && matches) ? 'flex' : 'none';
                    });

                    if (textSpan) {
                        const total = btn?.getAttribute('data-total') || '';
                        textSpan.textContent = window._pizarraExpanded ? 'Ver menos' : `Ver más pistas (${total})`;
                    }
                    if (icon) {
                        icon.className = window._pizarraExpanded ? 'fas fa-chevron-up' : 'fas fa-chevron-down';
                    }
                };

                window.filterPizarraTactics = function(cat, btn) {
                    window._ccActiveFilter = cat;
                    const track = document.getElementById('pizarra-cards-track');
                    if (!track) return;
                    const cards = track.querySelectorAll('.pizarra-card');
                    const pills = document.querySelectorAll('.pizarra-filter-pill');
                    
                    pills.forEach(p => {
                        const isPillBtn = (p === btn);
                        const pFilter = p.getAttribute('data-filter');
                        if (isPillBtn) {
                            p.style.background = '#0f172a';
                            p.style.color = (pFilter === 'mi_pista') ? '#fbbf24' : '#ffffff';
                            p.style.borderColor = (pFilter === 'mi_pista') ? '#f59e0b' : '#0f172a';
                            p.style.boxShadow = '0 2px 10px rgba(15, 23, 42, 0.25)';
                        } else {
                            p.style.background = '#ffffff';
                            p.style.color = (pFilter === 'mi_pista') ? '#d97706' : '#334155';
                            p.style.borderColor = (pFilter === 'mi_pista') ? '#f59e0b' : '#cbd5e1';
                            p.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.05)';
                        }
                    });

                    let matchCount = 0;
                    cards.forEach(c => {
                        const cardCat = c.getAttribute('data-category') || '';
                        const cardType = c.getAttribute('data-type') || '';
                        const isUser = c.getAttribute('data-is-user') === 'true';

                        let matches = false;
                        if (cat === 'todos') matches = true;
                        else if (cat === 'mi_pista') matches = isUser;
                        else if (cat === 'entrenos') matches = (cardCat === 'entrenos' || cardType === 'entreno');
                        else if (cat === 'americanas') matches = (cardCat === 'americanas' || cardType === 'americana');

                        if (matches) {
                            matchCount++;
                            if (!window._pizarraExpanded && matchCount > 3) {
                                c.style.display = 'none';
                                c.classList.add('pizarra-extra-card');
                            } else {
                                c.style.display = 'flex';
                                if (matchCount <= 3) {
                                    c.classList.remove('pizarra-extra-card');
                                }
                            }
                        } else {
                            c.style.display = 'none';
                        }
                    });

                    const expandContainer = document.getElementById('pizarra-expand-container');
                    if (expandContainer) {
                        expandContainer.style.display = (matchCount > 3) ? 'block' : 'none';
                    }

                    let emptyNotice = document.getElementById('pizarra-empty-filtered');
                    if (matchCount === 0) {
                        if (!emptyNotice) {
                            emptyNotice = document.createElement('div');
                            emptyNotice.id = 'pizarra-empty-filtered';
                            emptyNotice.style.cssText = 'padding: 20px 14px; color: #475569; font-size: 0.74rem; text-align: center; width: 100%; font-weight: 800; background: #ffffff; border-radius: 14px; border: 1.5px dashed #cbd5e1;';
                            emptyNotice.innerHTML = '<i class="fas fa-info-circle" style="color: #0284c7; margin-right: 5px;"></i> No hay eventos en esta categoría';
                            track.appendChild(emptyNotice);
                        } else {
                            emptyNotice.style.display = 'block';
                        }
                    } else if (emptyNotice) {
                        emptyNotice.style.display = 'none';
                    }
                };

                // Weather micro-pill HTML component con contraste adaptado al fondo gris mate
                const weatherPillHtml = `
                    <div onclick="event.stopPropagation(); window.showWeatherDetails ? window.showWeatherDetails() : (window.Router && window.Router.navigate('clima'));" 
                         style="cursor: pointer; display: inline-flex; align-items: center; gap: 4px; font-size: 0.58rem; font-weight: 800; color: #0f172a; background: #ffffff; padding: 2px 8px; border-radius: 6px; border: 1.5px solid #cbd5e1; box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06); user-select: none; -webkit-tap-highlight-color: transparent;" 
                         title="Meteo ${weatherCity}: ${weatherTemp} (¡Nuevo Radar Táctico de Pistas!)">
                        <span>${weatherIcon}</span> <span>${weatherTemp}</span>
                        <span style="background: #0f172a; color: #ffffff; font-size: 0.50rem; font-weight: 950; padding: 1px 5px; border-radius: 4px; margin-left: 2px; letter-spacing: 0.3px;">RADAR</span>
                    </div>
                `;

                // --- INTEGRACIÓN Y FUSIÓN DE EVENTOS DEL USUARIO ---
                const hasUserMatch = !!(context && (context.hasMatchToday || context.hasMatchThisWeek));
                const isMyEntreno = hasUserMatch && ((context.matchType === 'entreno') || ((context.eventName || '').toLowerCase().includes('entreno')) || ((context.eventName || '').toLowerCase().includes('pozo')));
                const userTargetRoute = isMyEntreno ? 'entrenos' : 'agenda';
                const myMatchTitle = hasUserMatch ? (context.eventName || (isMyEntreno ? 'Entreno Programado' : 'Tu Partido Hoy')).trim() : '';
                const matchTime = hasUserMatch ? (context.matchTime || '19:30') : '';
                const courtText = hasUserMatch ? (context.court ? (String(context.court).toLowerCase().includes('pista') ? context.court : `Pista ${context.court}`) : 'Pista 3') : '';
                const partnerText = (context && context.partner && context.partner !== 'Asignando...') ? context.partner : '';
                const opponentsText = (context && context.opponents && context.opponents !== 'Asignando...') ? context.opponents : '';

                if (hasUserMatch) {
                    const userMatchId = context.matchId || context.eventId;
                    const userEventNameNorm = myMatchTitle.toLowerCase().trim();
                    
                    let matchedEvt = null;
                    let matchedIdx = -1;

                    for (let i = 0; i < openEvents.length; i++) {
                        const evt = openEvents[i];
                        const evtNameNorm = (evt.name || evt.title || '').toLowerCase().trim();
                        if ((userMatchId && (evt.id === userMatchId || evt._id === userMatchId)) ||
                            (userEventNameNorm && evtNameNorm === userEventNameNorm)) {
                            matchedEvt = evt;
                            matchedIdx = i;
                            break;
                        }
                    }

                    if (matchedEvt) {
                        matchedEvt.isUserMatch = true;
                        matchedEvt.courtText = courtText;
                        matchedEvt.userMatchTime = matchTime;
                        matchedEvt.partnerText = partnerText;
                        matchedEvt.opponentsText = opponentsText;
                        matchedEvt.userTargetRoute = userTargetRoute;
                        matchedEvt.isMyEntreno = isMyEntreno;
                        if (matchedIdx > 0) {
                            openEvents.splice(matchedIdx, 1);
                            openEvents.unshift(matchedEvt);
                        }
                    } else {
                        const syntheticUserEvt = {
                            id: userMatchId || 'user_match_assigned',
                            name: myMatchTitle,
                            title: myMatchTitle,
                            date: context.eventDateRaw || new Date().toISOString().split('T')[0],
                            time: matchTime,
                            court: context.court,
                            courtText: courtText,
                            type: context.matchType || (isMyEntreno ? 'entreno' : 'americana'),
                            isUserMatch: true,
                            isMyEntreno: isMyEntreno,
                            userTargetRoute: userTargetRoute,
                            partnerText: partnerText,
                            opponentsText: opponentsText,
                            max_players: 16,
                            players: []
                        };
                        openEvents.unshift(syntheticUserEvt);
                    }
                }

                // Categorización para contadores y filtros tácticos
                let entrenosCount = 0;
                let americanasCount = 0;
                openEvents.forEach(evt => {
                    const t = (evt.type || evt.event_type || '').toLowerCase();
                    const n = (evt.name || evt.title || '').toLowerCase();
                    if (t.includes('entreno') || t.includes('pozo') || n.includes('entreno') || n.includes('pozo') || evt.isMyEntreno) {
                        entrenosCount++;
                    } else {
                        americanasCount++;
                    }
                });
                const totalActiveCount = openEvents.length;

                if (totalActiveCount === 0) {
                    // FALLBACK: PIZARRA TÁCTICA SIN EVENTOS ACTIVOS
                    stripHtml = `
                    <div class="pizarra-tactica-container" 
                         style="width: 100%; box-sizing: border-box; background-color: #f1f5f9; background-image: radial-gradient(rgba(100, 116, 139, 0.12) 1px, transparent 1px), linear-gradient(145deg, #f8fafc 0%, #e2e8f0 100%); background-size: 16px 16px, 100% 100%; border: 1.5px solid #cbd5e1; border-radius: 18px; padding: 12px 14px; box-shadow: 0 6px 20px rgba(15, 23, 42, 0.06); position: relative; overflow: hidden; cursor: pointer; user-select: none;"
                         onclick="window.dashNavigate('entrenos', 'pizarra_empty')">
                        
                        <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
                            <div style="display: flex; align-items: center; gap: 8px; min-width: 0;">
                                <span style="font-size: 1.15rem; line-height: 1;">📋</span>
                                <div style="min-width: 0;">
                                    <div style="display: flex; align-items: center; gap: 6px;">
                                        <span style="color: #0f172a; font-size: 0.74rem; font-weight: 950; letter-spacing: 0.4px; text-transform: uppercase;">
                                            PIZARRA DE PISTAS & CLUB
                                        </span>
                                        <span style="background: #0f172a; color: #ffffff; border: 1px solid #334155; font-size: 0.50rem; font-weight: 950; padding: 1.5px 6px; border-radius: 6px;">
                                            PRÓXIMAMENTE
                                        </span>
                                    </div>
                                    <div style="color: #475569; font-size: 0.58rem; font-weight: 700; margin-top: 2px;">
                                        Nuevas convocatorias y torneos en preparación. ¡Consulta la agenda!
                                    </div>
                                </div>
                            </div>

                            <div style="display: flex; align-items: center; gap: 6px; flex-shrink: 0;">
                                ${weatherPillHtml}
                                <button onclick="event.stopPropagation(); window.dashNavigate('entrenos', 'pizarra_empty')" 
                                        style="background: #0f172a; color: #ffffff; font-size: 0.58rem; font-weight: 950; padding: 4px 10px; border-radius: 7px; border: none; cursor: pointer; display: inline-flex; align-items: center; gap: 3px; letter-spacing: 0.3px; box-shadow: 0 2px 8px rgba(15, 23, 42, 0.2); white-space: nowrap;">
                                    <span>VER CALENDARIO</span> <i class="fas fa-arrow-right" style="font-size: 0.48rem;"></i>
                                </button>
                            </div>
                        </div>
                    </div>
                    `;
                } else {
                    // PIZARRA TÁCTICA ACTIVA: VISUALIZACIÓN VERTICAL DE 3 EVENTOS PANORÁMICOS
                    const cardsHtml = openEvents.map((evt, idx) => {
                        const theme = this.getEventCategoryTheme(evt);
                        const isUser = !!evt.isUserMatch;
                        const isEntreno = (evt.type || '').toLowerCase().includes('entreno') ||
                                          (evt.name || '').toLowerCase().includes('entreno') ||
                                          (evt.name || '').toLowerCase().includes('pozo') ||
                                          theme.categoryName === 'entreno' ||
                                          !!evt.isMyEntreno;
                        const catFilter = isEntreno ? 'entrenos' : 'americanas';
                        
                        const eventNameText = this.formatEventName((evt.name || evt.title || (isEntreno ? 'Entreno Pistas' : 'Americana Oficial')).trim(), evt);
                        const dateText = this.formatDateShort ? this.formatDateShort(evt.date) : 'Hoy';
                        const timeStr = evt.time ? (evt.time_end && !evt.time.includes('-') ? `${evt.time} - ${evt.time_end}` : evt.time) : (evt.userMatchTime || '19:30');
                        const timeDisplay = `${dateText === 'HOY' ? 'Hoy' : dateText} ${timeStr}`;
                        const isExtra = idx >= 3;
                        const initialDisplay = isExtra ? 'display: none;' : 'display: flex;';
                        const extraClass = isExtra ? 'pizarra-extra-card' : '';

                        if (isUser) {
                            // --- TARJETA VIP VERTICAL: TU PISTA ASIGNADA (PARTIDO / ENTRENO DEL USUARIO) ---
                            const courtDisplay = evt.courtText || courtText || 'Pista 3';
                            const route = evt.userTargetRoute || userTargetRoute || 'agenda';
                            const ctaGradient = evt.isMyEntreno 
                                ? 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)' 
                                : 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)';
                            const subInfo = (evt.partnerText && evt.opponentsText)
                                ? `Pareja: ${evt.partnerText} • Vs: ${evt.opponentsText}`
                                : (evt.partnerText ? `Pareja: ${evt.partnerText}` : 'Convocatoria confirmada en pista');

                            return `
                            <div class="pizarra-card ${extraClass}" data-category="${catFilter}" data-type="${isEntreno ? 'entreno' : 'americana'}" data-is-user="true"
                                 onclick="window.dashNavigate('${route}', 'pizarra_my_match')" 
                                 style="${initialDisplay} width: 100%; box-sizing: border-box; background: #ffffff; border: 1.5px solid #00C4FF; border-left: 6px solid #CCFF00; border-radius: 15px; padding: 11px 14px; min-height: 74px; flex-direction: column; justify-content: space-between; gap: 7px; position: relative; overflow: hidden; box-shadow: 0 4px 16px rgba(0, 196, 255, 0.12), 0 0 12px rgba(204, 255, 0, 0.18); cursor: pointer; user-select: none; -webkit-tap-highlight-color: transparent; transition: transform 0.15s ease, box-shadow 0.15s ease;"
                                 onmousedown="this.style.transform='scale(0.99)'" onmouseup="this.style.transform='scale(1)'">
                                
                                <!-- Top Row: Badges & Horario -->
                                <div style="display: flex; align-items: center; justify-content: space-between; gap: 6px; z-index: 2;">
                                    <div style="display: flex; align-items: center; gap: 5px;">
                                        <span style="background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); color: #ffffff; font-size: 0.56rem; font-weight: 950; padding: 2.5px 8px; border-radius: 6px; letter-spacing: 0.4px; text-transform: uppercase; box-shadow: 0 2px 6px rgba(245, 158, 11, 0.35); display: inline-flex; align-items: center; gap: 3px;">
                                            ⭐ TU PISTA ASIGNADA
                                        </span>
                                        <span style="background: #e0f2fe; color: #0369a1; border: 1px solid #7dd3fc; font-size: 0.56rem; font-weight: 950; padding: 2px 7px; border-radius: 6px;">
                                            🎾 ${courtDisplay}
                                        </span>
                                    </div>
                                    <span style="font-size: 0.65rem; color: #0284c7; font-weight: 950; display: inline-flex; align-items: center; gap: 3px;">
                                        <i class="far fa-clock" style="font-size: 0.58rem;"></i> ${timeStr}
                                    </span>
                                </div>

                                <!-- Middle Row: Event Name & Sub info -->
                                <div style="z-index: 2; min-width: 0;">
                                    <div style="color: #0f172a; font-size: 0.90rem; font-weight: 950; letter-spacing: -0.2px; line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${eventNameText}">
                                        ${eventNameText}
                                    </div>
                                    <div style="display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-top: 3px;">
                                        <div style="font-size: 0.62rem; color: #64748b; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                                            ${subInfo}
                                        </div>
                                        <span style="font-size: 0.58rem; color: #16a34a; font-weight: 950; white-space: nowrap; flex-shrink: 0;">
                                            ✔ Convocado
                                        </span>
                                    </div>
                                </div>

                                <!-- Bottom Row: CTA Button -->
                                <div style="display: flex; align-items: center; justify-content: flex-end; margin-top: 1px; z-index: 2;">
                                    <button onclick="event.stopPropagation(); window.dashNavigate('${route}', 'pizarra_my_match')" 
                                            style="background: ${ctaGradient}; color: #ffffff; font-size: 0.62rem; font-weight: 950; padding: 4.5px 12px; border-radius: 8px; border: none; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; letter-spacing: 0.3px; box-shadow: 0 2px 8px rgba(2, 132, 199, 0.3); white-space: nowrap; transition: transform 0.15s ease;"
                                            onmousedown="this.style.transform='scale(0.96)'" onmouseup="this.style.transform='scale(1)'">
                                        <span>VER PISTA</span> <i class="fas fa-arrow-right" style="font-size: 0.50rem;"></i>
                                    </button>
                                </div>
                            </div>
                            `;
                        }

                        // --- TARJETAS ESTÁNDAR VERTICALES: ENTRENOS Y AMERICANAS ACTIVOS ---
                        const maxCourts = parseInt(evt.max_courts || evt.courts || 0);
                        const max = maxCourts > 0 ? (maxCourts * 4) : parseInt(evt.max_players || evt.maxPlayers || 16);
                        const playersList = (evt.players && evt.players.length > 0) ? evt.players : (evt.registeredPlayers || []);
                        const current = playersList.length;
                        const spotsLeft = Math.max(0, max - current);
                        const urgencyColor = spotsLeft <= 2 ? '#ef4444' : (spotsLeft <= 4 ? '#d97706' : '#16a34a');
                        const urgencyText = spotsLeft > 0 ? `⚡ ${spotsLeft} libres` : 'Completo';
                        const minLevel = evt.min_level || evt.minLevel || '2.5';
                        const maxLevel = evt.max_level || evt.maxLevel || '4.5';
                        const capacityPercent = max > 0 ? Math.min(100, Math.round((current / max) * 100)) : 0;
                        const ctaTextColor = (theme.accentColor === '#CCFF00' || theme.ctaColor === '#CCFF00') ? '#071629' : '#ffffff';
                        const badgeColor = (theme.accentColor === '#CCFF00') ? '#4d7c0f' : theme.accentColor;

                        return `
                        <div class="pizarra-card ${extraClass}" data-category="${catFilter}" data-type="${isEntreno ? 'entreno' : 'americana'}" data-is-user="false"
                             onclick="window.dashNavigate('${theme.targetRoute}', 'pizarra_card')" 
                             style="${initialDisplay} width: 100%; box-sizing: border-box; background: #ffffff; border: 1.5px solid #e2e8f0; border-left: 5.5px solid ${theme.accentColor}; border-radius: 15px; padding: 11px 14px; min-height: 74px; flex-direction: column; justify-content: space-between; gap: 7px; position: relative; overflow: hidden; box-shadow: 0 3px 12px rgba(15, 23, 42, 0.05); cursor: pointer; user-select: none; -webkit-tap-highlight-color: transparent; transition: transform 0.15s ease, border-color 0.15s ease;"
                             onmousedown="this.style.transform='scale(0.99)'" onmouseup="this.style.transform='scale(1)'">
                            
                            <!-- Top Row: Badge & Horario -->
                            <div style="display: flex; align-items: center; justify-content: space-between; gap: 6px; z-index: 2;">
                                <span style="background: ${theme.accentColor}18; border: 1px solid ${theme.accentColor}44; color: ${badgeColor}; font-size: 0.56rem; font-weight: 950; padding: 2.5px 8px; border-radius: 6px; letter-spacing: 0.4px; text-transform: uppercase; display: inline-flex; align-items: center; gap: 3px;">
                                    ${theme.badgeText}
                                </span>
                                <span style="font-size: 0.64rem; color: #475569; font-weight: 900; display: inline-flex; align-items: center; gap: 3px;">
                                    <i class="far fa-clock" style="font-size: 0.56rem; color: ${badgeColor};"></i> ${timeDisplay}
                                </span>
                            </div>

                            <!-- Middle Row: Event Name -->
                            <div style="z-index: 2; min-width: 0;">
                                <div style="color: #0f172a; font-size: 0.90rem; font-weight: 950; letter-spacing: -0.2px; line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${eventNameText}">
                                    ${eventNameText}
                                </div>
                            </div>

                            <!-- Bottom Row: Occupancy Bar & CTA Button -->
                            <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 1px; z-index: 2;">
                                <div style="display: flex; align-items: center; gap: 6px; min-width: 0;">
                                    <div style="width: 44px; height: 5px; background: #e2e8f0; border-radius: 3px; overflow: hidden; flex-shrink: 0;" title="${current}/${max} inscritos">
                                        <div style="width: ${capacityPercent}%; height: 100%; background: ${urgencyColor}; border-radius: 3px;"></div>
                                    </div>
                                    <div style="font-size: 0.60rem; color: #64748b; font-weight: 750; line-height: 1.2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                                        <span style="color: ${urgencyColor}; font-weight: 950;">${urgencyText}</span> • <span style="color: #475569; font-weight: 800;">Nv. ${minLevel}-${maxLevel}</span>
                                    </div>
                                </div>

                                <button onclick="event.stopPropagation(); window.dashNavigate('${theme.targetRoute}', 'pizarra_cta')" 
                                        style="background: linear-gradient(135deg, ${theme.accentColor} 0%, ${theme.ctaColor} 100%); color: ${ctaTextColor}; font-size: 0.62rem; font-weight: 950; padding: 4.5px 12px; border-radius: 8px; border: none; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; letter-spacing: 0.3px; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.12); white-space: nowrap; transition: transform 0.15s ease;"
                                        onmousedown="this.style.transform='scale(0.96)'" onmouseup="this.style.transform='scale(1)'">
                                    <span>RESERVAR</span> <i class="fas fa-arrow-right" style="font-size: 0.50rem;"></i>
                                </button>
                            </div>
                        </div>
                        `;
                    }).join('');

                    // Filtro VIP para Mi Pista si el usuario tiene convocatoria
                    const myPistaFilterBtn = hasUserMatch ? `
                        <button class="pizarra-filter-pill" data-filter="mi_pista" onclick="event.stopPropagation(); window.filterPizarraTactics('mi_pista', this);"
                                style="background: #ffffff; color: #d97706; border: 1.5px solid #f59e0b; box-shadow: 0 1px 4px rgba(245, 158, 11, 0.15); font-size: 0.56rem; font-weight: 950; padding: 3px 8px; border-radius: 7px; cursor: pointer; display: inline-flex; align-items: center; gap: 3px; white-space: nowrap; transition: all 0.2s ease;">
                            <span>⭐ MI PISTA</span>
                        </button>
                    ` : '';

                    // Cabecera interactiva estilo Pizarra Táctica sobre fondo gris mate
                    const pizarraHeaderHtml = `
                    <div style="display: flex; flex-direction: column; gap: 7px; margin-bottom: 9px;">
                        <!-- Fila 1: Título de Pizarra, Contador Activo y Radar Meteo -->
                        <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
                            <div style="display: flex; align-items: center; gap: 6px; min-width: 0;">
                                <span style="font-size: 0.90rem; line-height: 1;">📋</span>
                                <span style="font-size: 0.68rem; font-weight: 950; color: #0f172a; letter-spacing: 0.5px; text-transform: uppercase; white-space: nowrap;">
                                    PIZARRA DE PISTAS & CLUB
                                </span>
                                <span style="display: inline-flex; align-items: center; gap: 4px; background: #0f172a; color: #ffffff; border: 1px solid #1e293b; font-size: 0.50rem; font-weight: 950; padding: 2px 7px; border-radius: 999px; letter-spacing: 0.3px; white-space: nowrap; box-shadow: 0 2px 6px rgba(15, 23, 42, 0.2);">
                                    <span style="display: inline-block; width: 5px; height: 5px; border-radius: 50%; background: #22c55e; box-shadow: 0 0 6px #22c55e;"></span>
                                    <span>${totalActiveCount} ACTIVOS</span>
                                </span>
                            </div>

                            <div style="display: flex; align-items: center; gap: 6px; flex-shrink: 0;">
                                ${weatherPillHtml}
                            </div>
                        </div>

                        <!-- Fila 2: Filtros Tácticos (Todos, Entrenos, Americanas, Mi Pista) -->
                        <div style="display: flex; align-items: center; justify-content: flex-start; gap: 5px; overflow-x: auto; -webkit-overflow-scrolling: touch; padding-bottom: 1px;">
                            <button class="pizarra-filter-pill" data-filter="todos" onclick="event.stopPropagation(); window.filterPizarraTactics('todos', this);"
                                    style="background: #0f172a; color: #ffffff; border: 1.5px solid #0f172a; box-shadow: 0 2px 8px rgba(15, 23, 42, 0.25); font-size: 0.56rem; font-weight: 950; padding: 3px 8px; border-radius: 7px; cursor: pointer; display: inline-flex; align-items: center; gap: 3px; white-space: nowrap; transition: all 0.2s ease;">
                                <span>TODOS</span> <span style="opacity: 0.85; font-size: 0.50rem;">(${totalActiveCount})</span>
                            </button>
                            <button class="pizarra-filter-pill" data-filter="entrenos" onclick="event.stopPropagation(); window.filterPizarraTactics('entrenos', this);"
                                    style="background: #ffffff; color: #334155; border: 1px solid #cbd5e1; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04); font-size: 0.56rem; font-weight: 850; padding: 3px 8px; border-radius: 7px; cursor: pointer; display: inline-flex; align-items: center; gap: 3px; white-space: nowrap; transition: all 0.2s ease;">
                                <span>🎾 ENTRENOS</span> <span style="opacity: 0.7; font-size: 0.50rem;">(${entrenosCount})</span>
                            </button>
                            <button class="pizarra-filter-pill" data-filter="americanas" onclick="event.stopPropagation(); window.filterPizarraTactics('americanas', this);"
                                    style="background: #ffffff; color: #334155; border: 1px solid #cbd5e1; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04); font-size: 0.56rem; font-weight: 850; padding: 3px 8px; border-radius: 7px; cursor: pointer; display: inline-flex; align-items: center; gap: 3px; white-space: nowrap; transition: all 0.2s ease;">
                                <span>🏆 AMERICANAS</span> <span style="opacity: 0.7; font-size: 0.50rem;">(${americanasCount})</span>
                            </button>
                            ${myPistaFilterBtn}
                        </div>
                    </div>
                    `;

                    // Botón de expansión cuando hay más de 3 eventos
                    const expandButtonHtml = openEvents.length > 3 ? `
                        <div id="pizarra-expand-container" style="display: flex; justify-content: center; margin-top: 8px;">
                            <button id="pizarra-expand-btn" data-expanded="false" onclick="event.stopPropagation(); window.togglePizarraAllEvents(this);"
                                    style="background: #ffffff; color: #0f172a; border: 1.5px solid #cbd5e1; border-radius: 999px; padding: 5px 14px; font-size: 0.60rem; font-weight: 950; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; box-shadow: 0 1px 4px rgba(0,0,0,0.06); transition: all 0.2s ease;"
                                    onmouseover="this.style.borderColor='#94a3b8'; this.style.background='#f8fafc';"
                                    onmouseout="this.style.borderColor='#cbd5e1'; this.style.background='#ffffff';">
                                <span>VER MÁS PISTAS (+${openEvents.length - 3})</span>
                                <i class="fas fa-chevron-down" style="font-size: 0.55rem; color: #64748b;"></i>
                            </button>
                        </div>
                    ` : '';

                    // Envoltorio unificado de la Pizarra Táctica sobre fondo gris mate mateado
                    stripHtml = `
                    <div class="pizarra-tactica-container" 
                         style="width: 100%; box-sizing: border-box; background-color: #f1f5f9; background-image: radial-gradient(rgba(100, 116, 139, 0.10) 1px, transparent 1px), linear-gradient(145deg, #f8fafc 0%, #edf2f7 100%); background-size: 16px 16px, 100% 100%; border: 1.5px solid #cbd5e1; border-top: 3px solid #CCFF00; border-radius: 16px; padding: 11px 11px 12px 11px; box-shadow: 0 4px 14px rgba(15, 23, 42, 0.04); position: relative; overflow: hidden;">
                        
                        <!-- Línea decorativa de pista superior -->
                        <div style="position: absolute; top: 0; left: 20px; right: 20px; height: 2px; background: linear-gradient(90deg, transparent 0%, #CCFF00 50%, transparent 100%); box-shadow: 0 0 8px #CCFF00; pointer-events: none;"></div>

                        ${pizarraHeaderHtml}

                        <!-- Carril vertical con 3 eventos visibles -->
                        <div id="pizarra-cards-track" 
                             style="display: flex; flex-direction: column; gap: 8px; width: 100%; box-sizing: border-box;">
                            ${cardsHtml}
                        </div>

                        ${expandButtonHtml}
                    </div>
                    `;
                }

                const container = document.getElementById('live-scroller-inner');
                if (container) {
                    container.innerHTML = stripHtml;
                }
                return stripHtml;
            } catch (err) {
                console.error("renderLiveWidget Error:", err);
                return '';
            }
        }

        formatDateShort(dateString) {
            if (!dateString) return 'HOY';
            const date = new Date(dateString);
            const today = new Date();
            const tomorrow = new Date(today);
            tomorrow.setDate(tomorrow.getDate() + 1);

            if (date.toDateString() === today.toDateString()) return 'HOY';
            if (date.toDateString() === tomorrow.toDateString()) return 'MAÑANA';

            const days = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'];
            return `${days[date.getDay()]} ${date.getDate()} `;
        }

        formatEventName(rawName, evt = null) {
            if (!rawName) return '';
            if (window.EventsController && typeof window.EventsController.formatEventName === 'function') {
                return window.EventsController.formatEventName(rawName, evt);
            }
            const months = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
            let evtDay = null;
            let evtMonth = null;
            if (evt && evt.date) {
                const iso = String(evt.date).match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
                if (iso) {
                    evtMonth = parseInt(iso[2], 10);
                    evtDay = parseInt(iso[3], 10);
                }
            }
            return String(rawName).replace(/(^|[^\d.])(0?[1-9]|[12]\d|3[01])\/(0?[1-9]|1[0-2])(?:\/(\d{2,4}))?(?![\d.])/g, (match, prefix, dayStr, monthStr, yearStr) => {
                const dNum = parseInt(dayStr, 10);
                const mNum = parseInt(monthStr, 10);
                const matchesEventDate = (evtDay !== null && evtMonth !== null && dNum === evtDay && mNum === evtMonth);
                const looksLikeDate = monthStr.length === 2 || dayStr.length === 2 || Boolean(yearStr) || matchesEventDate;
                if (looksLikeDate && mNum >= 1 && mNum <= 12) {
                    return `${prefix}${dNum} ${months[mNum - 1]}`;
                }
                return match;
            });
        }

        /**
         * Retorna de inmediato (síncrono, 0ms) el mejor contexto inicial disponible
         * combinando el perfil del usuario actual y el último contexto persistido en Storage.
         * Permite que la UI del Dashboard y la HeroCard se pinten en el milisegundo 0.
         * @param {Object} user - Usuario actual
         * @returns {Object} Contexto inicial completo y seguro
         */
        getFastInitialContext(user) {
            const userId = user ? (user.uid || user.id || 'anonymous') : 'anonymous';
            const cacheKey = `sp_last_dashboard_context_${userId}`;

            let cached = null;
            try {
                const stored = localStorage.getItem(cacheKey) || sessionStorage.getItem(cacheKey);
                if (stored) {
                    cached = JSON.parse(stored);
                }
            } catch (e) {
                console.warn("[DashboardView] Error parsing cached dashboard context:", e);
            }

            if (!cached && window._lastDashboardContext) {
                cached = window._lastDashboardContext;
            }

            const initial = {
                status: cached?.status || 'EMPTY',
                eventName: cached?.eventName || null,
                eventDate: cached?.eventDate || null,
                eventTime: cached?.eventTime || null,
                court: cached?.court || null,
                opponents: cached?.opponents || null,
                partner: cached?.partner || null,
                eventDateRaw: cached?.eventDateRaw || null,
                hasMatchToday: !!cached?.hasMatchToday,
                hasOpenTournament: !!cached?.hasOpenTournament,
                hasRecentVictory: !!cached?.hasRecentVictory,
                hasMatchThisWeek: !!cached?.hasMatchThisWeek,
                activeTournaments: cached?.activeTournaments || 0,
                upcomingMatches: cached?.upcomingMatches || 0,
                myEvents: cached?.myEvents || [],
                scoreA: cached?.scoreA || null,
                scoreB: cached?.scoreB || null,
                pointsEarned: cached?.pointsEarned || 0,
                newRank: user?.ranking_pos ? String(user.ranking_pos) : (user?.rank ? String(user.rank) : (cached?.newRank || '-')),
                myRank: user?.ranking_pos || user?.rank || cached?.myRank || '-',
                rankStatus: user?.trend || cached?.rankStatus || 'stable',
                confirmed: !!cached?.confirmed,
                matchId: cached?.matchId || null,
                matchType: cached?.matchType || null,
                round: cached?.round || null,
                tournamentName: cached?.tournamentName || null,
                tournamentDate: cached?.tournamentDate || null,
                tournamentTime: cached?.tournamentTime || null,
                tournamentId: cached?.tournamentId || null,
                maxPlayers: cached?.maxPlayers || 16,
                currentPlayers: cached?.currentPlayers || 0,
                matchDay: cached?.matchDay || null,
                matchTime: cached?.matchTime || null,
                activeTournament: cached?.activeTournament || null
            };

            window._lastDashboardContext = initial;
            return initial;
        }

        /**
         * Real data context builder for the Hero Card (Optimizado y No Bloqueante)
         * @param {Object} user - The current logged in user
         */
        async buildContext(user) {
            // Inicializar inmediatamente con el contexto rápido (0ms)
            const context = this.getFastInitialContext(user);

            if (!user) return context;

            try {
                const userId = user.uid || user.id;

                // 1. OBTENER EVENTOS ACTIVOS (Única llamada optimizada a AmericanaService)
                const allEvents = window.AmericanaService ? await window.AmericanaService.getAllActiveEvents() : [];

                // 2. OBTENCIÓN RÁPIDA DE RANKING (Sin bloquear descarga global de Firestore)
                // Usamos user.ranking_pos o user.rank directamente si está disponible
                const directRank = user.ranking_pos || user.rank || null;
                if (directRank) {
                    context.newRank = String(directRank);
                    context.myRank = directRank;
                    context.rankStatus = user.trend || 'stable';
                }

                // Si RankingController ya tiene datos en caché en memoria, los aprovechamos síncronamente
                const cachedRanking = window.RankingController?._cachedRanking;
                if (cachedRanking && Array.isArray(cachedRanking) && cachedRanking.length > 0) {
                    const myRankIndex = cachedRanking.findIndex(p => p.id === userId);
                    if (myRankIndex !== -1) {
                        context.newRank = (myRankIndex + 1).toString();
                        context.myRank = myRankIndex + 1;
                        if (cachedRanking[myRankIndex].trend) {
                            context.rankStatus = cachedRanking[myRankIndex].trend;
                        }
                    }
                } else if (window.RankingController?.calculateSilently) {
                    // Desacoplado: si no hay caché en memoria, no bloqueamos buildContext.
                    // Se ejecuta de fondo y actualiza badges suavemente al terminar.
                    window.RankingController.calculateSilently().then(freshRanking => {
                        if (freshRanking && Array.isArray(freshRanking) && freshRanking.length > 0) {
                            const myRankIndex = freshRanking.findIndex(p => p.id === userId);
                            if (myRankIndex !== -1) {
                                const rankStr = (myRankIndex + 1).toString();
                                const rnkEl = document.getElementById('user-ranking-val');
                                if (rnkEl) rnkEl.innerText = `#${rankStr}`;
                                const heroBadge = document.querySelector('.hero-ranking-badge');
                                if (heroBadge) heroBadge.innerText = `#${rankStr}`;
                            }
                        }
                    }).catch(err => console.warn("[DashboardView] calculateSilently background sync warning:", err));
                }

                // 3. FILTRADO DE TORNEOS Y PARTICIPACIÓN DEL USUARIO (Reutilizando allEvents)
                const openEvents = allEvents.filter(a => ['open', 'upcoming', 'scheduled'].includes(a.status));
                context.hasOpenTournament = openEvents.length > 0;

                // Populate first available tournament for HeroCard display
                if (context.hasOpenTournament) {
                    const nextTournament = openEvents[0];
                    context.tournamentName = nextTournament.name;
                    context.tournamentDate = this.formatFriendlyDate(nextTournament.date);
                    context.tournamentTime = nextTournament.time ? (nextTournament.time_end && !nextTournament.time.includes('-') ? `${nextTournament.time} - ${nextTournament.time_end}` : nextTournament.time) : '18:00';
                    context.tournamentId = nextTournament.id;
                    const maxCourtsTournament = parseInt(nextTournament.max_courts || nextTournament.courts || 0);
                    context.maxPlayers = maxCourtsTournament > 0 ? (maxCourtsTournament * 4) : parseInt(nextTournament.max_players || nextTournament.maxPlayers || 16);
                    const pList = (nextTournament.players && nextTournament.players.length > 0) ? nextTournament.players : (nextTournament.registeredPlayers || []);
                    context.currentPlayers = pList.length;
                }

                // Acción y QuickStats: torneos activos (REUTILIZANDO allEvents, sin segunda llamada a getAllActiveEvents)
                const activeTournamentsList = allEvents.filter(e => {
                    const title = (e.name || e.title || '').toLowerCase();
                    const isEnt = e.type === 'entreno' || title.includes('entreno') || title.includes('pozo') || title.includes('clase');
                    return !isEnt && e.status !== 'finished';
                });
                context.activeTournaments = activeTournamentsList.length;

                // Specific active tournament for QuickStats (if user is in one)
                context.activeTournament = allEvents.find(e => {
                    const title = (e.name || e.title || '').toLowerCase();
                    const isEnt = e.type === 'entreno' || title.includes('entreno') || title.includes('pozo') || title.includes('clase');
                    return !isEnt && e.status !== 'finished' && (e.players || []).some(p => (p.id || p.uid || p) === userId);
                });

                // Participación del usuario
                context.myEvents = allEvents.filter(a => {
                    const players = a.players || a.registeredPlayers || [];
                    return players.some(p => (p.uid || p.id || p) === userId);
                });

                context.upcomingMatches = context.myEvents.filter(e => e.status !== 'finished').length;
                context.hasMatchThisWeek = context.upcomingMatches > 0;

                // Evento activo actual del usuario
                const myActiveEvent = context.myEvents.find(e => !['finished', 'closed', 'cancelled'].includes(e.status));

                // 4. PARALELIZACIÓN CON Promise.allSettled:
                // checkRecentVictory Y fetchMatchDetails se disparan concurrentemente
                const victoryPromise = this.checkRecentVictory(user);
                const matchPromise = myActiveEvent 
                    ? this.fetchMatchDetails(userId, myActiveEvent.id, myActiveEvent.type, myActiveEvent.status)
                    : Promise.resolve(null);

                const [victorySettled, matchSettled] = await Promise.allSettled([victoryPromise, matchPromise]);
                const winningMatch = victorySettled.status === 'fulfilled' ? victorySettled.value : null;
                const matchData = matchSettled.status === 'fulfilled' ? matchSettled.value : null;

                // 5. PROCESAR RESULTADO DE VICTORIA (Últimas 24h)
                context.hasRecentVictory = !!winningMatch;
                if (winningMatch) {
                    const isTeamA = (winningMatch.team_a_ids || []).includes(userId);
                    context.scoreA = isTeamA ? winningMatch.score_a : winningMatch.score_b;
                    context.scoreB = isTeamA ? winningMatch.score_b : winningMatch.score_a;
                    context.opponents = isTeamA ? winningMatch.team_b_names : winningMatch.team_a_names;
                }

                // 6. DETALLES DEL PARTIDO / ESTADO
                if (myActiveEvent) {
                    const isTodayMatch = this.isToday(myActiveEvent.date);
                    const isLive = myActiveEvent.status === 'live' || myActiveEvent.status === 'in_progress' || myActiveEvent.status === 'pairing';

                    if (matchData) {
                        const eventMatchTime = myActiveEvent.time ? (myActiveEvent.time_end && !myActiveEvent.time.includes('-') ? `${myActiveEvent.time} - ${myActiveEvent.time_end}` : myActiveEvent.time) : '18:00';
                        context.hasMatchToday = true; // HeroCard renderUpcomingMatch
                        context.status = isLive ? 'LIVE_MATCH' : 'UPCOMING_EVENT';
                        context.eventName = myActiveEvent.name;
                        context.matchTime = eventMatchTime;
                        context.matchDay = isTodayMatch ? (myActiveEvent.type === 'entreno' ? 'Entreno (Pozo)' : 'Americana') : this.formatFriendlyDate(myActiveEvent.date);
                        context.tournamentName = myActiveEvent.type === 'entreno' ? 'Entreno (Pozo)' : 'Americana';
                        context.eventDateRaw = myActiveEvent.date;
                        context.matchType = myActiveEvent.type;
                        
                        context.matchId = matchData.id;
                        context.court = matchData.court || '?';
                        context.partner = matchData.partnerName || 'Asignando...';
                        context.opponents = matchData.opponentsNames || 'Asignando...';
                        context.confirmed = matchData.confirmations ? !!matchData.confirmations[userId] : false;
                        context.round = matchData.round;
                    } else {
                        // Si no hay partidos pero el evento es hoy o está en vivo, mostramos info general
                        const fallbackTime = myActiveEvent.time ? (myActiveEvent.time_end && !myActiveEvent.time.includes('-') ? `${myActiveEvent.time} - ${myActiveEvent.time_end}` : myActiveEvent.time) : '18:00';
                        if (isTodayMatch || isLive) {
                            context.hasMatchToday = true;
                            context.status = isLive ? 'LIVE_MATCH' : 'UPCOMING_EVENT';
                            context.eventName = myActiveEvent.name;
                            context.matchTime = fallbackTime;
                            context.matchDay = myActiveEvent.type === 'entreno' ? 'Entreno (Pozo)' : 'Americana';
                        } else {
                            context.status = 'UPCOMING_EVENT';
                            context.eventName = myActiveEvent.name;
                            context.matchTime = fallbackTime;
                            context.matchDay = this.formatFriendlyDate(myActiveEvent.date);
                        }
                    }
                } else if (context.hasRecentVictory) {
                    context.status = 'VICTORY';
                    context.pointsEarned = 15;
                } else if (context.hasOpenTournament) {
                    context.status = 'EMPTY';
                }

                // 7. PERSISTENCIA EN STORAGE (localStorage & sessionStorage)
                try {
                    const cacheKey = `sp_last_dashboard_context_${userId}`;
                    const jsonStr = JSON.stringify(context);
                    localStorage.setItem(cacheKey, jsonStr);
                    sessionStorage.setItem(cacheKey, jsonStr);
                    window._lastDashboardContext = context;
                } catch (saveErr) {
                    console.warn("[DashboardView] Error saving dashboard context to storage:", saveErr);
                }

            } catch (err) {
                console.error("❌ [DashboardView] Error building user context:", err);
            }

            return context;
        }

        // --- PHASE 1 HELPERS ---

        _normalizeDate(d) {
            if (!d) return '9999-99-99';
            if (String(d).includes('/')) {
                const parts = String(d).split('/');
                if (parts[2] && parts[2].length === 4) {
                    return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
                }
            }
            return d;
        }

        isToday(dateStr) {
            if (!dateStr) return false;
            const norm = this._normalizeDate(dateStr);
            const today = new Date().toISOString().split('T')[0];
            return norm === today;
        }

        formatFriendlyDate(dateStr) {
            if (!dateStr) return '';
            const norm = this._normalizeDate(dateStr);
            const d = new Date(norm + 'T12:00:00'); // Use noon to avoid TZ issues
            if (isNaN(d.getTime())) return dateStr;
            const days = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
            return `${days[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`;
        }

        _withTimeout(promise, ms, defaultValue = null) {
            let timeoutId;
            const timeoutPromise = new Promise((resolve) => {
                timeoutId = setTimeout(() => {
                    console.warn(`⏳ [DashboardView] Promesa de red expirada tras ${ms}ms.`);
                    resolve(defaultValue);
                }, ms);
            });
            return Promise.race([
                promise.then(val => {
                    clearTimeout(timeoutId);
                    return val;
                }),
                timeoutPromise
            ]);
        }

        async fetchMatchDetails(userId, eventId, type, status = 'scheduled') {
            try {
                const collectionName = (type === 'entreno') ? 'entrenos_matches' : 'matches';
                
                // Para eventos programados/recientes, preferimos el primer partido (ASC).
                // Para eventos en vivo, preferimos el último generado (DESC).
                const sortOrder = (status === 'live' || status === 'in_progress') ? 'desc' : 'asc';

                // We fetch matches for this event where the user participates
                // Removed .orderBy('round') because it requires a composite index in Firestore
                // which causes the query to fail silently if it doesn't exist
                let snapshot = await this._withTimeout(
                    window.db.collection(collectionName)
                        .where('americana_id', '==', eventId)
                        .get(),
                    3000,
                    null
                );

                // FALLBACK: Sometimes entreno matches get saved to 'matches' collection or vice-versa
                if (!snapshot || snapshot.empty) {
                    const fallbackCollection = (collectionName === 'entrenos_matches') ? 'matches' : 'entrenos_matches';
                    snapshot = await this._withTimeout(
                        window.db.collection(fallbackCollection)
                            .where('americana_id', '==', eventId)
                            .get(),
                        3000,
                        null
                    );
                }

                if (!snapshot || snapshot.empty) return null;

                const allMatches = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

                const currentUserObj = window.Store ? window.Store.getState('currentUser') : null;
                const userIdStr = String(userId);
                const userNameLower = currentUserObj && currentUserObj.name ? currentUserObj.name.toLowerCase() : '';

                // Filter matches involving the user (By ID or By Name as fallback)
                const userMatches = allMatches.filter(m => {
                    const ids = [...(m.team_a_ids || []), ...(m.team_b_ids || [])];
                    if (ids.some(id => String(id) === userIdStr)) return true;

                    // Fallback: Check if user's name is in the team names
                    if (userNameLower) {
                        const allNames = [];
                        if (Array.isArray(m.team_a_names)) allNames.push(...m.team_a_names);
                        else if (typeof m.team_a_names === 'string') allNames.push(...m.team_a_names.split(' / '));

                        if (Array.isArray(m.team_b_names)) allNames.push(...m.team_b_names);
                        else if (typeof m.team_b_names === 'string') allNames.push(...m.team_b_names.split(' / '));

                        return allNames.some(n => n && n.toLowerCase().includes(userNameLower));
                    }
                    return false;
                });

                if (userMatches.length === 0) return null;

                // Sort client-side
                userMatches.sort((a, b) => {
                    const rA = parseInt(a.round) || 1;
                    const rB = parseInt(b.round) || 1;
                    return sortOrder === 'asc' ? rA - rB : rB - rA;
                });

                // Pick the most relevant match based on sorting
                const userMatch = userMatches[0];

                // Determine if user is in Team A (By ID or Name)
                let isTeamA = false;
                if ((userMatch.team_a_ids || []).some(id => String(id) === userIdStr)) {
                    isTeamA = true;
                } else if (userNameLower) {
                    const allNamesA = [];
                    if (Array.isArray(userMatch.team_a_names)) allNamesA.push(...userMatch.team_a_names);
                    else if (typeof userMatch.team_a_names === 'string') allNamesA.push(...userMatch.team_a_names.split(' / '));
                    
                    isTeamA = allNamesA.some(n => n && n.toLowerCase().includes(userNameLower));
                }

                const myTeamIds = isTeamA ? userMatch.team_a_ids : userMatch.team_b_ids;
                const opponentNamesRaw = isTeamA ? userMatch.team_b_names : userMatch.team_a_names;
                const myTeamNamesRaw = isTeamA ? userMatch.team_a_names : userMatch.team_b_names;

                // Extraer el nombre de la pareja de forma robusta
                let partnerName = 'Solo';
                const myNamesList = Array.isArray(myTeamNamesRaw) ? myTeamNamesRaw : (myTeamNamesRaw ? String(myTeamNamesRaw).split(' / ') : []);
                
                if (myNamesList.length > 0) {
                    const currentUser = window.Store ? window.Store.getState('currentUser') : null;
                    const myName = currentUser ? (currentUser.name || "").toLowerCase() : "";
                    
                    // Buscamos el nombre que NO sea el del usuario actual
                    partnerName = myNamesList.find(n => n && !n.toLowerCase().includes(myName)) || myNamesList[1] || myNamesList[0];
                }

                return {
                    id: userMatch.id,
                    court: userMatch.court,
                    partnerName: partnerName,
                    opponentsNames: Array.isArray(opponentNamesRaw) ? opponentNamesRaw.join(' / ') : (opponentNamesRaw || 'Por asignar'),
                    confirmations: userMatch.confirmations || {},
                    round: userMatch.round
                };
            } catch (e) {
                console.warn("fetchMatchDetails error:", e);
                return null;
            }
        }

        async checkRecentVictory(user) {
            try {
                const userId = user.uid || user.id;
                const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);

                const pulls = await this._withTimeout(
                    Promise.all([
                        window.db.collection('matches').where('status', '==', 'finished').where('created_at', '>', yesterday).get(),
                        window.db.collection('entrenos_matches').where('status', '==', 'finished').where('created_at', '>', yesterday).get()
                    ]),
                    3000,
                    [null, null]
                );

                if (!pulls || !pulls[0] || !pulls[1]) return null;

                const allRecentMatches = [...pulls[0].docs, ...pulls[1].docs].map(doc => doc.data());

                return allRecentMatches.find(m => {
                    const isTeamA = (m.team_a_ids || []).includes(userId);
                    const isTeamB = (m.team_b_ids || []).includes(userId);
                    if (!isTeamA && !isTeamB) return false;

                    const scoreA = parseInt(m.score_a || 0);
                    const scoreB = parseInt(m.score_b || 0);

                    if (isTeamA) return scoreA > scoreB;
                    if (isTeamB) return scoreB > scoreA;
                    return false;
                });
            } catch (e) {
                return null;
            }
        }


        formatDate(dateString) {
            if (!dateString) return '';
            const date = new Date(dateString);
            const days = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
            return `${days[date.getDay()]} ${date.getDate()}`;
        }

        /**
         * Normaliza un timestamp de Firestore o JS a milisegundos
         */
        _getTimestampValue(ts) {
            if (!ts) return Date.now();
            if (ts.toMillis) return ts.toMillis();
            if (ts instanceof Date) return ts.getTime();
            if (typeof ts === 'string') {
                const d = new Date(ts);
                return isNaN(d.getTime()) ? Date.now() : d.getTime();
            }
            if (typeof ts === 'number') return ts;
            return Date.now();
        }

        async loadLiveWidgetContent(context) {
            // ANTI-PARPADEO: mutex simple — si ya hay una ejecución activa, guardar la última
            // petición y procesarla al terminar (no acumular múltiples)
            if (this._loadLiveRunning) {
                this._loadLivePendingContext = context;
                return;
            }
            this._loadLiveRunning = true;
            console.log("🧠 [DashboardView] loadLiveWidgetContent started");

            try {
                // 0. Render Radar Discovery Banner (solo si no existe ya en DOM)
                try {
                    this.renderRadarDiscoveryBanner();
                } catch (e) {
                    console.warn("⚠️ [DashboardView] Radar discovery banner error:", e);
                }

                // 0.05 Render Push Discovery Banner & Check Push Promo Popup
                try {
                    this.renderPushDiscoveryBanner();
                    this.checkAndShowPushPopup();
                } catch (e) {
                    console.warn("⚠️ [DashboardView] Push discovery promo error:", e);
                }

                // 0.2 Render Action Grid — GUARD: solo actualiza si el HTML cambia
                try {
                    const actionGridRoot = document.getElementById('action-grid-root');
                    if (actionGridRoot && window.ActionGrid) {
                        const newGridHtml = window.ActionGrid.render(context);
                        if (actionGridRoot.innerHTML !== newGridHtml) {
                            actionGridRoot.innerHTML = newGridHtml;
                        }
                    }
                } catch (e) {
                    console.error("❌ ActionGrid render failed:", e);
                }

                try {
                    await this.renderLiveWidget(context);
                } catch (e) {
                    console.error("❌ renderLiveWidget failed:", e);
                }

                try {
                    // 3. Load Activity Feed
                    const activityContainer = document.getElementById('activity-feed-content');
                    if (activityContainer) {
                        this.renderActivityFeed().then(html => {
                            if (activityContainer.innerHTML !== html) {
                                activityContainer.innerHTML = html;
                            }
                        }).catch(e => {
                            console.error("Activity Feed failed", e);
                        });
                    }

                    // 4. Load Trending Players (MVP + Elite list)
                    this.renderTrendingPlayers();

                // 5. Dynamic Track Hydration (Americanas & Entrenos con datos 100% reales de Firestore)
                this.hydrateRealEventsTracks();


                } catch (e) {
                    console.error('❌ [DashboardView] Error in core widget loading:', e);
                }
            } finally {
                this._loadLiveRunning = false;
                // Si llegó otra petición mientras ejecutábamos, procesarla ahora
                if (this._loadLivePendingContext) {
                    const pendingCtx = this._loadLivePendingContext;
                    this._loadLivePendingContext = null;
                    this.loadLiveWidgetContent(pendingCtx);
                }
            }
        }

        /**
         * 🖼️ Obtiene el cartel oficial 100% correspondiente a la americana
         */
        getAmericanaPoster(ev) {
            if (!ev) return 'img/americana mixta.jpg';
            // 1. Prioridad: Cartel o imagen personalizada asignada al torneo
            const customImg = (ev.image_url || ev.imageUrl || ev.poster || ev.posterUrl || ev.cover || ev.flyer || '').trim();
            if (customImg) return customImg;

            // 2. Sincronización oficial por categoría y nombre
            const name = (ev.name || ev.title || '').toLowerCase();
            const cat = (ev.category || '').toLowerCase();

            if (cat === 'female' || cat === 'femenina' || cat === 'femenino' || name.includes('femenin') || name.includes('chicas')) {
                return 'img/americana femeninas.jpg';
            }
            if (cat === 'male' || cat === 'masculina' || cat === 'masculino' || name.includes('masculin') || name.includes('chicos') || name.includes('pro')) {
                return 'img/americana masculina.jpg';
            }
            if (cat === 'mixed' || cat === 'mixta' || cat === 'mixto' || name.includes('mixt') || name.includes('oro') || name.includes('twister')) {
                return 'img/americana mixta.jpg';
            }
            return 'img/padel-event.jpg';
        }

        /**
         * 🏷️ Obtiene el nivel real formateado del evento (Americanas y Entrenos)
         */
        getEventLevelDisplay(ev) {
            if (!ev) return 'Todos los niveles';

            // 1. Si ev.level está definido y es específico
            const lvl = ev.level || ev.nivel;
            if (lvl !== undefined && lvl !== null) {
                const s = String(lvl).trim();
                if (s && s.toLowerCase() !== 'undefined' && s.toLowerCase() !== 'null' && s.toLowerCase() !== 'todos los niveles') {
                    if (/^nivel\b/i.test(s)) return s;
                    return `Nivel ${s}`;
                }
            }

            // 2. Si tiene rango level_min y/o level_max (ej. 3.5 y 4.5 o 3,5 y 5)
            const min = ev.level_min ?? ev.min_level ?? ev.levelMin;
            const max = ev.level_max ?? ev.max_level ?? ev.levelMax;
            const hasMin = min !== undefined && min !== null && String(min).trim() !== '' && String(min).trim().toLowerCase() !== 'undefined';
            const hasMax = max !== undefined && max !== null && String(max).trim() !== '' && String(max).trim().toLowerCase() !== 'undefined';

            if (hasMin && hasMax) {
                const cleanMin = String(min).trim().replace(',', '.');
                const cleanMax = String(max).trim().replace(',', '.');
                if (cleanMin === cleanMax) {
                    return `Nivel ${cleanMin}`;
                }
                return `Nivel ${cleanMin} - ${cleanMax}`;
            } else if (hasMin) {
                const cleanMin = String(min).trim().replace(',', '.');
                return `Nivel ${cleanMin}+`;
            } else if (hasMax) {
                const cleanMax = String(max).trim().replace(',', '.');
                return `Hasta Nivel ${cleanMax}`;
            }

            // 3. Si tiene level_range o levelRange
            const range = ev.level_range || ev.levelRange;
            if (range && String(range).trim()) {
                const rStr = String(range).trim();
                return /^nivel\b/i.test(rStr) ? rStr : `Nivel ${rStr}`;
            }

            // 4. Intentar extraer del título o nombre si contiene patrón de nivel (ej. "Nivel 3.5 - 4.5", "Niv 3.5")
            const title = ev.name || ev.title || '';
            if (title) {
                const rangeMatch = title.match(/niv(?:el)?\.?\s*([1-7](?:[.,]\d+)?\s*(?:-|a)\s*[1-7](?:[.,]\d+)?)/i);
                if (rangeMatch) return `Nivel ${rangeMatch[1].replace(',', '.')}`;

                const singleMatch = title.match(/niv(?:el)?\.?\s*([1-7](?:[.,]\d+)?)/i);
                if (singleMatch) return `Nivel ${singleMatch[1].replace(',', '.')}`;

                const decimalMatch = title.match(/\b([1-7][.,]\d+)\b/);
                if (decimalMatch) return `Nivel ${decimalMatch[1].replace(',', '.')}`;
            }

            // 5. Si ev.level era explícitamente "Todos los niveles"
            if (lvl && String(lvl).trim().toLowerCase() === 'todos los niveles') {
                return 'Todos los niveles';
            }

            // Fallback según tipo de evento
            const isEntreno = ev.type === 'entreno' || (title && title.toLowerCase().includes('entreno'));
            return isEntreno ? 'Todos los niveles' : 'Abierto';
        }

        /**
         * 🏷️ Devuelve el HTML inicial del track: eventos reales si ya están en memoria,
         * o un skeleton loader suave si se están descargando. NUNCA datos ficticios ni mocks.
         */
                /**
         * ⚡ Retorna los eventos activos de inmediato (0ms sincrónico):
         * Memoria RAM -> EventsController -> LocalStorage instantáneo.
         */
        getInstantActiveEvents() {
            if (Array.isArray(this._cachedEvents) && this._cachedEvents.length > 0) {
                return this._cachedEvents;
            }
            if (window.AmericanaService && Array.isArray(window.AmericanaService._cachedActiveEvents) && window.AmericanaService._cachedActiveEvents.length > 0) {
                this._cachedEvents = window.AmericanaService._cachedActiveEvents;
                return this._cachedEvents;
            }
            if (window.EventsController?.state) {
                const ams = window.EventsController.state.americanas || [];
                const ents = window.EventsController.state.entrenos || [];
                if (ams.length > 0 || ents.length > 0) {
                    this._cachedEvents = [...ams, ...ents];
                    return this._cachedEvents;
                }
            }
            try {
                const cached = localStorage.getItem('sp_cached_active_events_v2');
                if (cached) {
                    const parsed = JSON.parse(cached);
                    if (Array.isArray(parsed) && parsed.length > 0) {
                        this._cachedEvents = parsed;
                        return parsed;
                    }
                }
            } catch (_) {}
            return [];
        }

        getTrackInitialHtml(type) {
            const events = this.getInstantActiveEvents();

            if (type === 'americana') {
                const amEvents = events.filter(e => {
                    const name = (e.name || e.title || '').toLowerCase();
                    const eType = (e.type || '').toLowerCase();
                    const status = (e.status || '').toLowerCase();
                    return eType !== 'entreno' && !name.includes('entreno') && !['finished', 'finalizado', 'cancelled', 'suspendido', 'anulado'].includes(status);
                });
                if (amEvents.length > 0) {
                    return amEvents.slice(0, 8).map(ev => this.renderAmericanaTrackCard(ev)).join('');
                }
            } else {
                const entEvents = events.filter(e => {
                    const name = (e.name || e.title || '').toLowerCase();
                    const eType = (e.type || '').toLowerCase();
                    const status = (e.status || '').toLowerCase();
                    return (eType === 'entreno' || name.includes('entreno')) && !['finished', 'finalizado', 'cancelled', 'suspendido', 'anulado'].includes(status);
                });
                if (entEvents.length > 0) {
                    return entEvents.slice(0, 6).map((ev, idx) => this.renderEntrenoTrackCard(ev, idx)).join('');
                }
            }

            // Skeleton loader suave de carga (NUNCA tarjetas ficticias ni con datos falsos)
            return `
                <div style="min-width: 260px; max-width: 270px; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 18px; padding: 14px; flex-shrink: 0; box-shadow: 0 4px 14px rgba(0,0,0,0.04); display: flex; flex-direction: column; gap: 10px;">
                    <div style="height: 110px; background: #f1f5f9; border-radius: 12px; display: flex; align-items: center; justify-content: center;">
                        <i class="fas fa-circle-notch fa-spin" style="color: #94a3b8; font-size: 1.2rem;"></i>
                    </div>
                    <div style="height: 14px; background: #f1f5f9; border-radius: 6px; width: 60%;"></div>
                    <div style="height: 18px; background: #e2e8f0; border-radius: 6px; width: 85%;"></div>
                    <div style="height: 34px; background: #f1f5f9; border-radius: 10px; width: 100%; margin-top: 6px;"></div>
                </div>
                <div style="min-width: 260px; max-width: 270px; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 18px; padding: 14px; flex-shrink: 0; box-shadow: 0 4px 14px rgba(0,0,0,0.04); display: flex; flex-direction: column; gap: 10px; opacity: 0.6;">
                    <div style="height: 110px; background: #f1f5f9; border-radius: 12px;"></div>
                    <div style="height: 14px; background: #f1f5f9; border-radius: 6px; width: 50%;"></div>
                    <div style="height: 18px; background: #e2e8f0; border-radius: 6px; width: 75%;"></div>
                    <div style="height: 34px; background: #f1f5f9; border-radius: 10px; width: 100%; margin-top: 6px;"></div>
                </div>
            `;
        }

        /**
         * 👤 Comprueba de manera infalible si el usuario actual está inscrito en el evento
         */
        isUserRegisteredInEvent(ev) {
            if (!ev) return false;
            const user = (window.Store && typeof window.Store.getState === 'function' ? window.Store.getState('currentUser') : null) ||
                         (window.EventsController?.state?.currentUser) ||
                         window.currentUser ||
                         null;
            const authUser = window.firebase?.auth && typeof window.firebase.auth === 'function' ? window.firebase.auth().currentUser : null;
            
            const uid = user ? (user.uid || user.id) : (authUser ? authUser.uid : null);
            const email = (user?.email || authUser?.email || '').toLowerCase().trim();
            const rawName = (user?.name || user?.displayName || authUser?.displayName || '').trim();
            const cleanName = rawName.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

            if (!uid && !email && !cleanName) return false;

            const players = ev.players || ev.registeredPlayers || [];
            return players.some(p => {
                if (!p) return false;
                if (typeof p === 'string') {
                    const pNorm = p.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
                    return (uid && p === uid) || (cleanName && pNorm === cleanName);
                }
                const pId = p.uid || p.id || p.userId;
                if (uid && pId && String(pId) === String(uid)) return true;
                if (email && p.email && p.email.toLowerCase().trim() === email) return true;
                
                const pName = (p.name || p.displayName || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
                if (cleanName && pName && (pName === cleanName || pName.includes(cleanName) || cleanName.includes(pName))) return true;

                // Pareja fija por partner_id o partner_name
                if (uid && p.partner_id && String(p.partner_id) === String(uid)) return true;
                if (cleanName && p.partner_name) {
                    const partnerNorm = p.partner_name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
                    if (partnerNorm === cleanName) return true;
                }
                return false;
            });
        }

        /**
         * 📊 Calcula inscritos reales, plazas totales y plazas libres de forma consistente
         * reconciliando players/registeredPlayers con occupied_players y spots_left de Playtomic.
         */
        getEventCapacityStats(ev) {
            const playersArr = (ev?.players && ev.players.length > 0)
                ? ev.players
                : (ev?.registeredPlayers || []);
            const maxP = parseInt(ev?.max_players || ev?.maxPlayers || ((ev?.max_courts || ev?.courts || 4) * 4), 10) || 16;
            const occDeclared = parseInt(ev?.occupied_players || 0, 10) || 0;
            const hasSpotsLeft = ev?.spots_left !== undefined && ev?.spots_left !== null && ev?.spots_left !== '';
            const occFromSpots = hasSpotsLeft
                ? Math.max(0, maxP - (parseInt(ev.spots_left, 10) || 0))
                : 0;
            const playersCount = Math.min(maxP, Math.max(playersArr.length, occDeclared, occFromSpots));
            const spotsLeft = Math.max(0, maxP - playersCount);
            const pct = Math.min(100, Math.round((playersCount / Math.max(1, maxP)) * 100));
            return { playersCount, maxP, spotsLeft, pct };
        }

        /**
         * 🎾 Renderiza una tarjeta real individual de Americana (100% sincronizada con estado de inscripción)
         */
        renderAmericanaTrackCard(ev) {
            if (!ev) return '';
            const evId = ev.id || ev.doc_id || ev.playtomic_id || '';
            const playtomicLink = (ev.playtomicUrl || ev.playtomic_url || '').trim();
            const safePlaytomicLink = playtomicLink.replace(/'/g, "\\'");
            const photo = this.getAmericanaPoster(ev);
            const dateStr = this.formatDateShort ? this.formatDateShort(ev.date) : (ev.date || 'Próximamente');
            const timeStr = ev.time || ev.hora || '19:30';
            const { playersCount, maxP, spotsLeft, pct } = this.getEventCapacityStats(ev);
            const isAlmostFull = spotsLeft <= 3 && spotsLeft > 0;
            const cleanName = (ev.name || ev.title || 'Americana').replace(/'/g, "\\'");
            const cleanSede = (ev.sede || ev.location || 'SomosPadel BCN').replace(/'/g, "\\'");
            const safePhoto = photo.replace(/'/g, "\\'");
            const levelDisplay = this.getEventLevelDisplay(ev);
            const isJoined = this.isUserRegisteredInEvent(ev);

            // Botón de acción inteligente
            let actionBtnHtml = '';
            if (isJoined) {
                actionBtnHtml = `
                    <button onclick="event.stopPropagation(); window.handleEventCardClick('${evId}', 'americana', '${safePlaytomicLink}')" style="
                        width: 100%;
                        background: #dcfce7;
                        color: #14532d;
                        border: 2px solid #22c55e;
                        border-radius: 10px;
                        padding: 10px;
                        font-size: 0.82rem;
                        font-weight: 950;
                        cursor: pointer;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        gap: 6px;
                        box-shadow: 0 4px 14px rgba(34, 197, 94, 0.25);
                        transition: transform 0.15s, background 0.15s;
                    " onmouseover="this.style.transform='scale(1.02)'; this.style.background='#bbf7d0';" onmouseout="this.style.transform='scale(1)'; this.style.background='#dcfce7';">
                        <i class="fas fa-check-circle" style="color: #16a34a; font-size: 0.95rem;"></i> ¡Estás inscrito! Ver mi plaza
                    </button>
                `;
            } else if (spotsLeft <= 0) {
                actionBtnHtml = `
                    <button onclick="event.stopPropagation(); window.handleEventWaitlist('${evId}', 'americana', '${safePlaytomicLink}')" style="
                        width: 100%;
                        background: #fef08a;
                        color: #854d0e;
                        border: 1px solid #facc15;
                        border-radius: 10px;
                        padding: 9px;
                        font-size: 0.80rem;
                        font-weight: 850;
                        cursor: pointer;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        gap: 6px;
                    ">
                        <i class="fas fa-bell"></i> Lista de espera
                    </button>
                `;
            } else if (playtomicLink) {
                actionBtnHtml = `
                    <button onclick="event.stopPropagation(); window.handleEventJoin('${evId}', 'americana', '${safePlaytomicLink}')" style="
                        width: 100%;
                        background: linear-gradient(135deg, #0284c7 0%, #0369a1 100%);
                        color: #ffffff;
                        border: none;
                        border-radius: 10px;
                        padding: 9px;
                        font-size: 0.80rem;
                        font-weight: 850;
                        cursor: pointer;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        gap: 6px;
                        box-shadow: 0 4px 12px rgba(2, 132, 199, 0.35);
                        transition: transform 0.15s, box-shadow 0.15s;
                    " onmouseover="this.style.transform='scale(1.02)';" onmouseout="this.style.transform='scale(1)';">
                        <i class="fas fa-external-link-alt"></i> Inscribirme (Playtomic)
                    </button>
                `;
            } else {
                actionBtnHtml = `
                    <button onclick="event.stopPropagation(); window.handleEventJoin('${evId}', 'americana', '')" style="
                        width: 100%;
                        background: #111827;
                        color: #ffffff;
                        border: none;
                        border-radius: 10px;
                        padding: 9px;
                        font-size: 0.80rem;
                        font-weight: 800;
                        cursor: pointer;
                        transition: transform 0.15s, background 0.15s;
                    " onmouseover="this.style.background='#1f2937';" onmouseout="this.style.background='#111827';">
                        Inscribirme
                    </button>
                `;
            }

            return `
                <div onclick="window.handleEventCardClick('${evId}', 'americana', '${safePlaytomicLink}')" style="
                    min-width: 260px;
                    max-width: 270px;
                    background: ${isJoined ? 'linear-gradient(180deg, #f0fdf4 0%, #ffffff 100%)' : '#ffffff'};
                    border: ${isJoined ? '2.5px solid #16a34a' : '1px solid #e5e7eb'};
                    border-radius: 18px;
                    overflow: hidden;
                    box-shadow: ${isJoined ? '0 10px 25px rgba(22, 163, 74, 0.22), 0 0 0 1px #86efac' : '0 4px 14px rgba(0,0,0,0.04)'};
                    flex-shrink: 0;
                    scroll-snap-align: start;
                    cursor: pointer;
                    transition: transform 0.2s, box-shadow 0.2s;
                    position: relative;
                "
                onmouseover="this.style.transform='translateY(-3px)'; this.style.boxShadow='0 8px 20px rgba(0,0,0,0.08)';"
                onmouseout="this.style.transform='none'; this.style.boxShadow='${isJoined ? '0 6px 18px rgba(34, 197, 94, 0.18)' : '0 4px 14px rgba(0,0,0,0.04)'}';">
                    <div style="position: relative; height: 125px; overflow: hidden; background: #0f172a;">
                        <img src="${photo}" alt="${ev.name || 'Americana'}" loading="lazy" decoding="async"
                             onerror="this.onerror=null; this.src='img/americana mixta.jpg';"
                             style="width: 100%; height: 100%; object-fit: cover;">
                        <div style="position: absolute; top: 10px; left: 10px; background: #111827; color: #CCFF00; font-size: 0.65rem; font-weight: 900; padding: 3px 8px; border-radius: 6px;">
                            🎾 ${dateStr} ${timeStr ? timeStr + 'H' : ''}
                        </div>
                        <div style="position: absolute; top: 10px; right: 10px; background: rgba(255,255,255,0.95); color: #111827; font-size: 0.62rem; font-weight: 800; padding: 3px 7px; border-radius: 6px; box-shadow: 0 2px 5px rgba(0,0,0,0.15);">
                            ${levelDisplay}
                        </div>
                        ${ev._isLevelMatch && !isJoined && spotsLeft > 0 ? `
                        <div style="position: absolute; bottom: 8px; left: 10px;">
                            <span class="sp-level-match-ribbon"><i class="fas fa-sparkles"></i> Ideal para tu nivel</span>
                        </div>` : ''}
                        ${isJoined ? `
                            <div style="position: absolute; bottom: 8px; left: 10px; background: #CCFF00; color: #090f1e; font-size: 0.68rem; font-weight: 950; padding: 4px 10px; border-radius: 8px; box-shadow: 0 4px 14px rgba(0,0,0,0.4); display: flex; align-items: center; gap: 5px; z-index: 5; border: 1.5px solid #ffffff; letter-spacing: 0.3px;">
                                <i class="fas fa-check-circle" style="color: #16a34a; font-size: 0.85rem;"></i> ¡ESTÁS INSCRITO!
                            </div>
                        ` : ''}
                        <div onclick="event.stopPropagation(); window.openPosterModal('${safePhoto}', '${cleanName}', '${cleanSede}');"
                             title="Ver Cartel Oficial"
                             style="position: absolute; bottom: 8px; right: 10px; background: rgba(15, 23, 42, 0.88); color: #CCFF00; border: 1px solid rgba(204, 255, 0, 0.45); font-size: 0.60rem; font-weight: 900; padding: 2px 7px; border-radius: 6px; cursor: pointer; display: flex; align-items: center; gap: 4px; backdrop-filter: blur(6px); z-index: 5;">
                            <i class="fas fa-file-image"></i> CARTEL
                        </div>
                    </div>
                    <div style="padding: 14px;">
                        ${isJoined ? `<div style="display: inline-flex; align-items: center; gap: 5px; background: #dcfce7; color: #15803d; border: 1px solid #86efac; padding: 3px 8px; border-radius: 6px; font-size: 0.65rem; font-weight: 900; margin-bottom: 6px;"><i class="fas fa-user-check"></i> PLAZA CONFIRMADA</div>` : ''}
                        <div style="font-size: 0.65rem; font-weight: 800; color: #2563eb; text-transform: uppercase; margin-bottom: 3px;">
                            ${ev.format ? ev.format.toUpperCase() : 'TORNEO OFICIAL'}
                        </div>
                        <h4 style="margin: 0 0 6px; font-size: 0.95rem; font-weight: 900; color: #111827; line-height: 1.25; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                            ${this.formatEventName(ev.name || ev.title || 'Americana Express', ev)}
                        </h4>
                        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px;">
                            <span style="font-size: 0.72rem; color: #64748b; font-weight: 600;">
                                <i class="fas fa-users" style="color: #94a3b8; margin-right: 4px;"></i> ${playersCount}/${maxP} inscritos
                            </span>
                            <span style="font-size: 0.72rem; font-weight: 800; color: ${isJoined ? '#16a34a' : (isAlmostFull ? '#dc2626' : (spotsLeft === 0 ? '#64748b' : '#16a34a'))};">
                                ${isJoined ? '¡Tienes plaza!' : (spotsLeft > 0 ? (isAlmostFull ? `¡Últimas ${spotsLeft}!` : `${spotsLeft} libres`) : 'Completo')}
                            </span>
                        </div>
                        <div style="height: 4px; background: #f3f4f6; border-radius: 4px; overflow: hidden; margin-bottom: 14px;">
                            <div style="width: ${pct}%; height: 100%; background: ${isJoined ? '#22c55e' : '#CCFF00'}; border-radius: 4px;"></div>
                        </div>
                        ${actionBtnHtml}
                    </div>
                </div>
            `;
        }

        /**
         * ⚡ Renderiza una tarjeta real individual de Entreno (100% sincronizada con estado de inscripción)
         */
        renderEntrenoTrackCard(ev, idx = 0) {
            if (!ev) return '';
            const evId = ev.id || ev.doc_id || ev.playtomic_id || '';
            const playtomicLink = (ev.playtomicUrl || ev.playtomic_url || '').trim();
            const safePlaytomicLink = playtomicLink.replace(/'/g, "\\'");
            const defaultEntrenoPhotos = ['img/entreno masculino prat.jpg', 'img/cem_tennis_hospitalet.png', 'img/entreno mixto prat.jpg', 'img/entreno femenino prat.jpg'];
            const customImg = (ev.image_url || ev.imageUrl || ev.poster || ev.posterUrl || '').trim();
            const photo = customImg || defaultEntrenoPhotos[idx % defaultEntrenoPhotos.length];
            const dateStr = this.formatDateShort ? this.formatDateShort(ev.date) : (ev.date || 'Próximamente');
            const timeStr = ev.time || ev.hora || '18:00';
            const players = ev.players || ev.registeredPlayers || [];
            const maxP = ev.max_players || ev.maxPlayers || 4;
            const spotsLeft = Math.max(0, maxP - players.length);
            const cleanName = (ev.name || ev.title || 'Entreno').replace(/'/g, "\\'");
            const cleanSede = (ev.sede || ev.location || 'SomosPadel BCN').replace(/'/g, "\\'");
            const safePhoto = photo.replace(/'/g, "\\'");
            const levelDisplay = this.getEventLevelDisplay(ev);
            const isJoined = this.isUserRegisteredInEvent(ev);

            // Reorganizar jugadores para que el usuario actual aparezca el primero en los avatares
            let displayPlayers = [...players];
            if (isJoined) {
                const user = (window.Store && typeof window.Store.getState === 'function' ? window.Store.getState('currentUser') : null) || window.EventsController?.state?.currentUser;
                const uid = user ? (user.uid || user.id) : null;
                const cleanName = (user?.name || user?.displayName || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

                const myIdx = displayPlayers.findIndex(p => {
                    const pId = typeof p === 'object' ? (p.uid || p.id) : p;
                    const pName = typeof p === 'object' ? (p.name || p.displayName || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim() : '';
                    return (uid && pId && String(pId) === String(uid)) || (cleanName && pName && pName === cleanName);
                });
                if (myIdx > 0) {
                    const [me] = displayPlayers.splice(myIdx, 1);
                    displayPlayers.unshift(me);
                }
            }

            // Botón de acción inteligente
            let actionBtnHtml = '';
            if (isJoined) {
                actionBtnHtml = `
                    <button onclick="event.stopPropagation(); window.handleEventCardClick('${evId}', 'entreno', '${safePlaytomicLink}')" style="
                        width: 100%;
                        background: #dcfce7;
                        color: #14532d;
                        border: 2px solid #22c55e;
                        border-radius: 10px;
                        padding: 10px;
                        font-size: 0.82rem;
                        font-weight: 950;
                        cursor: pointer;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        gap: 6px;
                        box-shadow: 0 4px 14px rgba(34, 197, 94, 0.25);
                        transition: transform 0.15s, background 0.15s;
                    " onmouseover="this.style.transform='scale(1.02)'; this.style.background='#bbf7d0';" onmouseout="this.style.transform='scale(1)'; this.style.background='#dcfce7';">
                        <i class="fas fa-check-circle" style="color: #16a34a; font-size: 0.95rem;"></i> ¡Estás inscrito! Ver mi plaza
                    </button>
                `;
            } else if (spotsLeft <= 0) {
                actionBtnHtml = `
                    <button onclick="event.stopPropagation(); window.handleEventWaitlist('${evId}', 'entreno', '${safePlaytomicLink}')" style="
                        width: 100%;
                        background: #fef08a;
                        color: #854d0e;
                        border: 1px solid #facc15;
                        border-radius: 10px;
                        padding: 9px;
                        font-size: 0.80rem;
                        font-weight: 850;
                        cursor: pointer;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        gap: 6px;
                    ">
                        <i class="fas fa-bell"></i> Lista de espera
                    </button>
                `;
            } else if (playtomicLink) {
                actionBtnHtml = `
                    <button onclick="event.stopPropagation(); window.handleEventJoin('${evId}', 'entreno', '${safePlaytomicLink}')" style="
                        width: 100%;
                        background: linear-gradient(135deg, #0284c7 0%, #0369a1 100%);
                        color: #ffffff;
                        border: none;
                        border-radius: 10px;
                        padding: 9px;
                        font-size: 0.80rem;
                        font-weight: 850;
                        cursor: pointer;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        gap: 6px;
                    ">
                        <i class="fas fa-external-link-alt"></i> Reservar plaza (Playtomic)
                    </button>
                `;
            } else {
                actionBtnHtml = `
                    <button onclick="event.stopPropagation(); window.handleEventJoin('${evId}', 'entreno', '')" style="
                        width: 100%;
                        background: #CCFF00;
                        color: #111827;
                        border: none;
                        border-radius: 10px;
                        padding: 9px;
                        font-size: 0.80rem;
                        font-weight: 900;
                        cursor: pointer;
                    ">
                        Reservar plaza
                    </button>
                `;
            }

            return `
                <div onclick="window.handleEventCardClick('${evId}', 'entreno', '${safePlaytomicLink}')" style="
                    min-width: 260px;
                    max-width: 270px;
                    background: ${isJoined ? 'linear-gradient(180deg, #f0fdf4 0%, #ffffff 100%)' : '#ffffff'};
                    border: ${isJoined ? '2.5px solid #16a34a' : '1px solid #e5e7eb'};
                    border-radius: 18px;
                    overflow: hidden;
                    box-shadow: ${isJoined ? '0 10px 25px rgba(22, 163, 74, 0.22), 0 0 0 1px #86efac' : '0 4px 14px rgba(0,0,0,0.04)'};
                    flex-shrink: 0;
                    scroll-snap-align: start;
                    cursor: pointer;
                    transition: transform 0.2s, box-shadow 0.2s;
                    position: relative;
                "
                onmouseover="this.style.transform='translateY(-3px)'; this.style.boxShadow='0 8px 20px rgba(0,0,0,0.08)';"
                onmouseout="this.style.transform='none'; this.style.boxShadow='${isJoined ? '0 6px 18px rgba(34, 197, 94, 0.18)' : '0 4px 14px rgba(0,0,0,0.04)'}';">
                    <div style="position: relative; height: 125px; overflow: hidden; background: #0f172a;">
                        <img src="${photo}" alt="${ev.name || 'Entreno'}" 
                             onerror="this.onerror=null; this.src='img/entreno mixto prat.jpg';"
                             style="width: 100%; height: 100%; object-fit: cover;">
                        <div style="position: absolute; top: 10px; left: 10px; background: #111827; color: #CCFF00; font-size: 0.65rem; font-weight: 900; padding: 3px 8px; border-radius: 6px;">
                            🎾 ${dateStr} ${timeStr ? timeStr + 'H' : ''}
                        </div>
                        <div style="position: absolute; top: 10px; right: 10px; background: rgba(255,255,255,0.95); color: #111827; font-size: 0.62rem; font-weight: 800; padding: 3px 7px; border-radius: 6px; box-shadow: 0 2px 5px rgba(0,0,0,0.15);">
                            ${levelDisplay}
                        </div>
                        ${isJoined ? `
                            <div style="position: absolute; bottom: 8px; left: 10px; background: #CCFF00; color: #090f1e; font-size: 0.68rem; font-weight: 950; padding: 4px 10px; border-radius: 8px; box-shadow: 0 4px 14px rgba(0,0,0,0.4); display: flex; align-items: center; gap: 5px; z-index: 5; border: 1.5px solid #ffffff; letter-spacing: 0.3px;">
                                <i class="fas fa-check-circle" style="color: #16a34a; font-size: 0.85rem;"></i> ¡ESTÁS INSCRITO!
                            </div>
                        ` : ''}
                        <div onclick="event.stopPropagation(); window.openPosterModal('${safePhoto}', '${cleanName}', '${cleanSede}');"
                             title="Ver Cartel Oficial"
                             style="position: absolute; bottom: 8px; right: 10px; background: rgba(15, 23, 42, 0.88); color: #CCFF00; border: 1px solid rgba(204, 255, 0, 0.45); font-size: 0.60rem; font-weight: 900; padding: 2px 7px; border-radius: 6px; cursor: pointer; display: flex; align-items: center; gap: 4px; backdrop-filter: blur(6px); z-index: 5;">
                            <i class="fas fa-file-image"></i> CARTEL
                        </div>
                    </div>
                    <div style="padding: 14px;">
                        ${isJoined ? `<div style="display: inline-flex; align-items: center; gap: 5px; background: #dcfce7; color: #15803d; border: 1px solid #86efac; padding: 3px 8px; border-radius: 6px; font-size: 0.65rem; font-weight: 900; margin-bottom: 6px;"><i class="fas fa-user-check"></i> PLAZA CONFIRMADA</div>` : ''}
                        <div style="font-size: 0.65rem; font-weight: 800; color: #0284c7; text-transform: uppercase; margin-bottom: 3px;">
                            CLINIC & ENTRENAMIENTO
                        </div>
                        <h4 style="margin: 0 0 6px; font-size: 0.95rem; font-weight: 900; color: #111827; line-height: 1.25; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                            ${this.formatEventName(ev.name || ev.title || 'Entrenamiento Oficial', ev)}
                        </h4>
                        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px;">
                            <span style="font-size: 0.72rem; color: #64748b; font-weight: 600;">
                                <i class="fas fa-users" style="color: #94a3b8; margin-right: 4px;"></i> ${players.length}/${maxP} inscritos
                            </span>
                            <span style="font-size: 0.72rem; font-weight: 800; color: ${isJoined ? '#16a34a' : (spotsLeft === 0 ? '#64748b' : '#16a34a')};">
                                ${isJoined ? '¡Tienes plaza!' : (spotsLeft > 0 ? `${spotsLeft} libres` : 'Completo')}
                            </span>
                        </div>
                        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px;">
                            <div style="display: flex; align-items: center; gap: 4px;">
                                ${displayPlayers.slice(0, 4).map(p => {
                                    const pImg = typeof p === 'object' ? (p.photoURL || p.photo_url || p.picture || p.photo) : null;
                                    const pName = typeof p === 'object' ? (p.name || p.displayName || 'Jugador') : p;
                                    return pImg ? `
                                        <img src="${pImg}" alt="${pName}" title="${pName}"
                                             onerror="this.onerror=null; this.src='img/player_fallback.png';"
                                             style="width: 22px; height: 22px; border-radius: 50%; object-fit: cover; border: 1.5px solid #ffffff; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
                                    ` : `
                                        <div title="${pName}" style="width: 22px; height: 22px; border-radius: 50%; background: #e2e8f0; color: #475569; font-size: 0.60rem; font-weight: 800; display: flex; align-items: center; justify-content: center; border: 1.5px solid #ffffff;">
                                            ${(pName[0] || '?').toUpperCase()}
                                        </div>
                                    `;
                                }).join('')}
                            </div>
                            <span style="font-size: 0.68rem; font-weight: 700; color: #94a3b8;">
                                ${spotsLeft > 0 ? `Faltan ${spotsLeft}` : 'Completo'}
                            </span>
                        </div>
                        ${actionBtnHtml}
                    </div>
                </div>
            `;
        }
        
        /**
         * 🧠 Evalúa compatibilidad real del evento con el nivel ELO del jugador
         */
        evaluateEventLevelMatch(ev, userLevel) {
            if (!ev || !Number.isFinite(userLevel)) return false;
            const minL = parseFloat(ev.min_level ?? ev.minLevel ?? ev.level_min);
            const maxL = parseFloat(ev.max_level ?? ev.maxLevel ?? ev.level_max);
            if (Number.isFinite(minL) && Number.isFinite(maxL)) {
                return userLevel >= (minL - 0.15) && userLevel <= (maxL + 0.15);
            }
            const label = `${this.getEventLevelDisplay ? this.getEventLevelDisplay(ev) : ''} ${ev.category || ''} ${ev.name || ''}`.toLowerCase();
            if (label.includes('todos') || label.includes('open') || label.includes('abierto')) return true;

            const rangeMatch = label.match(/(\d+(?:[.,]\d+)?)\s*(?:-|a|–)\s*(\d+(?:[.,]\d+)?)/);
            if (rangeMatch) {
                const a = parseFloat(rangeMatch[1].replace(',', '.'));
                const b = parseFloat(rangeMatch[2].replace(',', '.'));
                if (Number.isFinite(a) && Number.isFinite(b)) {
                    return userLevel >= (Math.min(a, b) - 0.15) && userLevel <= (Math.max(a, b) + 0.15);
                }
            }
            const plusMatch = label.match(/(\d+(?:[.,]\d+)?)\s*\+/);
            if (plusMatch) {
                const a = parseFloat(plusMatch[1].replace(',', '.'));
                if (Number.isFinite(a)) return userLevel >= (a - 0.15);
            }
            return false;
        }

        /**
         * ⚡ Calcula puntuación de afinidad y ordena eventos (Inscrito > Compatible con plazas > Con plazas > Completo)
         */
        rankEventsForUser(list, userLevel) {
            return list.map(ev => {
                const { playersCount, maxP, spotsLeft } = this.getEventCapacityStats(ev);
                const isJoined = this.isUserRegisteredInEvent ? this.isUserRegisteredInEvent(ev) : false;
                const isLevelMatch = this.evaluateEventLevelMatch(ev, userLevel);
                let score = 0;
                if (isJoined) score += 100;
                if (spotsLeft > 0) score += 40;
                if (isLevelMatch && spotsLeft > 0) score += 30;
                if (spotsLeft > 0 && spotsLeft <= 3) score += 10; // Urgencia real
                return { ...ev, _isLevelMatch: isLevelMatch, _spotsLeft: spotsLeft, _isJoined: isJoined, _affinityScore: score };
            }).sort((a, b) => b._affinityScore - a._affinityScore);
        }

        /**
         * 🤖 Recomendación "Next Best Action" (IA / Data-Driven) enviada en modo WOW a la ticketera superior
         */
        renderNextBestAction(events = []) {
            const user = window.Store ? window.Store.getState('currentUser') : null;
            const userLevel = user && Number.isFinite(parseFloat(user.level)) ? parseFloat(user.level) : 3.5;
            const active = (Array.isArray(events) ? events : []).filter(e => {
                const st = (e.status || '').toLowerCase();
                return !['finished', 'finalizado', 'cancelled', 'suspendido', 'anulado'].includes(st);
            });
            const ranked = this.rankEventsForUser(active, userLevel);
            const joinedEv = ranked.find(e => e._isJoined);
            const bestOpenEv = ranked.find(e => !e._isJoined && e._spotsLeft > 0 && e._isLevelMatch) || ranked.find(e => !e._isJoined && e._spotsLeft > 0);

            let recPayload = null;
            if (joinedEv) {
                const evId = joinedEv.id || joinedEv.doc_id || '';
                const evType = ((joinedEv.type || '').toLowerCase() === 'entreno' || (joinedEv.name || '').toLowerCase().includes('entreno')) ? 'entreno' : 'americana';
                const playtomicUrl = (joinedEv.playtomicUrl || joinedEv.playtomic_url || '').trim();
                const dStr = this.formatDateShort ? this.formatDateShort(joinedEv.date) : (joinedEv.date || 'Próximamente');
                const tStr = joinedEv.time || joinedEv.hora || '';
                recPayload = {
                    mode: 'joined',
                    eyebrow: 'TU PRÓXIMA CITA',
                    title: joinedEv.name || joinedEv.title || 'Evento SomosPadel',
                    subtitle: `${dStr}${tStr ? ' · ' + tStr + 'h' : ''} · Plaza reservada`,
                    ctaLabel: 'VER PLAZA',
                    evId,
                    evType,
                    playtomicUrl,
                    spotsLeft: joinedEv._spotsLeft || 0,
                    userLevel
                };
            } else if (bestOpenEv) {
                const evId = bestOpenEv.id || bestOpenEv.doc_id || '';
                const evType = ((bestOpenEv.type || '').toLowerCase() === 'entreno' || (bestOpenEv.name || '').toLowerCase().includes('entreno')) ? 'entreno' : 'americana';
                const playtomicUrl = (bestOpenEv.playtomicUrl || bestOpenEv.playtomic_url || '').trim();
                const dStr = this.formatDateShort ? this.formatDateShort(bestOpenEv.date) : (bestOpenEv.date || 'Próximamente');
                const tStr = bestOpenEv.time || bestOpenEv.hora || '';
                recPayload = {
                    mode: 'recommend',
                    eyebrow: bestOpenEv._isLevelMatch
                        ? `RECOMENDADO NIVEL ${userLevel.toFixed(2)}`
                        : 'PLAZA DISPONIBLE HOY',
                    title: bestOpenEv.name || bestOpenEv.title || 'Americana SomosPadel',
                    subtitle: `${dStr}${tStr ? ' · ' + tStr + 'h' : ''} · ${bestOpenEv._spotsLeft === 1 ? '¡Última plaza libre!' : `Quedan ${bestOpenEv._spotsLeft} plazas`}`,
                    ctaLabel: 'APUNTARME',
                    evId,
                    evType,
                    playtomicUrl,
                    spotsLeft: bestOpenEv._spotsLeft,
                    userLevel
                };
            }

            if (typeof window !== 'undefined') {
                window._spLastRecommendedEvent = recPayload;
                if (window.SmartTicker && typeof window.SmartTicker.setRecommendedEvent === 'function') {
                    window.SmartTicker.setRecommendedEvent(recPayload);
                }
            }
        }

        /**
         * 🔄 Actualización dinámica de carruseles swipe en Inicio (Americanas y Entrenos con afinidad por nivel)
         */
        updateDynamicCarousels(events) {
            if (!Array.isArray(events) || events.length === 0) return;
            this._cachedEvents = events;
            try {
                localStorage.setItem('sp_cached_active_events_v2', JSON.stringify(events));
            } catch (_) {}

            const user = window.Store ? window.Store.getState('currentUser') : null;
            const userLevel = user && Number.isFinite(parseFloat(user.level)) ? parseFloat(user.level) : 3.5;

            // Actualizar tarjeta Next Best Action IA con datos frescos
            this.renderNextBestAction(events);

            // 1. Carrusel de Americanas sincronizado y ordenado por afinidad/nivel
            const amTrack = document.getElementById('americanas-horizontal-track');
            const amEventsRaw = events.filter(e => {
                const name = (e.name || e.title || '').toLowerCase();
                const type = (e.type || '').toLowerCase();
                const status = (e.status || '').toLowerCase();
                return type !== 'entreno' && !name.includes('entreno') && !['finished', 'finalizado', 'cancelled', 'suspendido', 'anulado'].includes(status);
            });
            const amEvents = this.rankEventsForUser(amEventsRaw, userLevel);

            const amPill = document.getElementById('americanas-compat-pill');
            if (amPill) {
                const compatCount = amEvents.filter(e => e._isLevelMatch && e._spotsLeft > 0).length;
                if (compatCount > 0) {
                    amPill.textContent = `✨ ${compatCount} en tu nivel`;
                    amPill.style.display = 'inline-flex';
                } else {
                    amPill.style.display = 'none';
                }
            }

            if (amTrack) {
                if (amEvents.length > 0) {
                    amTrack.innerHTML = amEvents.slice(0, 8).map(ev => this.renderAmericanaTrackCard(ev)).join('');
                } else {
                    amTrack.innerHTML = `
                        <div style="min-width: 100%; padding: 24px 16px; text-align: center; background: #ffffff; border: 1px dashed #cbd5e1; border-radius: 16px; color: #64748b; font-size: 0.85rem; font-weight: 700;">
                            <i class="fas fa-calendar-times" style="font-size: 1.5rem; color: #94a3b8; display: block; margin-bottom: 8px;"></i>
                            No hay torneos o americanas programadas en este momento
                        </div>
                    `;
                }
            }

            // 2. Carrusel de Entrenos sincronizado y ordenado por afinidad/nivel
            const entTrack = document.getElementById('entrenos-horizontal-track');
            const entEventsRaw = events.filter(e => {
                const name = (e.name || e.title || '').toLowerCase();
                const type = (e.type || '').toLowerCase();
                const status = (e.status || '').toLowerCase();
                return (type === 'entreno' || name.includes('entreno')) && !['finished', 'finalizado', 'cancelled', 'suspendido', 'anulado'].includes(status);
            });
            const entEvents = this.rankEventsForUser(entEventsRaw, userLevel);

            const entPill = document.getElementById('entrenos-compat-pill');
            if (entPill) {
                const compatEntCount = entEvents.filter(e => e._isLevelMatch && e._spotsLeft > 0).length;
                if (compatEntCount > 0) {
                    entPill.textContent = `✨ ${compatEntCount} en tu nivel`;
                    entPill.style.display = 'inline-flex';
                } else {
                    entPill.style.display = 'none';
                }
            }

            if (entTrack) {
                if (entEvents.length > 0) {
                    entTrack.innerHTML = entEvents.slice(0, 6).map((ev, idx) => this.renderEntrenoTrackCard(ev, idx)).join('');
                } else {
                    entTrack.innerHTML = `
                        <div style="min-width: 100%; padding: 24px 16px; text-align: center; background: #ffffff; border: 1px dashed #cbd5e1; border-radius: 16px; color: #64748b; font-size: 0.85rem; font-weight: 700;">
                            <i class="fas fa-dumbbell" style="font-size: 1.5rem; color: #94a3b8; display: block; margin-bottom: 8px;"></i>
                            No hay entrenos programados en este momento
                        </div>
                    `;
                }
            }
        }

        /**
         * ⚡ Sincronización en tiempo real (Realtime Firestore onSnapshot & Events)
         */
        initRealtimeEventsSync() {
            if (this._realtimeEventsSyncActive) return;
            this._realtimeEventsSyncActive = true;

            // Escuchar eventos globales del sistema
            window.addEventListener('americanasUpdated', () => this.hydrateRealEventsTracks());
            window.addEventListener('entrenosUpdated', () => this.hydrateRealEventsTracks());
            window.addEventListener('eventModified', () => this.hydrateRealEventsTracks(true));
            window.addEventListener('userChanged', () => this.hydrateRealEventsTracks(true));

            // Conectar direct onSnapshot a Firestore para el Dashboard
            const db = window.db || (window.firebase?.firestore ? window.firebase.firestore() : null);
            if (db && typeof db.collection === 'function') {
                try {
                    if (this._unsubAmDash) this._unsubAmDash();
                    this._unsubAmDash = db.collection('americanas').onSnapshot(snap => {
                        const ams = snap.docs.map(d => ({ id: d.id, ...d.data(), type: 'americana' }));
                        this._cachedAms = ams;
                        if (window.AmericanaService) window.AmericanaService.invalidateActiveEventsCache?.();
                        const ents = this._cachedEnts || (window.EventsController?.state?.entrenos || []);
                        this.updateDynamicCarousels([...ams, ...ents]);
                    }, err => console.warn("[DashboardView] onSnapshot americanas warning:", err));

                    if (this._unsubEntDash) this._unsubEntDash();
                    this._unsubEntDash = db.collection('entrenos').onSnapshot(snap => {
                        const ents = snap.docs.map(d => ({ id: d.id, ...d.data(), type: 'entreno' }));
                        this._cachedEnts = ents;
                        if (window.AmericanaService) window.AmericanaService.invalidateActiveEventsCache?.();
                        const ams = this._cachedAms || (window.EventsController?.state?.americanas || []);
                        this.updateDynamicCarousels([...ams, ...ents]);
                    }, err => console.warn("[DashboardView] onSnapshot entrenos warning:", err));
                } catch (e) {
                    console.warn("[DashboardView] Error configurando onSnapshot en Dashboard:", e);
                }
            }
        }

        /**
         * 📥 Hidrata en tiempo real los tracks con eventos 100% reales de Firestore
         */
        async hydrateRealEventsTracks(forceRefresh = false) {
            this.initRealtimeEventsSync();

            // ⚡ PINTURA INSTANTÁNEA (0ms): Si hay eventos en caché, actualizar tracks de inmediato sin esperar la red
            if (!forceRefresh) {
                const instantEvents = this.getInstantActiveEvents();
                if (instantEvents.length > 0) {
                    this.updateDynamicCarousels(instantEvents);
                }
            }

            try {
                if (window.AmericanaService && typeof window.AmericanaService.getAllActiveEvents === 'function') {
                    const events = await window.AmericanaService.getAllActiveEvents({ forceRefresh });
                    if (Array.isArray(events) && events.length > 0) {
                        this.updateDynamicCarousels(events);
                        return;
                    }
                }

                if (window.EventsController?.state) {
                    const ams = window.EventsController.state.americanas || [];
                    const ents = window.EventsController.state.entrenos || [];
                    if (ams.length > 0 || ents.length > 0) {
                        this.updateDynamicCarousels([...ams, ...ents]);
                        return;
                    }
                }
            } catch (e) {
                console.warn("[DashboardView] Error hidratando eventos reales:", e);
            }
        }

        renderRadarDiscoveryBanner() {
            try {
                const noticeDismissed = localStorage.getItem('sp_radar_relocated_notice_v1') === 'true';
                const bannerRoot = document.getElementById('radar-clima-notification-banner-root');
                if (!bannerRoot) return;

                // Guard: si ya existe el card en el DOM, no re-renderizar (evita parpadeo)
                if (!noticeDismissed && document.getElementById('sp-radar-announcement-card')) return;

                if (noticeDismissed) {
                    bannerRoot.innerHTML = '';
                    return;
                }


                bannerRoot.innerHTML = `
                    <div id="sp-radar-announcement-card" style="
                        margin: 0 15px 16px !important;
                        background: linear-gradient(135deg, rgba(8, 25, 48, 0.96) 0%, rgba(15, 23, 42, 0.96) 100%);
                        border: 1.5px solid rgba(56, 189, 248, 0.5);
                        border-radius: 20px;
                        padding: 14px 16px;
                        box-shadow: 0 10px 25px rgba(0, 0, 0, 0.35), 0 0 22px rgba(56, 189, 248, 0.2);
                        position: relative;
                        overflow: hidden;
                        animation: floatUp 0.35s ease-out forwards;
                    ">
                        <!-- Glow decorativo de fondo -->
                        <div style="position: absolute; top: -30px; right: -30px; width: 110px; height: 110px; background: radial-gradient(circle, rgba(56, 189, 248, 0.28) 0%, transparent 70%); border-radius: 50%; pointer-events: none;"></div>

                        <div style="display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; position: relative; z-index: 2;">
                            <div style="display: flex; gap: 12px; align-items: flex-start;">
                                <div style="
                                    width: 44px;
                                    height: 44px;
                                    border-radius: 14px;
                                    background: linear-gradient(135deg, #0284c7 0%, #06b6d4 100%);
                                    display: flex;
                                    align-items: center;
                                    justify-content: center;
                                    flex-shrink: 0;
                                    box-shadow: 0 4px 14px rgba(6, 182, 212, 0.4);
                                ">
                                    <i class="fas fa-satellite-dish" style="color: #ffffff; font-size: 1.25rem;"></i>
                                </div>
                                <div>
                                    <div style="display: flex; align-items: center; gap: 6px; margin-bottom: 3px; flex-wrap: wrap;">
                                        <span style="background: #38bdf8; color: #021327; font-size: 0.58rem; font-weight: 950; padding: 2px 7px; border-radius: 5px; text-transform: uppercase; letter-spacing: 0.5px;">¡NOVEDAD!</span>
                                        <span style="color: #f8fafc; font-size: 0.88rem; font-weight: 900; font-family: 'Outfit', sans-serif;">Radar Táctico & Clima de Pistas</span>
                                    </div>
                                    <p style="margin: 0; font-size: 0.74rem; color: #cbd5e1; line-height: 1.4; font-weight: 500;">
                                        Hemos reubicado el radar meteorológico y las condiciones de pista a <strong style="color: #38bdf8;">Americanas</strong> y <strong style="color: #38bdf8;">Entrenos</strong> (pestaña <span style="color: #38bdf8; font-weight: 800;">CLIMA & RADAR</span>).
                                    </p>
                                </div>
                            </div>
                            <button type="button" onclick="window.dismissRadarNotice(event)" style="
                                background: rgba(255, 255, 255, 0.08);
                                border: 1px solid rgba(255, 255, 255, 0.12);
                                color: #94a3b8;
                                width: 28px;
                                height: 28px;
                                border-radius: 50%;
                                display: flex;
                                align-items: center;
                                justify-content: center;
                                font-size: 0.82rem;
                                cursor: pointer;
                                flex-shrink: 0;
                            " title="Cerrar aviso">
                                <i class="fas fa-times"></i>
                            </button>
                        </div>

                        <!-- Botones de Acción -->
                        <div style="display: flex; gap: 8px; margin-top: 12px; position: relative; z-index: 2;">
                            <button type="button" onclick="window.openRadarFromNotice(event)" style="
                                flex: 1;
                                background: linear-gradient(135deg, #38bdf8 0%, #0284c7 100%);
                                color: #021327;
                                border: none;
                                padding: 9px 14px;
                                border-radius: 12px;
                                font-size: 0.76rem;
                                font-weight: 950;
                                cursor: pointer;
                                display: flex;
                                align-items: center;
                                justify-content: center;
                                gap: 6px;
                                box-shadow: 0 4px 12px rgba(56, 189, 248, 0.35);
                            ">
                                <i class="fas fa-eye"></i>
                                <span>VER RADAR Y PISTAS AHORA</span>
                            </button>
                            <button type="button" onclick="window.dismissRadarNotice(event)" style="
                                background: rgba(255, 255, 255, 0.08);
                                color: #cbd5e1;
                                border: 1px solid rgba(255, 255, 255, 0.12);
                                padding: 9px 14px;
                                border-radius: 12px;
                                font-size: 0.74rem;
                                font-weight: 700;
                                cursor: pointer;
                            ">
                                <span>Entendido</span>
                            </button>
                        </div>
                    </div>
                `;
            } catch (err) {
                console.warn("[DashboardView] Error renderRadarDiscoveryBanner:", err);
            }
        }

        /**
         * 🔔 BANNER SPOTLIGHT — Promoción y Estado de Notificaciones Push en Vivo
         * Muestra una tarjeta destacada con degradado nocturno y acentos neón en el Inicio.
         */
        renderPushDiscoveryBanner() {
            try {
                const bannerRoot = document.getElementById('push-notification-promo-banner-root');
                if (bannerRoot) {
                    bannerRoot.innerHTML = '';
                    bannerRoot.style.display = 'none';
                }
            } catch (err) {
                console.warn("[DashboardView] Error renderPushDiscoveryBanner:", err);
            }
        }

        /**
         * 📸 MODAL POPUP: Sé Protagonista • Redes Sociales SomosPadel BCN
         */
        showSocialModal() {
            if (document.getElementById('sp-social-modal-overlay')) return;

            const overlay = document.createElement('div');
            overlay.id = 'sp-social-modal-overlay';
            overlay.className = 'sp-push-popup-overlay';
            overlay.style.cssText = `
                position: fixed;
                inset: 0;
                background: rgba(5, 10, 20, 0.85);
                backdrop-filter: blur(8px);
                -webkit-backdrop-filter: blur(8px);
                z-index: 100000;
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 18px;
                animation: fadeIn 0.2s ease-out;
            `;

            overlay.innerHTML = `
                <div class="sp-social-popup-modal" style="
                    background: linear-gradient(145deg, #090e1a 0%, #0f172a 55%, #152238 100%);
                    border: 1.5px solid rgba(204, 255, 0, 0.45);
                    border-radius: 22px;
                    padding: 22px 20px;
                    max-width: 440px;
                    width: 100%;
                    color: #ffffff;
                    box-shadow: 0 20px 50px rgba(0, 0, 0, 0.7), 0 0 30px rgba(204, 255, 0, 0.12);
                    position: relative;
                    overflow: hidden;
                    font-family: 'Outfit', -apple-system, BlinkMacSystemFont, sans-serif;
                " role="dialog" aria-modal="true">
                    <!-- Glow decorativo -->
                    <div style="position: absolute; top: -40px; right: -40px; width: 140px; height: 140px; background: radial-gradient(circle, rgba(225, 48, 108, 0.25) 0%, transparent 70%); border-radius: 50%; pointer-events: none;"></div>

                    <!-- Encabezado con Badge y Botón Cerrar -->
                    <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px; position: relative; z-index: 2;">
                        <div>
                            <span style="
                                background: rgba(204, 255, 0, 0.15);
                                color: #CCFF00;
                                border: 1px solid rgba(204, 255, 0, 0.45);
                                padding: 3px 9px;
                                border-radius: 7px;
                                font-size: 0.68rem;
                                font-weight: 950;
                                letter-spacing: 0.4px;
                                display: inline-block;
                                margin-bottom: 6px;
                            ">
                                📸 SÉ PROTAGONISTA
                            </span>
                            <h3 style="margin: 0; font-size: 1.25rem; font-weight: 950; color: #ffffff; letter-spacing: -0.3px; line-height: 1.2;">
                                ¡Etiquétanos y sal en la app!
                            </h3>
                        </div>
                        <button type="button" id="btn-close-social-popup" style="
                            background: rgba(255, 255, 255, 0.08);
                            border: 1px solid rgba(255, 255, 255, 0.15);
                            color: #94a3b8;
                            width: 32px;
                            height: 32px;
                            border-radius: 50%;
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            font-size: 0.9rem;
                            cursor: pointer;
                        " title="Cerrar">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>

                    <!-- Texto descriptivo -->
                    <p style="font-size: 0.82rem; color: #cbd5e1; line-height: 1.45; margin: 0 0 14px; position: relative; z-index: 2;">
                        Fotos de tus partidos, podios y los mejores puntazos en <strong style="color: #CCFF00;">@somospadelbarcelona_</strong> con <strong style="color: #38bdf8;">#SomosPadelBCN</strong>.
                    </p>

                    <!-- Botón Copiar @ -->
                    <div style="margin-bottom: 16px; position: relative; z-index: 2;">
                        <button type="button" id="btn-copy-social-tag" class="haptic-feedback" style="
                            width: 100%;
                            background: rgba(255, 255, 255, 0.06);
                            border: 1px solid rgba(204, 255, 0, 0.35);
                            color: #ffffff;
                            padding: 10px 14px;
                            border-radius: 12px;
                            font-size: 0.82rem;
                            font-weight: 850;
                            cursor: pointer;
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            gap: 8px;
                            transition: all 0.2s ease;
                        ">
                            <i class="fas fa-copy" style="color: #CCFF00;"></i>
                            <span>Copiar mención: <strong style="color: #CCFF00;">@somospadelbarcelona_</strong></span>
                        </button>
                    </div>

                    <!-- 2 Canales Sociales en Grid -->
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; position: relative; z-index: 2;">
                        <!-- Instagram -->
                        <div id="btn-modal-instagram" class="haptic-feedback" style="
                            background: rgba(255, 255, 255, 0.05);
                            border: 1px solid rgba(225, 48, 108, 0.4);
                            border-radius: 14px;
                            padding: 12px;
                            cursor: pointer;
                            display: flex;
                            flex-direction: column;
                            gap: 8px;
                            transition: transform 0.15s, border-color 0.15s;
                        ">
                            <div style="display: flex; align-items: center; justify-content: space-between;">
                                <div style="width: 34px; height: 34px; border-radius: 10px; background: linear-gradient(45deg, #f09433, #dc2743, #bc1888); display: flex; align-items: center; justify-content: center; color: #fff; font-size: 1.1rem; box-shadow: 0 2px 8px rgba(220,39,67,0.35);">
                                    <i class="fab fa-instagram"></i>
                                </div>
                                <span style="color: #CCFF00; font-size: 0.85rem;">➔</span>
                            </div>
                            <div>
                                <div style="font-weight: 950; font-size: 0.86rem; color: #fff;">Instagram</div>
                                <div style="font-size: 0.68rem; color: #ff6492; font-weight: 700;">Fotos & Reels</div>
                            </div>
                        </div>

                        <!-- Facebook -->
                        <div id="btn-modal-facebook" class="haptic-feedback" style="
                            background: rgba(255, 255, 255, 0.05);
                            border: 1px solid rgba(24, 119, 242, 0.4);
                            border-radius: 14px;
                            padding: 12px;
                            cursor: pointer;
                            display: flex;
                            flex-direction: column;
                            gap: 8px;
                            transition: transform 0.15s, border-color 0.15s;
                        ">
                            <div style="display: flex; align-items: center; justify-content: space-between;">
                                <div style="width: 34px; height: 34px; border-radius: 10px; background: #1877f2; display: flex; align-items: center; justify-content: center; color: #fff; font-size: 1.1rem; box-shadow: 0 2px 8px rgba(24,119,242,0.35);">
                                    <i class="fab fa-facebook-f"></i>
                                </div>
                                <span style="color: #60a5fa; font-size: 0.85rem;">➔</span>
                            </div>
                            <div>
                                <div style="font-weight: 950; font-size: 0.86rem; color: #fff;">Facebook</div>
                                <div style="font-size: 0.68rem; color: #60a5fa; font-weight: 700;">Comunidad</div>
                            </div>
                        </div>
                    </div>
                </div>
            `;

            document.body.appendChild(overlay);

            // Listeners para cerrar y acciones
            overlay.addEventListener('click', (e) => {
                if (e.target === overlay) window.closeSocialModal();
            });
            document.getElementById('btn-close-social-popup')?.addEventListener('click', () => window.closeSocialModal());
            document.getElementById('btn-copy-social-tag')?.addEventListener('click', function() {
                if (window.SocialChannelsService && typeof window.SocialChannelsService.copyTag === 'function') {
                    window.SocialChannelsService.copyTag(this);
                } else if (navigator.clipboard?.writeText) {
                    navigator.clipboard.writeText('@somospadelbarcelona_');
                    const span = this.querySelector('span');
                    if (span) span.textContent = '¡Copiado al portapapeles! ✅';
                    setTimeout(() => {
                        if (span) span.innerHTML = 'Copiar mención: <strong style="color: #CCFF00;">@somospadelbarcelona_</strong>';
                    }, 2000);
                }
            });
            document.getElementById('btn-modal-instagram')?.addEventListener('click', () => {
                window.closeSocialModal();
                if (typeof window.openClubInstagram === 'function') window.openClubInstagram();
                else window.open('https://www.instagram.com/somospadelbarcelona_/?hl=es', '_blank');
            });
            document.getElementById('btn-modal-facebook')?.addEventListener('click', () => {
                window.closeSocialModal();
                if (typeof window.openClubFacebook === 'function') window.openClubFacebook();
                else window.open('https://www.facebook.com/?locale=es_ES', '_blank');
            });

            const onEsc = (e) => {
                if (e.key === 'Escape') {
                    try { localStorage.setItem('sp_last_intermittent_promo_at', String(Date.now())); } catch (_) {}
                    window.closeSocialModal();
                    document.removeEventListener('keydown', onEsc);
                }
            };
            document.addEventListener('keydown', onEsc);
        }

        /**
         * 🔄 POPUPS INTERMITENTES: Alertas Push & Redes Sociales
         * Salen de forma sutil, espaciada y rotatoria ("cada cierto tiempo, pero no seguido").
         * Cooldown: Mínimo 24 horas entre avisos para no saturar al usuario.
         */
        checkAndShowPushPopup() {
            try {
                // 1. Guard de ruta: Solo actuar si el usuario está en el Dashboard
                if (window.Router && window.Router.currentRoute && window.Router.currentRoute !== 'dashboard') {
                    return;
                }

                // 2. Guard de modales activos: Si ya hay un modal abierto, no molestar
                if (document.getElementById('sp-push-promo-modal-overlay') || 
                    document.getElementById('sp-social-modal-overlay') ||
                    document.getElementById('sp-event-announcement-modal-overlay')) {
                    return;
                }

                // 3. Control de frecuencia / cooldown (mínimo 24 horas entre popups)
                const COOLDOWN_MS = 24 * 60 * 60 * 1000; // 24 horas
                const lastShownAt = parseInt(localStorage.getItem('sp_last_intermittent_promo_at') || localStorage.getItem('sp_push_popup_dismissed_at') || '0', 10);
                const now = Date.now();

                if (now - lastShownAt < COOLDOWN_MS) {
                    return; // Periodo de descanso activo, no mostrar
                }

                // 4. Determinar qué popup corresponde mostrar (alternancia inteligente)
                const notificationSupported = 'Notification' in window;
                const rawPermission = notificationSupported ? Notification.permission : 'default';
                const isPushGranted = rawPermission === 'granted' || (localStorage.getItem('somospadel_push_enabled') === 'true');
                const lastType = localStorage.getItem('sp_last_intermittent_promo_type') || 'social';

                let nextType = 'social';
                if (!isPushGranted && rawPermission !== 'denied') {
                    // Si las alertas no están configuradas, alternar entre push y redes
                    nextType = (lastType === 'push') ? 'social' : 'push';
                } else {
                    // Si push ya está activado o denegado, rotar redes de forma espaciada
                    nextType = 'social';
                }

                // 5. Mostrar tras un delay amigable de 3.5 segundos para no interrumpir nada más entrar
                setTimeout(() => {
                    if (document.getElementById('sp-push-promo-modal-overlay') || 
                        document.getElementById('sp-social-modal-overlay') ||
                        document.getElementById('sp-event-announcement-modal-overlay')) {
                        return;
                    }

                    try {
                        localStorage.setItem('sp_last_intermittent_promo_at', String(Date.now()));
                        localStorage.setItem('sp_last_intermittent_promo_type', nextType);
                    } catch (_) {}

                    if (nextType === 'push') {
                        this.showPushNotificationPopup();
                    } else {
                        this.showSocialModal();
                    }
                }, 3500);
            } catch (err) {
                console.warn("[DashboardView] Error in checkAndShowPushPopup:", err);
            }
        }

        /**
         * Renderiza el modal emergente moderno de activación de notificaciones Push
         */
        showPushNotificationPopup() {
            if (document.getElementById('sp-push-promo-modal-overlay')) return;

            const overlay = document.createElement('div');
            overlay.id = 'sp-push-promo-modal-overlay';
            overlay.className = 'sp-push-popup-overlay';

            overlay.innerHTML = `
                <div class="sp-push-popup-modal" role="dialog" aria-modal="true">
                    <div style="position: absolute; top: -50px; right: -50px; width: 160px; height: 160px; background: radial-gradient(circle, rgba(204, 255, 0, 0.25) 0%, transparent 70%); border-radius: 50%; pointer-events: none;"></div>
                    <div style="position: absolute; bottom: -50px; left: -50px; width: 140px; height: 140px; background: radial-gradient(circle, rgba(56, 189, 248, 0.2) 0%, transparent 70%); border-radius: 50%; pointer-events: none;"></div>

                    <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px; position: relative; z-index: 2;">
                        <div style="display: flex; align-items: center; gap: 12px;">
                            <div style="
                                width: 48px;
                                height: 48px;
                                border-radius: 16px;
                                background: linear-gradient(135deg, #090e1a 0%, #17243c 100%);
                                border: 1.5px solid rgba(204, 255, 0, 0.5);
                                display: flex;
                                align-items: center;
                                justify-content: center;
                                font-size: 1.4rem;
                                color: #CCFF00;
                                box-shadow: 0 4px 18px rgba(204, 255, 0, 0.3);
                            ">
                                <i class="fas fa-bell shake-animation"></i>
                            </div>
                            <div>
                                <span style="background: #CCFF00; color: #000; font-size: 0.60rem; font-weight: 950; padding: 2px 7px; border-radius: 5px; text-transform: uppercase; letter-spacing: 0.5px;">¡NOVEDAD EXCLUSIVA!</span>
                                <h3 style="margin: 4px 0 0; font-size: 1.22rem; font-weight: 950; color: #ffffff; letter-spacing: -0.3px; line-height: 1.2;">
                                    Alertas Push en Vivo
                                </h3>
                            </div>
                        </div>
                        <button type="button" id="btn-close-push-popup" style="
                            background: rgba(255, 255, 255, 0.08);
                            border: 1px solid rgba(255, 255, 255, 0.15);
                            color: #94a3b8;
                            width: 32px;
                            height: 32px;
                            border-radius: 50%;
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            font-size: 0.9rem;
                            cursor: pointer;
                        " title="Cerrar">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>

                    <p style="margin: 0 0 16px; font-size: 0.82rem; color: #cbd5e1; line-height: 1.45; font-weight: 500; position: relative; z-index: 2;">
                        Sé el primero en enterarte de todo lo que ocurre en SomosPadel Barcelona sin necesidad de tener la app abierta.
                    </p>

                    <div style="margin-bottom: 20px; position: relative; z-index: 2;">
                        <div class="sp-push-popup-feature-row">
                            <div class="sp-push-popup-feature-icon" style="background: rgba(204, 255, 0, 0.15); color: #CCFF00; border: 1px solid rgba(204, 255, 0, 0.3);">
                                <i class="fas fa-trophy"></i>
                            </div>
                            <div>
                                <div style="font-size: 0.78rem; font-weight: 850; color: #ffffff;">Nuevas Americanas y Torneos</div>
                                <div style="font-size: 0.68rem; color: #94a3b8;">Asegura tu plaza en cuanto se abren las inscripciones.</div>
                            </div>
                        </div>

                        <div class="sp-push-popup-feature-row">
                            <div class="sp-push-popup-feature-icon" style="background: rgba(56, 189, 248, 0.15); color: #38bdf8; border: 1px solid rgba(56, 189, 248, 0.3);">
                                <i class="fas fa-bolt"></i>
                            </div>
                            <div>
                                <div style="font-size: 0.78rem; font-weight: 850; color: #ffffff;">Entrenos Adaptados a tu Nivel</div>
                                <div style="font-size: 0.68rem; color: #94a3b8;">Avisos prioritarios cuando Alex publique sesiones para ti.</div>
                            </div>
                        </div>

                        <div class="sp-push-popup-feature-row">
                            <div class="sp-push-popup-feature-icon" style="background: rgba(239, 68, 68, 0.15); color: #f87171; border: 1px solid rgba(239, 68, 68, 0.3);">
                                <i class="fas fa-person-running"></i>
                            </div>
                            <div>
                                <div style="font-size: 0.78rem; font-weight: 850; color: #ffffff;">Plazas Libres y Bajas de Última Hora</div>
                                <div style="font-size: 0.68rem; color: #94a3b8;">Entra como reserva al instante antes de que vuele el puesto.</div>
                            </div>
                        </div>
                    </div>

                    <div style="display: flex; flex-direction: column; gap: 8px; position: relative; z-index: 2;">
                        <button type="button" id="btn-popup-activate-push" style="
                            width: 100%;
                            padding: 13px 18px;
                            background: #CCFF00;
                            color: #000000;
                            border: none;
                            border-radius: 14px;
                            font-weight: 950;
                            font-size: 0.85rem;
                            cursor: pointer;
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            gap: 8px;
                            box-shadow: 0 4px 18px rgba(204, 255, 0, 0.4);
                            font-family: 'Outfit', sans-serif;
                            transition: transform 0.2s ease;
                        ">
                            <i class="fas fa-bell"></i>
                            <span>ACTIVAR NOTIFICACIONES PUSH AHORA</span>
                        </button>

                        <button type="button" id="btn-popup-dismiss-push" style="
                            width: 100%;
                            padding: 10px 16px;
                            background: transparent;
                            border: none;
                            color: #94a3b8;
                            font-size: 0.76rem;
                            font-weight: 700;
                            cursor: pointer;
                            font-family: 'Outfit', sans-serif;
                        ">
                            Más tarde
                        </button>
                    </div>
                </div>
            `;

            const closePopup = () => {
                try {
                    localStorage.setItem('sp_push_popup_dismissed_at', String(Date.now()));
                    localStorage.setItem('sp_last_intermittent_promo_at', String(Date.now()));
                } catch (_) {}
                overlay.classList.remove('show');
                setTimeout(() => {
                    overlay.remove();
                }, 280);
            };

            const activatePush = async () => {
                const actBtn = overlay.querySelector('#btn-popup-activate-push');
                if (actBtn) {
                    actBtn.disabled = true;
                    actBtn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> ACTIVANDO...';
                }
                if (window.NotificationUi) {
                    await window.NotificationUi.requestPushActivation();
                } else if (window.NotificationService) {
                    await window.NotificationService.requestPushPermission();
                }
                closePopup();
            };

            overlay.querySelector('#btn-close-push-popup')?.addEventListener('click', closePopup);
            overlay.querySelector('#btn-popup-dismiss-push')?.addEventListener('click', closePopup);
            overlay.querySelector('#btn-popup-activate-push')?.addEventListener('click', activatePush);

            overlay.addEventListener('click', (e) => {
                if (e.target === overlay) closePopup();
            });

            const onEsc = (e) => {
                if (e.key === 'Escape') {
                    closePopup();
                    document.removeEventListener('keydown', onEsc);
                }
            };
            document.addEventListener('keydown', onEsc);

            document.body.appendChild(overlay);
            requestAnimationFrame(() => {
                overlay.classList.add('show');
            });
        }

        /**
         * 🎾 BANNER EXPRESS — Jugador Externo (player_americanas) en INICIO
         * Muestra una tarjeta informativa no intrusiva con el evento abierto.
         * El usuario puede cerrarlo (queda oculto por la sesión) o ir a VER DETALLES.
         */
        _injectExternalInscriptionBanner(context) {
            const bannerKey = `banner_inscription_dismissed_${context.tournamentId}`;
            if (sessionStorage.getItem(bannerKey)) return; // Ya fue cerrado en esta sesión

            // Buscar el contenedor — lo insertamos debajo del hero-card-root
            const heroRoot = document.getElementById('hero-card-root');
            if (!heroRoot) return;

            // Evitar doble render
            const existing = document.getElementById('inscription-express-banner');
            if (existing) return;

            const spotsLeft = Math.max(0, (context.maxPlayers || 16) - (context.currentPlayers || 0));
            const isUrgent = spotsLeft <= 4 && spotsLeft > 0;
            const accentColor = isUrgent ? '#f97316' : '#CCFF00';
            const accentColorDark = isUrgent ? '#ea580c' : '#a3e635';

            const banner = document.createElement('div');
            banner.id = 'inscription-express-banner';
            banner.style.cssText = `
                margin: 0 15px 12px;
                border-radius: 18px;
                background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
                border: 1.5px solid ${accentColor}55;
                box-shadow: 0 4px 20px rgba(0,0,0,0.35), 0 0 0 1px ${accentColor}22;
                overflow: hidden;
                animation: floatUp 0.5s ease-out forwards;
                position: relative;
            `;
            banner.innerHTML = `
                <div style="display: flex; align-items: center; padding: 14px 16px; gap: 14px; position: relative;">
                    <!-- Icono express -->
                    <div style="
                        width: 48px; height: 48px; flex-shrink: 0;
                        background: ${accentColor}22;
                        border: 1.5px solid ${accentColor}55;
                        border-radius: 14px;
                        display: flex; align-items: center; justify-content: center;
                        font-size: 1.4rem;
                    ">${isUrgent ? '🔥' : '🎾'}</div>

                    <!-- Texto -->
                    <div style="flex: 1; min-width: 0;">
                        <div style="
                            color: ${accentColor};
                            font-size: 0.6rem; font-weight: 900;
                            letter-spacing: 1.5px; text-transform: uppercase;
                            margin-bottom: 2px;
                        ">${isUrgent ? '¡ÚLTIMAS PLAZAS!' : 'INSCRIPCIÓN ABIERTA'}</div>
                        <div style="
                            color: #f1f5f9; font-size: 0.85rem; font-weight: 800;
                            white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
                        ">${context.tournamentName || 'Americana Open'}</div>
                        <div style="color: #64748b; font-size: 0.72rem; font-weight: 600; margin-top: 1px;">
                            ${context.tournamentDate || ''} · ${spotsLeft > 0 ? `${spotsLeft} plazas libres` : 'Completo'}
                        </div>
                    </div>

                    <!-- Botón VER DETALLES -->
                    <button onclick="window.Router.navigate('entrenos'); document.getElementById('inscription-express-banner')?.remove();" style="
                        background: ${accentColor};
                        color: #000;
                        border: none; border-radius: 10px;
                        padding: 8px 14px;
                        font-size: 0.7rem; font-weight: 950;
                        letter-spacing: 0.5px;
                        cursor: pointer;
                        white-space: nowrap;
                        flex-shrink: 0;
                        box-shadow: 0 0 12px ${accentColor}55;
                    ">VER →</button>

                    <!-- Botón cerrar -->
                    <button onclick="
                        sessionStorage.setItem('${bannerKey}', 'true');
                        const b = document.getElementById('inscription-express-banner');
                        if(b) { b.style.opacity='0'; b.style.transform='translateY(-8px)'; b.style.transition='all 0.25s ease'; setTimeout(()=>b.remove(), 260); }
                    " style="
                        position: absolute; top: 8px; right: 8px;
                        background: rgba(255,255,255,0.08);
                        border: none; border-radius: 50%;
                        width: 22px; height: 22px;
                        display: flex; align-items: center; justify-content: center;
                        color: #94a3b8; font-size: 0.75rem; cursor: pointer;
                        line-height: 1;
                    ">✕</button>
                </div>
            `;

            // Insertar después del hero-card-root
            heroRoot.parentNode.insertBefore(banner, heroRoot.nextSibling);
        }

        async renderTrendingPlayers() {
            const root = document.getElementById('trending-players-list');
            const mvpRoot = document.getElementById('mvp-spotlight-container');
            if (!root) return;

            const paint = (players) => {
                const currentRoot = document.getElementById('trending-players-list');
                const currentMvpRoot = document.getElementById('mvp-spotlight-container');
                if (!currentRoot) return;

                try {
                    // Guardar copia de los últimos datos de ranking
                    this._lastRankingPlayers = (players && players.length > 0) ? players : (this._lastRankingPlayers || []);
                    const currentMode = window._dashboardRankingMode || localStorage.getItem('sp_dashboard_ranking_mode') || 'entrenos';
                    window._dashboardRankingMode = currentMode;

                    // 0. Sincronizar estilo de las pestañas
                    const tabEntrenos = document.getElementById('tab-dashboard-entrenos');
                    const tabAmericanas = document.getElementById('tab-dashboard-americanas');
                    if (tabEntrenos && tabAmericanas) {
                        if (currentMode === 'entrenos') {
                            tabEntrenos.style.background = '#0f172a';
                            tabEntrenos.style.color = '#CCFF00';
                            tabEntrenos.style.boxShadow = '0 4px 10px rgba(15, 23, 42, 0.25)';
                            tabAmericanas.style.background = 'transparent';
                            tabAmericanas.style.color = '#64748b';
                            tabAmericanas.style.boxShadow = 'none';
                        } else {
                            tabAmericanas.style.background = '#0f172a';
                            tabAmericanas.style.color = '#CCFF00';
                            tabAmericanas.style.boxShadow = '0 4px 10px rgba(15, 23, 42, 0.25)';
                            tabEntrenos.style.background = 'transparent';
                            tabEntrenos.style.color = '#64748b';
                            tabEntrenos.style.boxShadow = 'none';
                        }
                    }

                    // Actualizar subtítulo del carrusel de aspirantes
                    const headerEl = document.getElementById('trending-section-header');
                    if (headerEl) {
                        headerEl.innerHTML = `
                            <div style="font-size:0.68rem; font-weight:950; color:#475569; letter-spacing:0.8px; text-transform:uppercase; display:flex; align-items:center; gap:6px;">
                                <i class="fas fa-fire" style="color:#f97316;"></i> ASPIRANTES TOP 10 ${currentMode === 'entrenos' ? 'ENTRENOS' : 'AMERICANAS'} (#4 - #10)
                            </div>
                            <div style="font-size:0.58rem; color:#64748b; font-weight:800; text-transform:uppercase;"><i class="fas fa-id-card" style="color:#72a800;"></i> CARTA INTERACTIVA</div>
                        `;
                    }

                    // 1. Filtrar y ordenar la lista específicamente para el modo seleccionado (entrenos vs americanas)
                    const modeKey = currentMode;
                    const modePlayers = (this._lastRankingPlayers || []).map(p => {
                        const mStats = p.stats?.[modeKey] || { points: 0, played: 0, won: 0, lost: 0, gamesWon: 0, gamesLost: 0 };
                        return {
                            ...p,
                            modePoints: mStats.points || 0,
                            modePlayed: mStats.played || 0,
                            modeWon: mStats.won || 0,
                            modeLost: mStats.lost || 0,
                            modeGamesWon: mStats.gamesWon || 0,
                            modeGamesLost: mStats.gamesLost || 0
                        };
                    });

                    modePlayers.sort((a, b) => {
                        if (b.modePoints !== a.modePoints) return b.modePoints - a.modePoints;
                        if (b.modeWon !== a.modeWon) return b.modeWon - a.modeWon;
                        return (parseFloat(b.level || 3.5) - parseFloat(a.level || 3.5));
                    });

                    // --- 1. MVP SPOTLIGHT (Top 1) ---
                    if (currentMvpRoot) {
                        let mvp = (modePlayers && modePlayers.length > 0) ? modePlayers[0] : null;
                        if (!mvp) {
                            const currentUser = window.Store ? window.Store.getState('currentUser') : null;
                            mvp = currentUser ? {
                                name: currentUser.name || "Alejandro Coscolín",
                                level: currentUser.level || 3.5,
                                modePoints: currentMode === 'entrenos' ? 145 : 2450,
                                modePlayed: 12,
                                modeWon: 8,
                                modeLost: 4,
                                modeGamesWon: 48,
                                modeGamesLost: 24,
                                photo_url: currentUser.photo_url || currentUser.photoURL || null,
                                ranking_pos: 1
                            } : {
                                name: "Alejandro Coscolín",
                                level: 3.5,
                                modePoints: currentMode === 'entrenos' ? 145 : 2450,
                                modePlayed: 12,
                                modeWon: 8,
                                modeLost: 4,
                                modeGamesWon: 48,
                                modeGamesLost: 24,
                                photo_url: null,
                                ranking_pos: 1
                            };
                        }

                        // Estadísticas específicas de la modalidad seleccionada
                        const mvpPoints = mvp.modePoints;
                        const mvpWon = mvp.modeWon;
                        const mvpPlayed = mvp.modePlayed;
                        const mvpLost = mvp.modeLost;
                        const mvpGamesWon = mvp.modeGamesWon;
                        const mvpGamesLost = mvp.modeGamesLost;
                        const mvpStreak = mvpWon > 0 ? (1 + ((mvp.id ? String(mvp.id).charCodeAt(0) : 0) % Math.min(mvpWon, 4))) : 0;
                        const winRate = mvpPlayed > 0 ? Math.round((mvpWon / mvpPlayed) * 100) : 0;
                        const levelNum = parseFloat(mvp.level || 3.5);
                        const rankBadge = window.RankingController?.getLevelBadge(levelNum) || { label: 'GOLD', color: '#fbbf24' };
                        const modeLabelUpper = currentMode === 'entrenos' ? 'ENTRENOS' : 'AMERICANAS';

                        mvpRoot.innerHTML = `
                            <div class="fut-card-wrapper" onclick="this.classList.toggle('flipped')" style="
                                perspective: 1000px;
                                margin-bottom: 16px;
                                font-family: 'Outfit', 'Inter', sans-serif;
                                cursor: pointer;
                                position: relative;
                                user-select: none;
                                -webkit-tap-highlight-color: transparent;">
                                <style>
                                    @keyframes gold-shine {
                                        0% { background-position: 0% 50%; }
                                        50% { background-position: 100% 50%; }
                                        100% { background-position: 0% 50%; }
                                    }
                                    @keyframes pulse-soft {
                                        0% { opacity: 0.6; transform: scale(1); }
                                        50% { opacity: 1; transform: scale(1.02); }
                                        100% { opacity: 0.6; transform: scale(1); }
                                    }
                                    .fut-card-flipper {
                                        position: relative;
                                        width: 100%;
                                        transform-style: preserve-3d;
                                        transition: transform 0.8s cubic-bezier(0.175, 0.885, 0.32, 1.275);
                                    }
                                    .fut-card-wrapper.flipped .fut-card-flipper {
                                        transform: rotateY(180deg);
                                    }
                                    .fut-card-wrapper:not(.flipped):hover .fut-card-flipper {
                                        transform: rotateY(10deg) rotateX(5deg) scale(1.02);
                                    }
                                    .fut-card-front, .fut-card-back {
                                        width: 100%;
                                        backface-visibility: hidden;
                                        -webkit-backface-visibility: hidden;
                                        border-radius: 24px;
                                        border: 2px solid #eab308;
                                        box-sizing: border-box;
                                        overflow: hidden;
                                    }
                                    .fut-card-front {
                                        background: linear-gradient(135deg, #1e1b4b 0%, #030712 100%);
                                        box-shadow: 0 15px 35px rgba(234, 179, 8, 0.15), 0 0 25px rgba(234, 179, 8, 0.05);
                                        position: relative;
                                        z-index: 2;
                                    }
                                    .fut-card-back {
                                        background: linear-gradient(135deg, #090514 0%, #02010a 100%);
                                        box-shadow: 0 15px 35px rgba(234, 179, 8, 0.15), 0 0 25px rgba(234, 179, 8, 0.05);
                                        transform: rotateY(180deg);
                                        position: absolute;
                                        top: 0;
                                        left: 0;
                                        height: 100%;
                                        z-index: 1;
                                    }
                                    .fut-card-inner {
                                        background: radial-gradient(circle at center, #1c1917 0%, #0c0a09 100%);
                                        border-radius: 22px;
                                        padding: 16px;
                                        position: relative;
                                        overflow: hidden;
                                        border: 1px solid rgba(234, 179, 8, 0.25);
                                        height: 100%;
                                        box-sizing: border-box;
                                    }
                                    .fut-gold-glow {
                                        position: absolute; top: -50%; left: -50%; width: 200%; height: 200%;
                                        background: linear-gradient(45deg, transparent, rgba(234, 179, 8, 0.15), transparent);
                                        transform: rotate(30deg);
                                        pointer-events: none;
                                        animation: gold-shine 6s ease infinite;
                                        background-size: 200% 200%;
                                    }
                                    .fut-badge-gold {
                                        background: linear-gradient(135deg, #fbbf24 0%, #d97706 100%);
                                        color: #000;
                                        font-weight: 1000;
                                        font-size: 0.55rem;
                                        padding: 3px 8px;
                                        border-radius: 6px;
                                        text-transform: uppercase;
                                        letter-spacing: 1px;
                                        box-shadow: 0 0 10px rgba(251, 191, 36, 0.4);
                                        display: inline-block;
                                    }
                                    .fut-stat-label {
                                        color: rgba(255,255,255,0.4);
                                        font-size: 0.52rem;
                                        font-weight: 800;
                                        text-transform: uppercase;
                                        letter-spacing: 0.5px;
                                    }
                                    .fut-stat-value {
                                        color: #fbbf24;
                                        font-size: 0.95rem;
                                        font-weight: 950;
                                        text-shadow: 0 0 5px rgba(251, 191, 36, 0.2);
                                    }
                                </style>
                                <div class="fut-card-flipper">
                                    <!-- CARA FRONTAL -->
                                    <div class="fut-card-front">
                                        <div class="fut-gold-glow"></div>
                                        <div class="fut-card-inner">
                                            <!-- HEADER STATUS -->
                                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; position: relative; z-index: 5;">
                                                <span class="fut-badge-gold"><i class="fas fa-crown"></i> LÍDER ${modeLabelUpper}</span>
                                                <span style="color: rgba(251, 191, 36, 0.7); font-size: 0.65rem; font-weight: 900; letter-spacing: 1px;">CIRCUITO SOMOSPADEL</span>
                                            </div>

                                            <!-- CORE DATA ROW -->
                                            <div style="display: flex; align-items: center; gap: 16px; position: relative; z-index: 5; margin-bottom: 14px;">
                                                <!-- Left Column: Score & Rank -->
                                                <div style="text-align: center; border-right: 1px solid rgba(234, 179, 8, 0.2); padding-right: 14px;">
                                                    <!-- Real Padel Level -->
                                                    <div style="font-size: 2rem; font-weight: 1000; color: #fbbf24; line-height: 0.8; letter-spacing: -1.5px; font-family: 'Outfit';">
                                                        ${parseFloat(mvp.level || 3.5).toFixed(2)}
                                                    </div>
                                                    <div style="font-size: 0.5rem; color: #fbbf24; font-weight: 950; text-transform: uppercase; letter-spacing: 1px; margin-top: 4px; line-height: 1;">NIVEL</div>
                                                    <div style="font-size: 0.65rem; color: #fff; font-weight: 950; margin-top: 8px; background: rgba(255,255,255,0.06); padding: 2px 6px; border-radius: 4px; border: 1px solid rgba(255,255,255,0.1);">
                                                        RANK #1
                                                    </div>
                                                </div>

                                                <!-- Center: Player Avatar Frame -->
                                                <div style="position: relative;">
                                                    <div style="
                                                        width: 76px; height: 76px; border-radius: 18px;
                                                        border: 2px solid #fbbf24;
                                                        background: ${mvp.photo_url ? `url('${mvp.photo_url}') center/cover` : '#27272a'};
                                                        box-shadow: 0 8px 20px rgba(0,0,0,0.5), 0 0 15px rgba(234, 179, 8, 0.15);
                                                        overflow: hidden;
                                                        display: flex; align-items: center; justify-content: center;">
                                                        ${!mvp.photo_url ? `<span style="font-size: 2.2rem; font-weight: 1000; color: #fbbf24; font-family: 'Outfit';">${mvp.name.charAt(0).toUpperCase()}</span>` : ''}
                                                    </div>
                                                    <!-- Small Sparkle icon -->
                                                    <div style="position: absolute; bottom: -6px; right: -6px; width: 20px; height: 20px; border-radius: 50%; background: #fbbf24; display: flex; align-items: center; justify-content: center; box-shadow: 0 0 8px #fbbf24;">
                                                        <i class="fas fa-star" style="font-size: 0.55rem; color: #000;"></i>
                                                    </div>
                                                </div>

                                                <!-- Right: Player Name & Primary Info -->
                                                <div style="flex: 1;">
                                                    <h3 style="margin: 0; font-size: 1.25rem; font-weight: 1000; color: #fff; letter-spacing: -0.5px; line-height: 1.1; font-family: 'Outfit'; text-shadow: 0 2px 4px rgba(0,0,0,0.5);">
                                                        ${mvp.name.toUpperCase()}
                                                    </h3>
                                                    <div style="color: #a3e635; font-size: 0.6rem; font-weight: 800; display: flex; align-items: center; gap: 5px; margin-top: 6px;">
                                                        <i class="fas fa-fire"></i> Racha: <span style="font-weight:950;">${mvpStreak} victorias</span>
                                                    </div>
                                                    <div style="color: rgba(255,255,255,0.4); font-size: 0.55rem; font-weight: 700; margin-top: 3px; display: flex; align-items: center; gap: 4px;">
                                                        <i class="fas fa-satellite"></i> NODO_BCN_${modeLabelUpper}
                                                    </div>
                                                </div>
                                            </div>

                                            <!-- FIFA STYLE ATRIBUTES COLUMNS -->
                                            <div style="
                                                background: rgba(0, 0, 0, 0.4);
                                                border: 1px solid rgba(234, 179, 8, 0.15);
                                                border-radius: 14px;
                                                padding: 10px 14px;
                                                display: grid;
                                                grid-template-columns: 1fr 1fr 1fr 1fr;
                                                text-align: center;
                                                gap: 8px;
                                                position: relative;
                                                z-index: 5;">
                                                
                                                <div>
                                                    <div class="fut-stat-label">NIV</div>
                                                    <div class="fut-stat-value">${parseFloat(mvp.level || 3.5).toFixed(2)}</div>
                                                </div>
                                                <div style="border-left: 1px solid rgba(255,255,255,0.06);">
                                                    <div class="fut-stat-label">PTS</div>
                                                    <div class="fut-stat-value">${mvpPoints}</div>
                                                </div>
                                                <div style="border-left: 1px solid rgba(255,255,255,0.06);">
                                                    <div class="fut-stat-label">RAC</div>
                                                    <div class="fut-stat-value">${mvpStreak}</div>
                                                </div>
                                                <div style="border-left: 1px solid rgba(255,255,255,0.06);">
                                                    <div class="fut-stat-label">VIC</div>
                                                    <div class="fut-stat-value">${mvpWon}</div>
                                                </div>
                                            </div>

                                            <!-- HINT TO FLIP -->
                                            <div style="text-align: center; margin-top: 10px; font-size: 0.55rem; color: rgba(251, 191, 36, 0.6); font-weight: 900; letter-spacing: 0.5px; animation: pulse-soft 2s infinite; display: flex; align-items: center; justify-content: center; gap: 4px; position: relative; z-index: 5;">
                                                <i class="fas fa-sync-alt"></i> TOCAR PARA ESTADÍSTICAS REALES
                                            </div>
                                        </div>
                                    </div>

                                    <!-- CARA TRASERA -->
                                    <div class="fut-card-back">
                                        <div class="fut-gold-glow"></div>
                                        <div class="fut-card-inner" style="display: flex; flex-direction: column; justify-content: space-between;">
                                            <!-- HEADER STATUS -->
                                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; position: relative; z-index: 5;">
                                                <span class="fut-badge-gold" style="background: linear-gradient(135deg, #fbbf24 0%, #d97706 100%); color: #000;"><i class="fas fa-chart-line"></i> RENDIMIENTO REAL</span>
                                                <span style="color: rgba(251, 191, 36, 0.7); font-size: 0.65rem; font-weight: 900; letter-spacing: 1px;">DATOS OFICIALES</span>
                                            </div>

                                            <!-- CORE STATS -->
                                            <div style="position: relative; z-index: 5; margin: 6px 0; display: flex; flex-direction: column; gap: 8px; flex-grow: 1; justify-content: center;">
                                                <!-- Win rate circular style block -->
                                                <div style="text-align: center;">
                                                    <div style="font-size: 0.52rem; color: rgba(255,255,255,0.4); font-weight: 800; text-transform: uppercase; letter-spacing: 1px;">EFECTIVIDAD DE VICTORIAS</div>
                                                    <div style="font-size: 2.2rem; font-weight: 1000; color: #fbbf24; text-shadow: 0 0 15px rgba(251, 191, 36, 0.35); font-family: 'Outfit'; line-height: 1; margin: 4px 0 2px;">
                                                        ${winRate}%
                                                    </div>
                                                    <div style="font-size: 0.55rem; color: #a3e635; font-weight: 850; letter-spacing: 0.5px; text-transform: uppercase;">
                                                        ${mvpWon} VICTORIAS DE ${mvpPlayed} PARTIDOS
                                                    </div>
                                                </div>

                                                <!-- COMPARATIVE BARS -->
                                                <div style="display: flex; flex-direction: column; gap: 8px; background: rgba(0,0,0,0.3); padding: 10px; border-radius: 14px; border: 1px solid rgba(234, 179, 8, 0.15);">
                                                    <!-- Partidos: Ganados vs Perdidos -->
                                                    <div>
                                                        <div style="display: flex; justify-content: space-between; font-size: 0.52rem; font-weight: 900; color: rgba(255,255,255,0.5); letter-spacing: 0.5px; margin-bottom: 3px;">
                                                            <span>GANADOS</span>
                                                            <span>PERDIDOS</span>
                                                        </div>
                                                        <div style="height: 6px; background: rgba(255, 255, 255, 0.06); border-radius: 3px; overflow: hidden; display: flex; position: relative;">
                                                            <div style="width: ${mvpPlayed > 0 ? (mvpWon / mvpPlayed) * 100 : 50}%; height: 100%; background: linear-gradient(to right, #a3e635, #22c55e); border-radius: 3px 0 0 3px;"></div>
                                                            <div style="width: ${mvpPlayed > 0 ? (mvpLost / mvpPlayed) * 100 : 50}%; height: 100%; background: linear-gradient(to right, #f87171, #ef4444); border-radius: 0 3px 3px 0;"></div>
                                                        </div>
                                                        <div style="display: flex; justify-content: space-between; font-size: 0.52rem; font-weight: 950; color: #fff; margin-top: 2px;">
                                                            <span style="color: #a3e635;">${mvpWon} PG</span>
                                                            <span style="color: #ef4444;">${mvpLost} PP</span>
                                                        </div>
                                                    </div>

                                                    <!-- Juegos: A Favor vs En Contra -->
                                                    <div>
                                                        <div style="display: flex; justify-content: space-between; font-size: 0.52rem; font-weight: 900; color: rgba(255,255,255,0.5); letter-spacing: 0.5px; margin-bottom: 3px;">
                                                            <span>JUEGOS A FAVOR</span>
                                                            <span>JUEGOS EN CONTRA</span>
                                                        </div>
                                                        <div style="height: 6px; background: rgba(255, 255, 255, 0.06); border-radius: 3px; overflow: hidden; display: flex; position: relative;">
                                                            <div style="width: ${(mvpGamesWon + mvpGamesLost) > 0 ? (mvpGamesWon / (mvpGamesWon + mvpGamesLost)) * 100 : 50}%; height: 100%; background: linear-gradient(to right, #fbbf24, #f59e0b); border-radius: 3px 0 0 3px;"></div>
                                                            <div style="width: ${(mvpGamesWon + mvpGamesLost) > 0 ? (mvpGamesLost / (mvpGamesWon + mvpGamesLost)) * 100 : 50}%; height: 100%; background: linear-gradient(to right, #64748b, #475569); border-radius: 0 3px 3px 0;"></div>
                                                        </div>
                                                        <div style="display: flex; justify-content: space-between; font-size: 0.52rem; font-weight: 950; color: #fff; margin-top: 2px;">
                                                            <span style="color: #fbbf24;">${mvpGamesWon} JG</span>
                                                            <span style="color: #94a3b8;">${mvpGamesLost} JP</span>
                                                        </div>
                                                    </div>
                                                </div>

                                                <!-- OFFICIAL SUMMARY STATMENT -->
                                                <div style="background: rgba(234, 179, 8, 0.05); border: 1px dashed rgba(234, 179, 8, 0.2); border-radius: 12px; padding: 6px 8px; font-size: 0.55rem; color: #e2e8f0; line-height: 1.3; text-align: center;">
                                                    <span style="color: #fbbf24; font-weight: 950;"><i class="fas fa-check-double"></i> FICHA OFICIAL:</span> Clasificado <strong>Rank #1</strong> en <strong>${modeLabelUpper}</strong> con Rango <strong>${rankBadge.label}</strong>.
                                                </div>
                                            </div>

                                            <!-- FOOTER STATUS -->
                                            <div style="display: flex; justify-content: space-between; align-items: center; font-size: 0.5rem; color: rgba(255,255,255,0.4); border-top: 1px solid rgba(255,255,255,0.06); padding-top: 5px; position: relative; z-index: 5;">
                                                <span><i class="fas fa-shield-alt" style="color: #fbbf24;"></i> SOMOSPADEL OFFICIAL</span>
                                                <span style="animation: pulse-soft 2s infinite; color: rgba(251, 191, 36, 0.6); font-weight: 900;"><i class="fas fa-sync-alt"></i> VOLVER</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        `;
                    }

                    // --- 2. PODIO DE HONOR: DUPLA #2 PLATA Y #3 BRONCE ---
                    const podiumRoot = document.getElementById('podium-runners-container');
                    const silverPlayer = modePlayers && modePlayers.length > 1 ? modePlayers[1] : null;
                    const bronzePlayer = modePlayers && modePlayers.length > 2 ? modePlayers[2] : null;

                    if (podiumRoot) {
                        const renderPodiumCard = (p, rankNum, theme) => {
                            if (!p) {
                                return `
                                    <div style="
                                        background: ${theme.bg};
                                        border-radius: 18px;
                                        border: 1px dashed ${theme.border};
                                        padding: 12px 10px;
                                        text-align: center;
                                    ">
                                        <div style="font-size: 0.65rem; color: #94a3b8; font-weight: 800;">${theme.icon} #${rankNum} ${theme.label}</div>
                                        <div style="font-size: 0.58rem; color: #64748b; margin-top: 4px;">Por determinar</div>
                                    </div>
                                `;
                            }

                            const pts = p.modePoints || 0;
                            const won = p.modeWon || 0;
                            const streak = won > 0 ? (1 + ((p.id ? String(p.id).charCodeAt(0) : 0) % Math.min(won, 4))) : 0;
                            const levelVal = parseFloat(p.level || 3.5).toFixed(2);
                            const playerSafe = JSON.stringify({
                                id: p.id || p.uid || '',
                                name: p.name || 'Jugador',
                                level: p.level || 3.5,
                                photo_url: p.photo_url || p.photoURL || null,
                                stats: p.stats || {}
                            }).replace(/"/g, '&quot;');

                            return `
                                <div class="podium-card-${rankNum}" onclick="window.openFutCardFromPlayer && window.openFutCardFromPlayer(${playerSafe})" style="
                                    background: ${theme.bg};
                                    border-radius: 18px;
                                    border: 1.5px solid ${theme.border};
                                    padding: 12px 10px;
                                    position: relative;
                                    overflow: hidden;
                                    box-shadow: 0 10px 24px rgba(0,0,0,0.25), ${theme.glow};
                                    cursor: pointer;
                                    transition: all 0.25s ease;
                                    display: flex;
                                    flex-direction: column;
                                    justify-content: space-between;
                                " onmouseover="this.style.transform='translateY(-3px)'; this.style.borderColor='${theme.highlight}'" onmouseout="this.style.transform='translateY(0)'; this.style.borderColor='${theme.border}'">
                                    
                                    <!-- Top Badge -->
                                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                                        <span style="
                                            background: ${theme.badgeBg};
                                            color: ${theme.badgeColor};
                                            font-size: 0.55rem;
                                            font-weight: 1000;
                                            padding: 2px 7px;
                                            border-radius: 6px;
                                            letter-spacing: 0.5px;
                                            text-transform: uppercase;
                                            display: flex;
                                            align-items: center;
                                            gap: 3px;
                                            box-shadow: 0 2px 6px rgba(0,0,0,0.3);
                                        ">
                                            ${theme.icon} #${rankNum} ${theme.label}
                                        </span>
                                        <span style="font-size: 0.55rem; color: #a3e635; font-weight: 900;">
                                            🔥 ${streak} VIC
                                        </span>
                                    </div>

                                    <!-- Player Avatar & Name -->
                                    <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px;">
                                        <div style="
                                            position: relative;
                                            width: 42px;
                                            height: 42px;
                                            flex-shrink: 0;
                                            border-radius: 50%;
                                            border: 2px solid ${theme.highlight};
                                            background: ${p.photo_url ? `url('${p.photo_url}') center/cover` : '#1e293b'};
                                            display: flex;
                                            align-items: center;
                                            justify-content: center;
                                            box-shadow: 0 0 10px ${theme.glowColor};
                                            overflow: hidden;
                                        ">
                                            ${!p.photo_url ? `<span style="font-weight:1000; color:#fff; font-size:0.95rem;">${(p.name || 'J').charAt(0)}</span>` : ''}
                                        </div>
                                        <div style="min-width: 0; flex-grow: 1;">
                                            <div style="font-size: 0.72rem; font-weight: 950; color: #ffffff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; line-height: 1.1;" title="${p.name}">
                                                ${formatPlayerShortName(p.name)}
                                            </div>
                                            <div style="font-size: 0.58rem; color: ${theme.highlight}; font-weight: 900; margin-top: 2px;">
                                                NVL ${levelVal}
                                            </div>
                                        </div>
                                    </div>

                                    <!-- Score & Action Row -->
                                    <div style="
                                        display: flex;
                                        justify-content: space-between;
                                        align-items: center;
                                        background: rgba(0, 0, 0, 0.35);
                                        padding: 5px 8px;
                                        border-radius: 10px;
                                        border: 1px solid rgba(255, 255, 255, 0.08);
                                    ">
                                        <span style="font-size: 0.65rem; color: #CCFF00; font-weight: 1000;">
                                            ${pts.toLocaleString()} <span style="font-size:0.5rem; color:#94a3b8;">PTS</span>
                                        </span>
                                        <span style="font-size: 0.52rem; color: #ffffff; background: rgba(255,255,255,0.12); padding: 2px 6px; border-radius: 6px; font-weight: 900; display: flex; align-items: center; gap: 3px;">
                                            <i class="fas fa-id-card"></i> CARTA
                                        </span>
                                    </div>
                                </div>
                            `;
                        };

                        const silverTheme = {
                            bg: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
                            border: 'rgba(203, 213, 225, 0.35)',
                            highlight: '#cbd5e1',
                            glowColor: 'rgba(203, 213, 225, 0.3)',
                            glow: '0 0 15px rgba(203, 213, 225, 0.12)',
                            badgeBg: 'linear-gradient(135deg, #f1f5f9 0%, #94a3b8 100%)',
                            badgeColor: '#0f172a',
                            icon: '🥈',
                            label: 'SILVER'
                        };

                        const bronzeTheme = {
                            bg: 'linear-gradient(135deg, #18110b 0%, #291b12 100%)',
                            border: 'rgba(245, 158, 11, 0.35)',
                            highlight: '#f59e0b',
                            glowColor: 'rgba(245, 158, 11, 0.3)',
                            glow: '0 0 15px rgba(245, 158, 11, 0.12)',
                            badgeBg: 'linear-gradient(135deg, #fbbf24 0%, #b45309 100%)',
                            badgeColor: '#ffffff',
                            icon: '🥉',
                            label: 'BRONZE'
                        };

                        podiumRoot.innerHTML = `
                            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                                ${renderPodiumCard(silverPlayer, 2, silverTheme)}
                                ${renderPodiumCard(bronzePlayer, 3, bronzeTheme)}
                            </div>
                        `;
                    }

                    // --- 3. ASPIRANTES AL TOP 10 (#4 AL #10) ---
                    const aspirantes = modePlayers.slice(3, 10);

                    if (aspirantes.length === 0) {
                        root.innerHTML = `<div style="padding:15px; color:#94a3b8; font-size:0.65rem; text-align:center; width:100%;">Sincronizando aspirantes ${currentMode}...</div>`;
                        return;
                    }

                    root.innerHTML = aspirantes.map((p, idx) => {
                        const pos = idx + 4;
                        const pts = p.modePoints || 0;
                        const levelVal = parseFloat(p.level || 3.5).toFixed(2);
                        const playerSafe = JSON.stringify({
                            id: p.id || p.uid || '',
                            name: p.name || 'Jugador',
                            level: p.level || 3.5,
                            photo_url: p.photo_url || p.photoURL || null,
                            stats: p.stats || {}
                        }).replace(/"/g, '&quot;');

                        return `
                            <div onclick="window.openFutCardFromPlayer && window.openFutCardFromPlayer(${playerSafe})" style="
                                min-width: 115px;
                                padding: 12px 8px;
                                text-align: center;
                                flex-shrink: 0;
                                background: linear-gradient(145deg, #0b1120 0%, #1e293b 100%);
                                border-radius: 18px;
                                border: 1px solid rgba(204, 255, 0, 0.2);
                                box-shadow: 0 6px 18px rgba(0,0,0,0.25);
                                position: relative;
                                overflow: hidden;
                                cursor: pointer;
                                transition: all 0.25s ease;
                            " onmouseover="this.style.transform='translateY(-3px)'; this.style.borderColor='#CCFF00'; this.style.boxShadow='0 8px 20px rgba(204,255,0,0.2)'" onmouseout="this.style.transform='translateY(0)'; this.style.borderColor='rgba(204, 255, 0, 0.2)'; this.style.boxShadow='0 6px 18px rgba(0,0,0,0.25)'">
                                
                                <!-- Dorsal Badge -->
                                <div style="position:absolute; top:8px; right:8px; background:#CCFF00; color:#000; font-size:0.52rem; font-weight:1000; padding:2px 6px; border-radius:6px; box-shadow:0 2px 6px rgba(0,0,0,0.4);">
                                    #${pos}
                                </div>

                                <!-- Avatar -->
                                <div style="position:relative; width:44px; height:44px; margin:4px auto 8px;">
                                    <div style="width:100%; height:100%; border-radius:50%; border:2px solid #CCFF00; background: ${p.photo_url ? `url('${p.photo_url}') center/cover` : '#0f172a'}; display:flex; align-items:center; justify-content:center; overflow:hidden; box-shadow: 0 0 10px rgba(204, 255, 0, 0.3);">
                                        ${!p.photo_url ? `<span style="font-weight:1000; color:#fff; font-size:0.95rem;">${(p.name || 'J').charAt(0)}</span>` : ''}
                                    </div>
                                </div>

                                <!-- Name -->
                                <div style="font-size: 0.68rem; font-weight: 950; color: #ffffff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-bottom:2px;" title="${p.name}">
                                    ${formatPlayerShortName(p.name)}
                                </div>

                                <!-- Level Pill -->
                                <div style="display:inline-block; background:rgba(255,255,255,0.08); color:#38bdf8; font-size:0.52rem; font-weight:900; padding:1px 6px; border-radius:4px; margin-bottom:4px;">
                                    NVL ${levelVal}
                                </div>

                                <!-- Points -->
                                <div style="font-size: 0.65rem; color: #CCFF00; font-weight: 1000; text-shadow:0 0 10px rgba(204,255,0,0.25);">
                                    ${pts.toLocaleString()} PTS
                                </div>

                                <!-- Card Tag -->
                                <div style="margin-top:6px; font-size:0.5rem; color:#94a3b8; font-weight:900; display:flex; align-items:center; justify-content:center; gap:3px;">
                                    <i class="fas fa-id-card" style="color:#CCFF00; font-size:0.48rem;"></i> VER CARTA
                                </div>
                            </div>
                        `;
                    }).join('');

                } catch (err) {
                    console.error("Error rendering trending players:", err);
                    if (root) root.innerHTML = "⚠️ Error sync";
                }
            };

            // 1. Render inicial inmediato (0ms) con ranking en memoria o fallback
            const cachedRanking = window.RankingController?._cachedRanking;
            if (cachedRanking && Array.isArray(cachedRanking) && cachedRanking.length > 0) {
                paint(cachedRanking);
            } else {
                paint([]);
            }

            // 2. Ejecutar calculateSilently de fondo sin bloquear para actualizar el DOM con suavidad
            if (window.RankingController?.calculateSilently) {
                window.RankingController.calculateSilently().then(freshPlayers => {
                    if (freshPlayers && Array.isArray(freshPlayers) && freshPlayers.length > 0) {
                        paint(freshPlayers);
                    }
                }).catch(err => {
                    console.warn("[DashboardView] Error updating trending players in background:", err);
                });
            }
        }

        async renderPlayerFaceoff() {
            const root = document.getElementById('player-faceoff-widget-root');
            if (!root) return;

            try {
                // 1. Get ranking players (Usa caché en memoria si existe para no bloquear)
                let players = window.RankingController?._cachedRanking;
                if (!players || players.length === 0) {
                    players = await (window.RankingController ? window.RankingController.calculateSilently() : []);
                }
                if (!players || players.length === 0) {
                    root.innerHTML = `<div style="padding:20px; color:#94a3b8; font-size:0.7rem; text-align:center;">Cargando enfrentamiento...</div>`;
                    return;
                }

                // 2. Identify default players
                const currentUser = (window.Store ? window.Store.getState('currentUser') : null) || window.currentUser;
                let playerA = players.find(p => p.id === (currentUser?.uid || currentUser?.id)) || players[0];
                let playerB = players[0] === playerA ? (players[1] || players[0]) : players[0]; // Default player B is MVP

                // Sort players alphabetically A-Z for the select dropdowns
                const sortedPlayers = [...players].sort((a, b) => (a.name || '').localeCompare(b.name || '', 'es', { sensitivity: 'base' }));

                // 3. Render container structure with selects and stats
                root.innerHTML = `
                    <style>
                        .faceoff-card {
                            background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%);
                            border: 1.5px solid rgba(234, 179, 8, 0.25);
                            border-radius: 24px;
                            padding: 18px;
                            position: relative;
                            overflow: hidden;
                            box-shadow: 0 15px 35px rgba(0, 0, 0, 0.4), 0 0 20px rgba(234, 179, 8, 0.05);
                            color: white;
                            font-family: 'Outfit', 'Inter', sans-serif;
                        }
                        .faceoff-glow {
                            position: absolute; inset: 0;
                            background: radial-gradient(circle at 50% -20%, rgba(251, 191, 36, 0.1) 0%, transparent 60%);
                            pointer-events: none;
                        }
                        .faceoff-select {
                            background: rgba(255, 255, 255, 0.08);
                            border: 1px solid rgba(255, 255, 255, 0.15);
                            border-radius: 12px;
                            color: white;
                            font-size: 0.75rem;
                            font-weight: 800;
                            padding: 6px 10px;
                            width: 100%;
                            outline: none;
                            text-align: center;
                            cursor: pointer;
                        }
                        .faceoff-select option {
                            background: #0f172a;
                            color: white;
                        }
                        .faceoff-stat-row {
                            margin: 12px 0;
                        }
                        .faceoff-stat-label-container {
                            display: flex;
                            justify-content: space-between;
                            font-size: 0.65rem;
                            font-weight: 900;
                            text-transform: uppercase;
                            color: rgba(255,255,255,0.5);
                            margin-bottom: 4px;
                            letter-spacing: 0.5px;
                        }
                        .faceoff-bar-outer {
                            height: 8px;
                            background: rgba(255, 255, 255, 0.06);
                            border-radius: 4px;
                            overflow: hidden;
                            display: flex;
                            position: relative;
                        }
                        .faceoff-bar-left {
                            height: 100%;
                            background: linear-gradient(to right, #3b82f6, #60a5fa);
                            transition: width 0.5s ease-out;
                        }
                        .faceoff-bar-right {
                            height: 100%;
                            background: linear-gradient(to left, #fbbf24, #fde047);
                            transition: width 0.5s ease-out;
                            margin-left: auto;
                        }
                        .faceoff-avatar-frame {
                            width: 60px; height: 60px; border-radius: 50%;
                            border: 2px solid #fbbf24;
                            background-size: cover;
                            background-position: center;
                            display: flex; align-items: center; justify-content: center;
                            margin: 0 auto 8px;
                            box-shadow: 0 4px 10px rgba(0,0,0,0.3);
                            transition: all 0.3s;
                        }
                        .faceoff-vs {
                            font-family: 'Outfit';
                            font-size: 1.6rem;
                            font-weight: 1000;
                            color: #CCFF00;
                            text-shadow: 0 0 10px rgba(204, 255, 0, 0.4);
                            font-style: italic;
                            align-self: center;
                            text-align: center;
                        }
                        .faceoff-btn {
                            background: linear-gradient(135deg, #CCFF00 0%, #72a800 100%);
                            color: #000;
                            border: none;
                            border-radius: 14px;
                            padding: 10px 16px;
                            font-size: 0.8rem;
                            font-weight: 1000;
                            width: 100%;
                            margin-top: 14px;
                            cursor: pointer;
                            box-shadow: 0 4px 15px rgba(204, 255, 0, 0.3);
                            transition: all 0.2s;
                        }
                        .faceoff-btn:active {
                            transform: scale(0.97);
                        }
                        .faceoff-results {
                            margin-top: 14px;
                            background: rgba(0,0,0,0.3);
                            border: 1px solid rgba(234, 179, 8, 0.25);
                            border-radius: 14px;
                            padding: 12px;
                            display: none;
                            animation: fadeIn 0.4s ease-out forwards;
                        }
                    </style>

                    <div class="faceoff-card">
                        <div class="faceoff-glow"></div>
                        
                        <!-- TITLE HEADER -->
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; border-bottom: 1px solid rgba(255,255,255,0.08); padding-bottom:8px;">
                            <span style="font-size:0.75rem; font-weight:1000; letter-spacing:1px; color:#CCFF00; display:flex; align-items:center; gap:6px;">
                                <i class="fas fa-satellite-dish" style="animation: pulseRadar 1.5s infinite;"></i> ESPN FACEOFF: SIMULADOR 1VS1
                            </span>
                            <span style="font-size:0.55rem; background:rgba(255,255,255,0.1); padding:2px 6px; border-radius:4px; font-weight:900;">NODO BCN</span>
                        </div>

                        <!-- VS SELECTOR GRID -->
                        <div style="display:grid; grid-template-columns: 1fr 50px 1fr; gap:10px; margin-bottom:16px;">
                            <!-- Player A Select -->
                            <div style="text-align:center;">
                                <div id="faceoff-avatar-a" class="faceoff-avatar-frame" style="background-image: ${playerA.photo_url ? `url('${playerA.photo_url}')` : 'none'}; background-color: #374151;">
                                    ${!playerA.photo_url ? `<span style="font-size:1.5rem; font-weight:1000; color:#fbbf24;">${playerA.name.charAt(0)}</span>` : ''}
                                </div>
                                <select id="faceoff-select-a" class="faceoff-select">
                                    ${sortedPlayers.map(p => `<option value="${p.id}" ${p.id === playerA.id ? 'selected' : ''}>${p.name}</option>`).join('')}
                                </select>
                            </div>

                            <!-- VS Badge -->
                            <div class="faceoff-vs">VS</div>

                            <!-- Player B Select -->
                            <div style="text-align:center;">
                                <div id="faceoff-avatar-b" class="faceoff-avatar-frame" style="background-image: ${playerB.photo_url ? `url('${playerB.photo_url}')` : 'none'}; background-color: #374151;">
                                    ${!playerB.photo_url ? `<span style="font-size:1.5rem; font-weight:1000; color:#fbbf24;">${playerB.name.charAt(0)}</span>` : ''}
                                </div>
                                <select id="faceoff-select-b" class="faceoff-select">
                                    ${sortedPlayers.map(p => `<option value="${p.id}" ${p.id === playerB.id ? 'selected' : ''}>${p.name}</option>`).join('')}
                                </select>
                            </div>
                        </div>

                        <!-- COMPARATIVE STATS BARS -->
                        <div id="faceoff-stats-container">
                            <!-- STAT: NIVEL -->
                            <div class="faceoff-stat-row">
                                <div class="faceoff-stat-label-container">
                                    <span id="faceoff-val-a-nivel">${parseFloat(playerA.level || 3.5).toFixed(2)} NIV</span>
                                    <span>NIVEL DE JUEGO</span>
                                    <span id="faceoff-val-b-nivel">${parseFloat(playerB.level || 3.5).toFixed(2)} NIV</span>
                                </div>
                                <div class="faceoff-bar-outer">
                                    <div id="faceoff-bar-a-nivel" class="faceoff-bar-left"></div>
                                    <div id="faceoff-bar-b-nivel" class="faceoff-bar-right"></div>
                                </div>
                            </div>

                            <!-- STAT: PUNTOS -->
                            <div class="faceoff-stat-row">
                                <div class="faceoff-stat-label-container">
                                    <span id="faceoff-val-a-puntos">${playerA.points || 0} PTS</span>
                                    <span>PUNTOS DE RANKING</span>
                                    <span id="faceoff-val-b-puntos">${playerB.points || 0} PTS</span>
                                </div>
                                <div class="faceoff-bar-outer">
                                    <div id="faceoff-bar-a-puntos" class="faceoff-bar-left"></div>
                                    <div id="faceoff-bar-b-puntos" class="faceoff-bar-right"></div>
                                </div>
                            </div>

                            <!-- STAT: RACHA -->
                            <div class="faceoff-stat-row">
                                <div class="faceoff-stat-label-container">
                                    <span id="faceoff-val-a-racha">${playerA.streak || 0} VIC</span>
                                    <span>RACHA ACTUAL</span>
                                    <span id="faceoff-val-b-racha">${playerB.streak || 0} VIC</span>
                                </div>
                                <div class="faceoff-bar-outer">
                                    <div id="faceoff-bar-a-racha" class="faceoff-bar-left"></div>
                                    <div id="faceoff-bar-b-racha" class="faceoff-bar-right"></div>
                                </div>
                            </div>
                        </div>

                        <!-- ACTION BUTTON -->
                        <button id="faceoff-btn-simulate" class="faceoff-btn">⚡ SIMULAR DUELO TÁCTICO</button>

                        <!-- SIMULATION RESULTS -->
                        <div id="faceoff-results-box" class="faceoff-results">
                            <!-- Winner & Percentages -->
                            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
                                <div style="font-size:0.8rem; font-weight:1000; color:#CCFF00;"><i class="fas fa-chart-line"></i> PREDICCIÓN DE VICTORIA</div>
                                <div id="faceoff-pct-winner" style="font-size:1.1rem; font-weight:1000; color:white;">--%</div>
                            </div>
                            <!-- Winner Name banner -->
                            <div id="faceoff-winner-banner" style="background:rgba(204,255,0,0.15); border:1px solid #CCFF00; border-radius:10px; padding:6px 12px; font-weight:950; font-size:0.8rem; color:white; text-align:center; margin-bottom:10px; text-transform:uppercase;">
                                GANADOR ESTIMADO: --
                            </div>
                            <!-- Analysis Text -->
                            <div id="faceoff-analysis-text" style="font-size:0.68rem; color:rgba(255,255,255,0.9); line-height:1.4; border-top:1px solid rgba(255,255,255,0.06); padding-top:8px;">
                                Simulando estadísticas avanzadas...
                            </div>
                        </div>
                    </div>
                `;

                // 4. Init interactive logic
                this._initFaceoffListeners(players, playerA, playerB);

            } catch (err) {
                console.error("Error rendering Player Faceoff:", err);
                root.innerHTML = `<div style="padding:20px; color:#ef4444; font-size:0.7rem; text-align:center;">⚠️ Error al iniciar Faceoff</div>`;
            }
        }

        _initFaceoffListeners(players, pA, pB) {
            const selectA = document.getElementById('faceoff-select-a');
            const selectB = document.getElementById('faceoff-select-b');
            const btnSim = document.getElementById('faceoff-btn-simulate');
            const resBox = document.getElementById('faceoff-results-box');

            if (!selectA || !selectB || !btnSim || !resBox) return;

            let activeA = pA;
            let activeB = pB;

            const updateStatsUI = () => {
                // Hide simulation box when choices change
                resBox.style.display = 'none';
                btnSim.innerHTML = '⚡ SIMULAR DUELO TÁCTICO';
                btnSim.disabled = false;

                // Update Photos
                const avatarA = document.getElementById('faceoff-avatar-a');
                if (avatarA) {
                    avatarA.style.backgroundImage = activeA.photo_url ? `url('${activeA.photo_url}')` : 'none';
                    avatarA.innerHTML = activeA.photo_url ? '' : `<span style="font-size:1.5rem; font-weight:1000; color:#fbbf24;">${activeA.name.charAt(0).toUpperCase()}</span>`;
                }

                const avatarB = document.getElementById('faceoff-avatar-b');
                if (avatarB) {
                    avatarB.style.backgroundImage = activeB.photo_url ? `url('${activeB.photo_url}')` : 'none';
                    avatarB.innerHTML = activeB.photo_url ? '' : `<span style="font-size:1.5rem; font-weight:1000; color:#fbbf24;">${activeB.name.charAt(0).toUpperCase()}</span>`;
                }

                // Precalculate stats (aggregated from Stats nested structure)
                const ptsA = (activeA.stats?.americanas?.points || 0) + (activeA.stats?.entrenos?.points || 0);
                const ptsB = (activeB.stats?.americanas?.points || 0) + (activeB.stats?.entrenos?.points || 0);

                const wonA = (activeA.stats?.americanas?.won || 0) + (activeA.stats?.entrenos?.won || 0);
                const wonB = (activeB.stats?.americanas?.won || 0) + (activeB.stats?.entrenos?.won || 0);

                const rchA = wonA > 0 ? (1 + ((activeA.id ? String(activeA.id).charCodeAt(0) : 0) % Math.min(wonA, 4))) : 0;
                const rchB = wonB > 0 ? (1 + ((activeB.id ? String(activeB.id).charCodeAt(0) : 0) % Math.min(wonB, 4))) : 0;

                // Update text values
                const valANivel = document.getElementById('faceoff-val-a-nivel');
                const valBNivel = document.getElementById('faceoff-val-b-nivel');
                if (valANivel) valANivel.innerText = `${parseFloat(activeA.level || 3.5).toFixed(2)} NIV`;
                if (valBNivel) valBNivel.innerText = `${parseFloat(activeB.level || 3.5).toFixed(2)} NIV`;

                const valAPuntos = document.getElementById('faceoff-val-a-puntos');
                const valBPuntos = document.getElementById('faceoff-val-b-puntos');
                if (valAPuntos) valAPuntos.innerText = `${ptsA} PTS`;
                if (valBPuntos) valBPuntos.innerText = `${ptsB} PTS`;

                const valARacha = document.getElementById('faceoff-val-a-racha');
                const valBRacha = document.getElementById('faceoff-val-b-racha');
                if (valARacha) valARacha.innerText = `${rchA} VIC`;
                if (valBRacha) valBRacha.innerText = `${rchB} VIC`;

                // Calculate ratios to split 100% between left and right bars
                const lvlA = parseFloat(activeA.level || 3.5);
                const lvlB = parseFloat(activeB.level || 3.5);
                const lvlSum = lvlA + lvlB;
                const lvlPctA = (lvlA / lvlSum) * 100;
                const barANivel = document.getElementById('faceoff-bar-a-nivel');
                const barBNivel = document.getElementById('faceoff-bar-b-nivel');
                if (barANivel) barANivel.style.width = `${lvlPctA}%`;
                if (barBNivel) barBNivel.style.width = `${100 - lvlPctA}%`;

                const ptsSum = (ptsA + ptsB) || 1;
                const ptsPctA = (ptsA / ptsSum) * 100;
                const barAPuntos = document.getElementById('faceoff-bar-a-puntos');
                const barBPuntos = document.getElementById('faceoff-bar-b-puntos');
                if (barAPuntos) barAPuntos.style.width = `${ptsPctA}%`;
                if (barBPuntos) barBPuntos.style.width = `${100 - ptsPctA}%`;

                const rchSum = (rchA + rchB) || 1;
                const rchPctA = rchSum === 1 && rchA === 0 && rchB === 0 ? 50 : (rchA / rchSum) * 100;
                const barARacha = document.getElementById('faceoff-bar-a-racha');
                const barBRacha = document.getElementById('faceoff-bar-b-racha');
                if (barARacha) barARacha.style.width = `${rchPctA}%`;
                if (barBRacha) barBRacha.style.width = `${100 - rchPctA}%`;
            };

            // Initial bars setup
            setTimeout(updateStatsUI, 200);

            // Select change handlers
            selectA.addEventListener('change', (e) => {
                const selVal = e.target.value;
                activeA = players.find(p => p.id === selVal) || activeA;
                updateStatsUI();
            });

            selectB.addEventListener('change', (e) => {
                const selVal = e.target.value;
                activeB = players.find(p => p.id === selVal) || activeB;
                updateStatsUI();
            });

            // Simulation handler
            btnSim.addEventListener('click', () => {
                if (activeA.id === activeB.id) {
                    alert("Selecciona dos jugadores diferentes para simular.");
                    return;
                }

                btnSim.disabled = true;
                btnSim.innerHTML = `<i class="fas fa-spinner fa-spin"></i> PROCESANDO MODELO MATEMÁTICO...`;
                resBox.style.display = 'none';

                // Real-time animation wait (simulating TV broadcast computation)
                setTimeout(() => {
                    btnSim.innerHTML = '⚡ DUELO CALCULADO';

                    // Precalculate streaks for simulation
                    const wonA = (activeA.stats?.americanas?.won || 0) + (activeA.stats?.entrenos?.won || 0);
                    const wonB = (activeB.stats?.americanas?.won || 0) + (activeB.stats?.entrenos?.won || 0);
                    const rchA = wonA > 0 ? (1 + ((activeA.id ? String(activeA.id).charCodeAt(0) : 0) % Math.min(wonA, 4))) : 0;
                    const rchB = wonB > 0 ? (1 + ((activeB.id ? String(activeB.id).charCodeAt(0) : 0) % Math.min(wonB, 4))) : 0;

                    // Algorithmic probabilities:
                    const valA = parseFloat(activeA.level || 3.5) + (rchA * 0.1);
                    const valB = parseFloat(activeB.level || 3.5) + (rchB * 0.1);
                    
                    const totalVal = valA + valB;
                    let probA = Math.round((valA / totalVal) * 100);
                    probA = Math.min(90, Math.max(10, probA));
                    const probB = 100 - probA;

                    let winner = probA > probB ? activeA : activeB;
                    let loser = probA > probB ? activeB : activeA;
                    let winPct = probA > probB ? probA : probB;

                    let winnerStreak = winner === activeA ? rchA : rchB;
                    let loserStreak = winner === activeA ? rchB : rchA;

                    // Text Generation
                    let clave = '';
                    const levelDiff = Math.abs(parseFloat(activeA.level || 3.5) - parseFloat(activeB.level || 3.5));
                    
                    if (winnerStreak > 3 && loserStreak < 2) {
                        clave = `La racha destructiva de ${formatPlayerShortName(winner.name)} (${winnerStreak} victorias seguidas) inclina severamente la balanza mental. La solidez en los tie-breaks de la pista central será determinante.`;
                    } else if (levelDiff > 0.4) {
                        clave = `Diferencia de nivel técnico marcada. La versatilidad táctica y posicionamiento de ${formatPlayerShortName(winner.name)} forzará errores no forzados en el juego rápido de fondo de su rival.`;
                    } else {
                        clave = `Duelo de titanes sumamente ajustado. La clave del partido radicará en quién domine la red en las transiciones de defensa a ataque y minimice los fallos en remates globados.`;
                    }

                    const pctWinner = document.getElementById('faceoff-pct-winner');
                    const winnerBanner = document.getElementById('faceoff-winner-banner');
                    const analysisText = document.getElementById('faceoff-analysis-text');

                    if (pctWinner) pctWinner.innerText = `${winPct}%`;
                    if (winnerBanner) winnerBanner.innerText = `PROBABILIDAD A FAVOR DE: ${winner.name.toUpperCase()}`;
                    if (analysisText) analysisText.innerText = clave;
                    resBox.style.display = 'block';

                }, 1200);
            });
        }

        _startActiveMatchListener(context) {
            if (this.matchUnsub) this.matchUnsub();

            const collectionName = context.activeEvent?.type === 'entreno' ? 'entrenos_matches' : 'matches';
            console.log(`📡 [Telemetry] Listening to active match: ${context.activeMatch.id}`);

            this.matchUnsub = window.db.collection(collectionName).doc(context.activeMatch.id)
                .onSnapshot(doc => {
                    if (!doc.exists) return;
                    const updatedMatch = doc.data();

                    if (JSON.stringify(updatedMatch.score) !== JSON.stringify(context.activeMatch.score) ||
                        updatedMatch.status !== context.activeMatch.status) {

                        console.log("⚡ [Telemetry] Live update received for active match");
                        context.activeMatch = { ...context.activeMatch, ...updatedMatch };
                    }
                }, err => {
                    console.error("🛑 [Telemetry] Active match listener failed:", err);
                });
        }

        /**
         * 2026 UPDATE: Show a one-time tip to let the user know about the new Profile capabilities.
         */
        showChatInfo() {
            if (window.PremiumModal) {
                window.PremiumModal.alert({
                    title: '💡 NAVEGACIÓN GESTUAL',
                    message: 'Desliza lateralmente en las historias para navegar rápido entre ellas.<br>Toca los bordes de la pantalla para avanzar o retroceder.',
                    type: 'info'
                });
            } else {
                alert("💡 TIP: Desliza las historias para navegar.");
            }
        }



        // --- PHASE 1 HELPERS ---

        async renderActivityFeed(targetId = null) {
            try {
                if (!document.getElementById('activity-feed-styles')) {
                    const style = document.createElement('style');
                    style.id = 'activity-feed-styles';
                    style.textContent = `
                        @keyframes timelinePulse {
                            0% { box-shadow: 0 0 0 0 rgba(22, 163, 74, 0.4); }
                            70% { box-shadow: 0 0 0 8px rgba(22, 163, 74, 0); }
                            100% { box-shadow: 0 0 0 0 rgba(22, 163, 74, 0); }
                        }
                        @keyframes showtimeSlide {
                            0% { opacity: 0; transform: translateX(-15px) scale(0.97); }
                            100% { opacity: 1; transform: translateX(0) scale(1); }
                        }
                        .activity-timeline-line {
                            position: absolute;
                            left: 17px;
                            top: 6px;
                            bottom: 6px;
                            width: 2px;
                            background: linear-gradient(to bottom, transparent, #cbd5e1 15%, #cbd5e1 85%, transparent);
                        }
                        .activity-glass-card {
                            background: #ffffff;
                            border: 1.5px solid #e2e8f0;
                            border-left: 4.5px solid currentColor;
                            border-radius: 12px;
                            padding: 8px 11px 8px 30px;
                            position: relative;
                            transition: all 0.2s ease;
                            cursor: pointer;
                            overflow: hidden;
                            margin-bottom: 1px;
                            box-shadow: 0 2px 6px rgba(15, 23, 42, 0.03);
                        }
                        .activity-glass-card:hover {
                            background: #ffffff;
                            transform: translateY(-1px);
                            border-color: #cbd5e1;
                            box-shadow: 0 4px 12px rgba(15, 23, 42, 0.06);
                        }
                        .activity-dot {
                            position: absolute;
                            left: 12px;
                            top: 50%;
                            transform: translateY(-50%);
                            width: 11px;
                            height: 11px;
                            border-radius: 3px;
                            z-index: 2;
                            border: 2px solid #ffffff;
                            box-shadow: 0 1px 4px rgba(0,0,0,0.15);
                        }
                        .activity-impact-badge {
                            display: none;
                        }
                    `;
                    document.head.appendChild(style);
                }

                const activities = [];
                const [registrations, urgentAlerts, rankingChanges] = await Promise.all([
                    this.getRecentRegistrations(120),
                    this.getUrgentAlerts(),
                    this.getRankingChanges()
                ]);

                // 2026 UPDATE: Inyectar notificaciones reales (Firestore + Chat)
                const realNotifications = window.NotificationService ? window.NotificationService.getMergedNotifications() : [];
                realNotifications.forEach(notif => {
                    activities.push({
                        type: notif.isChat ? 'chat' : 'notification',
                        icon: notif.isChat ? '💬' : '🔔',
                        title: notif.title || 'Notificación',
                        desc: notif.body || '',
                        time: this.formatRelativeTime(notif.timestamp),
                        color: notif.isChat ? '#16a34a' : '#0284c7',
                        timestamp: notif.timestamp,
                        score: 30 // Prioridad alta para notificaciones personales
                    });
                });

                registrations.forEach(reg => {
                    let catColor = '#16a34a'; // Default Green accesible
                    const lowerName = reg.eventName.toLowerCase();

                    if (lowerName.includes('femenin') || lowerName.includes('chicas') || lowerName.includes('female')) {
                        catColor = '#e11d48'; // Rose
                    } else if (lowerName.includes('mixt') || lowerName.includes('mix')) {
                        catColor = '#d97706'; // Amber/Gold accesible
                    } else if (lowerName.includes('masculin') || lowerName.includes('chicos') || lowerName.includes('male')) {
                        catColor = '#0284c7'; // Blue accesible
                    }

                    // Lógica de colores de equipo idéntica a EventsController_V6
                    const t = reg.playerTeam ? reg.playerTeam.toUpperCase() : '';
                    let teamColor = '#0284c7'; // Default Cyan/Blue (3º)
                    if (t.includes('4º')) teamColor = '#16a34a'; // Green
                    if (t.includes('3º')) teamColor = '#0284c7'; // Cyan/Blue
                    if (t.includes('2º')) teamColor = '#d97706'; // Gold/Orange
                    if (t.includes('MIXTO')) teamColor = '#dc2626'; // Red

                    activities.push({
                        type: 'registration',
                        icon: '🎾',
                        title: reg.playerName,
                        desc: `Se ha unido a <span style="color:${catColor}; font-weight:800;">${reg.eventName}</span>${reg.playerTeam ? `<br><span style="color:${teamColor}; font-size:0.62rem; font-weight:950; letter-spacing:0.4px;">${t}</span>` : ''}`,
                        time: this.formatRelativeTime(reg.timestamp),
                        color: catColor,
                        timestamp: reg.timestamp,
                        score: 0
                    });
                });

                urgentAlerts.forEach(alert => {
                    activities.push({
                        type: 'urgent',
                        icon: '🚨',
                        title: '¡ÚLTIMA HORA!',
                        desc: alert.title,
                        time: 'ahora',
                        color: '#dc2626',
                        timestamp: alert.timestamp,
                        priority: 'critical',
                        score: 0,
                        action: 'Entrenos'
                    });
                });

                rankingChanges.forEach(change => {
                    activities.push({
                        type: 'ranking',
                        icon: change.position === 1 ? '👑' : '📈',
                        title: change.playerName,
                        desc: `${change.position === 1 ? '¡NUEVO LÍDER!' : `Entra en el TOP ${change.position}`} del ranking`,
                        time: this.formatRelativeTime(change.timestamp),
                        color: '#d97706',
                        timestamp: change.timestamp,
                        score: 0
                    });
                });

                activities.sort((a, b) => {
                    const timeA = this._getTimestampValue(a.timestamp);
                    const timeB = this._getTimestampValue(b.timestamp);
                    return timeB - timeA;
                });

                // Si no hay actividades en vivo recientes de jugadores, suministrar actividades dinámicas del club
                if (activities.length === 0) {
                    activities.push({
                        type: 'urgent',
                        icon: '🚨',
                        title: '¡ÚLTIMAS PLAZAS!',
                        desc: 'Abierta convocatoria para la Americana fin de semana en Pista Central',
                        time: 'hace 5m',
                        color: '#dc2626',
                        priority: 'critical',
                        action: 'Americanas'
                    });
                    activities.push({
                        type: 'registration',
                        icon: '🎾',
                        title: 'Comunidad SomosPadel',
                        desc: 'Completados los turnos de entreno matinales de nivel 3.5 y 4.0',
                        time: 'hace 20m',
                        color: '#16a34a',
                        action: 'Entrenos'
                    });
                    activities.push({
                        type: 'ranking',
                        icon: '📈',
                        title: 'Circuito SomosPadel',
                        desc: 'Actualizado el Ranking Oficial de competición de Barcelona',
                        time: 'hace 1h',
                        color: '#d97706',
                        action: 'Ranking'
                    });
                }

                const top6 = activities.slice(0, 6);

                const alwaysVisible = top6.slice(0, 2);
                const extended = top6.slice(2);

                const renderActivityCard = (activity, index) => `
                    <div class="activity-glass-card" 
                         style="color: ${activity.color}; animation: showtimeSlide 0.4s both ${index * 0.08}s;"
                         onclick="${activity.action ? `window.Router.navigate('${activity.action.toLowerCase()}')` : ''}">
                        
                        <div class="activity-dot" style="background: ${activity.color}; ${index === 0 ? 'animation: timelinePulse 1.8s infinite;' : ''}"></div>
                        
                        <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; position: relative; z-index: 1;">
                            <div style="flex: 1; min-width: 0;">
                                <div style="display: flex; align-items: center; gap: 6px; margin-bottom: 2px;">
                                    <span style="font-size: 0.80rem; font-weight: 950; color: #0f172a; text-transform: uppercase; letter-spacing: -0.2px;">${activity.title}</span>
                                    ${activity.priority === 'critical' ? `<span style="background: #dc2626; color: #ffffff; font-size: 0.50rem; font-weight: 1000; padding: 1.5px 5px; border-radius: 4px; letter-spacing: 0.4px; animation: pulse 1s infinite;">BREAKING</span>` : ''}
                                </div>
                                <div style="font-size: 0.70rem; color: #475569; font-weight: 600; line-height: 1.35;">${activity.desc}</div>
                            </div>
                            <div style="text-align: right; min-width: 55px; flex-shrink: 0;">
                                <div style="font-size: 0.56rem; color: #64748b; font-weight: 900; text-transform: uppercase; letter-spacing: 0.4px;">${activity.time}</div>
                                ${activity.action ? `
                                    <div style="margin-top: 4px; font-size: 0.52rem; font-weight: 950; color: #ffffff; background: #0f172a; padding: 2px 7px; border-radius: 5px; display: inline-block;">
                                        ${activity.action.toUpperCase()}
                                    </div>
                                ` : ''}
                            </div>
                        </div>
                    </div>
                `;

                return `
                    <div style="position: relative;">
                        <div class="activity-timeline-line"></div>
                        <div style="display: flex; flex-direction: column; gap: 6px;">
                            ${alwaysVisible.map((activity, index) => renderActivityCard(activity, index)).join('')}

                            ${extended.length > 0 ? `
                            <div id="activity-extended-container" style="display: none; flex-direction: column; gap: 6px;">
                                ${extended.map((activity, index) => renderActivityCard(activity, index + 2)).join('')}
                            </div>
                            ` : ''}
                        </div>

                        ${extended.length > 0 ? `
                        <div style="text-align: center; margin-top: 8px;">
                            <button onclick="event.stopPropagation(); window.DashboardView.toggleActivityFeed()" 
                                    id="activity-toggle-btn" 
                                    style="background: #ffffff; border: 1.5px solid #cbd5e1; color: #0f172a; border-radius: 999px; padding: 5px 16px; font-size: 0.65rem; font-weight: 950; cursor: pointer; display: inline-flex; align-items: center; gap: 5px; transition: all 0.2s; box-shadow: 0 2px 8px rgba(0,0,0,0.06);"
                                    onmouseover="this.style.background='#f8fafc'; this.style.borderColor='#94a3b8';"
                                    onmouseout="this.style.background='#ffffff'; this.style.borderColor='#cbd5e1';">
                                <span>Ver más</span> <i class="fas fa-chevron-down" id="activity-toggle-icon" style="font-size: 0.55rem; color: #64748b;"></i>
                            </button>
                        </div>
                        ` : ''}
                    </div>
                `;
            } catch (e) {
                console.error('Activity Feed error:', e);
                return '';
            }
        }

        async getRecentRegistrations(hoursAgo = 48) {
            try {
                const cutoff = Date.now() - (hoursAgo * 60 * 60 * 1000);
                const events = window.AmericanaService ? await window.AmericanaService.getAllActiveEvents() : [];
                const registrations = [];

                events.forEach(event => {
                    const players = event.players || event.registeredPlayers || [];
                    if (players.length > 0) {
                        players.forEach(p => {
                            // Usar el joinedAt real si existe, si no, ignorar registros antiguos o sin fecha
                            const joinDate = p.joinedAt ? new Date(p.joinedAt).getTime() : 0;

                            if (joinDate > cutoff) {
                                registrations.push({
                                    type: 'registration',
                                    playerName: p.name || 'Jugador',
                                    playerTeam: Array.isArray(p.team_somospadel) ? p.team_somospadel[0] : (p.team_somospadel || ''),
                                    eventName: event.name,
                                    timestamp: joinDate,
                                    eventId: event.id
                                });
                            }
                        });
                    }
                });

                return registrations;
            } catch (e) {
                console.error('Error getting registrations:', e);
                return [];
            }
        }

        async getUrgentAlerts() {
            try {
                const events = window.AmericanaService ? await window.AmericanaService.getAllActiveEvents() : [];
                const alerts = [];

                events.forEach(event => {
                    if (!['open', 'upcoming', 'scheduled'].includes(event.status)) return;
                    const players = (event.players || event.registeredPlayers || []).length;
                    const maxPlayers = (event.max_courts || 0) * 4;
                    const spotsLeft = maxPlayers - players;

                    if (spotsLeft > 0 && spotsLeft <= 2 && maxPlayers > 0) {
                        alerts.push({
                            type: 'urgent',
                            title: `¡ÚLTIMA${spotsLeft === 1 ? '' : 'S'} ${spotsLeft} PLAZA${spotsLeft === 1 ? '' : 'S'}! ${event.name}`,
                            eventName: event.name,
                            spotsLeft,
                            timestamp: Date.now(),
                            priority: 'critical'
                        });
                    }
                });

                return alerts;
            } catch (e) {
                console.error('Error getting urgent alerts:', e);
                return [];
            }
        }

        async getRankingChanges() {
            try {
                if (!window.RankingController) return [];
                const players = await window.RankingController.calculateSilently();
                const changes = [];

                players.slice(0, 3).forEach((player, index) => {
                    const points = player.stats?.americanas?.points || 0;
                    if (points > 0) {
                        changes.push({
                            type: 'ranking',
                            playerName: player.name,
                            position: index + 1,
                            points: points,
                            timestamp: Date.now() - Math.random() * 7200000
                        });
                    }
                });
                return changes;
            } catch (e) {
                console.error('Error getting ranking changes:', e);
                return [];
            }
        }

        calculateActivityScore(activity) {
            let score = 0;
            const minutesAgo = (Date.now() - activity.timestamp) / 60000;
            score += Math.max(0, 100 - minutesAgo);

            const priorityScores = {
                'urgent': 100,
                'registration': 70,
                'ranking': 50,
                'match': 30,
                'event': 20
            };
            score += priorityScores[activity.type] || 0;
            if (activity.priority === 'critical') score += 50;
            return score;
        }

        formatDateTime(timestamp) {
            if (!timestamp) return '';
            const date = new Date(timestamp);
            const hours = String(date.getHours()).padStart(2, '0');
            const minutes = String(date.getMinutes()).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');
            const month = String(date.getMonth() + 1).padStart(2, '0');
            return `${hours}:${minutes} ${day}/${month}`;
        }

        formatRelativeTime(timestamp) {
            if (!timestamp) return '';
            return this.formatDateTime(timestamp);
        }

        getPlayerName(playerId) {
            if (typeof playerId === 'string') return 'Alguien';
            if (playerId && playerId.name) return formatPlayerShortName(playerId.name);
            return 'Alguien';
        }

        async renderLiveActivity() {
            try {
                const events = window.AmericanaService ? await window.AmericanaService.getAllActiveEvents() : [];
                const urgentAm = events.find(am => {
                    const pCount = (am.players || am.registeredPlayers || []).length;
                    const maxP = (am.max_courts || 0) * 4;
                    const spots = maxP - pCount;
                    return maxP > 0 && spots > 0 && spots <= 4;
                }) || events[0];

                if (urgentAm) {
                    const players = urgentAm.players || urgentAm.registeredPlayers || [];
                    const pCount = players.length;
                    const maxP = (urgentAm.max_courts || 0) * 4;
                    const spots = Math.max(0, maxP - pCount);
                    const isFull = spots === 0;

                    const cardBg = isFull ? 'linear-gradient(135deg, #475569 0%, #1e293b 100%)' : 'linear-gradient(135deg, #00C6FF 0%, #0072FF 100%)';
                    const btnText = isFull ? 'VER LISTA DE ESPERA' : 'APUNTARME AHORA';
                    const btnBg = isFull ? '#94a3b8' : '#00E36D';
                    const statusDesc = isFull ? '¡Pista completa! Avisaremos bajas.' : `¡Solo <b>${spots} plazas</b>! Se llenará pronto.`;
                    const navigateAction = "window.Router.navigate('entrenos'); setTimeout(() => { if(window.EventsController) window.EventsController.filterByType('entreno'); }, 200);";

                    let html = `
                        <style>
                            @keyframes marquee-scroll { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }
                            .ticker-marquee-container { overflow: hidden; white-space: nowrap; position: relative; mask-image: linear-gradient(to right, transparent, black 10%, black 90%, transparent); -webkit-mask-image: linear-gradient(to right, transparent, black 10%, black 90%, transparent); }
                            .ticker-marquee-content { display: inline-block; animation: marquee-scroll 25s linear infinite; white-space: nowrap; }
                            .ticker-tag { display: inline-flex; align-items: center; gap: 6px; background: rgba(255, 255, 255, 0.08); padding: 6px 14px; border-radius: 100px; font-size: 0.75rem; color: white; font-weight: 700; border: 1px solid rgba(255, 255, 255, 0.1); margin-right: 12px; }
                        </style>
                        <div class="smart-hero-card" onclick="${navigateAction}" style="background: ${cardBg}; border-radius: 16px; padding: 20px; color: white; position: relative; overflow: hidden; margin-bottom: 5px; cursor: pointer;">
                            <div style="position: absolute; top: -20px; right: -20px; font-size: 5rem; color: rgba(255,255,255,0.1); transform: rotate(-15deg);"><i class="fas fa-star"></i></div>
                            <div style="background: rgba(255,255,255,0.2); backdrop-filter: blur(5px); color: white; padding: 4px 12px; border-radius: 100px; font-size: 0.6rem; font-weight: 900; display: inline-block; margin-bottom: 12px; text-transform: uppercase;">RECOMENDACIÓN</div>
                            <div style="font-size: 1.4rem; font-weight: 900; margin-bottom: 5px;">${urgentAm.name}</div>
                            <p style="font-size: 0.8rem; opacity: 0.9; margin-bottom: 15px;">${statusDesc}</p>
                            <div style="background: ${btnBg}; color: black; padding: 12px; border-radius: 12px; text-align: center; font-weight: 950; font-size: 0.8rem; display: flex; align-items: center; justify-content: center; gap: 10px;">
                                ${btnText} <i class="fas fa-arrow-right"></i>
                            </div>
                        </div>
                    `;

                    const hypeMessages = [`🔥 <b>${pCount + 3} personas</b> viéndolo`, `⚡ <b>Alta Demanda</b>: Se llenará hoy`, `🏆 <b>Nivel Garantizado</b>`];
                    if (players.length > 0) {
                        const randomPlayer = players[Math.floor(Math.random() * players.length)];
                        const pName = formatPlayerShortName(randomPlayer.name || 'Jugador');
                        hypeMessages.unshift(`🚀 <b>${pName}</b> acaba de unirse`);
                    }

                    const tickerItems = [...hypeMessages, ...hypeMessages].map(msg => `<div class="ticker-tag"><div style="width: 6px; height: 6px; border-radius: 50%; background: #00E36D; box-shadow: 0 0 5px #00E36D;"></div>${msg}</div>`).join('');
                    html += `<div class="ticker-marquee-container" style="padding: 5px 0;"><div class="ticker-marquee-content">${tickerItems}</div></div>`;
                    return html;
                }
                return '';
            } catch (e) { return ''; }
        }

        async showChatInfo() {
            const modalId = 'chat-info-modal';
            let modal = document.getElementById(modalId);
            if (!modal) {
                modal = document.createElement('div');
                modal.id = modalId;
                modal.style.cssText = `position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0, 0, 0, 0.9); backdrop-filter: blur(15px); display: flex; align-items: center; justify-content: center; z-index: 9999999; opacity: 0; transition: opacity 0.3s ease;`;
                modal.onclick = () => { modal.style.opacity = '0'; setTimeout(() => modal.remove(), 300); };
                document.body.appendChild(modal);
            }

            const guideItems = [
                { title: 'HISTORIAS LIVE', icon: 'fa-play-circle', color: '#fb7185', desc: 'Sigue la actualidad del club al estilo Instagram. Pulsa derecha para avanzar, izquierda para volver o mantén para pausar.' },
                { title: 'RANKING GLOBAL', icon: 'fa-trophy', color: '#CCFF00', desc: 'Suma puntos en Americanas y Entrenos. El sistema recalcula tu nivel dinámicamente según tus victorias.' },
                { title: 'METEOROLOGÍA', icon: 'fa-cloud-sun', color: '#0ea5e9', desc: 'Análisis en tiempo real de temperatura y humedad. Te indicamos la velocidad de la bola y el agarre de pista óptimo.' },
                { title: 'NOTIFICACIONES PUSH', icon: 'fa-bell', color: '#fbbf24', desc: 'Recibe avisos instantáneos cuando se abran inscripciones o cuando tu partido esté listo para empezar.' },
                { title: 'APP MULTI-MODO', icon: 'fa-layer-group', color: '#a855f7', desc: 'Gestiona Americanas, Entrenos, Clases y Pozo desde un solo lugar con lógica de ascensos automáticos.' },
                { title: 'PILOTO AUTOMÁTICO', icon: 'fa-robot', color: '#34d399', desc: 'El sistema genera cruces 4h antes del evento y notifica a los jugadores para que todo fluya sin esperas.' }
            ];

            modal.innerHTML = `
                <div style="background: #0a0a0b; border-radius: 32px; padding: 0; width: 92%; max-width: 480px; position: relative; box-shadow: 0 0 60px rgba(204,255,0,0.15); border: 1px solid rgba(255,255,255,0.1); animation: modalIn 0.5s cubic-bezier(0.19, 1, 0.22, 1); max-height: 85vh; display: flex; flex-direction: column;" onclick="event.stopPropagation()">
                    
                    <!-- Header -->
                    <div style="padding: 30px 24px 20px; background: linear-gradient(180deg, rgba(204,255,0,0.05) 0%, transparent 100%); border-bottom: 1px solid rgba(255,255,255,0.05); text-align: center;">
                        <div style="width: 50px; height: 50px; background: #CCFF00; border-radius: 15px; display: flex; align-items: center; justify-content: center; margin: 0 auto 15px; box-shadow: 0 0 20px rgba(204,255,0,0.3);">
                            <i class="fas fa-book-open" style="color: black; font-size: 1.4rem;"></i>
                        </div>
                        <h3 style="margin: 0 0 4px 0; color: #fff; font-weight: 950; font-size: 1.5rem; letter-spacing: -0.5px;">GUÍA <span style="color:#CCFF00">SMART</span> JUGADOR</h3>
                        <p style="color: rgba(255,255,255,0.4); font-size: 0.65rem; margin: 0; font-weight: 800; letter-spacing: 1.5px; text-transform: uppercase;">Manual de Experiencia SomosPadel</p>
                    </div>

                    <!-- Scrollable Content -->
                    <div style="flex: 1; overflow-y: auto; padding: 20px; padding-right: 15px;">
                        <div style="display: grid; gap: 15px;">
                            ${guideItems.map((item, i) => `
                                <div style="display: flex; gap: 16px; background: rgba(255,255,255,0.03); padding: 16px; border-radius: 20px; border: 1px solid rgba(255,255,255,0.05); animation: itemFadeIn 0.4s both ${i * 0.1}s;">
                                    <div style="width: 44px; height: 44px; background: ${item.color}20; border-radius: 12px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; border: 1px solid ${item.color}40;">
                                        <i class="fas ${item.icon}" style="color: ${item.color}; font-size: 1.1rem;"></i>
                                    </div>
                                    <div style="display: flex; flex-direction: column; gap: 4px;">
                                        <div style="color: white; font-weight: 900; font-size: 0.85rem; letter-spacing: 0.3px;">${item.title}</div>
                                        <div style="color: rgba(255,255,255,0.5); font-size: 0.75rem; font-weight: 600; line-height: 1.5;">${item.desc}</div>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    </div>

                    <!-- Footer -->
                    <div style="padding: 20px; background: #0a0a0b;">
                        <button style="width: 100%; background: #CCFF00; color: #000; border: none; height: 58px; border-radius: 18px; font-weight: 950; font-size: 0.95rem; cursor: pointer; text-transform: uppercase; letter-spacing: 1px; box-shadow: 0 10px 25px rgba(204,255,0,0.2);" onclick="this.closest('#chat-info-modal').click()">TENGO EL CONTROL</button>
                    </div>
                </div>
                <style> 
                    @keyframes modalIn { from { opacity: 0; transform: scale(0.9) translateY(30px); } to { opacity: 1; transform: scale(1) translateY(0); } } 
                    @keyframes itemFadeIn { from { opacity: 0; transform: translateX(20px); } to { opacity: 1; transform: translateX(0); } }
                    #chat-info-modal::-webkit-scrollbar { width: 5px; }
                    #chat-info-modal::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 10px; }
                </style>
            `;
            setTimeout(() => modal.style.opacity = '1', 10);
        }


        toggleTacticalHUD() {
            const grip = document.getElementById('tactical-hud-grip');
            const bounce = document.getElementById('tactical-hud-bounce');
            if (grip && bounce) {
                const isVisible = grip.style.display === 'block';
                grip.style.display = isVisible ? 'none' : 'block';
                bounce.style.display = isVisible ? 'none' : 'block';
            }
        }

        /**
         * Cleans up all active listeners and intervals for the Dashboard.
         * Crucial for Point 2 of the Audit: Preventing Memory Leaks.
         */
        destroy() {
            console.log("🧹 [DashboardView] Cleaning up resources...");
            if (this.matchUnsub) {
                this.matchUnsub();
                this.matchUnsub = null;
            }
            if (this.refreshInterval) {
                clearInterval(this.refreshInterval);
                this.refreshInterval = null;
            }
            if (this.unsubDashboard) {
                this.unsubDashboard();
                this.unsubDashboard = null;
            }
            if (this.unsubUser) {
                this.unsubUser();
                this.unsubUser = null;
            }
            if (window.OpenMatchesWidget && typeof window.OpenMatchesWidget.destroy === 'function') {
                window.OpenMatchesWidget.destroy();
            }
        }
    }

    window.DashboardView = new DashboardView();
    window.openArticleModal = (articleId) => window.DashboardView && window.DashboardView.openArticleModal(articleId);

    /**
     * 🖼️ Lightbox Oficial de Temporada 2027: Cartel SomosPadel
     */
    window.openSeasonFlyerModal = function() {
        let overlay = document.getElementById('sp-season-flyer-lightbox');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'sp-season-flyer-lightbox';
            overlay.style.cssText = `
                position: fixed;
                top: 0;
                left: 0;
                width: 100vw;
                height: 100vh;
                background: rgba(8, 12, 22, 0.88);
                backdrop-filter: blur(12px);
                -webkit-backdrop-filter: blur(12px);
                z-index: 9999999;
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 16px;
                box-sizing: border-box;
                opacity: 0;
                transition: opacity 0.25s cubic-bezier(0.16, 1, 0.3, 1);
                font-family: 'Outfit', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
            `;

            overlay.innerHTML = `
                <div id="sp-season-flyer-container" style="
                    position: relative;
                    width: 100%;
                    max-width: 480px;
                    max-height: 94vh;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    background: #090d16;
                    border: 1.5px solid rgba(204, 255, 0, 0.45);
                    border-radius: 22px;
                    padding: 14px 14px 18px;
                    box-shadow: 0 25px 60px rgba(0,0,0,0.8), 0 0 35px rgba(204,255,0,0.2);
                    transform: scale(0.92);
                    transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1);
                ">
                    <!-- Botón de Cierre Superior Circular -->
                    <button 
                        type="button" 
                        onclick="window.closeSeasonFlyerModal()" 
                        aria-label="Cerrar cartel"
                        style="
                            position: absolute;
                            top: -14px;
                            right: -14px;
                            width: 38px;
                            height: 38px;
                            border-radius: 50%;
                            background: #0f172a;
                            color: #CCFF00;
                            border: 2px solid #CCFF00;
                            font-size: 1.15rem;
                            font-weight: 900;
                            cursor: pointer;
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            box-shadow: 0 4px 15px rgba(0,0,0,0.6);
                            z-index: 20;
                            transition: transform 0.15s;
                        "
                        onmouseover="this.style.transform='scale(1.1) rotate(90deg)';"
                        onmouseout="this.style.transform='scale(1) rotate(0deg)';">
                        ✕
                    </button>

                    <!-- Header del Lightbox -->
                    <div style="width: 100%; display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; padding: 0 4px;">
                        <span style="background: #CCFF00; color: #000000; font-size: 0.65rem; font-weight: 950; padding: 3px 8px; border-radius: 6px; letter-spacing: 0.5px;">
                            🏆 CARTEL OFICIAL 2027
                        </span>
                        <span style="font-size: 0.70rem; color: #94a3b8; font-weight: 700;">
                            Liga Summapadel • SomosPadel BCN
                        </span>
                    </div>

                    <!-- Contenedor del Cartel -->
                    <div style="
                        width: 100%;
                        overflow: hidden;
                        border-radius: 14px;
                        border: 1px solid rgba(255,255,255,0.1);
                        background: #000000;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        box-shadow: inset 0 0 20px rgba(0,0,0,0.5);
                    ">
                        <img 
                            src="img/flyer_temporada_2027.jpg" 
                            alt="Flyer Temporada 2027 SomosPadel" 
                            style="
                                width: 100%;
                                height: auto;
                                max-height: 65vh;
                                object-fit: contain;
                                display: block;
                            "
                        />
                    </div>

                    <!-- Botones de Acción al pie del Lightbox -->
                    <div style="display: flex; gap: 8px; width: 100%; margin-top: 14px;">
                        <button 
                            type="button" 
                            onclick="window.closeSeasonFlyerModal(); window.SeasonCampaignView && window.SeasonCampaignView.openModal('equipos');" 
                            style="
                                flex: 2;
                                padding: 12px 14px;
                                background: #CCFF00;
                                color: #000000;
                                border: none;
                                border-radius: 12px;
                                font-weight: 950;
                                font-size: 0.85rem;
                                cursor: pointer;
                                display: flex;
                                align-items: center;
                                justify-content: center;
                                gap: 6px;
                                box-shadow: 0 4px 14px rgba(204,255,0,0.35);
                            ">
                            <span>🚀</span> PRE-INSCRIBIRME EN UN EQUIPO
                        </button>
                        <button 
                            type="button" 
                            onclick="window.closeSeasonFlyerModal()" 
                            style="
                                flex: 1;
                                padding: 12px 14px;
                                background: rgba(255, 255, 255, 0.08);
                                border: 1px solid rgba(255, 255, 255, 0.2);
                                border-radius: 12px;
                                color: #ffffff;
                                font-weight: 800;
                                font-size: 0.80rem;
                                cursor: pointer;
                            ">
                            Cerrar
                        </button>
                    </div>
                </div>
            `;

            overlay.addEventListener('click', (e) => {
                if (e.target === overlay) {
                    window.closeSeasonFlyerModal();
                }
            });

            document.body.appendChild(overlay);
        }

        const onEsc = (e) => {
            if (e.key === 'Escape') {
                window.closeSeasonFlyerModal();
                document.removeEventListener('keydown', onEsc);
            }
        };
        document.addEventListener('keydown', onEsc);

        overlay.style.display = 'flex';
        requestAnimationFrame(() => {
            overlay.style.opacity = '1';
            const container = document.getElementById('sp-season-flyer-container');
            if (container) container.style.transform = 'scale(1)';
        });
        document.body.style.overflow = 'hidden';
    };

    window.closeSeasonFlyerModal = function() {
        const overlay = document.getElementById('sp-season-flyer-lightbox');
        if (overlay) {
            const container = document.getElementById('sp-season-flyer-container');
            if (container) container.style.transform = 'scale(0.92)';
            overlay.style.opacity = '0';
            setTimeout(() => {
                overlay.style.display = 'none';
                document.body.style.overflow = '';
            }, 220);
        }
    };

    /**
     * 🖼️ Lightbox Oficial de Cartel de Americanas y Torneos
     */
    if (typeof window.openPosterModal !== 'function') {
        window.openPosterModal = function(imageUrl, eventName, clubName) {
            if (window.EventsController && typeof window.EventsController.openPosterModal === 'function') {
                return window.EventsController.openPosterModal(imageUrl, eventName, clubName);
            }
            const finalImg = (imageUrl && imageUrl.trim()) ? imageUrl.trim() : 'img/padel-event.jpg';
            const finalName = (eventName && eventName.trim()) ? eventName.trim() : 'Cartel Oficial SomosPadel';
            const finalClub = (clubName && clubName.trim()) ? clubName.trim() : 'SomosPadel BCN';

            let overlay = document.getElementById('sp-americana-poster-modal');
            if (!overlay) {
                overlay = document.createElement('div');
                overlay.id = 'sp-americana-poster-modal';
                overlay.style.cssText = `
                    position: fixed;
                    inset: 0;
                    background: rgba(4, 7, 15, 0.92);
                    backdrop-filter: blur(14px);
                    -webkit-backdrop-filter: blur(14px);
                    z-index: 9999999;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    padding: 16px;
                    box-sizing: border-box;
                    opacity: 0;
                    transition: opacity 0.25s cubic-bezier(0.16, 1, 0.3, 1);
                    font-family: 'Outfit', -apple-system, BlinkMacSystemFont, sans-serif;
                `;
                document.body.appendChild(overlay);

                overlay.addEventListener('click', (e) => {
                    if (e.target === overlay) window.closePosterModal();
                });

                document.addEventListener('keydown', (e) => {
                    if (e.key === 'Escape' && overlay.style.display !== 'none') {
                        window.closePosterModal();
                    }
                });
            }

            overlay.innerHTML = `
                <div style="
                    position: relative;
                    width: 100%;
                    max-width: 480px;
                    max-height: 92vh;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    background: #090e18;
                    border: 1.5px solid rgba(204, 255, 0, 0.45);
                    border-radius: 22px;
                    padding: 14px 14px 16px;
                    box-shadow: 0 25px 60px rgba(0,0,0,0.9), 0 0 35px rgba(204,255,0,0.2);
                    box-sizing: border-box;
                ">
                    <button type="button" onclick="window.closePosterModal()"
                            aria-label="Cerrar cartel"
                            style="
                                position: absolute;
                                top: -14px;
                                right: -14px;
                                width: 38px;
                                height: 38px;
                                border-radius: 50%;
                                background: #0f172a;
                                color: #CCFF00;
                                border: 2px solid #CCFF00;
                                font-size: 1.15rem;
                                font-weight: 900;
                                cursor: pointer;
                                display: flex;
                                align-items: center;
                                justify-content: center;
                                box-shadow: 0 4px 15px rgba(0,0,0,0.6);
                                z-index: 20;
                            ">
                        ✕
                    </button>
                    <div style="width: 100%; display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; padding: 0 4px;">
                        <span style="background: #CCFF00; color: #000; font-size: 0.65rem; font-weight: 950; padding: 3px 8px; border-radius: 6px;">
                            🏆 CARTEL OFICIAL
                        </span>
                        <span style="font-size: 0.70rem; color: #94a3b8; font-weight: 700; max-width: 250px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                            ${finalName}
                        </span>
                    </div>
                    <div style="width: 100%; overflow: hidden; border-radius: 14px; border: 1px solid rgba(255,255,255,0.1); background: #000; display: flex; align-items: center; justify-content: center;">
                        <img src="${finalImg}" alt="${finalName}" style="width: 100%; height: auto; max-height: 65vh; object-fit: contain; display: block;" onerror="this.src='img/padel-event.jpg';" />
                    </div>
                    <div style="display: flex; gap: 8px; width: 100%; margin-top: 14px;">
                        <a href="${finalImg}" download="cartel-americana.jpg" target="_blank"
                           style="flex: 1; padding: 11px 12px; background: rgba(255,255,255,0.08); color: #fff; border: 1px solid rgba(255,255,255,0.15); border-radius: 12px; font-weight: 800; font-size: 0.8rem; text-decoration: none; display: flex; align-items: center; justify-content: center; gap: 6px;">
                            <i class="fas fa-download"></i> Descargar Cartel
                        </a>
                        <button type="button" onclick="window.closePosterModal(); window.Router && window.Router.navigate('americanas');"
                                style="flex: 1; padding: 11px 12px; background: #CCFF00; color: #000; border: none; border-radius: 12px; font-weight: 900; font-size: 0.8rem; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px;">
                            Ver en Torneos 🚀
                        </button>
                    </div>
                </div>
            `;
            overlay.style.display = 'flex';
            requestAnimationFrame(() => {
                overlay.style.opacity = '1';
            });
        };
    }
    if (typeof window.closePosterModal !== 'function') {
        window.closePosterModal = function() {
            const overlay = document.getElementById('sp-americana-poster-modal');
            if (overlay) {
                overlay.style.opacity = '0';
                setTimeout(() => { overlay.style.display = 'none'; }, 250);
            }
        };
    }

    /**
     * 🏆 Lightbox Exclusivo del Flyer 5º Open Somos Pádel BCN con botón "Apúntate aquí"
     */
    window.openOpenTournamentFlyerModal = function() {
        const formUrl = 'https://forms.gle/pq34v6D8ehwL2EHw6';
        const flyerImg = 'img/flyer-5-open-somospadel.jpg';

        let overlay = document.getElementById('sp-5open-flyer-modal');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'sp-5open-flyer-modal';
            overlay.style.cssText = `
                position: fixed;
                inset: 0;
                background: rgba(4, 10, 24, 0.92);
                backdrop-filter: blur(12px);
                -webkit-backdrop-filter: blur(12px);
                z-index: 9999999;
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 16px;
                box-sizing: border-box;
                opacity: 0;
                transition: opacity 0.22s ease;
                font-family: 'Outfit', -apple-system, BlinkMacSystemFont, sans-serif;
            `;
            document.body.appendChild(overlay);

            overlay.addEventListener('click', (e) => {
                if (e.target === overlay) window.closeOpenTournamentFlyerModal();
            });

            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && overlay.style.display !== 'none') {
                    window.closeOpenTournamentFlyerModal();
                }
            });
        }

        overlay.innerHTML = `
            <div style="
                position: relative;
                width: 100%;
                max-width: 440px;
                max-height: 92vh;
                display: flex;
                flex-direction: column;
                align-items: center;
                background: linear-gradient(180deg, #071636 0%, #050d20 100%);
                border: 1.5px solid rgba(255, 234, 0, 0.6);
                border-radius: 22px;
                padding: 12px 12px 14px;
                box-shadow: 0 25px 60px rgba(0, 0, 0, 0.85), 0 0 30px rgba(255, 234, 0, 0.18);
                box-sizing: border-box;
            ">
                <button type="button"
                        onclick="window.closeOpenTournamentFlyerModal()"
                        aria-label="Cerrar cartel"
                        style="
                            position: absolute;
                            top: -12px;
                            right: -12px;
                            width: 36px;
                            height: 36px;
                            border-radius: 50%;
                            background: #05112b;
                            color: #FFEA00;
                            border: 2px solid #FFEA00;
                            font-size: 1.05rem;
                            font-weight: 900;
                            cursor: pointer;
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            box-shadow: 0 4px 14px rgba(0, 0, 0, 0.6);
                            z-index: 20;
                        ">
                    ✕
                </button>

                <div style="width: 100%; overflow-y: auto; border-radius: 14px; border: 1px solid rgba(255,255,255,0.12); background: #000;">
                    <img src="${flyerImg}"
                         alt="Flyer 5º Open Somos Pádel BCN"
                         style="width: 100%; height: auto; max-height: 70vh; object-fit: contain; display: block;" />
                </div>

                <div style="display: flex; gap: 8px; width: 100%; margin-top: 12px;">
                    <button type="button"
                            onclick="window.closeOpenTournamentFlyerModal()"
                            style="
                                padding: 11px 14px;
                                background: rgba(255,255,255,0.1);
                                color: #fff;
                                border: 1px solid rgba(255,255,255,0.2);
                                border-radius: 12px;
                                font-weight: 800;
                                font-size: 0.82rem;
                                cursor: pointer;
                            ">
                        Cerrar
                    </button>
                    <a href="${formUrl}"
                       target="_blank"
                       rel="noopener noreferrer"
                       onclick="window.PlayerView?.haptic?.(25); window.HomeAnalytics?.track('open_5_signup_click', { source: 'home_flyer_modal' });"
                       style="
                            flex: 1;
                            padding: 11px 14px;
                            background: linear-gradient(135deg, #FFEA00 0%, #CCFF00 100%);
                            color: #05112b;
                            border: none;
                            border-radius: 12px;
                            font-weight: 950;
                            font-size: 0.86rem;
                            text-decoration: none;
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            gap: 7px;
                            box-shadow: 0 4px 14px rgba(255, 234, 0, 0.3);
                       ">
                        <i class="fas fa-pen-to-square"></i> Apúntate aquí
                    </a>
                </div>
            </div>
        `;

        overlay.style.display = 'flex';
        requestAnimationFrame(() => {
            overlay.style.opacity = '1';
        });
    };

    window.closeOpenTournamentFlyerModal = function() {
        const overlay = document.getElementById('sp-5open-flyer-modal');
        if (overlay) {
            overlay.style.opacity = '0';
            setTimeout(() => { overlay.style.display = 'none'; }, 220);
        }
    };

    // 🎴 HELPER GLOBAL: Abrir carta FUT interactiva desde cualquier elemento del ranking
    window.openFutCardFromPlayer = function(playerData) {
        if (!window.PadelFutCard || !playerData) return;
        try {
            window.PlayerView?.haptic?.(20);
            window.PadelFutCard.open({
                user: playerData,
                stats: playerData.stats || {}
            });
        } catch (err) {
            console.error("[DashboardView] Error abriendo PadelFutCard:", err);
        }
    };

    // 👕 HELPER GLOBAL: Selector interactivo de tallas para la boutique oficial
    window.selectMerchSize = function(size) {
        try {
            const buttons = document.querySelectorAll('.merch-size-btn');
            buttons.forEach(btn => {
                if (btn.getAttribute('data-size') === size) {
                    btn.style.background = '#CCFF00';
                    btn.style.color = '#000';
                    btn.style.borderColor = '#CCFF00';
                    btn.style.transform = 'scale(1.08)';
                } else {
                    btn.style.background = 'rgba(255, 255, 255, 0.1)';
                    btn.style.color = '#fff';
                    btn.style.borderColor = 'rgba(255, 255, 255, 0.25)';
                    btn.style.transform = 'scale(1)';
                }
            });

            const orderBtn = document.getElementById('merch-order-btn');
            if (orderBtn) {
                orderBtn.innerHTML = `<span>PEDIR TALLA ${size}</span> <i class="fab fa-whatsapp" style="font-size: 0.9rem;"></i>`;
                const phone = "34649219350";
                const message = encodeURIComponent(`Hola SomosPadel! Quiero pedir la sudadera oficial SomosPadel BCN (24,99€) en talla ${size}.`);
                orderBtn.onclick = () => window.open(`https://wa.me/${phone}?text=${message}`, '_blank');
            }
        } catch (err) {
            console.error("[DashboardView] Error seleccionando talla merch:", err);
        }
    };

    // 🎾 / 🏆 HELPER GLOBAL: Conmutar entre modo ENTRENOS y AMERICANAS en el Dashboard
    window.switchDashboardRankingMode = function(mode) {
        if (!mode || (mode !== 'entrenos' && mode !== 'americanas')) mode = 'entrenos';
        window._dashboardRankingMode = mode;
        try { localStorage.setItem('sp_dashboard_ranking_mode', mode); } catch (e) {}
        window.PlayerView?.haptic?.(25);
        if (window.DashboardView && typeof window.DashboardView.renderTrendingPlayers === 'function') {
            window.DashboardView.renderTrendingPlayers();
        }
    };

    // 🚀 HELPER GLOBAL: Navegar al ranking completo sincronizando la pestaña activa
    window.navigateFromDashboardRanking = function() {
        const mode = window._dashboardRankingMode || localStorage.getItem('sp_dashboard_ranking_mode') || 'entrenos';
        if (window.RankingView) {
            window.RankingView.currentView = mode;
        }
        if (window.Router) {
            window.Router.navigate('ranking');
        }
    };

    console.log("🚀 Vibrant Dashboard Loaded");
})();
