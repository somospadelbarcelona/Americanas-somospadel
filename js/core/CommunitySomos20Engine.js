/**
 * CommunitySomos20Engine.js
 * Empresa Autónoma Multi-Agente IA del Grupo SomosPadel Barcelona.
 * Jerarquía: CEO (El Jefazo) -> Coordinador -> 4 Departamentos (10 Agentes Especialistas).
 * Conectado a datos reales de Firestore + Gemini API (opcional con motor local inteligente).
 * EXCLUSIVO SUPER ADMIN.
 */
(function () {
    'use strict';

    const STORAGE_BRAND_KEY = 'sp_c20_brand_v1';
    const STORAGE_CONTENT_KEY = 'sp_c20_content_v1';
    const STORAGE_LOGS_KEY = 'sp_c20_logs_v1';
    const STORAGE_AGENTS_KEY = 'sp_c20_agents_state_v1';

    // ========================================================
    // 1. JERARQUÍA EMPRESARIAL DE AGENTES IA
    // ========================================================
    const ORG_HIERARCHY = {
        ceo: {
            id: 'ceo_nexus',
            name: 'NEXUS',
            role: 'CEO · El Jefazo',
            level: 1,
            department: 'direction',
            avatar: '👑',
            color: '#f59e0b',
            mission: 'Define la estrategia semanal de SomosPadel Barcelona y tu Marca Personal, aprueba campañas y dirige al Coordinador.',
            skills: ['Estrategia de Marca', 'Visión Grupo BCN', 'Aprobación Final', 'Objetivos Semanales']
        },
        coordinator: {
            id: 'coord_orion',
            name: 'ORION',
            role: 'Director de Operaciones · Coordinador',
            level: 2,
            department: 'coordination',
            avatar: '🧠',
            color: '#0284c7',
            mission: 'Traduce las órdenes del Jefazo y el pulso real de la App en misiones exactas para cada departamento y supervisa la ejecución.',
            skills: ['Orquestación Multi-Agente', 'Lectura Firestore Live', 'Reparto de Tareas', 'Control Calidad']
        },
        departments: [
            {
                id: 'instagram',
                name: 'Instagram @somospadelbarcelona',
                shortName: 'Instagram BCN',
                icon: 'fab fa-instagram',
                color: '#e1306c',
                description: 'Crecimiento orgánico, Reels virales, Stories diarias y conversión hacia la App.',
                agents: [
                    {
                        id: 'ig_luna',
                        name: 'LUNA',
                        role: 'Directora de Reels & Hooks',
                        avatar: '🎬',
                        channel: 'instagram',
                        specialty: 'Guiones de Reels (gancho 3s, planos, texto en pantalla, CTA)',
                        defaultActive: true
                    },
                    {
                        id: 'ig_kai',
                        name: 'KAI',
                        role: 'Estratega de Stories & Carruseles',
                        avatar: '📱',
                        channel: 'instagram',
                        specialty: 'Secuencias diarias de Stories, encuestas y carruseles de comunidad',
                        defaultActive: true
                    },
                    {
                        id: 'ig_nova',
                        name: 'NOVA',
                        role: 'Growth & Hashtags Barcelona',
                        avatar: '🚀',
                        channel: 'instagram',
                        specialty: 'Copies de alta retención, horarios pico BCN y colaboraciones',
                        defaultActive: true
                    }
                ]
            },
            {
                id: 'personal_brand',
                name: 'Marca Personal (Fundador)',
                shortName: 'Marca Personal',
                icon: 'fas fa-crown',
                color: '#7c3aed',
                description: 'Construcción de autoridad, liderazgo y cercanía como referente del pádel en Barcelona.',
                agents: [
                    {
                        id: 'pb_aura',
                        name: 'AURA',
                        role: 'Estratega de Marca Personal',
                        avatar: '✨',
                        channel: 'marca_personal',
                        specialty: 'Posicionamiento, storytelling de fundador y pilares de autoridad',
                        defaultActive: true
                    },
                    {
                        id: 'pb_echo',
                        name: 'ECHO',
                        role: 'Copywriter & Guionista Personal',
                        avatar: '🎙️',
                        channel: 'marca_personal',
                        specialty: 'Guiones a cámara de 45s, posts con tu voz y mensajes VIP',
                        defaultActive: true
                    }
                ]
            },
            {
                id: 'app_ecosystem',
                name: 'Ecosistema App SomosPadel',
                shortName: 'App & Blog',
                icon: 'fas fa-mobile-screen-button',
                color: '#059669',
                description: 'Retención dentro de la App, comunicados oficiales, crónicas y blog SEO.',
                agents: [
                    {
                        id: 'app_pulse',
                        name: 'PULSE',
                        role: 'Community Manager In-App',
                        avatar: '📣',
                        channel: 'app_push',
                        specialty: 'Comunicados oficiales, notificaciones push y dinamización de comunidad',
                        defaultActive: true
                    },
                    {
                        id: 'app_chrono',
                        name: 'CHRONO',
                        role: 'Redactor de Crónicas & Blog',
                        avatar: '📰',
                        channel: 'blog',
                        specialty: 'Crónicas épicas de americanas y artículos tácticos para el Blog',
                        defaultActive: true
                    }
                ]
            },
            {
                id: 'growth_sales',
                name: 'Crecimiento, Pistas & Ventas',
                shortName: 'Ventas & Datos',
                icon: 'fas fa-chart-line',
                color: '#d97706',
                description: 'Llenado al 100% de americanas, impulso de Tienda, patrocinios y analítica.',
                agents: [
                    {
                        id: 'gr_vortex',
                        name: 'VORTEX',
                        role: 'Estratega de Llenado de Pistas',
                        avatar: '⚡',
                        channel: 'ventas',
                        specialty: 'Detecta plazas libres en Firestore y crea campañas exprés',
                        defaultActive: true
                    },
                    {
                        id: 'gr_solar',
                        name: 'SOLAR',
                        role: 'Patrocinios & Tienda',
                        avatar: '🛍️',
                        channel: 'ventas',
                        specialty: 'Ofertas de Tienda SomosPadel y propuestas para patrocinadores BCN',
                        defaultActive: true
                    },
                    {
                        id: 'gr_atlas',
                        name: 'ATLAS',
                        role: 'Analista de Marca & KPIs',
                        avatar: '📊',
                        channel: 'estrategia',
                        specialty: 'Auditoría de consistencia semanal y siguiente mejor acción',
                        defaultActive: true
                    }
                ]
            }
        ]
    };

    const DEFAULT_BRAND_DNA = {
        companyName: 'Community Somos 2.0',
        instagramHandle: '@somospadelbarcelona',
        founderName: 'Alex Coscolín',
        city: 'Barcelona',
        tone: 'Cercano, energético, profesional, pasión real por el pádel y espíritu de comunidad VIP en Barcelona',
        pillars: [
            'Comunidad y ambiente real en pista (Americanas & Entrenos)',
            'Liderazgo y detrás de cámaras del fundador (Marca Personal)',
            'Mejora de nivel, ELO Pro y consejos rápidos de pádel',
            'Exclusividad, eventos especiales y Tienda SomosPadel BCN'
        ],
        ctaMain: 'Apúntate en 1 clic desde la App SomosPadel BCN (link en bio)',
        hashtags: '#SomosPadelBarcelona #PadelBarcelona #PadelBCN #AmericanaPadel #ComunidadPadel #PadelCatalunya',
        autopilotMode: 'daily', // 'manual' | 'daily' | 'weekly'
        lastAutopilotRun: null
    };

    class CommunitySomos20Engine {
        constructor() {
            this.brandDNA = this._loadLocal(STORAGE_BRAND_KEY, { ...DEFAULT_BRAND_DNA });
            this.contentItems = this._loadLocal(STORAGE_CONTENT_KEY, []);
            this.logs = this._loadLocal(STORAGE_LOGS_KEY, []);
            this.agentStates = this._loadLocal(STORAGE_AGENTS_KEY, this._buildDefaultAgentStates());
            this.livePulse = null;
            this.isRunning = false;
            this.activeStepLabel = '';
            this.listeners = [];
        }

        _buildDefaultAgentStates() {
            const map = {
                ceo_nexus: { enabled: true, status: 'idle', tasksDone: 0 },
                coord_orion: { enabled: true, status: 'idle', tasksDone: 0 }
            };
            ORG_HIERARCHY.departments.forEach(dep => {
                dep.agents.forEach(ag => {
                    map[ag.id] = { enabled: ag.defaultActive !== false, status: 'idle', tasksDone: 0 };
                });
            });
            return map;
        }

        _loadLocal(key, fallback) {
            try {
                const raw = localStorage.getItem(key);
                return raw ? JSON.parse(raw) : fallback;
            } catch (e) {
                return fallback;
            }
        }

        _saveLocal(key, val) {
            try {
                localStorage.setItem(key, JSON.stringify(val));
            } catch (e) { /* ignore quota */ }
        }

        subscribe(fn) {
            this.listeners.push(fn);
            return () => { this.listeners = this.listeners.filter(x => x !== fn); };
        }

        _notify() {
            this.listeners.forEach(fn => {
                try { fn(); } catch (e) { console.error(e); }
            });
        }

        getAllAgentsFlat() {
            const list = [ORG_HIERARCHY.ceo, ORG_HIERARCHY.coordinator];
            ORG_HIERARCHY.departments.forEach(dep => {
                dep.agents.forEach(ag => list.push({ ...ag, departmentId: dep.id, departmentName: dep.name, departmentColor: dep.color }));
            });
            return list;
        }

        getAgentById(id) {
            return this.getAllAgentsFlat().find(a => a.id === id) || null;
        }

        setAgentStatus(agentId, status, incrementTasks = false) {
            if (!this.agentStates[agentId]) {
                this.agentStates[agentId] = { enabled: true, status: 'idle', tasksDone: 0 };
            }
            this.agentStates[agentId].status = status;
            if (incrementTasks) {
                this.agentStates[agentId].tasksDone = (this.agentStates[agentId].tasksDone || 0) + 1;
            }
            this._saveLocal(STORAGE_AGENTS_KEY, this.agentStates);
            this._notify();
        }

        toggleAgentEnabled(agentId, enabled) {
            if (!this.agentStates[agentId]) {
                this.agentStates[agentId] = { enabled: true, status: 'idle', tasksDone: 0 };
            }
            this.agentStates[agentId].enabled = Boolean(enabled);
            this._saveLocal(STORAGE_AGENTS_KEY, this.agentStates);
            this._saveConfigToFirestore();
            this._notify();
        }

        addLog(agentId, message, level = 'info') {
            const agent = this.getAgentById(agentId);
            const entry = {
                id: 'log_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
                ts: new Date().toISOString(),
                agentId,
                agentName: agent ? `${agent.avatar} ${agent.name}` : '🏢 SISTEMA',
                agentRole: agent ? agent.role : 'Community Somos 2.0',
                message,
                level
            };
            this.logs.unshift(entry);
            if (this.logs.length > 80) this.logs = this.logs.slice(0, 80);
            this._saveLocal(STORAGE_LOGS_KEY, this.logs);
            this._notify();
            return entry;
        }

        // ========================================================
        // 2. SINCRONIZACIÓN CON FIRESTORE + PULSO REAL DE LA APP
        // ========================================================
        async syncFromFirestore() {
            if (!window.db) return;
            try {
                const cfgDoc = await window.db.collection('system_config').doc('community_somos_20').get();
                if (cfgDoc.exists) {
                    const data = cfgDoc.data() || {};
                    if (data.brandDNA) {
                        this.brandDNA = { ...DEFAULT_BRAND_DNA, ...data.brandDNA };
                        this._saveLocal(STORAGE_BRAND_KEY, this.brandDNA);
                    }
                    if (data.agentStates) {
                        this.agentStates = { ...this._buildDefaultAgentStates(), ...data.agentStates };
                        this._saveLocal(STORAGE_AGENTS_KEY, this.agentStates);
                    }
                }

                const contentSnap = await window.db.collection('community_20_content')
                    .orderBy('createdAt', 'desc')
                    .limit(50)
                    .get();
                if (!contentSnap.empty) {
                    this.contentItems = contentSnap.docs.map(d => ({ id: d.id, ...d.data() }));
                    this._saveLocal(STORAGE_CONTENT_KEY, this.contentItems);
                }
            } catch (err) {
                console.warn('⚠️ [Community 2.0] Sync inicial con Firestore:', err.message);
            }
            this._notify();
        }

        async _saveConfigToFirestore() {
            if (!window.db) return;
            try {
                await window.db.collection('system_config').doc('community_somos_20').set({
                    brandDNA: this.brandDNA,
                    agentStates: this.agentStates,
                    updatedAt: new Date().toISOString()
                }, { merge: true });
            } catch (e) {
                console.warn('⚠️ [Community 2.0] No se pudo guardar config en Firestore:', e.message);
            }
        }

        async saveBrandDNA(updates) {
            this.brandDNA = { ...this.brandDNA, ...updates };
            this._saveLocal(STORAGE_BRAND_KEY, this.brandDNA);
            await this._saveConfigToFirestore();
            this._notify();
            return this.brandDNA;
        }

        async getGeminiApiKey() {
            const local = localStorage.getItem('somospadel_gemini_api_key');
            if (local && local.trim()) return local.trim();
            if (window.db) {
                const paths = [
                    ['config', 'ai_config'],
                    ['system_config', 'ai_settings']
                ];
                for (const [col, docId] of paths) {
                    try {
                        const doc = await window.db.collection(col).doc(docId).get();
                        if (doc.exists && doc.data().gemini_api_key) {
                            const k = String(doc.data().gemini_api_key).trim();
                            if (k) {
                                localStorage.setItem('somospadel_gemini_api_key', k);
                                return k;
                            }
                        }
                    } catch (e) { /* ignore */ }
                }
            }
            return '';
        }

        async saveGeminiApiKey(apiKey) {
            const clean = String(apiKey || '').trim();
            if (clean) localStorage.setItem('somospadel_gemini_api_key', clean);
            else localStorage.removeItem('somospadel_gemini_api_key');

            if (window.db) {
                try {
                    await window.db.collection('system_config').doc('ai_settings').set({
                        gemini_api_key: clean,
                        updatedAt: new Date().toISOString()
                    }, { merge: true });
                } catch (e) {
                    console.warn('No se pudo guardar Gemini key en Firestore:', e.message);
                }
            }
        }

        async fetchLiveAppPulse() {
            const pulse = {
                totalPlayers: 0,
                openAmericanas: [],
                openEntrenos: [],
                lowFillEvents: [],
                fetchedAt: new Date().toISOString()
            };

            if (!window.db) {
                this.livePulse = pulse;
                return pulse;
            }

            try {
                const [playersSnap, amSnap, entSnap] = await Promise.all([
                    window.db.collection('players').get().catch(() => ({ docs: [] })),
                    window.db.collection('americanas').where('status', '==', 'open').get().catch(() => ({ docs: [] })),
                    window.db.collection('entrenos').where('status', '==', 'open').get().catch(() => ({ docs: [] }))
                ]);

                pulse.totalPlayers = (playersSnap.docs || []).filter(d => !d.data().isSessionAdmin).length;

                const mapEvent = (doc, kind) => {
                    const d = doc.data() || {};
                    const max = parseInt(d.max_players || d.maxPlayers || (parseInt(d.courts || 4) * 4), 10) || 16;
                    const reg = Array.isArray(d.players) ? d.players.length : (Array.isArray(d.registeredPlayers) ? d.registeredPlayers.length : 0);
                    const free = Math.max(0, max - reg);
                    return {
                        id: doc.id,
                        kind,
                        name: d.name || d.title || 'Evento SomosPadel',
                        date: d.date || '',
                        time: d.time || d.startTime || '',
                        club: d.location || d.club || d.sede || 'Barcelona',
                        registered: reg,
                        max,
                        free
                    };
                };

                pulse.openAmericanas = (amSnap.docs || []).map(d => mapEvent(d, 'Americana'));
                pulse.openEntrenos = (entSnap.docs || []).map(d => mapEvent(d, 'Entreno'));
                pulse.lowFillEvents = [...pulse.openAmericanas, ...pulse.openEntrenos]
                    .filter(e => e.free > 0)
                    .sort((a, b) => b.free - a.free);
            } catch (err) {
                console.warn('⚠️ [Community 2.0] Error leyendo pulso real:', err.message);
            }

            this.livePulse = pulse;
            this._notify();
            return pulse;
        }

        // ========================================================
        // 3. GENERACIÓN CON GEMINI API + MOTOR INTELIGENTE NATIVO
        // ========================================================
        async _callGemini(prompt) {
            const key = await this.getGeminiApiKey();
            if (!key) return null;

            const models = ['gemini-2.0-flash', 'gemini-1.5-flash'];
            for (const model of models) {
                try {
                    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`;
                    const res = await fetch(url, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            contents: [{ parts: [{ text: prompt }] }],
                            generationConfig: { temperature: 0.8, maxOutputTokens: 900 }
                        })
                    });
                    if (!res.ok) continue;
                    const json = await res.json();
                    const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
                    if (text && text.trim()) return text.trim();
                } catch (e) {
                    console.warn(`[Community 2.0] Gemini (${model}) fallback:`, e.message);
                }
            }
            return null;
        }

        _buildLocalDeliverable(agent, missionPrompt, pulse) {
            const dna = this.brandDNA;
            const handle = dna.instagramHandle || '@somospadelbarcelona';
            const founder = dna.founderName || 'Alex';
            const topEvent = (pulse && pulse.lowFillEvents && pulse.lowFillEvents[0]) || null;
            const eventRef = topEvent
                ? `${topEvent.kind} "${topEvent.name}" (${topEvent.date || 'próxima fecha'} · ${topEvent.club}, quedan ${topEvent.free} plazas)`
                : 'las próximas Americanas y Entrenos en Barcelona';
            const focus = missionPrompt && missionPrompt.trim()
                ? missionPrompt.trim()
                : `Potenciar ${handle}, tu marca personal y llenar ${eventRef}`;

            if (agent.id === 'ig_luna') {
                return {
                    title: `🎬 Guion Reel Viral · ${handle}`,
                    format: 'Reel 35s',
                    channel: 'instagram',
                    body: `🎯 FOCO: ${focus}\n\n🪝 GANCHO (0-3s · texto en pantalla):\n"Así se vive una americana REAL de pádel en Barcelona (y por qué la gente repite cada semana)"\n\n🎥 ESCENA 1 (3-12s):\nPlano dinámico entrando a pista + choque de palas + marcador en vivo desde la App SomosPadel.\nVoz en off (${founder}): "En Barcelona hay mil sitios para jugar, pero encontrar tu nivel exacto y buen rollo es otra historia."\n\n🎥 ESCENA 2 (12-26s):\n3 clips rápidos de puntos buenos + risas en el cambio de pista + pantalla del ranking ELO Pro.\nTexto en pantalla: "✅ Nivel equilibrado · ✅ Rotaciones automáticas · ✅ Comunidad real"\n\n🔥 CIERRE & CTA (26-35s):\n${founder} a cámara: "Esta semana tenemos ${eventRef}. ¿Te vienes a probar?"\nCTA en descripción: "${dna.ctaMain}"\n\n🏷️ HASHTAGS:\n${dna.hashtags}`
                };
            }
            if (agent.id === 'ig_kai') {
                return {
                    title: `📱 Secuencia de 4 Stories · ${handle}`,
                    format: 'Stories 24h',
                    channel: 'instagram',
                    body: `🎯 OBJETIVO: ${focus}\n\nSTORY 1 (Enganche · Encuesta):\nFoto pista iluminada en Barcelona.\nTexto: "¿Esta semana toca subir nivel ELO o solo pasarlo bien?"\nEncuesta: [🔥 A competir] / [🍻 Buen rollo + pádel]\n\nSTORY 2 (Prueba social):\nCaptura de la comunidad (${pulse?.totalPlayers || '+200'} jugadores activos en la App SomosPadel BCN).\nTexto: "Cuando la gente prueba el formato con rotaciones automáticas... ya no vuelve atrás."\n\nSTORY 3 (Urgencia real):\nDestacado de ${eventRef}.\nSticker cuenta atrás + enlace directo a la App.\n\nSTORY 4 (Marca Personal · Cercanía):\nSelfie rápido de ${founder} en el club:\n"Si es tu primera vez en ${handle}, escríbeme 'PADEL' por DM y te busco tu nivel ideal."`
                };
            }
            if (agent.id === 'pb_aura' || agent.id === 'pb_echo') {
                return {
                    title: `✨ Post / Guion de Marca Personal (${founder})`,
                    format: 'Marca Personal',
                    channel: 'marca_personal',
                    body: `🎯 TEMA: ${focus}\n\n🎙️ GUION A CÁMARA (40 segundos · Estilo auténtico):\n"Mucha gente me pregunta qué hace diferente a SomosPadel Barcelona.\nNo es solo reservar una pista. Eso lo hace cualquiera.\nLo difícil es crear un sitio en Barcelona donde llegas solo, te mezclas con gente de tu mismo nivel, compites con un sistema justo y acabas haciendo amigos.\nPor eso construimos nuestra propia App y comunidad en ${handle}: para que tú solo tengas que traer la pala y las ganas.\nSi quieres vivirlo desde dentro esta semana, te dejo el enlace en mi perfil. ¡Nos vemos en pista!"\n\n✍️ COPY PARA DESCRIPCIÓN:\nConstruir comunidad en Barcelona no va de suerte, va de cuidar cada detalle en pista. 🎾⚡\nComenta "BCN" y te paso el acceso a la App.\n\n${dna.hashtags}`
                };
            }
            if (agent.id === 'app_pulse') {
                return {
                    title: `📣 Comunicado In-App / Push Comunidad`,
                    format: 'Push + Comunicado',
                    channel: 'app_push',
                    body: `TÍTULO PUSH: 🎾 ¡Plazas abiertas en Barcelona! ¿Listo para sumar puntos?\n\nMENSAJE COMUNIDAD:\n¡Familia SomosPadel BCN! 🔥\nEsta semana venimos con todo: tenemos abierto ${eventRef}.\nRecuerda que puedes consultar tu evolución ELO, apuntarte en 1 clic y seguir los resultados en directo desde la App.\n\n👉 Entra ahora en Inscripciones y asegura tu pista antes de que se llenen.\n¡Nos vemos en el 20x10! — ${founder} & Equipo ${handle}`
                };
            }
            if (agent.id === 'gr_vortex') {
                return {
                    title: `⚡ Campaña Exprés Llenado de Pistas`,
                    format: 'WhatsApp + Story',
                    channel: 'ventas',
                    body: `📊 DIAGNÓSTICO VORTEX:\nEvento prioritario detectado: ${eventRef}.\nJugadores en base de datos: ${pulse?.totalPlayers || 'Activos'}.\n\n📲 MENSAJE WHATSAPP LISTO PARA GRUPOS:\n"🚨 ¡ÚLTIMAS PLAZAS EN BARCELONA! 🎾\nPara ${eventRef}.\n✅ Partidos equilibrados por nivel ELO\n✅ Rotaciones dinámicas + clasificación en vivo\n✅ Ambiente top ${handle}\nReserva tu plaza en 10 segundos en la App SomosPadel BCN 👇"\n\n🎯 ACCIÓN RECOMENDADA:\n1) Publicar Story con cuenta atrás hoy a las 19:30h.\n2) Enviar este mensaje al grupo de WhatsApp + Push In-App.`
                };
            }
            if (agent.id === 'gr_solar') {
                return {
                    title: `🛍️ Campaña Tienda & Propuesta Patrocinadores`,
                    format: 'Comercial BCN',
                    channel: 'ventas',
                    body: `🎯 FOCO: ${focus}\n\n🛍️ IMPACTO TIENDA SOMOSPADEL:\nPost carrusel / Story enseñando equipación oficial en pista real con código de comunidad para jugadores inscritos esta semana.\n\n🤝 PITCH CORTO PARA PATROCINADORES / CLUBS BCN:\n"Hola, soy ${founder}, fundador de SomosPadel Barcelona (${handle}). Movemos una comunidad activa de ${pulse?.totalPlayers || '+200'} jugadores semanales con App propia, ranking en vivo y presencia diaria en Instagram. Nos encantaría proponeros una colaboración de marca en nuestras próximas americanas en Barcelona."`
                };
            }
            return {
                title: `${agent.avatar} Entregable ${agent.name} · ${agent.role}`,
                format: 'Estrategia IA',
                channel: agent.channel || 'estrategia',
                body: `🎯 MISIÓN: ${focus}\n\n📋 PLAN DE ACCIÓN (${agent.name}):\n1. Alinear comunicación semanal entre ${handle}, tu Marca Personal (${founder}) y la App SomosPadel.\n2. Priorizar contenido visual real en pista sobre ${eventRef}.\n3. Medir conversión semanal: visitas al perfil -> registros en App -> plazas llenas.\n\n✅ Siguiente paso recomendado: aprobar las piezas generadas en la Fábrica de Contenido y publicar hoy en franja 19:00-21:00h (pico Barcelona).`
            };
        }

        async _saveDeliverable(item) {
            this.contentItems.unshift(item);
            if (this.contentItems.length > 60) this.contentItems = this.contentItems.slice(0, 60);
            this._saveLocal(STORAGE_CONTENT_KEY, this.contentItems);

            if (window.db) {
                try {
                    await window.db.collection('community_20_content').doc(item.id).set(item);
                } catch (e) {
                    console.warn('⚠️ [Community 2.0] Guardado solo local:', e.message);
                }
            }
            this._notify();
        }

        async _executeSingleAgent(agent, missionPrompt, pulse) {
            this.setAgentStatus(agent.id, 'working');
            this.addLog(agent.id, `Iniciando producción (${agent.specialty})...`, 'work');

            // Pequeño pulso visual para que se perciba el trabajo ordenado de la jerarquía
            await new Promise(r => setTimeout(r, 350));

            const dna = this.brandDNA;
            const topEvent = pulse?.lowFillEvents?.[0];
            const aiPrompt = `Eres ${agent.name}, ${agent.role} dentro de la empresa autónoma "Community Somos 2.0" del grupo SomosPadel Barcelona (${dna.instagramHandle}).
Fundador / Marca personal: ${dna.founderName} (${dna.city}).
Tono de marca: ${dna.tone}.
CTA principal: ${dna.ctaMain}.
Hashtags base: ${dna.hashtags}.
Datos reales de la App ahora mismo: ${pulse?.totalPlayers || 0} jugadores registrados; evento prioritario: ${topEvent ? `${topEvent.kind} ${topEvent.name} en ${topEvent.club} (${topEvent.free} plazas libres)` : 'próximas americanas y entrenos en Barcelona'}.

MISIÓN ASIGNADA POR EL COORDINADOR: "${missionPrompt || 'Mejorar marca personal del fundador, hacer crecer @somospadelbarcelona y llenar las próximas americanas'}".
TU ESPECIALIDAD: ${agent.specialty}.

Responde en español, directo, accionable, listo para copiar y publicar hoy mismo (máximo 220 palabras, formato limpio con emojis profesionales).`;

            const geminiText = await this._callGemini(aiPrompt);
            const fallback = this._buildLocalDeliverable(agent, missionPrompt, pulse);

            const deliverable = {
                id: 'c20_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
                title: fallback.title,
                format: fallback.format,
                channel: agent.channel || fallback.channel,
                agentId: agent.id,
                agentName: `${agent.avatar} ${agent.name}`,
                agentRole: agent.role,
                body: geminiText || fallback.body,
                engineUsed: geminiText ? 'Gemini IA' : 'Motor Somos 2.0',
                status: 'draft', // 'draft' | 'approved' | 'published'
                mission: missionPrompt || 'Ciclo Autónomo Semanal',
                createdAt: new Date().toISOString()
            };

            await this._saveDeliverable(deliverable);
            this.setAgentStatus(agent.id, 'done', true);
            this.addLog(agent.id, `Entregable listo: "${deliverable.title}" (${deliverable.engineUsed}).`, 'success');
            return deliverable;
        }

        // ========================================================
        // 4. ORQUESTACIÓN JERÁRQUICA (JEFAZO -> COORDINADOR -> EQUIPOS)
        // ========================================================
        async runAutonomousCycle(missionPrompt = '', selectedAgentIds = null) {
            if (this.isRunning) return;
            this.isRunning = true;
            this.activeStepLabel = '👑 NEXUS (CEO) analizando estrategia y datos reales...';
            this._notify();

            try {
                // FASE 1: EL JEFAZO (CEO)
                this.setAgentStatus('ceo_nexus', 'working');
                this.addLog('ceo_nexus', `Nueva directriz ejecutiva: "${missionPrompt || 'Ciclo autónomo de crecimiento SomosPadel Barcelona + Marca Personal'}".`, 'ceo');
                const pulse = await this.fetchLiveAppPulse();
                await new Promise(r => setTimeout(r, 350));
                this.setAgentStatus('ceo_nexus', 'done', true);

                // FASE 2: EL COORDINADOR (ORION)
                this.activeStepLabel = '🧠 ORION (Coordinador) repartiendo misiones por departamento...';
                this.setAgentStatus('coord_orion', 'working');

                const allWorkers = [];
                ORG_HIERARCHY.departments.forEach(dep => {
                    dep.agents.forEach(ag => {
                        const isEnabled = this.agentStates[ag.id]?.enabled !== false;
                        if (selectedAgentIds) {
                            if (selectedAgentIds.includes(ag.id)) allWorkers.push(ag);
                        } else if (isEnabled) {
                            allWorkers.push(ag);
                        }
                    });
                });

                // Si es ciclo completo sin filtro, elegir 1 agente clave por departamento (4 entregables de alto impacto)
                const workersToRun = selectedAgentIds
                    ? allWorkers
                    : ['ig_luna', 'pb_aura', 'app_pulse', 'gr_vortex']
                        .map(id => allWorkers.find(a => a.id === id))
                        .filter(Boolean);

                this.addLog('coord_orion', `Pulso App leído (${pulse.totalPlayers} jugadores, ${pulse.openAmericanas.length} americanas abiertas). Activando ${workersToRun.length} especialistas en cascada...`, 'coord');
                await new Promise(r => setTimeout(r, 300));
                this.setAgentStatus('coord_orion', 'done', true);

                // FASE 3: DEPARTAMENTOS Y TRABAJADORES
                const results = [];
                for (const worker of workersToRun) {
                    this.activeStepLabel = `${worker.avatar} ${worker.name} (${worker.role}) generando entregable...`;
                    this._notify();
                    const item = await this._executeSingleAgent(worker, missionPrompt, pulse);
                    results.push(item);
                }

                // FASE 4: CIERRE DEL JEFAZO
                this.activeStepLabel = '👑 NEXUS revisando y validando producción...';
                this.addLog('ceo_nexus', `Ciclo completado con éxito: ${results.length} piezas nuevas listas en la Fábrica de Contenido.`, 'ceo');
                this.brandDNA.lastAutopilotRun = new Date().toISOString();
                this._saveLocal(STORAGE_BRAND_KEY, this.brandDNA);
                this._saveConfigToFirestore();
                return results;
            } finally {
                this.isRunning = false;
                this.activeStepLabel = '';
                this._notify();
            }
        }

        async updateContentStatus(itemId, newStatus) {
            const idx = this.contentItems.findIndex(i => i.id === itemId);
            if (idx === -1) return;
            this.contentItems[idx].status = newStatus;
            this._saveLocal(STORAGE_CONTENT_KEY, this.contentItems);
            if (window.db) {
                try {
                    await window.db.collection('community_20_content').doc(itemId).set({ status: newStatus }, { merge: true });
                } catch (e) { /* ignore */ }
            }
            this._notify();
        }

        async deleteContent(itemId) {
            this.contentItems = this.contentItems.filter(i => i.id !== itemId);
            this._saveLocal(STORAGE_CONTENT_KEY, this.contentItems);
            if (window.db) {
                try {
                    await window.db.collection('community_20_content').doc(itemId).delete();
                } catch (e) { /* ignore */ }
            }
            this._notify();
        }

        async _ensureWriteSession() {
            if (window.firebase && firebase.auth && !firebase.auth().currentUser) {
                if (window.AdminAuth && typeof window.AdminAuth.ensureFirebaseAdminSession === 'function') {
                    await window.AdminAuth.ensureFirebaseAdminSession();
                } else {
                    await firebase.auth().signInAnonymously().catch(() => {});
                }
            }
        }

        async publishAsAppBroadcast(itemId) {
            const item = this.contentItems.find(i => i.id === itemId);
            if (!item || !window.db) throw new Error('Firestore no disponible');

            await this._ensureWriteSession();

            const timestamp = (window.firebase && firebase.firestore && firebase.firestore.FieldValue && firebase.firestore.FieldValue.serverTimestamp)
                ? firebase.firestore.FieldValue.serverTimestamp()
                : new Date();

            const broadcastPayload = {
                title: item.title,
                body: item.body,
                message: item.body,
                url: 'dashboard',
                timestamp,
                createdAt: new Date().toISOString(),
                authorName: `${this.brandDNA.founderName || 'SomosPadel'} (Community 2.0)`,
                createdBy: (window.firebase && firebase.auth && firebase.auth().currentUser && firebase.auth().currentUser.uid) || 'super_admin',
                status: 'published',
                type: 'broadcast',
                source: 'community_somos_20',
                active: true
            };

            const bRef = await window.db.collection('broadcasts').add(broadcastPayload);
            const broadcastId = bRef ? bRef.id : ('bc_' + Date.now());

            // Fan-out a la campana 🔔 (players/{id}/notifications) para que todos los jugadores lo vean en la App
            let notifiedCount = 0;
            try {
                const playersSnap = await window.db.collection('players').get();
                if (!playersSnap.empty) {
                    const batches = [];
                    let batch = window.db.batch();
                    let count = 0;
                    playersSnap.docs.forEach(pDoc => {
                        if (pDoc.data() && pDoc.data().isSessionAdmin) return;
                        const nRef = window.db.collection('players').doc(pDoc.id).collection('notifications').doc();
                        batch.set(nRef, {
                            title: item.title,
                            body: item.body,
                            read: false,
                            timestamp,
                            icon: 'bullhorn',
                            type: 'broadcast',
                            data: { url: 'dashboard', broadcastId, type: 'broadcast' }
                        });
                        count++;
                        notifiedCount++;
                        if (count >= 450) {
                            batches.push(batch.commit());
                            batch = window.db.batch();
                            count = 0;
                        }
                    });
                    if (count > 0) batches.push(batch.commit());
                    await Promise.all(batches);
                }
            } catch (fanErr) {
                console.warn('⚠️ [Community 2.0] Aviso en fan-out de notificaciones:', fanErr.message);
            }

            const idx = this.contentItems.findIndex(i => i.id === itemId);
            if (idx !== -1) {
                this.contentItems[idx].publishedBroadcastId = broadcastId;
                this.contentItems[idx].status = 'published';
                this._saveLocal(STORAGE_CONTENT_KEY, this.contentItems);
            }
            if (window.db) {
                try {
                    await window.db.collection('community_20_content').doc(itemId).set({ status: 'published', publishedBroadcastId: broadcastId }, { merge: true });
                } catch (e) {}
            }
            this._notify();
            this.addLog('app_pulse', `Comunicado enviado a la campana 🔔 de la App (${notifiedCount} jugadores): "${item.title}".`, 'success');
            return { broadcastId, notifiedCount };
        }

        async publishAsBlogPost(itemId) {
            const item = this.contentItems.find(i => i.id === itemId);
            if (!item || !window.db) throw new Error('Firestore no disponible');

            await this._ensureWriteSession();

            const postId = 'c20_blog_' + Date.now();
            const cleanText = String(item.body || '').replace(/\n+/g, ' ').trim();
            const snippet = cleanText.length > 155 ? cleanText.slice(0, 155) + '...' : cleanText;
            const isPersonal = item.channel === 'marca_personal';
            const isIg = item.channel === 'instagram';

            const postData = {
                id: postId,
                title: item.title,
                snippet,
                summary: snippet,
                content: item.body,
                category: isPersonal ? '👑 MARCA PERSONAL' : (isIg ? '📱 INSTAGRAM BCN' : '🎾 COMUNIDAD BCN'),
                catColor: isPersonal ? '#a855f7' : (isIg ? '#e1306c' : '#CCFF00'),
                emoji: isPersonal ? '👑' : (isIg ? '🎬' : '🎾'),
                imgGrad: isPersonal
                    ? 'linear-gradient(135deg, #7c3aed 0%, #c084fc 100%)'
                    : (isIg ? 'linear-gradient(135deg, #e1306c 0%, #f97316 100%)' : 'linear-gradient(135deg, #CCFF00 0%, #84cc16 100%)'),
                readTime: '2 min',
                author: this.brandDNA.founderName || 'SomosPadel Barcelona',
                image: 'img/blog_court_night.png',
                imageUrl: 'img/blog_court_night.png',
                date: 'Hoy',
                timestamp: Date.now(),
                source: 'community_somos_20',
                published: true
            };

            await window.db.collection('blog_posts').doc(postId).set(postData, { merge: true });
            const idx = this.contentItems.findIndex(i => i.id === itemId);
            if (idx !== -1) {
                this.contentItems[idx].publishedBlogId = postId;
                this.contentItems[idx].status = 'published';
                this._saveLocal(STORAGE_CONTENT_KEY, this.contentItems);
            }
            if (window.db) {
                try {
                    await window.db.collection('community_20_content').doc(itemId).set({ status: 'published', publishedBlogId: postId }, { merge: true });
                } catch (e) {}
            }
            this._notify();
            this.addLog('app_chrono', `Noticia destacada publicada en la portada/Blog de la App: "${item.title}" (ID: ${postId}).`, 'success');
            return postData;
        }
    }

    window.COMMUNITY_20_ORG = ORG_HIERARCHY;
    window.CommunitySomos20 = new CommunitySomos20Engine();
    console.log('🚀 [Community Somos 2.0] Empresa Multi-Agente IA inicializada.');
})();
