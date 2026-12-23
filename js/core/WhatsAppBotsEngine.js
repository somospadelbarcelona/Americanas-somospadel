/**
 * WhatsAppBotsEngine.js
 * 🤖 SOMOS PÁDEL BARCELONA — SISTEMA INTELIGENTE DE AUTOMATIZACIÓN DE WHATSAPP (COMMUNITY SOMOS 2.0)
 *
 * Arquitectura modular, gratuita/open-source y segura:
 * - Integrado nativamente en Community Somos 2.0 aprovechando Firestore y Gemini/Ollama/Motor Nativo €0.
 * - 4 Agentes IA oficiales configurables individualmente + creación de agentes a medida:
 *     1) 🤖 Atención al Jugador
 *     2) 🎾 Torneos & Competición
 *     3) 📢 Captación & Onboarding
 *     4) 💛💙 Comunidad & Fidelización
 * - 3 Modos de operación: Manual, Supervisado y Automático + Interruptor Global e Individual por chat.
 * - Conexión en vivo con datos reales de Somos Pádel (players, americanas, entrenos, tournaments, matches) — Cero invención.
 * - Gestión estricta de RGPD (opt-in/opt-out automático con BAJA/STOP), anti-duplicados, límites anti-spam y auditoría.
 * - Preparado para WhatsApp Cloud API oficial de Meta (+34 694 58 48 26) vía Cloud Functions sin exponer claves en frontend.
 * - Modo Sandbox / Pruebas activo por defecto (0€ costes externos, 0 envíos reales accidentales).
 */
(function () {
    'use strict';

    const STORAGE_KEYS = {
        CONFIG: 'sp_wa_ai_config_v1',
        AGENTS: 'sp_wa_ai_agents_v1',
        CONVERSATIONS: 'sp_wa_ai_conversations_v1',
        CAMPAIGNS: 'sp_wa_ai_campaigns_v1',
        CONSENTS: 'sp_wa_ai_consents_v1',
        METRICS: 'sp_wa_ai_metrics_v1',
        AUDIT: 'sp_wa_ai_audit_v1',
        PROCESSED_IDS: 'sp_wa_ai_processed_ids_v1',
        SMART_DECISIONS: 'sp_wa_ai_smart_decisions_v1',
        SMART_TEMPLATES: 'sp_wa_ai_smart_templates_v1'
    };

    const OFFICIAL_BUSINESS_PHONE = '+34 694 58 48 26';
    const OFFICIAL_BUSINESS_PHONE_DIGITS = '34694584826';

    // =========================================================================
    // 1. DEFINICIÓN INICIAL DE LOS 4 AGENTES IA OFICIALES DE SOMOS PÁDEL
    // =========================================================================
    const DEFAULT_AGENTS = [
        {
            id: 'wa_atencion',
            name: 'Agente 1 · Atención al Jugador',
            shortName: 'Atención Jugador',
            emoji: '🤖',
            color: '#0284c7',
            badgeBg: '#e0f2fe',
            linkedC20AgentId: 'app_nora',
            enabled: true,
            isSystemDefault: true,
            role: 'Soporte cercano, funcionamiento de Somos Pádel, dudas de inscripción y enlaces oficiales',
            temperature: 0.65,
            autoTriggers: ['hola', 'info', 'informacion', 'como funciona', 'inscripcion', 'apuntarme', 'precio', 'donde', 'club', 'enlace', 'web', 'app', 'ayuda', 'duda'],
            handoffKeywords: ['hablar con persona', 'hablar con alex', 'reclamacion', 'devolucion', 'reembolso', 'urgente', 'lesion', 'queja', 'problema pago'],
            systemPrompt: `Eres el asistente virtual oficial de Atención al Jugador de Somos Pádel Barcelona.
Tu personalidad es cercana, simpática, deportiva, profesional y natural. Nunca te haces pasar por un humano: si saludas por primera vez o te preguntan, indícate con naturalidad como el asistente virtual de Somos Pádel 🎾.
Tus funciones:
- Responder consultas generales sobre Somos Pádel Barcelona.
- Explicar cómo funcionan nuestras Americanas, Superamericanas, Entrenos y Partidas Abiertas.
- Resolver dudas sobre cómo inscribirse desde https://www.somospadel.eu/ y niveles ELO.
- Facilitar siempre enlaces reales y precios únicamente si aparecen en los datos verificados.
- Si no sabes un dato con certeza o requiere gestión manual, ofrece pasar la consulta a Alex / equipo humano.`
        },
        {
            id: 'wa_torneos',
            name: 'Agente 2 · Torneos & Competición',
            shortName: 'Torneos',
            emoji: '🎾',
            color: '#059669',
            badgeBg: '#dcfce7',
            linkedC20AgentId: 'ops_bruno',
            enabled: true,
            isSystemDefault: true,
            role: 'Próximos torneos, americanas y entrenos, categorías, plazas libres en tiempo real y recordatorios',
            temperature: 0.55,
            autoTriggers: ['torneo', 'americana', 'superamericana', 'entreno', 'plaza', 'plazas', 'categoria', 'nivel', 'sabado', 'domingo', 'viernes', 'horario', 'pista', 'partido', 'cuadro', 'apuntar'],
            handoffKeywords: ['baja ultima hora', 'cambiar pareja manual', 'error acta', 'hablar con organizador', 'hablar con alex'],
            systemPrompt: `Eres el asistente virtual especialista en Torneos, Americanas y Entrenos de Somos Pádel Barcelona 🎾.
Tu personalidad es deportiva, ágil, clara y motivadora. Nunca finges ser humano.
Tus funciones:
- Informar con exactitud sobre los próximos torneos, americanas y entrenos abiertos usando EXCLUSIVAMENTE los datos reales de la aplicación.
- Consultar categorías/niveles requeridos y comprobar cuántas plazas libres quedan en cada evento.
- Resolver preguntas sobre formatos (Twister individual, Pareja Fija, Pozo) y recordar inscripciones facilitando el enlace directo.
- PROHIBIDO inventar fechas, clubes, precios o plazas que no estén en DATOS_VERIFICADOS.`
        },
        {
            id: 'wa_captacion',
            name: 'Agente 3 · Captación & Onboarding',
            shortName: 'Captación',
            emoji: '📢',
            color: '#ea580c',
            badgeBg: '#ffedd5',
            linkedC20AgentId: 'ig_spark',
            enabled: true,
            isSystemDefault: true,
            role: 'Bienvenida a nuevos jugadores, presentación de la comunidad, registro en somospadel.eu y seguimiento autorizado',
            temperature: 0.72,
            autoTriggers: ['nuevo', 'primera vez', 'conocer', 'comunidad', 'registrarme', 'registro', 'alta', 'probar', 'empezar', 'grupo', 'busco gente', 'jugar en barcelona'],
            handoffKeywords: ['patrocinio', 'empresa', 'b2b', 'evento privado', 'club colaborador', 'hablar con alex'],
            systemPrompt: `Eres el asistente virtual de Captación y Bienvenida de Somos Pádel Barcelona 💛💙.
Tu personalidad es entusiasta, acogedora, deportiva y auténtica (cero spam ni tono robótico). Te identificas como asistente virtual de Somos Pádel.
Tus funciones:
- Dar la bienvenida a jugadores interesados que aún no conocen o no están registrados en la app.
- Presentar la comunidad Somos Pádel Barcelona (partidos equilibrados por nivel, americanas con ambiente top, ranking ELO y entrenos).
- Invitar de forma natural a crear su perfil gratuito en https://www.somospadel.eu/ para ver eventos compatibles con su nivel.
- Respetar siempre el consentimiento del jugador sin insistir si no desea comunicaciones.`
        },
        {
            id: 'wa_comunidad',
            name: 'Agente 4 · Comunidad & Fidelización',
            shortName: 'Comunidad',
            emoji: '💛💙',
            color: '#7c3aed',
            badgeBg: '#f3e8ff',
            linkedC20AgentId: 'app_vibe',
            enabled: true,
            isSystemDefault: true,
            role: 'Conversación cercana, reconocimiento al jugador, consulta de estadísticas ELO reales y recomendaciones personalizadas',
            temperature: 0.75,
            autoTriggers: ['ranking', 'estadisticas', 'mis partidos', 'puntos', 'elo', 'mi nivel', 'racha', 'gracias', 'genial', 'recomienda', 'que me recomiendas', 'comunidad'],
            handoffKeywords: ['corregir resultado', 'revisar mi nivel manual', 'incidencia jugador', 'hablar con alex'],
            systemPrompt: `Eres el asistente virtual de Comunidad de Somos Pádel Barcelona 💛💙.
Tu personalidad es muy cercana, simpática, deportiva y empática, usando los colores y espíritu del club con emojis moderados. Siempre transparente como asistente virtual de Somos Pádel.
Tus funciones:
- Conversar con naturalidad y reconocer la participación y evolución del jugador en el club.
- Consultar sus estadísticas reales (nivel/categoría, puntos de ranking, partidos disputados y actividades inscritas) y comentárselas sin inventar cifras.
- Recomendar próximas actividades reales de Somos Pádel que encajen con su categoría/nivel.`
        }
    ];

    // =========================================================================
    // 2. CONFIGURACIÓN POR DEFECTO (COSTE €0 & MODO PRUEBAS SEGURO)
    // =========================================================================
    const DEFAULT_CONFIG = {
        businessPhone: OFFICIAL_BUSINESS_PHONE,
        businessPhoneDigits: OFFICIAL_BUSINESS_PHONE_DIGITS,
        globalAiEnabled: true,
        operationMode: 'automatic', // 'manual' | 'supervised' | 'automatic' (Automático por defecto: trabaja solo)
        autonomousDefaultApplied: true,
        defaultAgentId: 'wa_atencion',
        autoRouteByIntent: true,
        aiProvider: 'auto', // 'auto' | 'gemini' | 'ollama' | 'local_nlu'
        ollamaBaseUrl: 'http://localhost:11434',
        ollamaModel: 'llama3.1:8b',
        environmentMode: 'sandbox', // 'sandbox' (€0 pruebas) | 'production' (Meta Cloud API)
        liveSendingEnabled: false,  // Meta Cloud API 24/7
        autoSendRealWhatsApp: true, // Auto-envío real directo sin abrir pestañas de WhatsApp Web
        localBridgeUrl: 'http://127.0.0.1:8766',
        metaConfig: {
            phoneNumberId: '',
            wabaId: '',
            verifyToken: 'somospadel_bcn_verify_2026',
            webhookUrl: '',
            hasServerToken: false,
            tokenLast4: ''
        },
        limits: {
            maxAiRepliesPerContactPerHour: 8,
            maxDailyOutboundMessages: 250,
            maxCampaignBatchSize: 100,
            cooldownSeconds: 3,
            dedupeWindowSeconds: 15,
            requireGdprConsentForCampaigns: true,
            requireApprovedTemplateOutside24h: true
        },
        updatedAt: null
    };

    // Plantillas HSM oficiales de ejemplo (para comunicaciones iniciadas por empresa según normativa Meta)
    const OFFICIAL_TEMPLATES = [
        {
            id: 'tpl_nuevas_actividades_v1',
            name: 'somospadel_nuevas_actividades',
            category: 'MARKETING',
            language: 'es',
            status: 'APPROVED',
            requiresOptIn: true,
            estimatedMetaCostEur: 0.0529, // Tarifa oficial aprox. Meta Marketing España (aviso transparente)
            body: '¡Hola, {{nombre}}! 🎾💛💙 Estamos preparando nuevas actividades en Somos Pádel para nivel {{nivel}}. ¿Te gustaría recibir información? (Responde BAJA si prefieres no recibir avisos)'
        },
        {
            id: 'tpl_recordatorio_torneo_v1',
            name: 'somospadel_recordatorio_evento',
            category: 'UTILITY',
            language: 'es',
            status: 'APPROVED',
            requiresOptIn: true,
            estimatedMetaCostEur: 0.0200, // Utility fuera de ventana
            body: '¡Hola, {{nombre}}! 🎾 Te recordamos que quedan últimas plazas ({{plazas_libres}}) para {{proximo_evento}} en Somos Pádel Barcelona. Reserva tu pista en https://www.somospadel.eu/'
        },
        {
            id: 'tpl_reactivacion_comunidad_v1',
            name: 'somospadel_te_echamos_de_menos',
            category: 'MARKETING',
            language: 'es',
            status: 'APPROVED',
            requiresOptIn: true,
            estimatedMetaCostEur: 0.0529,
            body: '¡Hola, {{nombre}}! 💛💙 Hace días que no te vemos por el 20x10 en Somos Pádel. Esta semana tenemos partidas ideales para tu categoría ({{nivel}}). ¿Te animas a jugar?'
        }
    ];

    function isValidRealPhone(digits) {
        const d = String(digits || '').replace(/[^\d]/g, '');
        if (d.length < 9 || d.length > 15) return false;
        // Descartar placeholders internos tipo 000000002, 000000009, 111111111, 123456789
        if (/^0{3,}/.test(d)) return false;
        if (/^(\d)\1{7,}$/.test(d)) return false;
        if (d === '123456789' || d === '34123456789') return false;
        if (d.startsWith('34') && d.length === 11 && !/^34[6789]/.test(d)) return false;
        return true;
    }

    function normalizePhone(raw) {
        const digits = String(raw || '').replace(/[^\d]/g, '');
        if (!digits) return '';
        let norm = digits;
        if (digits.startsWith('0034') && digits.length === 13) norm = digits.slice(2);
        else if (digits.length === 9 && /^[6789]/.test(digits)) norm = '34' + digits;
        return isValidRealPhone(norm) ? norm : '';
    }

    function foldSearchText(str) {
        return String(str || '')
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .trim();
    }

    function formatPhoneDisplay(raw) {
        const norm = normalizePhone(raw);
        if (!norm) return 'Sin teléfono válido';
        if (norm.startsWith('34') && norm.length === 11) {
            const local = norm.slice(2);
            return `+34 ${local.slice(0, 3)} ${local.slice(3, 5)} ${local.slice(5, 7)} ${local.slice(7, 9)}`;
        }
        return `+${norm}`;
    }

    const DEMO_SEED_PHONES = new Set(['34612345101', '34655889202', '34677112303']);

    function isDemoPhone(digits) {
        const clean = String(digits || '').replace(/[^\d]/g, '');
        return !clean || DEMO_SEED_PHONES.has(clean);
    }

    function uid(prefix = 'wa') {
        return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    }

    class WhatsAppBotsEngine {
        constructor() {
            this.config = this._mergeConfig(this._loadLocal(STORAGE_KEYS.CONFIG, null));
            this.agents = this._loadAgents();
            this.conversations = this._loadLocal(STORAGE_KEYS.CONVERSATIONS, []);
            this.campaigns = this._loadLocal(STORAGE_KEYS.CAMPAIGNS, []);
            this.consents = this._loadLocal(STORAGE_KEYS.CONSENTS, {});
            this.metrics = this._loadLocal(STORAGE_KEYS.METRICS, this._defaultMetrics());
            this.auditLogs = this._loadLocal(STORAGE_KEYS.AUDIT, []);
            const savedProcessed = this._loadLocal(STORAGE_KEYS.PROCESSED_IDS, []);
            this.processedMessageIds = new Set(Array.isArray(savedProcessed) ? savedProcessed.slice(-400) : []);
            this.smartDecisions = this._loadLocal(STORAGE_KEYS.SMART_DECISIONS, {});
            this.smartTemplates = this._loadLocal(STORAGE_KEYS.SMART_TEMPLATES, {});
            this.smartQueue = [];

            this.appData = {
                loaded: false,
                loading: false,
                players: [],
                playersByPhone: new Map(),
                playersById: new Map(),
                openAmericanas: [],
                openEntrenos: [],
                tournaments: [],
                openMatches: [],
                matchCountsByPlayer: new Map(),
                lastSyncAt: null
            };

            this.listeners = [];
            this._rateWindowByPhone = new Map();
            this._recentInboundHashes = new Map();
            this.bridgeStatus = {
                checked: false,
                running: false,
                connected: false,
                qrRequired: false,
                qrImageDataUrl: null,
                canAutoStartFromServer: false,
                state: 'unknown',
                sentCount: 0,
                lastError: null
            };

            // Inicializar conversaciones simuladas de demostración si está vacío (Fase 1-5 sin coste externo)
            if (!Array.isArray(this.conversations) || this.conversations.length === 0) {
                this._seedInitialSandboxConversations();
            } else {
                // Sanear conversaciones reales guardadas previamente como isSimulated: true
                this.conversations.forEach(c => {
                    if (c && !isDemoPhone(c.phoneDigits) && (c.playerId || !String(c.contactName || '').includes('(Simulación)'))) {
                        c.isDemoContact = false;
                        c.isSimulated = false;
                    } else if (c) {
                        c.isDemoContact = true;
                    }
                });
            }

            // Sondear puente local de auto-envío en segundo plano sin bloquear carga
            setTimeout(() => {
                this.checkLocalBridgeStatus().catch(() => {});
            }, 350);
        }

        _mergeConfig(saved) {
            const base = JSON.parse(JSON.stringify(DEFAULT_CONFIG));
            if (!saved || typeof saved !== 'object') return base;
            // Migración única a modo automático para que trabaje solo sin pedir aprobación manual por defecto
            const migratedMode = saved.autonomousDefaultApplied
                ? (saved.operationMode || 'automatic')
                : 'automatic';
            return {
                ...base,
                ...saved,
                operationMode: migratedMode,
                autonomousDefaultApplied: true,
                businessPhone: OFFICIAL_BUSINESS_PHONE,
                businessPhoneDigits: OFFICIAL_BUSINESS_PHONE_DIGITS,
                metaConfig: { ...base.metaConfig, ...(saved.metaConfig || {}) },
                limits: { ...base.limits, ...(saved.limits || {}) }
            };
        }

        _loadAgents() {
            const saved = this._loadLocal(STORAGE_KEYS.AGENTS, null);
            if (!Array.isArray(saved) || saved.length === 0) {
                return JSON.parse(JSON.stringify(DEFAULT_AGENTS));
            }
            const byId = new Map(saved.filter(Boolean).map(a => [a.id, a]));
            const merged = DEFAULT_AGENTS.map(def => (byId.has(def.id) ? { ...def, ...byId.get(def.id) } : { ...def }));
            saved.forEach(custom => {
                if (custom && custom.id && !merged.some(m => m.id === custom.id)) {
                    merged.push(custom);
                }
            });
            return merged;
        }

        _defaultMetrics() {
            return {
                messagesSent: 0,
                messagesReceived: 0,
                aiRepliesGenerated: 0,
                aiDraftsSuggested: 0,
                humanInterventions: 0,
                blockedDuplicates: 0,
                blockedRateLimit: 0,
                gdprOptOuts: 0,
                geminiCalls: 0,
                ollamaCalls: 0,
                localNluCalls: 0,
                estimatedTokens: 0,
                serviceConversationsFree: 0,
                marketingTemplatesSimulated: 0,
                estimatedCostEur: 0,
                dailyDate: new Date().toISOString().slice(0, 10),
                dailyOutboundCount: 0
            };
        }

        _loadLocal(key, fallback) {
            try {
                const raw = localStorage.getItem(key);
                return raw ? JSON.parse(raw) : fallback;
            } catch (_) {
                return fallback;
            }
        }

        _saveLocal(key, value) {
            try {
                localStorage.setItem(key, JSON.stringify(value));
            } catch (_) { /* storage quota guard */ }
        }

        _persistAll() {
            this._saveLocal(STORAGE_KEYS.CONFIG, this.config);
            this._saveLocal(STORAGE_KEYS.AGENTS, this.agents);
            this._saveLocal(STORAGE_KEYS.CONVERSATIONS, this.conversations);
            this._saveLocal(STORAGE_KEYS.CAMPAIGNS, this.campaigns);
            this._saveLocal(STORAGE_KEYS.CONSENTS, this.consents);
            this._saveLocal(STORAGE_KEYS.METRICS, this.metrics);
            this._saveLocal(STORAGE_KEYS.AUDIT, this.auditLogs.slice(0, 150));
            this._saveLocal(STORAGE_KEYS.PROCESSED_IDS, Array.from(this.processedMessageIds).slice(-400));
            this._saveLocal(STORAGE_KEYS.SMART_DECISIONS, this.smartDecisions || {});
            this._saveLocal(STORAGE_KEYS.SMART_TEMPLATES, this.smartTemplates || {});
        }

        subscribe(fn) {
            if (typeof fn !== 'function') return () => {};
            this.listeners.push(fn);
            return () => {
                this.listeners = this.listeners.filter(l => l !== fn);
            };
        }

        _notify() {
            this.listeners.forEach(fn => {
                try { fn(this); } catch (e) { console.warn('[WhatsAppBotsEngine] listener error:', e); }
            });
        }

        getOfficialTemplates() {
            return OFFICIAL_TEMPLATES.slice();
        }

        logAudit(action, detail, actor = 'SuperAdmin', severity = 'info') {
            const entry = {
                id: uid('audit'),
                ts: new Date().toISOString(),
                action,
                detail,
                actor,
                severity
            };
            this.auditLogs.unshift(entry);
            if (this.auditLogs.length > 150) this.auditLogs = this.auditLogs.slice(0, 150);
            this._saveLocal(STORAGE_KEYS.AUDIT, this.auditLogs);

            // Sincronización pasiva con Firestore (solo Staff)
            if (window.db && window.firebase?.auth?.()?.currentUser) {
                try {
                    window.db.collection('whatsapp_audit_logs').doc(entry.id).set(entry).catch(() => {});
                } catch (_) {}
            }
            return entry;
        }

        // =========================================================================
        // 3. CONVERSACIONES SIMULADAS INICIALES (MODO PRUEBAS COSTE 0€)
        // =========================================================================
        _seedInitialSandboxConversations() {
            const now = Date.now();
            const iso = (offsetMin) => new Date(now + offsetMin * 60000).toISOString();

            const demoConvs = [
                {
                    id: 'conv_34612345101',
                    phoneDigits: '34612345101',
                    phoneDisplay: '+34 612 34 51 01',
                    contactName: 'Miguel Ángel Roca (Simulación)',
                    isSimulated: true,
                    playerId: null,
                    assignedAgentId: 'wa_torneos',
                    aiEnabled: true,
                    unreadCount: 1,
                    needsHuman: false,
                    awaitingApproval: false,
                    tags: ['Jugador Habitual', 'Nivel 3.75'],
                    consentStatus: 'granted',
                    consentUpdatedAt: iso(-1440),
                    lastMessageAt: iso(-4),
                    lastMessagePreview: '¡Buenas! ¿Qué americanas tenéis abiertas esta semana y cuántas plazas quedan?',
                    pendingSuggestion: null,
                    memoryNotes: ['Prefiere jugar americanas de tarde o sábado mañana'],
                    messages: [
                        {
                            id: 'msg_seed_1',
                            direction: 'inbound',
                            senderName: 'Miguel Ángel Roca',
                            text: '¡Buenas! ¿Qué americanas tenéis abiertas esta semana y cuántas plazas quedan?',
                            timestamp: iso(-4),
                            status: 'received',
                            isSimulated: true
                        }
                    ]
                },
                {
                    id: 'conv_34655889202',
                    phoneDigits: '34655889202',
                    phoneDisplay: '+34 655 88 92 02',
                    contactName: 'Laura Puig (Nueva Interesada)',
                    isSimulated: true,
                    playerId: null,
                    assignedAgentId: 'wa_captacion',
                    aiEnabled: true,
                    unreadCount: 0,
                    needsHuman: false,
                    awaitingApproval: false,
                    tags: ['Captación', 'Nivel ~3.25'],
                    consentStatus: 'granted',
                    consentUpdatedAt: iso(-300),
                    lastMessageAt: iso(-22),
                    lastMessagePreview: '¡Hola Laura! 🎾💛💙 Soy el asistente virtual de Somos Pádel Barcelona...',
                    pendingSuggestion: null,
                    memoryNotes: ['Viene recomendada de un grupo de pádel en Barcelona'],
                    messages: [
                        {
                            id: 'msg_seed_2a',
                            direction: 'inbound',
                            senderName: 'Laura Puig',
                            text: 'Hola! Me han pasado vuestro número en un grupo de pádel de BCN. Soy nueva, ¿cómo funciona para apuntarme a jugar?',
                            timestamp: iso(-25),
                            status: 'received',
                            isSimulated: true
                        },
                        {
                            id: 'msg_seed_2b',
                            direction: 'outbound',
                            senderName: '📢 Captación (IA)',
                            agentId: 'wa_captacion',
                            provider: 'local_nlu',
                            text: '¡Hola Laura! 🎾💛💙 ¡Qué alegría saludarte! Soy el asistente virtual de Somos Pádel Barcelona.\n\nSomos una comunidad de jugadores en Barcelona donde organizamos Americanas, Entrenos y Partidas equilibradas por nivel ELO para que siempre disfrutes de buenos partidos.\n\nPara empezar solo tienes que crear tu ficha gratuita en 👉 https://www.somospadel.eu/ , indicar tu nivel aproximado y podrás apuntarte en 1 clic. ¿Sobre qué nivel sueles jugar ahora mismo?',
                            timestamp: iso(-22),
                            status: 'read',
                            isSimulated: true
                        }
                    ]
                },
                {
                    id: 'conv_34677112303',
                    phoneDigits: '34677112303',
                    phoneDisplay: '+34 677 11 23 03',
                    contactName: 'Jordi Vidal (Comunidad)',
                    isSimulated: true,
                    playerId: null,
                    assignedAgentId: 'wa_comunidad',
                    aiEnabled: true,
                    unreadCount: 1,
                    needsHuman: false,
                    awaitingApproval: true,
                    tags: ['Supervisado', 'Revisión'],
                    consentStatus: 'granted',
                    consentUpdatedAt: iso(-2880),
                    lastMessageAt: iso(-9),
                    lastMessagePreview: 'Hola crack! Tuve un esguince leve ayer y no sé si llegaré a la partida, ¿puedo hablar con Alex para ver si metéis un suplente SOS?',
                    pendingSuggestion: {
                        id: 'sug_seed_3',
                        agentId: 'wa_atencion',
                        provider: 'local_nlu',
                        reason: 'Solicitud de baja por lesión / intervención de organizador (Modo Supervisado)',
                        createdAt: iso(-9),
                        text: '¡Hola Jordi! 🙌 Soy el asistente virtual de Somos Pádel. Siento mucho lo del esguince, ¡espero que te recuperes súper rápido!\n\nYa he marcado tu conversación como prioritaria para que Alex gestione tu plaza con el sistema de Suplentes SOS lo antes posible. Enseguida te escribe personalmente por aquí. ¡Mucho ánimo! 🎾💛💙'
                    },
                    memoryNotes: ['Solicita suplente SOS por esguince leve'],
                    messages: [
                        {
                            id: 'msg_seed_3a',
                            direction: 'inbound',
                            senderName: 'Jordi Vidal',
                            text: 'Hola crack! Tuve un esguince leve ayer y no sé si llegaré a la partida, ¿puedo hablar con Alex para ver si metéis un suplente SOS?',
                            timestamp: iso(-9),
                            status: 'received',
                            isSimulated: true
                        }
                    ]
                }
            ];

            demoConvs.forEach(c => {
                this.consents[c.phoneDigits] = {
                    phoneDigits: c.phoneDigits,
                    name: c.contactName,
                    status: c.consentStatus,
                    source: 'sandbox_demo',
                    updatedAt: c.consentUpdatedAt
                };
            });

            this.conversations = demoConvs;
            this.metrics.messagesReceived = 3;
            this.metrics.messagesSent = 1;
            this.metrics.aiRepliesGenerated = 1;
            this.metrics.aiDraftsSuggested = 1;
            this.metrics.localNluCalls = 2;
            this.metrics.serviceConversationsFree = 3;
            this._persistAll();
        }

        // =========================================================================
        // 4. CONEXIÓN EN TIEMPO REAL CON DATOS DE SOMOS PÁDEL (FIRESTORE)
        // =========================================================================
        async syncSomosPadelData(force = false) {
            if (this.appData.loading) return this.appData;
            if (this.appData.loaded && !force && this.appData.lastSyncAt && (Date.now() - Date.parse(this.appData.lastSyncAt) < 45000)) {
                return this.appData;
            }

            this.appData.loading = true;
            const timeout = (p, ms, fb) => Promise.race([
                p,
                new Promise(res => setTimeout(() => res(fb), ms))
            ]).catch(() => fb);

            try {
                // Cargar configuración guardada en Firestore si existe
                if (window.db && window.firebase?.auth?.()?.currentUser) {
                    const [cfgDoc, metaCredStatusDoc] = await Promise.all([
                        timeout(window.db.collection('system_config').doc('whatsapp_ai_config').get(), 3000, null),
                        timeout(window.db.collection('config').doc('whatsapp_meta_public').get(), 3000, null)
                    ]);
                    if (cfgDoc && cfgDoc.exists) {
                        const remoteCfg = cfgDoc.data() || {};
                        if (remoteCfg.config) {
                            this.config = this._mergeConfig({ ...this.config, ...remoteCfg.config });
                        }
                        if (Array.isArray(remoteCfg.agents) && remoteCfg.agents.length > 0) {
                            const byId = new Map(remoteCfg.agents.map(a => [a.id, a]));
                            this.agents = this.agents.map(a => (byId.has(a.id) ? { ...a, ...byId.get(a.id) } : a));
                            remoteCfg.agents.forEach(ra => {
                                if (ra && ra.id && !this.agents.some(x => x.id === ra.id)) this.agents.push(ra);
                            });
                        }
                    }
                    if (metaCredStatusDoc && metaCredStatusDoc.exists) {
                        const mData = metaCredStatusDoc.data() || {};
                        this.config.metaConfig = {
                            ...this.config.metaConfig,
                            phoneNumberId: mData.phoneNumberId || this.config.metaConfig.phoneNumberId || '',
                            wabaId: mData.wabaId || this.config.metaConfig.wabaId || '',
                            verifyToken: mData.verifyToken || this.config.metaConfig.verifyToken || 'somospadel_bcn_verify_2026',
                            hasServerToken: Boolean(mData.hasServerToken),
                            tokenLast4: mData.tokenLast4 || ''
                        };
                    }
                }

                if (!window.db) {
                    this.appData.loaded = true;
                    this.appData.lastSyncAt = new Date().toISOString();
                    this._relinkConversationsToPlayers();
                    return this.appData;
                }

                const [
                    playersSnap,
                    amSnap,
                    entSnap,
                    tournSnap,
                    openMatchesSnap,
                    matchesSnap,
                    entMatchesSnap
                ] = await Promise.all([
                    timeout(window.db.collection('players').get(), 4500, { docs: [] }),
                    timeout(window.db.collection('americanas').get(), 4000, { docs: [] }),
                    timeout(window.db.collection('entrenos').get(), 4000, { docs: [] }),
                    timeout(window.db.collection('tournaments').get(), 3500, { docs: [] }),
                    timeout(window.db.collection('open_matches').get(), 3500, { docs: [] }),
                    timeout(window.db.collection('matches').limit(400).get(), 3500, { docs: [] }),
                    timeout(window.db.collection('entrenos_matches').limit(300).get(), 3500, { docs: [] })
                ]);

                // Contar partidos reales disputados por jugador
                const matchCounts = new Map();
                const bumpPlayerMatch = (pid) => {
                    const clean = String(pid || '').trim();
                    if (!clean) return;
                    matchCounts.set(clean, (matchCounts.get(clean) || 0) + 1);
                };
                const collectMatchPlayers = (docs) => {
                    (docs || []).forEach(doc => {
                        const d = doc.data ? (doc.data() || {}) : (doc || {});
                        const ids = new Set([
                            ...(Array.isArray(d.players) ? d.players : []),
                            ...(Array.isArray(d.team_a_ids) ? d.team_a_ids : []),
                            ...(Array.isArray(d.team_b_ids) ? d.team_b_ids : [])
                        ]);
                        ids.forEach(item => {
                            if (typeof item === 'string') bumpPlayerMatch(item);
                            else if (item && (item.id || item.uid)) bumpPlayerMatch(item.id || item.uid);
                        });
                    });
                };
                collectMatchPlayers(matchesSnap.docs);
                collectMatchPlayers(entMatchesSnap.docs);
                this.appData.matchCountsByPlayer = matchCounts;

                // Mapear Eventos Reales (Americanas & Entrenos)
                const mapEvent = (doc, kind) => {
                    const d = doc.data() || {};
                    const rawList = Array.isArray(d.players) ? d.players : (Array.isArray(d.registeredPlayers) ? d.registeredPlayers : []);
                    const playerIds = rawList.map(p => (typeof p === 'string' ? p : String(p?.uid || p?.id || ''))).filter(Boolean);
                    const courts = parseInt(d.max_courts || d.courts || 0, 10);
                    const max = parseInt(d.max_players || d.maxPlayers || (courts > 0 ? courts * 4 : 16), 10) || 16;
                    const registered = rawList.length;
                    const free = Math.max(0, max - registered);
                    const canonicalUrl = (window.WhatsAppService && typeof window.WhatsAppService.getEventCanonicalUrl === 'function')
                        ? window.WhatsAppService.getEventCanonicalUrl({ ...d, id: doc.id, type: kind === 'Entreno' ? 'entreno' : 'americana' })
                        : `https://www.somospadel.eu/?event=${encodeURIComponent(doc.id)}#${kind === 'Entreno' ? 'entrenos' : 'americanas'}`;
                    const rawName = String(d.name || d.title || `${kind} SomosPadel`).trim();
                    const isMajorOpen = /\b(\d+\s*[ºªo°]?\s*open|open\s+somos|superamericana|master|torneo)\b/i.test(rawName) || max >= 40 || courts >= 10;
                    const playtomicUrl = String(d.playtomic_url || d.playtomicUrl || '').trim();
                    const rawLevelMin = parseFloat(String(d.level_min || '').replace(',', '.'));
                    const rawLevelMax = parseFloat(String(d.level_max || '').replace(',', '.'));
                    return {
                        id: doc.id,
                        kind: isMajorOpen && kind === 'Americana' ? 'Torneo Open' : kind,
                        isMajorOpen,
                        name: rawName,
                        status: String(d.status || 'open').toLowerCase(),
                        date: String(d.date || d.normDate || '').trim(),
                        time: String(d.time || d.startTime || '').trim(),
                        timeEnd: String(d.time_end || d.endTime || '').trim(),
                        courts: courts || null,
                        club: String(d.location || d.club || d.sede || 'Barcelona').trim(),
                        level: String(d.level || (d.level_min && d.level_max ? `${d.level_min} - ${d.level_max}` : '') || d.category || 'Abierto').trim(),
                        levelMin: Number.isFinite(rawLevelMin) ? rawLevelMin : null,
                        levelMax: Number.isFinite(rawLevelMax) ? rawLevelMax : null,
                        genderTarget: String(d.gender || d.category_gender || '').toLowerCase().trim(),
                        category: String(d.category || 'open').trim(),
                        pairMode: d.pair_mode === 'fixed' || d.format === 'fixed' ? 'Pareja Fija' : 'Twister / Individual',
                        priceMember: d.price_members || d.price_socio || d.price || null,
                        priceExternal: d.price_external || d.price_no_socio || d.price || null,
                        registered: Number(d.occupied_players || registered || 0),
                        max,
                        free: d.spots_left !== undefined ? Math.max(0, Number(d.spots_left)) : free,
                        playerIds,
                        playtomicUrl,
                        url: canonicalUrl
                    };
                };

                const todayIso = new Date().toISOString().slice(0, 10);
                const isUpcomingOrOpen = (ev) => ev.status === 'open' && (!/^\d{4}-\d{2}-\d{2}$/.test(ev.date) || ev.date >= todayIso);

                this.appData.openAmericanas = (amSnap.docs || [])
                    .map(d => mapEvent(d, 'Americana'))
                    .filter(isUpcomingOrOpen)
                    .sort((a, b) => String(a.date).localeCompare(String(b.date)));

                this.appData.openEntrenos = (entSnap.docs || [])
                    .map(d => mapEvent(d, 'Entreno'))
                    .filter(isUpcomingOrOpen)
                    .sort((a, b) => String(a.date).localeCompare(String(b.date)));

                this.appData.tournaments = (tournSnap.docs || [])
                    .map(doc => {
                        const d = doc.data() || {};
                        const st = String(d.status || 'open').toLowerCase();
                        return {
                            id: doc.id,
                            kind: 'Torneo Oficial',
                            isMajorOpen: true,
                            name: String(d.name || d.title || 'Torneo SomosPadel').trim(),
                            status: st,
                            date: String(d.date || d.dates || d.startDate || '').trim(),
                            time: String(d.time || '').trim(),
                            timeEnd: String(d.time_end || '').trim(),
                            courts: Number(d.courts || 0) || null,
                            club: String(d.location || d.club || 'Barcelona').trim(),
                            level: Array.isArray(d.categories) ? d.categories.join(', ') : String(d.category || d.level || 'Todas las categorías'),
                            levelMin: null,
                            levelMax: null,
                            genderTarget: '',
                            categories: Array.isArray(d.categories) ? d.categories.join(', ') : String(d.category || d.level || 'Varias categorías'),
                            category: String(d.category || 'open').trim(),
                            pairMode: 'Pareja Fija',
                            priceMember: d.price || null,
                            priceExternal: d.price || null,
                            registered: Number(d.registered || 0),
                            max: Number(d.max_players || 64),
                            free: d.freeSpots !== undefined ? Number(d.freeSpots) : 20,
                            freeSpots: d.freeSpots !== undefined ? Number(d.freeSpots) : null,
                            playerIds: [],
                            playtomicUrl: String(d.link && d.link !== '#' ? d.link : '').trim(),
                            url: (d.link && d.link !== '#' && String(d.link).startsWith('http')) ? String(d.link).trim() : 'https://www.somospadel.eu/#torneos'
                        };
                    })
                    .filter(t => !/(cancel|finish|finaliz)/.test(t.status));

                this.appData.openMatches = (openMatchesSnap.docs || [])
                    .map(doc => {
                        const d = doc.data() || {};
                        const slots = Array.isArray(d.slots) ? d.slots : [];
                        const occupied = slots.filter(s => s && (s.uid || s.id || s.name)).length || 1;
                        return {
                            id: doc.id,
                            club: String(d.club || d.location || 'Barcelona').trim(),
                            date: String(d.date || '').trim(),
                            time: String(d.time || '').trim(),
                            level: String(d.level || 'Abierto').trim(),
                            free: Math.max(0, 4 - occupied),
                            status: String(d.status || 'open').toLowerCase()
                        };
                    })
                    .filter(m => m.status === 'open' && m.free > 0);

                // Mapear Jugadores Reales e indexar por teléfono normalizado
                const playersByPhone = new Map();
                const playersById = new Map();
                const allActiveEvents = [...this.appData.openAmericanas, ...this.appData.openEntrenos];

                const players = (playersSnap.docs || [])
                    .map(doc => {
                        const d = doc.data() || {};
                        if (d.isSessionAdmin || !d.name) return null;
                        const rawPhone = d.phone || d.telefono || d.whatsapp || d.movil || d.phoneNumber || '';
                        const phoneDigits = normalizePhone(rawPhone);
                        const level = String(d.level || d.playtomic_level || d.self_rate_level || '').trim();
                        const category = String(d.category || (level ? `Nivel ${level}` : 'Sin categoría')).trim();
                        const matchesPlayed = Number(d.matches_played || matchCounts.get(doc.id) || 0);
                        const points = Number(d.ranking_points || d.points || d.elo || 0);
                        const enrolledActivities = allActiveEvents
                            .filter(ev => ev.playerIds.includes(doc.id))
                            .map(ev => `${ev.kind}: ${ev.name} (${ev.date || 'Próximamente'})`);

                        // Consentimiento RGPD del perfil (si tiene whatsappConsent / marketingConsent explícito o registro activo)
                        const explicitOptOut = d.whatsappOptOut === true || d.marketingOptOut === true || this.consents[phoneDigits]?.status === 'revoked';
                        const hasConsent = !explicitOptOut && (
                            d.whatsappConsent === true ||
                            d.marketingConsent === true ||
                            d.acceptPrivacy === true ||
                            d.termsAccepted === true ||
                            this.consents[phoneDigits]?.status === 'granted'
                        );

                        const pObj = {
                            id: doc.id,
                            name: String(d.name).trim(),
                            rawPhone: String(rawPhone || '').trim(),
                            phoneDigits,
                            hasValidPhone: Boolean(phoneDigits),
                            phoneDisplay: phoneDigits ? formatPhoneDisplay(phoneDigits) : 'Sin teléfono',
                            level: level || 'Sin definir',
                            category,
                            gender: String(d.gender || '').trim(),
                            matchesPlayed,
                            points,
                            club: String(d.favoriteClub || d.club || 'SomosPadel BCN').trim(),
                            team: Array.isArray(d.team_somospadel || d.equipos)
                                ? (d.team_somospadel || d.equipos).join(', ')
                                : String(d.team_somospadel || d.equipos || '').trim(),
                            enrolledActivities,
                            gdprConsent: explicitOptOut ? 'revoked' : (hasConsent ? 'granted' : 'pending'),
                            lastActiveAt: d.lastLogin || d.updated_at || d.createdAt || null
                        };

                        playersById.set(doc.id, pObj);
                        if (phoneDigits) {
                            playersByPhone.set(phoneDigits, pObj);
                            if (!this.consents[phoneDigits]) {
                                this.consents[phoneDigits] = {
                                    phoneDigits,
                                    playerId: doc.id,
                                    name: pObj.name,
                                    status: pObj.gdprConsent,
                                    source: 'firestore_player_profile',
                                    updatedAt: new Date().toISOString()
                                };
                            }
                        }
                        return pObj;
                    })
                    .filter(Boolean);

                players.sort((a, b) => {
                    if (a.hasValidPhone !== b.hasValidPhone) return a.hasValidPhone ? -1 : 1;
                    return a.name.localeCompare(b.name, 'es', { sensitivity: 'base' });
                });

                this.appData.players = players;
                this.appData.playersByPhone = playersByPhone;
                this.appData.playersById = playersById;
                this.appData.loaded = true;
                this.appData.lastSyncAt = new Date().toISOString();

                this._relinkConversationsToPlayers();
                this.computeSmartOutboundRecommendations();
                this._saveLocal(STORAGE_KEYS.CONSENTS, this.consents);
                this._notify();
                return this.appData;
            } finally {
                this.appData.loading = false;
            }
        }

        _relinkConversationsToPlayers() {
            this.conversations.forEach(conv => {
                const digits = normalizePhone(conv.phoneDigits || conv.phoneDisplay);
                if (!digits) return;
                const matched = (conv.playerId && this.appData.playersById.get(conv.playerId))
                    || this.appData.playersByPhone.get(digits);
                if (matched) {
                    conv.playerId = matched.id;
                    if (!conv.isSimulated) {
                        conv.contactName = matched.name;
                    }
                    conv.playerSnapshot = {
                        id: matched.id,
                        name: matched.name,
                        level: matched.level,
                        category: matched.category,
                        matchesPlayed: matched.matchesPlayed,
                        points: matched.points,
                        enrolledActivities: matched.enrolledActivities,
                        club: matched.club,
                        team: matched.team
                    };
                }
            });
        }

        identifyPlayerForConversation(conv) {
            if (!conv) return null;
            if (conv.playerId && this.appData.playersById.has(conv.playerId)) {
                return this.appData.playersById.get(conv.playerId);
            }
            const digits = normalizePhone(conv.phoneDigits || conv.phoneDisplay);
            if (digits && this.appData.playersByPhone.has(digits)) {
                return this.appData.playersByPhone.get(digits);
            }
            if (conv.playerSnapshot) return conv.playerSnapshot;
            return null;
        }

        /**
         * Buscador en tiempo real sobre TODOS los jugadores reales de la App (sin límite fijo de 60).
         * Busca sin tildes por nombre, apellidos, teléfono (con o sin espacios/+34), nivel, equipo o club.
         */
        searchAllAppPlayers(query = '', { onlyWithValidPhone = false, limit = 250 } = {}) {
            const all = Array.isArray(this.appData.players) ? this.appData.players : [];
            const q = foldSearchText(query);
            const qDigits = String(query || '').replace(/[^\d]/g, '');

            let filtered = onlyWithValidPhone ? all.filter(p => p.hasValidPhone) : all;

            if (q || qDigits) {
                const tokens = q.split(/\s+/).filter(Boolean);
                filtered = filtered.filter(p => {
                    const nameFold = foldSearchText(p.name);
                    const clubFold = foldSearchText(p.club);
                    const teamFold = foldSearchText(p.team);
                    const lvlFold = foldSearchText(p.level);
                    const hay = `${nameFold} ${lvlFold} ${clubFold} ${teamFold} ${p.phoneDigits || ''}`;

                    const matchesTokens = tokens.every(tok => hay.includes(tok));
                    const matchesPhone = qDigits.length >= 2 && (p.phoneDigits || '').includes(qDigits);
                    return matchesTokens || matchesPhone;
                });

                filtered = filtered.slice().sort((a, b) => {
                    const na = foldSearchText(a.name);
                    const nb = foldSearchText(b.name);
                    const aStarts = q && na.startsWith(q) ? 1 : 0;
                    const bStarts = q && nb.startsWith(q) ? 1 : 0;
                    if (aStarts !== bStarts) return bStarts - aStarts;
                    if (a.hasValidPhone !== b.hasValidPhone) return a.hasValidPhone ? -1 : 1;
                    return na.localeCompare(nb, 'es');
                });
            }

            return {
                totalPlayersInApp: all.length,
                totalWithValidPhone: all.filter(p => p.hasValidPhone).length,
                totalMatches: filtered.length,
                items: limit > 0 ? filtered.slice(0, limit) : filtered
            };
        }

        /**
         * Abre o selecciona una conversación real vinculada a un jugador de Firestore
         */
        openRealPlayerConversation(playerId, agentId = null) {
            const pl = this.appData.playersById.get(playerId);
            if (!pl) throw new Error('Jugador no encontrado en la base de datos.');

            const digits = pl.phoneDigits || '';
            let conv = this.conversations.find(c =>
                (c.playerId && c.playerId === pl.id) ||
                (digits && c.phoneDigits === digits)
            );

            if (!conv) {
                const convKey = digits || `player_${pl.id}`;
                conv = {
                    id: `conv_${convKey}`,
                    phoneDigits: digits,
                    phoneDisplay: digits ? pl.phoneDisplay : 'Sin teléfono en ficha',
                    contactName: pl.name,
                    isSimulated: false,
                    isDemoContact: false,
                    playerId: pl.id,
                    playerSnapshot: { ...pl },
                    assignedAgentId: agentId || this.config.defaultAgentId || 'wa_comunidad',
                    aiEnabled: true,
                    unreadCount: 0,
                    needsHuman: false,
                    awaitingApproval: false,
                    tags: [pl.category || `Nivel ${pl.level}`, 'Jugador App'],
                    consentStatus: this.consents[digits]?.status || pl.gdprConsent || 'granted',
                    consentUpdatedAt: new Date().toISOString(),
                    lastMessageAt: new Date().toISOString(),
                    lastMessagePreview: 'Ficha real abierta · Lista para conversar o enviar WhatsApp',
                    pendingSuggestion: null,
                    memoryNotes: [],
                    messages: []
                };
                this.conversations.unshift(conv);
            } else {
                conv.playerId = pl.id;
                conv.contactName = pl.name;
                conv.isSimulated = false;
                conv.isDemoContact = false;
                conv.playerSnapshot = { ...pl };
                if (digits) {
                    conv.phoneDigits = digits;
                    conv.phoneDisplay = pl.phoneDisplay;
                }
                if (agentId) conv.assignedAgentId = agentId;
                this.conversations = [conv, ...this.conversations.filter(c => c.id !== conv.id)];
            }

            this._persistAll();
            this._syncConversationToFirestore(conv);
            this._notify();
            return conv;
        }

        isRealRecipientConversation(conv) {
            if (!conv || !conv.phoneDigits) return false;
            if (conv.isDemoContact === true || isDemoPhone(conv.phoneDigits)) return false;
            return isValidRealPhone(conv.phoneDigits);
        }

        async _fetchJsonWithTimeout(url, options = {}, timeoutMs = 2200) {
            let controller = null;
            let timer = null;
            const opts = { ...options };
            if (typeof AbortController !== 'undefined') {
                controller = new AbortController();
                opts.signal = controller.signal;
                timer = setTimeout(() => controller.abort(), timeoutMs);
            }
            try {
                const res = await fetch(url, opts);
                if (timer) clearTimeout(timer);
                const data = await res.json().catch(() => ({}));
                return { ok: res.ok, status: res.status, data };
            } catch (err) {
                if (timer) clearTimeout(timer);
                throw err;
            }
        }

        async fetchLiveBridgeQr() {
            const base = String(this.config.localBridgeUrl || 'http://127.0.0.1:8766').replace(/\/+$/, '');
            try {
                const resp = await this._fetchJsonWithTimeout(`${base}/api/whatsapp/qr`, { method: 'GET' }, 9000);
                if (resp.ok && resp.data) {
                    this.bridgeStatus.connected = Boolean(resp.data.connected);
                    this.bridgeStatus.qrRequired = Boolean(resp.data.qrRequired);
                    this.bridgeStatus.qrImageDataUrl = resp.data.qrImageDataUrl || null;
                    this.bridgeStatus.state = resp.data.state || this.bridgeStatus.state;
                    this._notify();
                    return resp.data;
                }
            } catch (_) {
                const isLocalHost = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
                if (isLocalHost) {
                    try {
                        const srvQr = await this._fetchJsonWithTimeout('/api/whatsapp/qr', { method: 'GET' }, 11000);
                        if (srvQr.ok && srvQr.data) {
                            this.bridgeStatus.running = true;
                            this.bridgeStatus.connected = Boolean(srvQr.data.connected);
                            this.bridgeStatus.qrRequired = Boolean(srvQr.data.qrRequired);
                            this.bridgeStatus.qrImageDataUrl = srvQr.data.qrImageDataUrl || null;
                            this._notify();
                            return srvQr.data;
                        }
                    } catch (_) {}
                }
            }
            return null;
        }

        async checkLocalBridgeStatus({ silent = false } = {}) {
            const base = String(this.config.localBridgeUrl || 'http://127.0.0.1:8766').replace(/\/+$/, '');
            try {
                const resp = await this._fetchJsonWithTimeout(`${base}/api/whatsapp/status`, { method: 'GET' }, 1800);
                if (resp.ok && resp.data) {
                    const needsQr = Boolean(resp.data.qrRequired);
                    this.bridgeStatus = {
                        checked: true,
                        running: resp.data.running !== false,
                        connected: Boolean(resp.data.connected),
                        qrRequired: needsQr,
                        qrImageDataUrl: resp.data.connected ? null : (this.bridgeStatus.qrImageDataUrl || null),
                        canAutoStartFromServer: false,
                        state: resp.data.state || (resp.data.connected ? 'ready' : 'starting'),
                        sentCount: Number(resp.data.sentCount || 0),
                        browserName: resp.data.browserName || '',
                        lastError: resp.data.lastError || null
                    };
                    if (needsQr && !this.bridgeStatus.qrImageDataUrl) {
                        this.fetchLiveBridgeQr().catch(() => {});
                    }
                    if (!silent) this._notify();
                    return this.bridgeStatus;
                }
            } catch (_) {
                const isLocalHost = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
                if (isLocalHost) {
                    try {
                        const srvResp = await this._fetchJsonWithTimeout('/api/whatsapp/status', { method: 'GET' }, 2500);
                        if (srvResp.ok && srvResp.data) {
                            this.bridgeStatus = {
                                checked: true,
                                running: Boolean(srvResp.data.running),
                                connected: Boolean(srvResp.data.connected),
                                qrRequired: Boolean(srvResp.data.qrRequired),
                                qrImageDataUrl: this.bridgeStatus.qrImageDataUrl || null,
                                canAutoStartFromServer: Boolean(srvResp.data.canAutoStartFromServer),
                                state: srvResp.data.state || 'offline',
                                sentCount: Number(srvResp.data.sentCount || 0),
                                lastError: null
                            };
                            if (this.bridgeStatus.qrRequired && !this.bridgeStatus.qrImageDataUrl) {
                                this.fetchLiveBridgeQr().catch(() => {});
                            }
                            if (!silent) this._notify();
                            return this.bridgeStatus;
                        }
                    } catch (_) {}
                }
            }

            this.bridgeStatus = {
                checked: true,
                running: false,
                connected: false,
                qrRequired: false,
                qrImageDataUrl: null,
                canAutoStartFromServer: false,
                state: 'offline',
                sentCount: 0,
                lastError: null
            };
            if (!silent) this._notify();
            return this.bridgeStatus;
        }

        async startOrFocusLocalBridge() {
            const base = String(this.config.localBridgeUrl || 'http://127.0.0.1:8766').replace(/\/+$/, '');
            const current = await this.checkLocalBridgeStatus({ silent: true });

            if (current.running) {
                try {
                    const fResp = await this._fetchJsonWithTimeout(`${base}/api/whatsapp/focus`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: '{}'
                    }, 6000);
                    if (fResp.ok && fResp.data?.qrImageDataUrl) {
                        this.bridgeStatus.qrImageDataUrl = fResp.data.qrImageDataUrl;
                    }
                } catch (_) {}
                await this.fetchLiveBridgeQr().catch(() => {});
                return this.checkLocalBridgeStatus();
            }

            const isLocalHost = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
            if (isLocalHost) {
                try {
                    await this._fetchJsonWithTimeout('/api/whatsapp/start', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: '{}'
                    }, 10000);
                    await this.fetchLiveBridgeQr().catch(() => {});
                    return this.checkLocalBridgeStatus();
                } catch (_) {}
            }

            this._notify();
            return this.bridgeStatus;
        }

        async dispatchRealWhatsApp(phoneRaw, text, { contactName = '' } = {}) {
            const digits = normalizePhone(phoneRaw);
            const cleanText = String(text || '').trim();
            if (!digits) {
                return { ok: false, code: 'INVALID_PHONE', error: 'El contacto no tiene un número móvil válido.' };
            }
            if (isDemoPhone(digits)) {
                return { ok: false, code: 'DEMO_CONTACT', error: 'Contacto ficticio de demostración (no se envía WhatsApp real).' };
            }
            if (!cleanText) {
                return { ok: false, code: 'EMPTY_TEXT', error: 'El texto del mensaje está vacío.' };
            }

            // 1. Intentar Puente Local Automático en 2º plano (0,00 € · Sin abrir pestañas de WhatsApp Web)
            const base = String(this.config.localBridgeUrl || 'http://127.0.0.1:8766').replace(/\/+$/, '');
            const payloadStr = JSON.stringify({
                phone: digits,
                text: cleanText,
                contactName: String(contactName || '').trim()
            });

            let bridgeErr = null;
            try {
                const resp = await this._fetchJsonWithTimeout(`${base}/api/whatsapp/send`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: payloadStr
                }, 46000);

                if (resp.data && resp.data.ok) {
                    this.bridgeStatus = {
                        ...this.bridgeStatus,
                        checked: true,
                        running: true,
                        connected: true,
                        qrRequired: false,
                        state: 'ready',
                        sentCount: (this.bridgeStatus.sentCount || 0) + 1
                    };
                    this.logAudit('WA_AUTO_SENT', `WhatsApp auto-enviado en 2º plano a ${contactName || formatPhoneDisplay(digits)}`, 'Auto-Bridge 0€', 'info');
                    return {
                        ok: true,
                        transport: 'local_whatsapp_bridge',
                        messageId: resp.data.messageId || uid('wabridge')
                    };
                }
                if (resp.data && resp.data.error) {
                    bridgeErr = {
                        code: resp.data.code || 'BRIDGE_ERROR',
                        error: resp.data.error
                    };
                    if (resp.data.code === 'QR_REQUIRED') {
                        this.bridgeStatus.running = true;
                        this.bridgeStatus.connected = false;
                        this.bridgeStatus.qrRequired = true;
                        this.bridgeStatus.state = 'qr_required';
                    }
                }
            } catch (_) {
                // Si estamos en localhost:8000 (ABRIR_APP.bat), server.py puede autolanzar el puente y enviar
                const isLocalHost = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
                if (isLocalHost) {
                    try {
                        const srvSend = await this._fetchJsonWithTimeout('/api/whatsapp/send', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: payloadStr
                        }, 50000);
                        if (srvSend.data && srvSend.data.ok) {
                            await this.checkLocalBridgeStatus({ silent: true });
                            this.logAudit('WA_AUTO_SENT', `WhatsApp auto-enviado vía servidor local a ${contactName || formatPhoneDisplay(digits)}`, 'Auto-Bridge 0€', 'info');
                            return {
                                ok: true,
                                transport: 'local_whatsapp_bridge',
                                messageId: srvSend.data.messageId || uid('wabridge')
                            };
                        }
                        if (srvSend.data && srvSend.data.error) {
                            bridgeErr = {
                                code: srvSend.data.code || 'BRIDGE_ERROR',
                                error: srvSend.data.error
                            };
                        }
                    } catch (_) {}
                }
            }

            // 2. Fallback / Alternativa Cloud 24/7: Meta WhatsApp Cloud API Oficial (si está activa)
            if ((this.config.liveSendingEnabled === true || this.config.metaConfig?.hasServerToken) && window.firebase && typeof window.firebase.functions === 'function') {
                try {
                    const sendFn = window.firebase.functions().httpsCallable('sendWhatsAppCloudMessage');
                    const resp = await sendFn({
                        to: digits,
                        type: 'text',
                        text: cleanText
                    });
                    if (resp?.data?.messageId) {
                        this.logAudit('META_AUTO_SENT', `WhatsApp enviado vía Meta Cloud API a ${contactName || formatPhoneDisplay(digits)}`, 'Meta Cloud API', 'info');
                        return {
                            ok: true,
                            transport: 'meta_cloud_api',
                            messageId: resp.data.messageId
                        };
                    }
                } catch (err) {
                    this.logAudit('META_SEND_ERROR', `Fallo Meta Cloud API hacia ${formatPhoneDisplay(digits)}: ${err?.message || err}`, 'Meta Cloud API', 'error');
                    if (!bridgeErr) {
                        bridgeErr = {
                            code: 'META_API_ERROR',
                            error: `Meta Cloud API falló: ${err?.message || err}`
                        };
                    }
                }
            }

            if (bridgeErr) {
                return { ok: false, code: bridgeErr.code, error: bridgeErr.error };
            }

            return {
                ok: false,
                code: 'BRIDGE_OFFLINE',
                error: 'Puente Auto-Envío desconectado. Ejecuta EJECUTAR_AUTOENVIO_WHATSAPP.bat (o configura Meta Cloud API) para que se envíe solo en segundo plano.'
            };
        }

        /**
         * Construye URL directa real de WhatsApp (wa.me) hacia el teléfono real del jugador
         */
        buildDirectWhatsAppUrl(phoneRaw, text = '') {
            const digits = normalizePhone(phoneRaw);
            const encoded = encodeURIComponent(String(text || '').trim());
            if (!digits) return `https://wa.me/?text=${encoded}`;
            return `https://wa.me/${digits}?text=${encoded}`;
        }

        // =========================================================================
        // 5. CONFIGURACIÓN GLOBAL, AGENTES Y MODOS DE FUNCIONAMIENTO
        // =========================================================================
        async updateConfig(patch = {}) {
            const prevMode = this.config.operationMode;
            const prevGlobal = this.config.globalAiEnabled;

            if (patch.limits) {
                this.config.limits = { ...this.config.limits, ...patch.limits };
                delete patch.limits;
            }
            if (patch.metaConfig) {
                this.config.metaConfig = { ...this.config.metaConfig, ...patch.metaConfig };
                delete patch.metaConfig;
            }
            this.config = this._mergeConfig({ ...this.config, ...patch, updatedAt: new Date().toISOString() });
            this._persistAll();

            if (prevMode !== this.config.operationMode) {
                this.logAudit('MODE_CHANGED', `Modo cambiado de "${prevMode}" a "${this.config.operationMode}"`);
            }
            if (prevGlobal !== this.config.globalAiEnabled) {
                this.logAudit('GLOBAL_AI_TOGGLE', `IA Global ${this.config.globalAiEnabled ? 'ACTIVADA 🟢' : 'DESACTIVADA 🔴'}`);
            }

            await this._syncConfigToFirestore();
            this._notify();
            return this.config;
        }

        async _syncConfigToFirestore() {
            if (!window.db || !window.firebase?.auth?.()?.currentUser) return;
            try {
                // Nunca guardamos tokens privados aquí
                const safeConfig = JSON.parse(JSON.stringify(this.config));
                if (safeConfig.metaConfig) {
                    delete safeConfig.metaConfig.accessToken;
                    delete safeConfig.metaConfig.appSecret;
                }
                await window.db.collection('system_config').doc('whatsapp_ai_config').set({
                    config: safeConfig,
                    agents: this.agents,
                    updatedAt: new Date().toISOString()
                }, { merge: true });
            } catch (e) {
                console.warn('[WhatsAppBotsEngine] Firestore config sync skipped:', e?.message || e);
            }
        }

        getAgents() {
            return this.agents;
        }

        getAgentById(agentId) {
            return this.agents.find(a => a.id === agentId) || this.agents[0];
        }

        async saveAgent(agentData) {
            if (!agentData || !agentData.name) throw new Error('El nombre del agente es obligatorio.');
            const cleanTriggers = Array.isArray(agentData.autoTriggers)
                ? agentData.autoTriggers
                : String(agentData.autoTriggers || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
            const cleanHandoff = Array.isArray(agentData.handoffKeywords)
                ? agentData.handoffKeywords
                : String(agentData.handoffKeywords || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);

            if (agentData.id) {
                const idx = this.agents.findIndex(a => a.id === agentData.id);
                if (idx !== -1) {
                    this.agents[idx] = {
                        ...this.agents[idx],
                        ...agentData,
                        autoTriggers: cleanTriggers,
                        handoffKeywords: cleanHandoff
                    };
                    this.logAudit('AGENT_UPDATED', `Agente actualizado: ${this.agents[idx].name}`);
                }
            } else {
                const newAgent = {
                    id: uid('wa_agent'),
                    name: String(agentData.name).trim(),
                    shortName: String(agentData.shortName || agentData.name).trim().slice(0, 22),
                    emoji: String(agentData.emoji || '🤖').trim(),
                    color: agentData.color || '#0ea5e9',
                    badgeBg: '#e0f2fe',
                    linkedC20AgentId: agentData.linkedC20AgentId || 'tech_lucas',
                    enabled: agentData.enabled !== false,
                    isSystemDefault: false,
                    role: String(agentData.role || 'Especialista WhatsApp IA').trim(),
                    temperature: Number(agentData.temperature) || 0.65,
                    autoTriggers: cleanTriggers,
                    handoffKeywords: cleanHandoff,
                    systemPrompt: String(agentData.systemPrompt || 'Eres un asistente virtual oficial de Somos Pádel Barcelona. Responde con naturalidad usando solo datos reales.').trim()
                };
                this.agents.push(newAgent);
                this.logAudit('AGENT_CREATED', `Nuevo agente creado: ${newAgent.name}`);
            }

            this._persistAll();
            await this._syncConfigToFirestore();
            this._notify();
            return this.agents;
        }

        async deleteCustomAgent(agentId) {
            const target = this.agents.find(a => a.id === agentId);
            if (!target) return false;
            if (target.isSystemDefault) {
                throw new Error('Los 4 agentes base de Somos Pádel no se eliminan; puedes desactivarlos o editarlos.');
            }
            this.agents = this.agents.filter(a => a.id !== agentId);
            this.conversations.forEach(c => {
                if (c.assignedAgentId === agentId) c.assignedAgentId = this.config.defaultAgentId || 'wa_atencion';
            });
            this.logAudit('AGENT_DELETED', `Agente personalizado eliminado: ${target.name}`);
            this._persistAll();
            await this._syncConfigToFirestore();
            this._notify();
            return true;
        }

        toggleConversationAi(convId, enabled) {
            const conv = this.conversations.find(c => c.id === convId);
            if (!conv) return null;
            conv.aiEnabled = Boolean(enabled);
            this.logAudit('CONV_AI_TOGGLE', `IA ${conv.aiEnabled ? 'ACTIVADA 🟢' : 'DESACTIVADA 🔴'} para ${conv.contactName} (${conv.phoneDisplay})`);
            this._persistAll();
            this._notify();
            return conv;
        }

        assignAgentToConversation(convId, agentId) {
            const conv = this.conversations.find(c => c.id === convId);
            const ag = this.getAgentById(agentId);
            if (!conv || !ag) return null;
            conv.assignedAgentId = ag.id;
            this.logAudit('CONV_AGENT_ASSIGNED', `${ag.name} asignado a ${conv.contactName}`);
            this._persistAll();
            this._notify();
            return conv;
        }

        markConversationRead(convId) {
            const conv = this.conversations.find(c => c.id === convId);
            if (!conv) return;
            if (conv.unreadCount > 0) {
                conv.unreadCount = 0;
                this._persistAll();
                this._notify();
            }
        }

        // =========================================================================
        // 6. ROUTER SEMÁNTICO DE INTENCIONES, RGPD Y ESCALADO HUMANO
        // =========================================================================
        analyzeInboundIntent(text, player = null, currentAgentId = null) {
            const norm = String(text || '')
                .toLowerCase()
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .trim();

            // 1. Detección estricta de BAJA / STOP RGPD
            const isOptOut = /^(baja|stop|cancelar suscripcion|no molestar|darme de baja|eliminar mis datos)\b/.test(norm)
                || norm.includes('no quiero recibir mas mensajes')
                || norm.includes('darme de baja de whatsapp');
            if (isOptOut) {
                return {
                    intent: 'gdpr_opt_out',
                    recommendedAgentId: 'wa_atencion',
                    needsHuman: false,
                    complexity: 'simple',
                    reason: 'Solicitud legal de baja RGPD detectada'
                };
            }

            // 2. Detección de Alta / Opt-In explícito
            const isOptIn = /^(alta|si quiero|acepto|activar avisos)\b/.test(norm);
            if (isOptIn) {
                return {
                    intent: 'gdpr_opt_in',
                    recommendedAgentId: currentAgentId || 'wa_comunidad',
                    needsHuman: false,
                    complexity: 'simple',
                    reason: 'Confirmación de consentimiento RGPD'
                };
            }

            // 3. Detección de necesidad de intervención humana (Alex / Staff)
            const activeAgents = this.agents.filter(a => a.enabled !== false);
            const allHandoffWords = new Set([
                'hablar con una persona', 'hablar con humano', 'hablar con alex', 'pasame con alex',
                'reembolso', 'devolucion', 'cobro duplicado', 'error en pago', 'queja', 'reclamacion',
                'esguince', 'lesionado', 'me he lesionado', 'baja de ultima hora', 'suplente sos',
                'enfadado', 'fatal'
            ]);
            activeAgents.forEach(a => (a.handoffKeywords || []).forEach(kw => allHandoffWords.add(
                String(kw).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            )));

            for (const kw of allHandoffWords) {
                if (kw && norm.includes(kw)) {
                    return {
                        intent: 'human_handoff',
                        recommendedAgentId: currentAgentId || 'wa_atencion',
                        needsHuman: true,
                        complexity: 'high',
                        reason: `Detectado motivo de atención humana ("${kw}")`
                    };
                }
            }

            // 4. Clasificación de intención conversacional deportiva
            let intent = 'general_support';
            let complexity = 'simple';
            let targetAgentId = currentAgentId || this.config.defaultAgentId || 'wa_atencion';

            if (/(americana|torneo|superamericana|plaza|plazas|cuadro|sabado|domingo|viernes|jugar este|proximo evento|proximos torneos)/.test(norm)) {
                intent = 'tournaments_and_spots';
                targetAgentId = 'wa_torneos';
            } else if (/(entreno|clase|monitor|entrenar)/.test(norm)) {
                intent = 'trainings_and_spots';
                targetAgentId = 'wa_torneos';
            } else if (/(estadistica|ranking|mis puntos|mi nivel|elo|partidos llevo|mis partidos|recomienda|recomendacion)/.test(norm)) {
                intent = 'player_stats_community';
                targetAgentId = 'wa_comunidad';
            } else if (!player && /(nuevo|nueva|primera vez|conocer|registrar|apuntarme por primera|grupo de whatsapp|me han pasado)/.test(norm)) {
                intent = 'lead_onboarding';
                targetAgentId = 'wa_captacion';
            } else if (/(precio|cuanto cuesta|tarifa|pagar|bizum|inscripcion|como funciona|enlace|link|web|app)/.test(norm)) {
                intent = 'how_it_works_pricing';
                targetAgentId = 'wa_atencion';
            } else if (/^(hola|buenas|buenos dias|buenas tardes|hey|que tal|saludos)\b/.test(norm) && norm.length < 35) {
                intent = 'greeting';
                targetAgentId = player ? (currentAgentId || 'wa_comunidad') : (currentAgentId || 'wa_captacion');
            } else if (norm.length > 140 || norm.includes('?')) {
                // Puntuar por triggers configurados en cada agente
                let bestScore = 0;
                activeAgents.forEach(ag => {
                    let score = 0;
                    (ag.autoTriggers || []).forEach(tr => {
                        const cleanTr = String(tr).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
                        if (cleanTr && norm.includes(cleanTr)) score += 2;
                    });
                    if (score > bestScore) {
                        bestScore = score;
                        targetAgentId = ag.id;
                    }
                });
                if (bestScore === 0 && norm.length > 110) {
                    complexity = 'medium';
                }
            }

            // Si el agente elegido está desactivado, fallback al primero activo
            const chosenObj = this.agents.find(a => a.id === targetAgentId && a.enabled !== false)
                || activeAgents[0]
                || this.agents[0];

            if (!this.config.autoRouteByIntent && currentAgentId) {
                const keep = this.agents.find(a => a.id === currentAgentId && a.enabled !== false);
                if (keep) targetAgentId = keep.id;
            } else if (chosenObj) {
                targetAgentId = chosenObj.id;
            }

            return {
                intent,
                recommendedAgentId: targetAgentId,
                needsHuman: false,
                complexity,
                reason: `Intención: ${intent}`
            };
        }

        // =========================================================================
        // 7. CONSTRUCCIÓN DE CONTEXTO VERIFICADO (CERO ALUCINACIONES) + MOTOR IA
        // =========================================================================
        _buildVerifiedContextSummary(player) {
            const ams = this.appData.openAmericanas.slice(0, 5);
            const ents = this.appData.openEntrenos.slice(0, 4);
            const tourns = this.appData.tournaments.slice(0, 3);
            const opens = this.appData.openMatches.slice(0, 3);

            const playerBlock = player
                ? `JUGADOR IDENTIFICADO EN SOMOS PÁDEL:
- Nombre: ${player.name}
- Categoría / Nivel: ${player.category} (Nivel ${player.level})
- Partidos registrados en App: ${player.matchesPlayed}
- Puntos Ranking ELO: ${player.points}
- Club habitual: ${player.club}
- Actividades actuales inscritas: ${player.enrolledActivities?.length ? player.enrolledActivities.join(' | ') : 'Ninguna activa en este momento'}`
                : `JUGADOR NO REGISTRADO AÚN EN LA BASE DE DATOS (o teléfono no vinculado):
- Invítale con cercanía a registrarse gratis en https://www.somospadel.eu/ para guardar su nivel y apuntarse en 1 clic.`;

            const formatEvLine = (e) => {
                const priceTxt = e.priceMember
                    ? ` | Tarifa: ${e.priceMember}€ socios${e.priceExternal && e.priceExternal !== e.priceMember ? ` / ${e.priceExternal}€ externos` : ''}`
                    : '';
                return `• [${e.kind}] "${e.name}" — Fecha: ${e.date || 'Consultar App'} ${e.time || ''} — Club: ${e.club} — Nivel: ${e.level} (${e.pairMode}) — Plazas libres: ${e.free} de ${e.max}${priceTxt} — Link: ${e.url}`;
            };

            const eventsBlock = [
                ams.length ? `AMERICANAS ABIERTAS (${ams.length}):\n${ams.map(formatEvLine).join('\n')}` : 'AMERICANAS ABIERTAS: No figuran americanas abiertas en este instante (consultar https://www.somospadel.eu/#americanas).',
                ents.length ? `ENTRENOS ABIERTOS (${ents.length}):\n${ents.map(formatEvLine).join('\n')}` : 'ENTRENOS ABIERTOS: No figuran entrenos abiertos ahora mismo (consultar https://www.somospadel.eu/#entrenos).',
                tourns.length ? `TORNEOS OFICIALES (${tourns.length}):\n${tourns.map(t => `• "${t.name}" (${t.date || 'Próximamente'}) en ${t.club} — Categorías: ${t.categories}`).join('\n')}` : '',
                opens.length ? `PARTIDAS ABIERTAS BUSCANDO JUGADOR (${opens.length}):\n${opens.map(o => `• ${o.club} (${o.date} ${o.time}) Nivel ${o.level} — Faltan ${o.free} jugador(es)`).join('\n')}` : ''
            ].filter(Boolean).join('\n\n');

            return `${playerBlock}\n\nDATOS REALES DE ACTIVIDADES EN VIVO (FIRESTORE SOMOSPADEL.EU):\n${eventsBlock}`;
        }

        async generateAgentReply(conv, inboundText, analysis) {
            const player = this.identifyPlayerForConversation(conv);
            const agent = this.getAgentById(analysis.recommendedAgentId || conv.assignedAgentId);
            const verifiedContext = this._buildVerifiedContextSummary(player);
            const historyLines = (conv.messages || []).slice(-10).map(m =>
                `${m.direction === 'inbound' ? (conv.contactName || 'Jugador') : 'Asistente Somos Pádel'}: ${m.text}`
            ).join('\n');

            // Caso especial 1: Baja RGPD inmediata determinista (100% fiable)
            if (analysis.intent === 'gdpr_opt_out') {
                this.metrics.localNluCalls++;
                return {
                    text: `Hemos procesado tu baja inmediatamente ✅. Tu número (${conv.phoneDisplay}) ya no recibirá campañas ni comunicaciones promocionales de Somos Pádel Barcelona conforme al RGPD.\n\nSi en el futuro deseas volver a activarlas, solo tendrás que escribir *ALTA*. ¡Gracias y buen pádel! 🎾`,
                    provider: 'rgpd_guard',
                    agentId: agent.id,
                    estimatedTokens: 0
                };
            }

            // Caso especial 2: Alta RGPD
            if (analysis.intent === 'gdpr_opt_in') {
                this.metrics.localNluCalls++;
                return {
                    text: `¡Genial${player ? `, ${player.name.split(' ')[0]}` : ''}! 🎾💛💙 Hemos registrado tu consentimiento para recibir información de actividades y torneos de Somos Pádel Barcelona. Recuerda que puedes escribir *BAJA* cuando quieras. ¿En qué te puedo ayudar hoy?`,
                    provider: 'rgpd_guard',
                    agentId: agent.id,
                    estimatedTokens: 0
                };
            }

            const fullPrompt = `${agent.systemPrompt}

REGLAS OBLIGATORIAS DE SEGURIDAD Y VERACIDAD:
1. Responde en español natural de España (Barcelona), cercano, deportivo y conciso para WhatsApp (máximo 4-7 líneas cortas, fácil de leer en móvil).
2. Usa emojis con moderación (máximo 2-3 por mensaje, como 🎾, 💛💙, 🙌, 📍).
3. NUNCA te hagas pasar por una persona real; eres el asistente virtual de Somos Pádel Barcelona.
4. PROHIBIDO INVENTAR DATOS: usa ÚNICAMENTE los eventos, plazas, niveles, precios y estadísticas del bloque DATOS_VERIFICADOS. Si no hay eventos cargados o preguntan algo que no aparece ahí, indícalo con honestidad y remite a https://www.somospadel.eu/ o a Alex.
5. ${analysis.needsHuman ? 'IMPORTANTE: El jugador necesita atención humana. Responde con mucha empatía confirmando que acabas de pasar aviso prioritario a Alex / equipo de Somos Pádel para que le atienda personalmente.' : 'Termina con una pregunta breve y útil si ayuda a continuar la conversación.'}

=== DATOS_VERIFICADOS ===
${verifiedContext}

=== HISTORIAL RECIENTE DE LA CONVERSACIÓN ===
${historyLines}

=== ÚLTIMO MENSAJE DEL JUGADOR ===
"${inboundText}"

Escribe ÚNICAMENTE el mensaje de respuesta de WhatsApp (sin comillas envolventes ni prefijos como "Respuesta:"):`;

            const pref = this.config.aiProvider || 'auto';

            // 1. Intentar Google Gemini Free Tier (reutilizando CommunitySomos20 si está disponible)
            if (pref === 'gemini' || pref === 'auto') {
                const geminiReply = await this._tryGeminiProvider(fullPrompt, agent.temperature || 0.65);
                if (geminiReply) {
                    const estTokens = Math.round((fullPrompt.length + geminiReply.length) / 4);
                    this.metrics.geminiCalls++;
                    this.metrics.estimatedTokens += estTokens;
                    return {
                        text: geminiReply,
                        provider: 'gemini_free',
                        agentId: agent.id,
                        estimatedTokens: estTokens
                    };
                }
            }

            // 2. Intentar Ollama Local Open-Source (http://localhost:11434)
            if (pref === 'ollama' || (pref === 'auto' && this.config.ollamaEnabled === true)) {
                const ollamaReply = await this._tryOllamaProvider(fullPrompt, agent.temperature || 0.65);
                if (ollamaReply) {
                    const estTokens = Math.round((fullPrompt.length + ollamaReply.length) / 4);
                    this.metrics.ollamaCalls++;
                    this.metrics.estimatedTokens += estTokens;
                    return {
                        text: ollamaReply,
                        provider: `ollama_local (${this.config.ollamaModel})`,
                        agentId: agent.id,
                        estimatedTokens: estTokens
                    };
                }
            }

            // 3. Motor Conversacional Contextual Nativo SomosPadel (€0, 100% offline/sin API externa, datos reales)
            this.metrics.localNluCalls++;
            const nativeReply = this._buildSmartNativeReply(conv, inboundText, analysis, player, agent);
            return {
                text: nativeReply,
                provider: 'local_nlu_0eur',
                agentId: agent.id,
                estimatedTokens: 0
            };
        }

        async _tryGeminiProvider(prompt, temperature = 0.65) {
            try {
                if (window.CommunitySomos20 && typeof window.CommunitySomos20._callGemini === 'function') {
                    const key = await window.CommunitySomos20.getGeminiApiKey();
                    if (!key) return null;
                    const out = await window.CommunitySomos20._callGemini(prompt, {
                        temperature,
                        maxOutputTokens: 420,
                        timeoutMs: 11000
                    });
                    return out ? String(out).trim() : null;
                }
            } catch (e) {
                console.warn('[WhatsAppBotsEngine] Gemini fallback a motor local:', e?.message || e);
            }
            return null;
        }

        async _tryOllamaProvider(prompt, temperature = 0.65) {
            const base = String(this.config.ollamaBaseUrl || 'http://localhost:11434').replace(/\/+$/, '');
            const model = String(this.config.ollamaModel || 'llama3.1:8b').trim();
            let controller = null;
            let timer = null;
            try {
                const opts = {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        model,
                        stream: false,
                        options: { temperature },
                        messages: [
                            { role: 'user', content: prompt }
                        ]
                    })
                };
                if (typeof AbortController !== 'undefined') {
                    controller = new AbortController();
                    opts.signal = controller.signal;
                    timer = setTimeout(() => controller.abort(), 9000);
                }
                const res = await fetch(`${base}/api/chat`, opts);
                if (timer) clearTimeout(timer);
                if (!res.ok) return null;
                const json = await res.json();
                const content = json?.message?.content || json?.response || '';
                return content && content.trim() ? content.trim() : null;
            } catch (_) {
                if (timer) clearTimeout(timer);
                return null;
            }
        }

        async testOllamaConnection(baseUrlOverride = null, modelOverride = null) {
            const base = String(baseUrlOverride || this.config.ollamaBaseUrl || 'http://localhost:11434').replace(/\/+$/, '');
            const model = String(modelOverride || this.config.ollamaModel || 'llama3.1:8b').trim();
            const t0 = Date.now();
            try {
                const res = await fetch(`${base}/api/tags`);
                if (!res.ok) {
                    return { ok: false, error: `HTTP ${res.status} al conectar con Ollama en ${base}` };
                }
                const data = await res.json();
                const models = Array.isArray(data?.models) ? data.models.map(m => m.name) : [];
                return {
                    ok: true,
                    latencyMs: Date.now() - t0,
                    models,
                    selectedAvailable: models.length === 0 || models.some(m => m.includes(model.split(':')[0]))
                };
            } catch (e) {
                return {
                    ok: false,
                    error: 'Ollama no detectado en localhost:11434. Si quieres IA local 100% gratuita, instala Ollama (ollama.com) y ejecuta `ollama run llama3.1:8b` con `OLLAMA_ORIGINS=*`.'
                };
            }
        }

        _buildSmartNativeReply(conv, inboundText, analysis, player, agent) {
            const firstName = player?.name
                ? player.name.split(' ')[0]
                : (conv?.contactName ? conv.contactName.replace(/\(.*?\)/g, '').trim().split(' ')[0] : '');
            const hi = firstName ? `¡Hola ${firstName}!` : '¡Hola!';
            const isFirstBotMsg = !(conv.messages || []).some(m => m.direction === 'outbound');
            const intro = isFirstBotMsg
                ? `${hi} 🎾 Soy el asistente virtual de Somos Pádel Barcelona (${agent.shortName}). `
                : `${hi} `;

            if (analysis.needsHuman) {
                return `${intro}Gracias por avisarnos 🙌. He marcado tu mensaje para atención personal y acabo de pasar aviso directo a Alex / equipo de Somos Pádel para que te responda personalmente por aquí lo antes posible. 💛💙`;
            }

            const ams = this.appData.openAmericanas;
            const ents = this.appData.openEntrenos;
            const tourns = this.appData.tournaments;

            if (analysis.intent === 'tournaments_and_spots') {
                const list = [...ams.slice(0, 3), ...tourns.slice(0, 2)];
                if (list.length > 0) {
                    const lines = ams.slice(0, 3).map(ev => {
                        const spotsTxt = ev.free === 0
                            ? '🔴 Completo (lista de espera)'
                            : (ev.free <= 2 ? `🔥 ¡Últimas ${ev.free} plazas!` : `✅ ${ev.free} plazas libres (de ${ev.max})`);
                        return `• *${ev.name}* — ${ev.date || 'Próxima fecha'} ${ev.time ? `a las ${ev.time}` : ''} en ${ev.club} (Nivel ${ev.level}) · ${spotsTxt}\n  👉 ${ev.url}`;
                    });
                    if (lines.length === 0 && tourns.length > 0) {
                        tourns.slice(0, 2).forEach(t => {
                            lines.push(`• *${t.name}* — ${t.date || 'Próximamente'} en ${t.club} (${t.categories})`);
                        });
                    }
                    const personalTip = (player && player.level && player.level !== 'Sin definir')
                        ? `\n\nViendo que tienes *Nivel ${player.level}*, puedes reservar tu plaza directamente en 1 clic. ¿Te apetece que revisemos algún horario en concreto?`
                        : `\n\n¿Qué día o franja horaria te encaja mejor para jugar? 🎾`;
                    return `${intro}Aquí tienes las convocatorias reales abiertas ahora mismo en Somos Pádel:\n\n${lines.join('\n\n')}${personalTip}`;
                }
                return `${intro}Ahora mismo estamos actualizando las próximas convocatorias de americanas y torneos en la aplicación 🎾. Puedes consultar el calendario actualizado en vivo en 👉 https://www.somospadel.eu/#americanas .\n\nSi me dices tu nivel y qué días sueles jugar, tomo nota para avisarte en cuanto abramos cuadro. ¿Qué días prefieres?`;
            }

            if (analysis.intent === 'trainings_and_spots') {
                if (ents.length > 0) {
                    const lines = ents.slice(0, 3).map(ev =>
                        `• *${ev.name}* — ${ev.date || 'Esta semana'} ${ev.time || ''} en ${ev.club} (Nivel ${ev.level}) · ${ev.free > 0 ? `✅ ${ev.free} plazas disponibles` : '⏳ Lista de espera'}\n  👉 ${ev.url}`
                    );
                    return `${intro}Estos son los próximos *Entrenos* abiertos en tiempo real:\n\n${lines.join('\n\n')}\n\n¿Quieres apuntarte a alguno o prefieres otro horario? 🎾`;
                }
                return `${intro}En este instante no figura ningún entreno con plazas abiertas en el panel, pero abrimos nuevas sesiones cada semana en 👉 https://www.somospadel.eu/#entrenos . ¿Buscas entreno de mañana o de tarde?`;
            }

            if (analysis.intent === 'player_stats_community') {
                if (player) {
                    const actTxt = player.enrolledActivities?.length
                        ? `Además, te veo inscrito/a en: *${player.enrolledActivities.join(', ')}*.`
                        : `Ahora mismo no tienes ninguna inscripción activa para esta semana.`;
                    const recEv = [...ams, ...ents].find(e => e.free > 0);
                    const recTxt = recEv
                        ? `\n\n💡 Te recomiendo echarle un ojo a *${recEv.name}* (${recEv.date || 'próximamente'} en ${recEv.club}, quedan ${recEv.free} plazas): ${recEv.url}`
                        : '';
                    return `${intro}💛💙 ¡Qué bueno tenerte en la comunidad! He consultado tu ficha real en Somos Pádel:\n\n• Categoría / Nivel: *${player.level}*\n• Partidos registrados: *${player.matchesPlayed}*\n• Puntos Ranking ELO: *${player.points} pts*\n\n${actTxt}${recTxt}`;
                }
                return `${intro}💛💙 Para poder consultar tus estadísticas reales, nivel ELO y partidos disputados necesito que tu número esté vinculado a tu perfil en https://www.somospadel.eu/ . ¿Con qué nombre o email estás registrado en la App?`;
            }

            if (analysis.intent === 'lead_onboarding') {
                const sampleEv = ams[0] || ents[0];
                const sampleLine = sampleEv
                    ? `\n\nPor ejemplo, ahora mismo tenemos abierto *${sampleEv.name}* en ${sampleEv.club} (${sampleEv.free} plazas libres).`
                    : '';
                return `${hi} 🎾💛💙 ¡Bienvenido/a a Somos Pádel Barcelona! Soy el asistente virtual de la comunidad.\n\nOrganizamos Americanas, Entrenos, Torneos y Partidas Abiertas por niveles para que siempre juegues partidos equilibrados y con buen ambiente en Barcelona.${sampleLine}\n\nRegístrate gratis en 30 segundos aquí 👉 https://www.somospadel.eu/ y dime qué nivel aproximado tienes para recomendarte tu primer partido. 🙌`;
            }

            if (analysis.intent === 'how_it_works_pricing') {
                const pricedEv = [...ams, ...ents].find(e => e.priceMember);
                const priceInfo = pricedEv
                    ? `En eventos actuales como *${pricedEv.name}*, la tarifa oficial publicada es de *${pricedEv.priceMember}€*${pricedEv.priceExternal && pricedEv.priceExternal !== pricedEv.priceMember ? ` (${pricedEv.priceExternal}€ externos)` : ''}, incluyendo bolas nuevas y seguimiento en directo en la App.`
                    : `El importe exacto de cada americana o entreno viene detallado en la tarjeta de cada convocatoria dentro de la App según club y duración.`;
                return `${intro}Apuntarte en Somos Pádel es súper sencillo:\n\n1️⃣ Entras en 👉 https://www.somospadel.eu/\n2️⃣ Eliges la Americana, Entreno o Partida Abierta de tu nivel.\n3️⃣ Reservas plaza en 1 clic (y si se llena, entras en Lista de Espera / Suplentes SOS).\n\n${priceInfo} ¿Tienes alguna convocatoria concreta en mente? 🎾`;
            }

            if (analysis.intent === 'greeting') {
                if (player) {
                    return `${hi} 🎾💛💙 Soy el asistente virtual de Somos Pádel Barcelona. Te reconozco en el club con *Nivel ${player.level}* (${player.matchesPlayed} partidos registrados). ¿Quieres ver las próximas americanas/entrenos con plazas libres o consultar algo del club?`;
                }
                return `${hi} 🎾💛💙 Soy el asistente virtual de Somos Pádel Barcelona. Puedo ayudarte a ver próximos torneos y americanas con plazas libres, resolver dudas de inscripciones o ayudarte a entrar en la comunidad en https://www.somospadel.eu/ . ¿En qué te ayudo hoy?`;
            }

            // Respuesta conversacional general conectada a datos reales
            const totalOpen = ams.length + ents.length;
            const summaryLine = totalOpen > 0
                ? `Ahora mismo tenemos *${ams.length} americanas* y *${ents.length} entrenos* abiertos en https://www.somospadel.eu/ .`
                : `Puedes ver todas las actividades actualizadas en https://www.somospadel.eu/ .`;
            return `${intro}He tomado nota de tu mensaje 🙌. ${summaryLine}\n\n¿Quieres que te pase las plazas disponibles por fecha y nivel, consultar tus estadísticas en el club, o prefieres que le deje recado directo a Alex para que lo revise contigo? 🎾`;
        }

        // =========================================================================
        // 8. RECEPCIÓN DE MENSAJES (SIMULADOS O WEBHOOK) + SEGURIDAD + ANTI-SPAM
        // =========================================================================
        _isDuplicateInbound(messageId, phoneDigits, text) {
            if (messageId && this.processedMessageIds.has(messageId)) {
                return true;
            }
            const dedupeMs = (Number(this.config.limits.dedupeWindowSeconds) || 15) * 1000;
            const hashKey = `${phoneDigits}::${String(text || '').trim().toLowerCase()}`;
            const prevTs = this._recentInboundHashes.get(hashKey);
            if (prevTs && (Date.now() - prevTs) < dedupeMs) {
                return true;
            }
            this._recentInboundHashes.set(hashKey, Date.now());
            if (messageId) this.processedMessageIds.add(messageId);
            return false;
        }

        _canAutoReplyUnderLimits(phoneDigits) {
            const today = new Date().toISOString().slice(0, 10);
            if (this.metrics.dailyDate !== today) {
                this.metrics.dailyDate = today;
                this.metrics.dailyOutboundCount = 0;
            }
            const maxDaily = Number(this.config.limits.maxDailyOutboundMessages) || 250;
            if (this.metrics.dailyOutboundCount >= maxDaily) {
                return { ok: false, reason: `Límite diario global alcanzado (${maxDaily} mensajes/día)` };
            }

            const maxHourly = Number(this.config.limits.maxAiRepliesPerContactPerHour) || 8;
            const now = Date.now();
            const recent = (this._rateWindowByPhone.get(phoneDigits) || []).filter(ts => (now - ts) < 3600000);
            if (recent.length >= maxHourly) {
                return { ok: false, reason: `Límite anti-spam por jugador alcanzado (${maxHourly}/hora)` };
            }
            recent.push(now);
            this._rateWindowByPhone.set(phoneDigits, recent);
            return { ok: true };
        }

        async receiveInboundMessage({
            phone,
            playerId = null,
            contactName = '',
            text = '',
            messageId = null,
            isSimulated = true,
            skipExternalSend = false
        } = {}) {
            const cleanText = String(text || '').trim();
            if (!cleanText) throw new Error('El mensaje entrante está vacío.');

            if (!this.appData.loaded) {
                await this.syncSomosPadelData();
            }

            const explicitPlayer = playerId ? (this.appData.playersById.get(playerId) || null) : null;
            const phoneDigits = normalizePhone(phone) || (explicitPlayer?.phoneDigits || '') || '34612345101';
            if (!phoneDigits) throw new Error('Número de teléfono inválido.');

            // 1. Prevención de respuestas duplicadas
            if (this._isDuplicateInbound(messageId, phoneDigits, cleanText)) {
                this.metrics.blockedDuplicates++;
                this._persistAll();
                this._notify();
                return { deduplicated: true };
            }

            // 2. Localizar o crear conversación e identificar jugador registrado
            let conv = this.conversations.find(c =>
                (explicitPlayer && c.playerId === explicitPlayer.id) ||
                normalizePhone(c.phoneDigits) === phoneDigits
            );
            const matchedPlayer = explicitPlayer || this.appData.playersByPhone.get(phoneDigits) || null;
            const isRealTarget = !isDemoPhone(phoneDigits) && (Boolean(matchedPlayer) || !isSimulated);

            if (!conv) {
                conv = {
                    id: `conv_${phoneDigits}`,
                    phoneDigits,
                    phoneDisplay: formatPhoneDisplay(phoneDigits),
                    contactName: matchedPlayer ? matchedPlayer.name : (contactName || `Jugador ${formatPhoneDisplay(phoneDigits)}`),
                    isSimulated: !isRealTarget,
                    isDemoContact: !isRealTarget,
                    playerId: matchedPlayer ? matchedPlayer.id : null,
                    assignedAgentId: this.config.defaultAgentId || 'wa_atencion',
                    aiEnabled: true,
                    unreadCount: 0,
                    needsHuman: false,
                    awaitingApproval: false,
                    tags: matchedPlayer ? [matchedPlayer.category] : ['No registrado'],
                    consentStatus: this.consents[phoneDigits]?.status || (matchedPlayer ? matchedPlayer.gdprConsent : 'granted'),
                    consentUpdatedAt: new Date().toISOString(),
                    lastMessageAt: new Date().toISOString(),
                    lastMessagePreview: cleanText,
                    pendingSuggestion: null,
                    memoryNotes: [],
                    messages: []
                };
                this.conversations.unshift(conv);
            } else {
                if (matchedPlayer && !conv.playerId) {
                    conv.playerId = matchedPlayer.id;
                }
                if (isRealTarget) {
                    conv.isSimulated = false;
                    conv.isDemoContact = false;
                }
            }

            const nowIso = new Date().toISOString();
            const inMsg = {
                id: messageId || uid('in'),
                direction: 'inbound',
                senderName: matchedPlayer ? matchedPlayer.name : conv.contactName,
                text: cleanText,
                timestamp: nowIso,
                status: 'received',
                isSimulated: Boolean(isSimulated)
            };

            conv.messages.push(inMsg);
            conv.lastMessageAt = nowIso;
            conv.lastMessagePreview = cleanText;
            conv.unreadCount = (conv.unreadCount || 0) + 1;
            this.metrics.messagesReceived++;
            this.metrics.serviceConversationsFree++; // Respuestas dentro de ventana de servicio 24h Meta = 0€

            // Reordenar conversación arriba del inbox
            this.conversations = [conv, ...this.conversations.filter(c => c.id !== conv.id)];

            // 3. Analizar intención, RGPD y agente recomendado
            const player = this.identifyPlayerForConversation(conv);
            const analysis = this.analyzeInboundIntent(cleanText, player, conv.assignedAgentId);

            if (this.config.autoRouteByIntent && analysis.recommendedAgentId) {
                conv.assignedAgentId = analysis.recommendedAgentId;
            }

            // Actualizar consentimiento RGPD si pidió BAJA o ALTA
            if (analysis.intent === 'gdpr_opt_out') {
                this.setContactConsent(phoneDigits, 'revoked', 'whatsapp_keyword_baja', conv.contactName);
                conv.consentStatus = 'revoked';
                this.metrics.gdprOptOuts++;
            } else if (analysis.intent === 'gdpr_opt_in') {
                this.setContactConsent(phoneDigits, 'granted', 'whatsapp_keyword_alta', conv.contactName);
                conv.consentStatus = 'granted';
            }

            if (analysis.needsHuman) {
                conv.needsHuman = true;
                if (!conv.tags.includes('⚠️ Ayuda Humana')) conv.tags.unshift('⚠️ Ayuda Humana');
                this.logAudit('HUMAN_HANDOFF_DETECTED', `${conv.contactName}: ${analysis.reason}`, 'IA Router', 'warning');
            }

            // 4. Comprobar interruptores de IA (Global + Individual de la conversación)
            const isAiActive = this.config.globalAiEnabled && conv.aiEnabled;
            if (!isAiActive && analysis.intent !== 'gdpr_opt_out') {
                this._persistAll();
                this._notify();
                return { conversation: conv, action: 'ai_paused' };
            }

            // 5. Generar respuesta con el Agente IA
            const generated = await this.generateAgentReply(conv, cleanText, analysis);
            const agentObj = this.getAgentById(generated.agentId);

            // Determinar comportamiento según los 3 Modos de Funcionamiento:
            // - manual: prepara respuesta sugerida para que el admin la envíe
            // - supervised: responde consultas sencillas y pide aprobación si hay complejidad o ayuda humana
            // - automatic: responde directamente (salvo límite anti-spam)
            const mode = this.config.operationMode || 'supervised';
            const requiresApprovalInSupervised = mode === 'supervised' && (analysis.needsHuman || analysis.complexity !== 'simple');

            if (analysis.intent === 'gdpr_opt_out') {
                // Las confirmaciones legales de baja RGPD se envían siempre al instante
                await this._appendOutboundReply(conv, generated.text, {
                    senderName: `${agentObj.emoji} ${agentObj.shortName} (RGPD)`,
                    agentId: agentObj.id,
                    provider: generated.provider,
                    isSimulated
                });
                return { conversation: conv, action: 'auto_replied_gdpr' };
            }

            if (mode === 'manual' || requiresApprovalInSupervised) {
                conv.pendingSuggestion = {
                    id: uid('sug'),
                    agentId: agentObj.id,
                    provider: generated.provider,
                    reason: mode === 'manual'
                        ? 'Modo Manual activo: respuesta preparada por la IA lista para revisar y enviar.'
                        : `Modo Supervisado: requiere tu aprobación (${analysis.reason}).`,
                    createdAt: new Date().toISOString(),
                    text: generated.text
                };
                conv.awaitingApproval = true;
                this.metrics.aiDraftsSuggested++;
                this._persistAll();
                this._notify();
                return { conversation: conv, action: 'draft_prepared', suggestion: conv.pendingSuggestion };
            }

            // Envío automático (Modo Automático, o consulta sencilla en Modo Supervisado)
            const rateCheck = this._canAutoReplyUnderLimits(phoneDigits);
            if (!rateCheck.ok) {
                this.metrics.blockedRateLimit++;
                conv.pendingSuggestion = {
                    id: uid('sug'),
                    agentId: agentObj.id,
                    provider: generated.provider,
                    reason: `Retenido por seguridad: ${rateCheck.reason}`,
                    createdAt: new Date().toISOString(),
                    text: generated.text
                };
                conv.awaitingApproval = true;
                this.logAudit('RATE_LIMIT_GUARD', `${conv.contactName}: ${rateCheck.reason}`, 'Security Guard', 'warning');
                this._persistAll();
                this._notify();
                return { conversation: conv, action: 'rate_limited_to_draft' };
            }

            await this._appendOutboundReply(conv, generated.text, {
                senderName: `${agentObj.emoji} ${agentObj.shortName} (IA)`,
                agentId: agentObj.id,
                provider: generated.provider,
                isSimulated,
                skipAutoSend: skipExternalSend === true
            });

            // Si pidió ayuda humana, pausamos IA en este hilo tras confirmar que avisamos a Alex
            if (analysis.needsHuman) {
                conv.aiEnabled = false;
            }

            return { conversation: conv, action: 'auto_replied' };
        }

        async _appendOutboundReply(conv, text, meta = {}) {
            const clean = String(text || '').trim();
            if (!clean) return null;

            const isRealTarget = this.isRealRecipientConversation(conv);
            const shouldAutoSend = meta.forceAutoSend === true
                || (meta.skipAutoSend !== true && this.config.autoSendRealWhatsApp !== false && isRealTarget);

            const outMsg = {
                id: uid('out'),
                direction: 'outbound',
                senderName: meta.senderName || '👤 Admin Somos Pádel',
                agentId: meta.agentId || null,
                provider: meta.provider || 'manual_human',
                text: clean,
                timestamp: new Date().toISOString(),
                status: shouldAutoSend ? 'sending' : 'read',
                autoSent: false,
                transport: shouldAutoSend ? 'dispatching' : 'panel_only',
                deliveryError: null,
                isSimulated: !isRealTarget
            };

            conv.messages.push(outMsg);
            conv.lastMessageAt = outMsg.timestamp;
            conv.lastMessagePreview = clean;
            conv.pendingSuggestion = null;
            conv.awaitingApproval = false;
            conv.unreadCount = 0;

            this.metrics.messagesSent++;
            this.metrics.dailyOutboundCount = (this.metrics.dailyOutboundCount || 0) + 1;
            if (meta.agentId) this.metrics.aiRepliesGenerated++;
            else this.metrics.humanInterventions++;

            this.conversations = [conv, ...this.conversations.filter(c => c.id !== conv.id)];
            this._persistAll();
            this._syncConversationToFirestore(conv);
            this._notify();

            if (shouldAutoSend) {
                const dispatchRes = await this.dispatchRealWhatsApp(conv.phoneDigits, clean, {
                    contactName: conv.contactName
                });
                if (dispatchRes.ok) {
                    outMsg.id = dispatchRes.messageId || outMsg.id;
                    outMsg.status = 'delivered';
                    outMsg.autoSent = true;
                    outMsg.transport = dispatchRes.transport;
                    outMsg.deliveryError = null;
                    outMsg.deliveryCode = null;
                } else {
                    outMsg.status = dispatchRes.code === 'INVALID_WHATSAPP_NUMBER' ? 'failed' : 'pending_bridge';
                    outMsg.autoSent = false;
                    outMsg.transport = 'none';
                    outMsg.deliveryError = dispatchRes.error || 'No se pudo auto-enviar';
                    outMsg.deliveryCode = dispatchRes.code || 'SEND_ERROR';
                }
                this._persistAll();
                this._syncConversationToFirestore(conv);
                this._notify();
            }

            return outMsg;
        }

        async autoSendExistingMessage(convId, msgIndex) {
            const conv = this.conversations.find(c => c.id === convId);
            const msg = conv?.messages?.[msgIndex];
            if (!conv || !msg) throw new Error('Mensaje no encontrado en la conversación.');
            if (!conv.phoneDigits) throw new Error('Este jugador no tiene teléfono móvil válido.');

            msg.status = 'sending';
            msg.deliveryError = null;
            this._notify();

            const res = await this.dispatchRealWhatsApp(conv.phoneDigits, msg.text, {
                contactName: conv.contactName
            });

            if (res.ok) {
                msg.status = 'delivered';
                msg.autoSent = true;
                msg.transport = res.transport;
                msg.deliveryError = null;
                msg.deliveryCode = null;
            } else {
                msg.status = res.code === 'INVALID_WHATSAPP_NUMBER' ? 'failed' : 'pending_bridge';
                msg.autoSent = false;
                msg.deliveryError = res.error;
                msg.deliveryCode = res.code;
            }

            this._persistAll();
            this._syncConversationToFirestore(conv);
            this._notify();
            return res;
        }

        async sendManualMessage(convId, text, options = {}) {
            const conv = this.conversations.find(c => c.id === convId);
            if (!conv) throw new Error('Conversación no encontrada.');
            const clean = String(text || '').trim();
            if (!clean) throw new Error('Escribe un mensaje antes de enviar.');
            conv.needsHuman = false;
            conv.tags = (conv.tags || []).filter(t => t !== '⚠️ Ayuda Humana');
            return this._appendOutboundReply(conv, clean, {
                senderName: '👤 Alex · Somos Pádel',
                agentId: null,
                provider: 'manual_human',
                forceAutoSend: options.forceAutoSend === true,
                skipAutoSend: options.skipAutoSend === true
            });
        }

        async approveSuggestion(convId, editedText = null, options = {}) {
            const conv = this.conversations.find(c => c.id === convId);
            if (!conv || !conv.pendingSuggestion) throw new Error('No hay respuesta pendiente de aprobar.');
            const sug = conv.pendingSuggestion;
            const ag = this.getAgentById(sug.agentId);
            const finalTxt = editedText !== null ? String(editedText).trim() : sug.text;
            return this._appendOutboundReply(conv, finalTxt, {
                senderName: `${ag.emoji} ${ag.shortName} (Aprobado)`,
                agentId: ag.id,
                provider: sug.provider,
                forceAutoSend: options.forceAutoSend === true,
                skipAutoSend: options.skipAutoSend === true
            });
        }

        discardSuggestion(convId) {
            const conv = this.conversations.find(c => c.id === convId);
            if (!conv) return;
            conv.pendingSuggestion = null;
            conv.awaitingApproval = false;
            this._persistAll();
            this._notify();
        }

        async regenerateSuggestion(convId) {
            const conv = this.conversations.find(c => c.id === convId);
            if (!conv) return null;
            const lastInbound = [...(conv.messages || [])].reverse().find(m => m.direction === 'inbound');
            const promptTxt = lastInbound ? lastInbound.text : 'Hola, ¿qué actividades tenéis disponibles?';
            const player = this.identifyPlayerForConversation(conv);
            const analysis = this.analyzeInboundIntent(promptTxt, player, conv.assignedAgentId);
            const gen = await this.generateAgentReply(conv, promptTxt, analysis);
            conv.pendingSuggestion = {
                id: uid('sug'),
                agentId: gen.agentId,
                provider: gen.provider,
                reason: 'Borrador regenerado por el administrador',
                createdAt: new Date().toISOString(),
                text: gen.text
            };
            conv.awaitingApproval = true;
            this.metrics.aiDraftsSuggested++;
            this._persistAll();
            this._notify();
            return conv.pendingSuggestion;
        }

        createNewSandboxConversation({ name, phone, agentId = 'wa_atencion', initialMessage = '' } = {}) {
            const cleanName = String(name || 'Jugador Prueba BCN').trim();
            const digits = normalizePhone(phone || `34600${Math.floor(100000 + Math.random() * 899999)}`);
            let conv = this.conversations.find(c => c.phoneDigits === digits);
            if (!conv) {
                const matched = this.appData.playersByPhone.get(digits) || null;
                conv = {
                    id: `conv_${digits}`,
                    phoneDigits: digits,
                    phoneDisplay: formatPhoneDisplay(digits),
                    contactName: matched ? matched.name : cleanName,
                    isSimulated: true,
                    playerId: matched ? matched.id : null,
                    assignedAgentId: agentId || this.config.defaultAgentId,
                    aiEnabled: true,
                    unreadCount: 0,
                    needsHuman: false,
                    awaitingApproval: false,
                    tags: ['Simulación Sandbox'],
                    consentStatus: 'granted',
                    consentUpdatedAt: new Date().toISOString(),
                    lastMessageAt: new Date().toISOString(),
                    lastMessagePreview: initialMessage || 'Conversación de prueba creada',
                    pendingSuggestion: null,
                    memoryNotes: [],
                    messages: []
                };
                this.consents[digits] = {
                    phoneDigits: digits,
                    name: conv.contactName,
                    status: 'granted',
                    source: 'admin_sandbox',
                    updatedAt: new Date().toISOString()
                };
                this.conversations.unshift(conv);
                this._persistAll();
                this._notify();
            }
            return conv;
        }

        _syncConversationToFirestore(conv) {
            if (!window.db || !window.firebase?.auth?.()?.currentUser || !conv) return;
            try {
                const summary = {
                    id: conv.id,
                    phoneDigits: conv.phoneDigits,
                    phoneDisplay: conv.phoneDisplay,
                    contactName: conv.contactName,
                    isSimulated: Boolean(conv.isSimulated),
                    playerId: conv.playerId || null,
                    assignedAgentId: conv.assignedAgentId,
                    aiEnabled: Boolean(conv.aiEnabled),
                    needsHuman: Boolean(conv.needsHuman),
                    awaitingApproval: Boolean(conv.awaitingApproval),
                    consentStatus: conv.consentStatus || 'pending',
                    lastMessageAt: conv.lastMessageAt,
                    lastMessagePreview: String(conv.lastMessagePreview || '').slice(0, 220),
                    recentMessages: (conv.messages || []).slice(-25)
                };
                window.db.collection('whatsapp_conversations').doc(conv.id).set(summary, { merge: true }).catch(() => {});
            } catch (_) {}
        }

        // =========================================================================
        // 9. GESTIÓN DE CONSENTIMIENTOS RGPD Y CAMPAÑAS IA
        // =========================================================================
        setContactConsent(phoneRaw, status, source = 'admin_panel', name = '') {
            const digits = normalizePhone(phoneRaw);
            if (!digits) return null;
            const validStatus = ['granted', 'pending', 'revoked'].includes(status) ? status : 'pending';
            this.consents[digits] = {
                phoneDigits: digits,
                phoneDisplay: formatPhoneDisplay(digits),
                name: name || this.consents[digits]?.name || this.appData.playersByPhone.get(digits)?.name || 'Contacto',
                status: validStatus,
                source,
                updatedAt: new Date().toISOString()
            };
            const conv = this.conversations.find(c => c.phoneDigits === digits);
            if (conv) conv.consentStatus = validStatus;
            const pl = this.appData.playersByPhone.get(digits);
            if (pl) pl.gdprConsent = validStatus;

            this.logAudit('GDPR_CONSENT_UPDATE', `Consentimiento de ${formatPhoneDisplay(digits)} -> ${validStatus.toUpperCase()} (${source})`);
            this._persistAll();
            this._notify();
            return this.consents[digits];
        }

        getCampaignAudience({
            categoryFilter = 'all',
            activityFilter = 'all',
            onlyWithConsent = true,
            searchQuery = ''
        } = {}) {
            const q = String(searchQuery || '').toLowerCase().trim();
            const sourceList = this.appData.players.length > 0
                ? this.appData.players
                : this.conversations.map(c => ({
                    id: c.playerId || c.id,
                    name: c.contactName,
                    phoneDigits: c.phoneDigits,
                    phoneDisplay: c.phoneDisplay,
                    level: '3.5',
                    category: (c.tags && c.tags[0]) || 'Nivel 3.5',
                    matchesPlayed: 4,
                    enrolledActivities: [],
                    gdprConsent: c.consentStatus || 'granted'
                }));

            return sourceList.filter(p => {
                if (!p.phoneDigits) return false;
                const consent = this.consents[p.phoneDigits]?.status || p.gdprConsent || 'pending';
                if (onlyWithConsent && consent !== 'granted') return false;
                if (consent === 'revoked') return false; // NUNCA incluir dados de baja RGPD

                if (categoryFilter !== 'all') {
                    const lvlNum = parseFloat(String(p.level).replace(',', '.'));
                    if (categoryFilter === 'iniciacion' && (isNaN(lvlNum) || lvlNum >= 3.0)) return false;
                    if (categoryFilter === 'intermedio' && (isNaN(lvlNum) || lvlNum < 3.0 || lvlNum > 4.0)) return false;
                    if (categoryFilter === 'avanzado' && (isNaN(lvlNum) || lvlNum <= 4.0)) return false;
                }

                if (activityFilter === 'active_enrolled' && (!p.enrolledActivities || p.enrolledActivities.length === 0)) {
                    return false;
                }
                if (activityFilter === 'not_enrolled' && p.enrolledActivities && p.enrolledActivities.length > 0) {
                    return false;
                }
                if (activityFilter === 'experienced' && (p.matchesPlayed || 0) < 3) {
                    return false;
                }

                if (q && !String(p.name).toLowerCase().includes(q) && !String(p.phoneDisplay).includes(q)) {
                    return false;
                }
                return true;
            });
        }

        renderPersonalizedCampaignText(templateBody, recipient) {
            const firstName = String(recipient?.name || 'Jugador').replace(/\(.*?\)/g, '').trim().split(' ')[0] || 'Jugador';
            const nextEv = this.appData.openAmericanas[0] || this.appData.openEntrenos[0];
            const evName = nextEv ? `${nextEv.name} (${nextEv.club})` : 'nuestras próximas Americanas en Barcelona';
            const freeSpots = nextEv ? String(nextEv.free) : 'últimas';
            const lvl = (recipient?.level && recipient.level !== 'Sin definir') ? recipient.level : 'tu categoría';

            return String(templateBody || '')
                .replace(/\{\{\s*nombre\s*\}\}/gi, firstName)
                .replace(/\{\{\s*nivel\s*\}\}/gi, lvl)
                .replace(/\{\{\s*proximo_evento\s*\}\}/gi, evName)
                .replace(/\{\{\s*plazas_libres\s*\}\}/gi, freeSpots);
        }

        async createOrRunCampaign({
            name,
            templateId,
            customBody,
            categoryFilter = 'all',
            activityFilter = 'all',
            scheduledAt = null,
            selectedPhones = null,
            agentId = 'wa_captacion',
            executeNowInSandbox = false
        } = {}) {
            const tpl = OFFICIAL_TEMPLATES.find(t => t.id === templateId) || OFFICIAL_TEMPLATES[0];
            const bodyToUse = String(customBody || tpl.body).trim();
            if (!bodyToUse) throw new Error('El mensaje de la campaña no puede estar vacío.');

            // Filtrado estricto: NUNCA contactos sin consentimiento válido
            let eligible = this.getCampaignAudience({
                categoryFilter,
                activityFilter,
                onlyWithConsent: true
            });

            if (Array.isArray(selectedPhones) && selectedPhones.length > 0) {
                const allowSet = new Set(selectedPhones.map(normalizePhone));
                eligible = eligible.filter(p => allowSet.has(p.phoneDigits));
            }

            if (eligible.length === 0) {
                throw new Error('No hay destinatarios con consentimiento RGPD válido para los filtros seleccionados.');
            }

            const maxBatch = Number(this.config.limits.maxCampaignBatchSize) || 100;
            const finalRecipients = eligible.slice(0, maxBatch);

            const campaign = {
                id: uid('camp'),
                name: String(name || `Campaña Somos Pádel ${new Date().toLocaleDateString('es-ES')}`).trim(),
                templateId: tpl.id,
                templateName: tpl.name,
                templateCategory: tpl.category,
                bodyTemplate: bodyToUse,
                agentId,
                filters: { categoryFilter, activityFilter },
                recipientCount: finalRecipients.length,
                recipientsPreview: finalRecipients.slice(0, 12).map(r => ({
                    name: r.name,
                    phoneDisplay: r.phoneDisplay,
                    phoneDigits: r.phoneDigits,
                    level: r.level
                })),
                scheduledAt: scheduledAt || null,
                environment: 'sandbox_simulation', // Bloqueado envío real automático durante desarrollo
                status: scheduledAt && !executeNowInSandbox ? 'scheduled' : 'simulated_completed',
                stats: {
                    targeted: finalRecipients.length,
                    sent: executeNowInSandbox ? finalRecipients.length : 0,
                    delivered: executeNowInSandbox ? finalRecipients.length : 0,
                    read: executeNowInSandbox ? Math.max(1, Math.round(finalRecipients.length * 0.78)) : 0,
                    replied: 0,
                    optOuts: 0
                },
                estimatedMetaCostIfLiveEur: Number((finalRecipients.length * (tpl.estimatedMetaCostEur || 0.0529)).toFixed(2)),
                actualCostIncurredEur: 0,
                createdAt: new Date().toISOString()
            };

            // Si se simula en Sandbox, inyectamos el mensaje personalizado en hasta 3 conversaciones del panel para poder probar respuestas reales sin coste
            if (executeNowInSandbox) {
                const sampleTargets = finalRecipients.slice(0, 3);
                const ag = this.getAgentById(agentId);
                for (const target of sampleTargets) {
                    const msgText = this.renderPersonalizedCampaignText(bodyToUse, target);
                    const conv = this.createNewSandboxConversation({
                        name: target.name,
                        phone: target.phoneDigits,
                        agentId: ag.id
                    });
                    await this._appendOutboundReply(conv, msgText, {
                        senderName: `📢 Campaña IA (${ag.shortName})`,
                        agentId: ag.id,
                        provider: 'campaign_sandbox_0eur'
                    });
                }
                this.metrics.marketingTemplatesSimulated += finalRecipients.length;
                this.logAudit('CAMPAIGN_SIMULATED', `Campaña "${campaign.name}" simulada en Sandbox (${finalRecipients.length} jugadores con consentimiento · Coste real: 0,00 €)`);
            } else {
                this.logAudit('CAMPAIGN_SCHEDULED', `Campaña "${campaign.name}" guardada/programada en modo seguro (${finalRecipients.length} destinatarios autorizados)`);
            }

            this.campaigns.unshift(campaign);
            this._persistAll();
            if (window.db && window.firebase?.auth?.()?.currentUser) {
                try {
                    window.db.collection('whatsapp_campaigns').doc(campaign.id).set(campaign).catch(() => {});
                } catch (_) {}
            }
            this._notify();
            return campaign;
        }

        // =========================================================================
        // 10. GUARDADO SEGURO DE CREDENCIALES META EN SERVIDOR (NUNCA EN FRONTEND)
        // =========================================================================
        async saveMetaCredentialsServerSide({ phoneNumberId, wabaId, verifyToken, accessToken, appSecret }) {
            const cleanPhoneId = String(phoneNumberId || '').trim();
            const cleanWabaId = String(wabaId || '').trim();
            const cleanVerify = String(verifyToken || 'somospadel_bcn_verify_2026').trim();

            // Actualizar metadatos públicos no sensibles localmente
            this.config.metaConfig.phoneNumberId = cleanPhoneId;
            this.config.metaConfig.wabaId = cleanWabaId;
            this.config.metaConfig.verifyToken = cleanVerify;
            this._persistAll();

            // Si introdujo Access Token o App Secret, enviarlo EXCLUSIVAMENTE a Cloud Function (jamás a localStorage)
            if ((accessToken && accessToken.trim()) || (appSecret && appSecret.trim())) {
                if (!window.firebase || typeof window.firebase.functions !== 'function') {
                    throw new Error('Firebase Functions SDK no está cargado para guardar el token secreto en el servidor.');
                }
                const saveFn = window.firebase.functions().httpsCallable('saveWhatsAppMetaCredentials');
                const res = await saveFn({
                    businessPhone: this.config.businessPhone,
                    phoneNumberId: cleanPhoneId,
                    wabaId: cleanWabaId,
                    verifyToken: cleanVerify,
                    accessToken: String(accessToken || '').trim(),
                    appSecret: String(appSecret || '').trim()
                });
                if (res?.data?.ok) {
                    this.config.metaConfig.hasServerToken = Boolean(res.data.hasServerToken);
                    this.config.metaConfig.tokenLast4 = res.data.tokenLast4 || '';
                    this._persistAll();
                    this.logAudit('META_CREDENTIALS_SEALED', `Credenciales Meta WhatsApp Cloud API selladas en servidor (Búnker Solo-Servidor · Token ****${this.config.metaConfig.tokenLast4})`);
                }
                this._notify();
                return res?.data || { ok: true };
            }

            await this._syncConfigToFirestore();
            this._notify();
            return { ok: true, metadataOnly: true };
        }

        // =========================================================================
        // 11. VIGILANTE AUTÓNOMO EN VIVO (INTERNET FIRESTORE + PUENTE + SIMULADOR)
        // =========================================================================
        startAutonomousWatchers() {
            if (this._watchersStarted) return;
            this._watchersStarted = true;
            this.simAutopilotRunning = false;
            this._simAutopilotTimer = null;
            this._simTurnCursor = 0;

            // 1. Escuchar conversaciones reales entrantes desde Firestore (Webhook Meta Cloud API 24/7 en Internet)
            if (window.db && typeof window.db.collection === 'function') {
                try {
                    const colRef = window.db.collection('whatsapp_conversations');
                    if (typeof colRef.onSnapshot === 'function') {
                        this._firestoreUnsub = colRef.limit(50).onSnapshot((snap) => {
                            let changed = false;
                            (snap.docs || []).forEach(doc => {
                                const d = doc.data ? (doc.data() || {}) : {};
                                if (!d.phoneDigits) return;
                                const existing = this.conversations.find(c => c.id === doc.id || c.phoneDigits === d.phoneDigits);
                                if (!existing) {
                                    this.conversations.unshift({
                                        id: doc.id,
                                        phoneDigits: d.phoneDigits,
                                        phoneDisplay: formatPhoneDisplay(d.phoneDigits),
                                        contactName: d.contactName || formatPhoneDisplay(d.phoneDigits),
                                        isSimulated: Boolean(d.isSimulated),
                                        isDemoContact: false,
                                        playerId: d.playerId || null,
                                        assignedAgentId: d.assignedAgentId || this.config.defaultAgentId || 'wa_atencion',
                                        aiEnabled: d.aiEnabled !== false,
                                        unreadCount: Number(d.unreadCount || 0),
                                        needsHuman: Boolean(d.needsHuman),
                                        awaitingApproval: Boolean(d.awaitingApproval),
                                        tags: Array.isArray(d.tags) ? d.tags : ['WhatsApp Live'],
                                        consentStatus: d.consentStatus || 'granted',
                                        lastMessageAt: d.lastMessageAt || new Date().toISOString(),
                                        lastMessagePreview: d.lastMessagePreview || '',
                                        pendingSuggestion: null,
                                        memoryNotes: [],
                                        messages: Array.isArray(d.recentMessages) ? d.recentMessages : []
                                    });
                                    changed = true;
                                } else if (Array.isArray(d.recentMessages) && d.recentMessages.length > (existing.messages || []).length) {
                                    existing.messages = d.recentMessages;
                                    existing.lastMessageAt = d.lastMessageAt || existing.lastMessageAt;
                                    existing.lastMessagePreview = d.lastMessagePreview || existing.lastMessagePreview;
                                    changed = true;
                                }
                            });
                            if (changed) {
                                this._relinkConversationsToPlayers();
                                this._persistAll();
                                this._notify();
                            }
                        }, () => {});
                    }
                } catch (_) {}
            }

            // 2. Polling ligero de mensajes entrantes reales desde el Puente Local (+34 694 58 48 26) si está activo
            setInterval(async () => {
                await this.checkLocalBridgeStatus({ silent: true }).catch(() => {});
                if (!this.config.globalAiEnabled || !this.bridgeStatus?.connected) return;
                const base = String(this.config.localBridgeUrl || 'http://127.0.0.1:8766').replace(/\/+$/, '');
                try {
                    const resp = await this._fetchJsonWithTimeout(`${base}/api/whatsapp/inbound`, { method: 'GET' }, 2500);
                    const items = Array.isArray(resp?.data?.messages) ? resp.data.messages : [];
                    for (const item of items) {
                        if (!item || !item.phone || !item.text) continue;
                        await this.receiveInboundMessage({
                            phone: item.phone,
                            contactName: item.contactName || '',
                            text: item.text,
                            messageId: item.id || null,
                            isSimulated: false
                        });
                    }
                } catch (_) {}
            }, 6500);
        }

        /**
         * Ejecuta un turno autónomo del Simulador en vivo usando jugadores y eventos reales de Firestore
         * (Sin enviar WhatsApp real al móvil del jugador para poder ver trabajar sola a la IA en somospadel.eu con 0 € y 0 molestias)
         */
        async runAutonomousSimulatorStep() {
            if (!this.appData.loaded) {
                await this.syncSomosPadelData();
            }

            const realisticQuestions = [
                '¡Buenas! ¿Qué americanas tenéis abiertas esta semana y cuántas plazas libres quedan?',
                'Hola! ¿Cuántos partidos y puntos ELO llevo registrados ahora mismo en mi ficha?',
                '¡Hola! ¿Tenéis algún entreno abierto próximamente y cómo me apunto?',
                'Buenas tardes, ¿cómo funciona la inscripción en la web y cuánto cuesta la partida?',
                '¡Hola equipo! Me han hablado muy bien de Somos Pádel en Barcelona, ¿qué actividades me recomendáis para mi nivel?'
            ];

            const realPool = this.appData.players.filter(p => p.hasValidPhone);
            const idx = this._simTurnCursor++;
            const question = realisticQuestions[idx % realisticQuestions.length];

            let targetPlayer = null;
            let phone = '+34 612 34 51 01';
            let name = 'Miguel Ángel Roca (Simulación)';

            if (realPool.length > 0) {
                targetPlayer = realPool[idx % realPool.length];
                phone = targetPlayer.phoneDigits;
                name = targetPlayer.name;
            }

            const res = await this.receiveInboundMessage({
                playerId: targetPlayer ? targetPlayer.id : null,
                phone,
                contactName: name,
                text: question,
                messageId: uid('autosim'),
                isSimulated: true,
                skipExternalSend: true // Simulación visual 100% segura en Internet sin molestar al móvil real del jugador
            });

            return res;
        }

        // =========================================================================
        // 12. RECOMENDADOR INTELIGENTE IA + 6 TIPOS DE MENSAJE ESTRATÉGICOS ("ENVIAR SÍ")
        // =========================================================================
        getSmartMessagePresets() {
            return [
                {
                    id: 'auto_ai',
                    shortLabel: '🧠 Automático IA',
                    title: '0 · Recomendación Automática IA (Prioriza Gran Torneo Open + Nivel)',
                    description: 'La IA prioriza automáticamente el Gran Torneo Open activo (ej: 5º OPEN SOMOS PÁDEL BCN) y el encaje del jugador.',
                    agentId: 'wa_torneos'
                },
                {
                    id: 'major_open_promo',
                    shortLabel: '🏆 Promo 5º OPEN / Torneo',
                    title: '1 · Convocatoria Especial Gran Torneo (5º OPEN SOMOS PÁDEL BCN)',
                    description: 'Promoción estrella para llenar el 5º OPEN (Pareja Fija, sede, horario, pistas, precio e inscripción directa en App y Playtomic).',
                    agentId: 'wa_torneos'
                },
                {
                    id: 'invite_event',
                    shortLabel: '🎾 Invitar Evento Activo',
                    title: '2 · Invitación Directa a Evento Activo (Americana / Entreno / Open)',
                    description: 'Invita al jugador al evento activo que elijas arriba con fecha, precio, plazas libres y link directo.',
                    agentId: 'wa_torneos'
                },
                {
                    id: 'bring_partner',
                    shortLabel: '🤝 Ven con tu Pareja',
                    title: '3 · Busca Pareja Fija / Ven con un Amigo al Torneo o Americana',
                    description: 'Ideal para el 5º OPEN (Pareja Fija): anima al jugador a apuntarse con su compañero/a habitual o pedir que le busquéis pareja de su nivel.',
                    agentId: 'wa_captacion'
                },
                {
                    id: 'weekly_agenda',
                    shortLabel: '📅 Cartelera + 5º OPEN',
                    title: '4 · Cartelera Completa (5º OPEN + Americanas y Entrenos Abiertos)',
                    description: 'Envía de un vistazo todos los eventos activos destacando el 5º OPEN SOMOS PÁDEL BCN junto a las Americanas de la semana.',
                    agentId: 'wa_torneos'
                },
                {
                    id: 'urgent_last_spots',
                    shortLabel: '🔥 Últimas Plazas / SOS',
                    title: '5 · Urgencia: Cerrar Pista / Últimas Plazas',
                    description: 'Mensaje corto y directo para cerrar pistas pendientes o cubrir bajas de última hora.',
                    agentId: 'wa_torneos'
                },
                {
                    id: 'vip_elo_reactivate',
                    shortLabel: '💛💙 Reactivar Habitual',
                    title: '6 · Fidelización Habituales (Sus Partidos Jugados + Invitación)',
                    description: 'Reconoce sus partidos jugados en Somos Pádel y le invita personalmente al próximo gran evento del club.',
                    agentId: 'wa_comunidad'
                }
            ];
        }

        getActiveSelectableEvents() {
            const combined = [
                ...(this.appData.openAmericanas || []),
                ...(this.appData.openEntrenos || []),
                ...(this.appData.tournaments || [])
            ];
            // Deduplicar por id y colocar SIEMPRE primero los Grandes Torneos Open (ej: 5o OPEN SOMOS PÁDEL BCN)
            const seen = new Set();
            const unique = [];
            for (const ev of combined) {
                if (!ev || !ev.id || seen.has(ev.id)) continue;
                seen.add(ev.id);
                unique.push(ev);
            }
            unique.sort((a, b) => {
                const aOpen = /\b5\s*[ºªo°]?\s*open\b/i.test(a.name) ? 2 : (a.isMajorOpen ? 1 : 0);
                const bOpen = /\b5\s*[ºªo°]?\s*open\b/i.test(b.name) ? 2 : (b.isMajorOpen ? 1 : 0);
                if (aOpen !== bOpen) return bOpen - aOpen;
                return String(a.date || '').localeCompare(String(b.date || ''));
            });
            return unique;
        }

        getFeaturedMajorOpenEvent() {
            const all = this.getActiveSelectableEvents();
            return all.find(e => /\b5\s*[ºªo°]?\s*open\b/i.test(e.name))
                || all.find(e => e.isMajorOpen && e.free > 0)
                || null;
        }

        getDefaultSmartPresetTemplate(presetId) {
            const templates = {
                auto_ai: `¡Hola {{nombre}}! 🏆🎾 ¡Ya tenemos abiertas las inscripciones para *{{evento}}*! Queremos contar contigo en pista 🙌\n\n📍 *{{club}}*{{pistas_info}}\n📅 *{{fecha}}*{{horario_info}}\n👥 Formato *{{formato}}* (categorías adaptadas a tu nivel *{{nivel}}*){{precio_linea}}\n👉 Reserva tu plaza aquí: {{enlace}}\n\n¿Te animas a jugarlo? 💛💙`,
                major_open_promo: `¡Hola {{nombre}}! 🏆🎾 ¡Ya tenemos abiertas las inscripciones para el gran *{{evento}}*! Queremos contar contigo en pista 🙌\n\n📍 *{{club}}*{{pistas_info}}\n📅 *{{fecha}}*{{horario_info}}\n👥 Formato *{{formato}}* (categorías adaptadas a tu nivel *{{nivel}}*){{precio_linea}}\n{{enlaces_bloque}}\n\n¿Tienes ya pareja para apuntarte o quieres que te ayudemos a cuadrar compañero/a de tu nivel? 💛💙`,
                invite_event: `¡Hola {{nombre}}! 🎾 Soy el asistente de Somos Pádel Barcelona. Te escribo porque tenemos abierto *{{evento}}*{{precio_parentesis}} en *{{club}}* el *{{fecha}}*{{horario_parentesis}}, ideal para tu nivel (*{{nivel}}*) y quedan *{{plazas}}* plazas disponibles 🙌.\n\nPuedes apuntarte en 1 clic aquí 👉 {{enlace}}\n\n¿Te reservamos pista? 💛💙`,
                bring_partner: `¡Hola {{nombre}}! 🤝🏆 Estamos montando los cuadros de *{{evento}}*{{precio_parentesis}} en *{{club}}* el *{{fecha}}* ({{formato}}).\n\nAvísale a tu pareja habitual de pádel para apuntaros juntos en tu categoría (Nivel {{nivel}}) — y si no tienes pareja cerrada dínoslo y te ayudamos a cuadrar con alguien de tu nivel 🙌.\n\nInscripción directa aquí 👉 {{enlace}} ¡Os esperamos! 💛💙`,
                weekly_agenda: `¡Hola {{nombre}}! 🎾💛💙 Te paso las convocatorias abiertas ahora mismo en *Somos Pádel Barcelona* (¡incluyendo nuestro gran Open!):\n\n{{cartelera}}\n\nReserva tu plaza en 1 clic aquí 👉 https://www.somospadel.eu/\n¿A cuál te apuntamos? 🙌`,
                urgent_last_spots: `¡Buenas {{nombre}}! 🔥 ¡Estamos cerrando cuadros y solo quedan *{{plazas}} plazas disponibles*!\n\n🎾 *{{evento}}*{{precio_parentesis}}\n📍 {{club}} · *{{fecha}}*{{horario_parentesis}}\n📊 Categoría ideal para tu nivel {{nivel}}\n\nSi te cuadra, asegura plaza directo aquí o dime "VOY" y aviso a organización 👉 {{enlace}} 🙌`,
                vip_elo_reactivate: `¡Hola {{nombre}}! 🎾💛💙 ¿Cómo va todo? Hace días que no coincidimos por pista en Somos Pádel Barcelona. Ya llevas *{{partidos}} partidos* jugados con nosotros en nivel *{{nivel}}* 🙌.\n\nQueríamos invitarte especialmente a *{{evento}}*{{precio_parentesis}} en {{club}} ({{fecha}}) 👉 {{enlace}}\n\n¿Te animas a jugarlo?`,
                event_confirmation: `¡Hola {{nombre}}! ✅🎾 Todo confirmado desde Somos Pádel Barcelona para tu partida en *{{evento}}* el *{{fecha}}*{{horario_parentesis}} en {{club}}.\n\nRecuerda llegar 10-15 min antes para calentar. Puedes ver pistas, compañeros y cruces en vivo aquí 👉 {{enlace}} ¡Nos vemos en pista! 💛💙`
            };
            return templates[presetId] || templates.auto_ai;
        }

        getCustomSmartTemplate(presetId) {
            return (this.smartTemplates && this.smartTemplates[presetId]) || '';
        }

        setCustomSmartTemplate(presetId, templateText) {
            this.smartTemplates = this.smartTemplates || {};
            const key = presetId || 'auto_ai';
            const trimmed = String(templateText ?? '');
            if (trimmed.trim()) {
                this.smartTemplates[key] = trimmed;
            } else {
                delete this.smartTemplates[key];
            }
            this._saveLocal(STORAGE_KEYS.SMART_TEMPLATES, this.smartTemplates);
            this._notify();
        }

        clearCustomSmartTemplate(presetId) {
            if (!this.smartTemplates) return;
            if (presetId) {
                delete this.smartTemplates[presetId];
            } else {
                this.smartTemplates = {};
            }
            this._saveLocal(STORAGE_KEYS.SMART_TEMPLATES, this.smartTemplates);
            this._notify();
        }

        renderSmartBulkTemplate(templateStr, player, targetEvent = null, presetId = 'auto_ai') {
            const pl = typeof player === 'string' ? this.appData.playersById.get(player) : player;
            if (!pl || !templateStr) return '';

            const fullName = String(pl.name || 'Jugador').trim();
            const firstName = fullName.replace(/\(.*?\)/g, '').trim().split(/\s+/)[0] || 'crack';
            const lvl = (pl.level && pl.level !== 'Sin definir') ? String(pl.level) : 'tu categoría';
            const matches = String(Number(pl.matchesPlayed || 0));
            const points = String(Number(pl.points || 0));

            const allOpen = this.getActiveSelectableEvents().filter(e => e.free > 0);
            const majorOpen = this.getFeaturedMajorOpenEvent();
            const enrolledEv = this.getActiveSelectableEvents().find(e => e.playerIds && e.playerIds.includes(pl.id)) || null;
            const ev = targetEvent
                || (presetId === 'major_open_promo' && majorOpen ? majorOpen : null)
                || (presetId === 'event_confirmation' && enrolledEv ? enrolledEv : null)
                || majorOpen
                || enrolledEv
                || allOpen[0]
                || null;

            const evName = ev ? ev.name : 'OPEN SOMOS PÁDEL BCN';
            const evClub = ev ? ev.club : 'Barcelona';
            const evDate = (ev && ev.date) ? ev.date : 'Próxima fecha';
            const evTimeSpan = (ev && ev.time) ? `${ev.time}${ev.timeEnd ? ` a ${ev.timeEnd}h` : ''}` : '';
            const horarioInfo = evTimeSpan ? ` de *${evTimeSpan}*` : '';
            const horarioParentesis = (ev && ev.time) ? ` (${ev.time}${ev.timeEnd ? ` - ${ev.timeEnd}h` : ''})` : '';
            const courtsCount = (ev && ev.courts) ? String(ev.courts) : '';
            const pistasInfo = courtsCount ? ` · *${courtsCount} pistas*` : '';
            const formato = (ev && ev.pairMode) ? ev.pairMode : 'Pareja Fija';
            const rawPrice = ev && (ev.priceMember || ev.priceExternal) ? String(ev.priceMember || ev.priceExternal) : '';
            const precioParentesis = rawPrice ? ` (${rawPrice}€)` : '';
            const precioLinea = rawPrice ? `\n💶 Inscripción oficial: *${rawPrice} €*` : '';
            const plazas = ev ? String(ev.free ?? '') : 'últimas';
            const urlApp = (ev && ev.url) ? ev.url : 'https://www.somospadel.eu/';
            const urlPlaytomic = (ev && ev.playtomicUrl) ? ev.playtomicUrl : urlApp;
            const mainLink = (ev && ev.playtomicUrl) ? ev.playtomicUrl : urlApp;
            const enlacesBloque = (ev && ev.playtomicUrl)
                ? `📲 Apúntate directo en Playtomic: ${ev.playtomicUrl}\n🌐 O míralo en nuestra App: ${urlApp}`
                : `👉 Reserva tu plaza aquí: ${urlApp}`;

            const topList = allOpen.slice(0, 5);
            const cartelera = topList.length > 0
                ? topList.map(item => {
                    const icon = item.isMajorOpen ? '🏆' : '🎾';
                    const pr = (item.priceMember || item.priceExternal) ? ` · ${item.priceMember || item.priceExternal}€` : '';
                    const sp = item.isMajorOpen ? `🔥 ¡Inscripciones Abiertas! (${item.pairMode})` : (item.free <= 2 ? `🔥 Últimas ${item.free} plazas` : `✅ ${item.free} libres`);
                    return `${icon} *${item.name}*${pr} — ${item.date || 'Próxima'} ${item.time ? `(${item.time})` : ''} en ${item.club} · ${sp}`;
                }).join('\n')
                : '🎾 Consulta las partidas abiertas en https://www.somospadel.eu/';

            return String(templateStr)
                .replace(/\[\s*NOMBRE\s*\]/gi, firstName)
                .replace(/\[\s*NIVEL\s*\]/gi, lvl)
                .replace(/\[\s*PARTIDOS\s*\]/gi, matches)
                .replace(/\{\{\s*nombre\s*\}\}/gi, firstName)
                .replace(/\{\{\s*nombre_completo\s*\}\}/gi, fullName)
                .replace(/\{\{\s*nivel\s*\}\}/gi, lvl)
                .replace(/\{\{\s*partidos\s*\}\}/gi, matches)
                .replace(/\{\{\s*puntos\s*\}\}/gi, points)
                .replace(/\{\{\s*evento\s*\}\}/gi, evName)
                .replace(/\{\{\s*club\s*\}\}/gi, evClub)
                .replace(/\{\{\s*fecha\s*\}\}/gi, evDate)
                .replace(/\{\{\s*horario\s*\}\}/gi, evTimeSpan || 'Horario oficial')
                .replace(/\{\{\s*horario_info\s*\}\}/gi, horarioInfo)
                .replace(/\{\{\s*horario_parentesis\s*\}\}/gi, horarioParentesis)
                .replace(/\{\{\s*pistas\s*\}\}/gi, courtsCount)
                .replace(/\{\{\s*pistas_info\s*\}\}/gi, pistasInfo)
                .replace(/\{\{\s*formato\s*\}\}/gi, formato)
                .replace(/\{\{\s*precio\s*\}\}/gi, rawPrice ? `${rawPrice}€` : '')
                .replace(/\{\{\s*precio_parentesis\s*\}\}/gi, precioParentesis)
                .replace(/\{\{\s*precio_linea\s*\}\}/gi, precioLinea)
                .replace(/\{\{\s*plazas\s*\}\}/gi, plazas)
                .replace(/\{\{\s*enlace\s*\}\}/gi, mainLink)
                .replace(/\{\{\s*enlace_app\s*\}\}/gi, urlApp)
                .replace(/\{\{\s*enlace_playtomic\s*\}\}/gi, urlPlaytomic)
                .replace(/\{\{\s*enlaces_bloque\s*\}\}/gi, enlacesBloque)
                .replace(/\{\{\s*cartelera\s*\}\}/gi, cartelera);
        }

        /**
         * Convierte cualquier texto escrito libremente por el usuario en una plantilla inteligente limpia:
         * - Sin códigos raros ni {{variables}} técnicas.
         * - Si el usuario escribió un saludo con nombre concreto ("¡Hola David!", "Buenas Carlos") o pegó
         *   el texto de una tarjeta, la IA lo detecta y lo convierte automáticamente para que cada jugador
         *   reciba su propio nombre y su propio nivel.
         */
        normalizeNaturalTextToSmartTemplate(freeText, samplePlayer = null) {
            let txt = String(freeText || '').trim();
            if (!txt) return '';

            // 1. Si pegó o editó el texto de una tarjeta de ejemplo, sustituir el nombre/nivel de ese ejemplo
            if (samplePlayer) {
                const sampleFirst = String(samplePlayer.playerName || samplePlayer.name || '')
                    .replace(/\(.*?\)/g, '')
                    .trim()
                    .split(/\s+/)[0];
                if (sampleFirst && sampleFirst.length >= 2) {
                    const escFirst = sampleFirst.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                    txt = txt.replace(new RegExp(`(¡?\\b(?:Hola|Buenas|Hey|Qué tal)\\s+)${escFirst}\\b`, 'gi'), '$1{{nombre}}');
                }
                const sampleLvl = String(samplePlayer.playerLevel || samplePlayer.level || '').trim();
                if (sampleLvl && sampleLvl !== 'Sin definir' && /\d/.test(sampleLvl)) {
                    const escLvl = sampleLvl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                    txt = txt.replace(new RegExp(`(nivel\\s+\\*?)${escLvl}(\\*?)`, 'gi'), '$1{{nivel}}$2');
                }
            }

            // 2. Si el usuario escribió manualmente "¡Hola Juan!" o "¡Hola!" sin nombre, adaptarlo automáticamente
            if (!/\{\{\s*nombre\s*\}\}|\[\s*NOMBRE\s*\]/i.test(txt)) {
                if (/^(¡?\s*(?:Hola|Buenas))\s*!/i.test(txt)) {
                    // Ej: "¡Hola!" -> "¡Hola {{nombre}}!"
                    txt = txt.replace(/^(¡?\s*(?:Hola|Buenas))\s*!/i, '$1 {{nombre}}!');
                } else if (/^(¡?\s*(?:Hola|Buenas)\s+)[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+(\s*[!,])/m.test(txt)) {
                    // Ej: "¡Hola David!" -> "¡Hola {{nombre}}!"
                    txt = txt.replace(/^(¡?\s*(?:Hola|Buenas)\s+)[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+(\s*[!,])/m, '$1{{nombre}}$2');
                }
            }

            // 3. Si aparece "tu nivel *4.08*" o "Nivel 3.5" con un número fijo, adaptarlo al nivel real de cada jugador
            if (!/\{\{\s*nivel\s*\}\}|\[\s*NIVEL\s*\]/i.test(txt)) {
                txt = txt.replace(/(tu\s+nivel\s+\*?)[1-6]\.\d{1,2}(\*?)/gi, '$1{{nivel}}$2');
                txt = txt.replace(/(\(\s*Nivel\s+\*?)[1-6]\.\d{1,2}(\*?\s*\))/gi, '$1{{nivel}}$2');
            }

            // Normalizar [NOMBRE] y [NIVEL] amigables a motor interno
            txt = txt
                .replace(/\[\s*NOMBRE\s*\]/gi, '{{nombre}}')
                .replace(/\[\s*NIVEL\s*\]/gi, '{{nivel}}')
                .replace(/\[\s*PARTIDOS\s*\]/gi, '{{partidos}}');

            return txt;
        }

        /**
         * Devuelve el mensaje limpio y legible (tal como se ve en WhatsApp, sin {{evento}} ni llaves raras)
         * usando solo [NOMBRE] y [NIVEL] para que el admin lo lea y edite como un WhatsApp normal.
         */
        getCleanReadableBulkDraft(presetId = 'auto_ai', preferredEventId = 'auto') {
            const allSelectable = this.getActiveSelectableEvents();
            const forcedEvent = (preferredEventId && preferredEventId !== 'auto')
                ? (allSelectable.find(e => e.id === preferredEventId) || null)
                : null;
            const targetEv = forcedEvent || this.getFeaturedMajorOpenEvent() || allSelectable[0] || null;

            const savedTpl = this.getCustomSmartTemplate(presetId);
            const dummyPlayer = {
                id: '__preview__',
                name: '[NOMBRE]',
                level: '[NIVEL]',
                matchesPlayed: '[PARTIDOS]',
                points: 0
            };

            if (savedTpl && String(savedTpl).trim()) {
                return this.renderSmartBulkTemplate(savedTpl, dummyPlayer, targetEv, presetId)
                    .replace(/\b0 partidos\b/g, '[PARTIDOS] partidos');
            }

            const effectivePreset = (!presetId || presetId === 'auto_ai')
                ? (targetEv && targetEv.isMajorOpen ? 'major_open_promo' : 'invite_event')
                : presetId;

            // Generar el mensaje real limpio con todos los datos reales del evento ya rellenados (0 llaves raras)
            const prevTemplates = this.smartTemplates;
            this.smartTemplates = {};
            let cleanMsg = '';
            try {
                cleanMsg = this.buildSmartMessageByPreset(effectivePreset, dummyPlayer, targetEv);
            } finally {
                this.smartTemplates = prevTemplates;
            }
            return cleanMsg;
        }

        buildSmartMessageByPreset(presetId, player, targetEvent = null) {
            const pl = typeof player === 'string' ? this.appData.playersById.get(player) : player;
            if (!pl) return '';

            // Si existe una plantilla masiva editada por el admin (para el preset concreto o global 'auto_ai'), aplicarla a todos
            const customTpl = (this.smartTemplates && (this.smartTemplates[presetId] || this.smartTemplates.auto_ai)) || '';
            if (customTpl && String(customTpl).trim()) {
                return this.renderSmartBulkTemplate(customTpl, pl, targetEvent, presetId);
            }

            const firstName = String(pl.name || 'Jugador').trim().split(/\s+/)[0] || 'crack';
            const lvl = (pl.level && pl.level !== 'Sin definir') ? pl.level : 'tu categoría';
            const matches = Number(pl.matchesPlayed || 0);
            const points = Number(pl.points || 0);

            const allOpen = this.getActiveSelectableEvents().filter(e => e.free > 0);
            const majorOpen = this.getFeaturedMajorOpenEvent();
            const enrolledEv = this.getActiveSelectableEvents().find(e => e.playerIds && e.playerIds.includes(pl.id)) || null;
            const ev = targetEvent || (presetId === 'major_open_promo' && majorOpen ? majorOpen : null) || majorOpen || enrolledEv || allOpen[0] || null;

            const evPrice = ev && (ev.priceMember || ev.priceExternal)
                ? ` (${ev.priceMember || ev.priceExternal}€)`
                : '';
            const evDate = ev && ev.date
                ? ` el *${ev.date}*${ev.time ? ` (${ev.time}${ev.timeEnd ? ` - ${ev.timeEnd}h` : ''})` : ''}`
                : '';
            const evSpots = ev
                ? (ev.free <= 2
                    ? (ev.free === 1 ? '¡solo queda 1 última plaza libre!' : `¡solo quedan ${ev.free} últimas plazas!`)
                    : `quedan ${ev.free} plazas disponibles`)
                : 'inscripciones abiertas';

            switch (presetId) {
                case 'major_open_promo': {
                    const openEv = (targetEvent && targetEvent.isMajorOpen) ? targetEvent : (majorOpen || ev);
                    if (!openEv) {
                        return `¡Hola ${firstName}! 🏆🎾 Ya tenemos abiertas las inscripciones de nuestro próximo *OPEN SOMOS PÁDEL BCN* para tu nivel (${lvl}).\n\nReserva plaza aquí 👉 https://www.somospadel.eu/ 💛💙`;
                    }
                    const priceLine = (openEv.priceMember || openEv.priceExternal) ? `\n💶 Inscripción oficial: *${openEv.priceMember || openEv.priceExternal} €*` : '';
                    const courtsLine = openEv.courts ? ` · *${openEv.courts} pistas*` : '';
                    const timeSpan = openEv.time ? ` de *${openEv.time}${openEv.timeEnd ? ` a ${openEv.timeEnd}h` : ''}*` : '';
                    const ptLinkBlock = openEv.playtomicUrl
                        ? `\n📲 Apúntate directo en Playtomic: ${openEv.playtomicUrl}\n🌐 O míralo en nuestra App: ${openEv.url}`
                        : `\n👉 Reserva tu plaza aquí: ${openEv.url}`;
                    return `¡Hola ${firstName}! 🏆🎾 ¡Ya tenemos abiertas las inscripciones para el gran *${openEv.name}*! Queremos contar contigo en pista 🙌\n\n📍 *${openEv.club}*${courtsLine}\n📅 *${openEv.date || 'Próxima fecha'}*${timeSpan}\n👥 Formato *${openEv.pairMode}* (categorías adaptadas a tu nivel *${lvl}*)${priceLine}\n${ptLinkBlock}\n\n¿Tienes ya pareja para apuntarte o quieres que te ayudemos a cuadrar compañero/a de tu nivel? 💛💙`;
                }

                case 'invite_event': {
                    if (!ev) {
                        return `¡Hola ${firstName}! 🎾 Soy el asistente de Somos Pádel Barcelona. Tenemos nuevas convocatorias abiertas para nivel ${lvl} esta semana en 👉 https://www.somospadel.eu/ .\n\n¿Te apetece echar una partida? 💛💙`;
                    }
                    if (ev.isMajorOpen) {
                        const ptExtra = ev.playtomicUrl ? `\n📲 Link Playtomic: ${ev.playtomicUrl}` : '';
                        return `¡Hola ${firstName}! 🏆🎾 Te escribo desde Somos Pádel Barcelona porque ya tenemos abierto el *${ev.name}*${evPrice} en *${ev.club}*${evDate} (${ev.pairMode}) 🙌.\n\nEncaja genial con tu nivel (${lvl}). Puedes inscribirte aquí 👉 ${ev.url}${ptExtra}\n\n¿Te vienes a jugarlo? 💛💙`;
                    }
                    return `¡Hola ${firstName}! 🎾 Soy el asistente de Somos Pádel Barcelona. Te escribo porque tenemos abierto *${ev.name}*${evPrice} en ${ev.club}${evDate}, ideal para tu nivel (${lvl}) y ${evSpots} 🙌.\n\nPuedes apuntarte en 1 clic aquí 👉 ${ev.url}\n\n¿Te reservamos pista? 💛💙`;
                }

                case 'urgent_last_spots': {
                    if (!ev) {
                        return `¡Buenas ${firstName}! 🔥 Nos acaba de quedar hueco de última hora para cerrar pista de nivel ${lvl} en Somos Pádel Barcelona.\n\nMira los detalles aquí 👉 https://www.somospadel.eu/ ¿Te animas a completarla? 🎾`;
                    }
                    const needed = Math.max(1, Math.min(ev.free || 2, 4));
                    const spotWord = ev.isMajorOpen
                        ? `¡Estamos cerrando parejas por categorías para el gran *${ev.name}*!`
                        : (ev.free === 1
                            ? '¡Nos falta *1 solo jugador* para cerrar pista!'
                            : `¡Estamos cerrando cuadros y solo quedan *${ev.free} plazas* (nos faltan ${needed} para cerrar pista)!`);
                    const mainLink = ev.playtomicUrl || ev.url;
                    return `¡Buenas ${firstName}! 🔥 ${spotWord}\n\n🎾 *${ev.name}*${evPrice}\n📍 ${ev.club}${evDate}\n📊 Categoría ideal para tu nivel ${lvl}\n\nSi te cuadra, asegura plaza directo aquí o dime "VOY" y aviso a organización 👉 ${mainLink} 🙌`;
                }

                case 'weekly_agenda': {
                    const topList = allOpen.slice(0, 5);
                    if (topList.length === 0) {
                        return `¡Hola ${firstName}! 🎾💛💙 Ya puedes consultar la cartelera actualizada de Torneos, Americanas y Entrenos en Somos Pádel Barcelona:\n👉 https://www.somospadel.eu/\n\n¿Qué día te viene mejor jugar?`;
                    }
                    const lines = topList.map(item => {
                        const icon = item.isMajorOpen ? '🏆' : '🎾';
                        const pr = (item.priceMember || item.priceExternal) ? ` · ${item.priceMember || item.priceExternal}€` : '';
                        const sp = item.isMajorOpen ? `🔥 ¡Inscripciones Abiertas! (${item.pairMode})` : (item.free <= 2 ? `🔥 Últimas ${item.free} plazas` : `✅ ${item.free} libres`);
                        return `${icon} *${item.name}*${pr} — ${item.date || 'Próxima'} ${item.time ? `(${item.time})` : ''} en ${item.club} · ${sp}`;
                    }).join('\n');
                    return `¡Hola ${firstName}! 🎾💛💙 Te paso las convocatorias abiertas ahora mismo en *Somos Pádel Barcelona* (¡incluyendo nuestro gran Open!):\n\n${lines}\n\nReserva tu plaza en 1 clic aquí 👉 https://www.somospadel.eu/\n¿A cuál te apuntamos? 🙌`;
                }

                case 'vip_elo_reactivate': {
                    const statsPhrase = matches > 0
                        ? `Ya llevas *${matches} partidos* jugados con nosotros${points > 0 ? ` (${points} pts ELO)` : ''} en nivel *${lvl}* 🙌`
                        : `Tenemos tu ficha activa en nivel *${lvl}* 🙌`;
                    const starEv = targetEvent || majorOpen || ev;
                    const nextHook = starEv
                        ? `Queríamos invitarte especialmente a *${starEv.name}*${starEv.priceMember ? ` (${starEv.priceMember}€)` : ''} en ${starEv.club} (${starEv.date || 'próxima fecha'}) 👉 ${starEv.playtomicUrl || starEv.url}`
                        : `Mira las próximas partidas equilibradas de tu nivel aquí 👉 https://www.somospadel.eu/`;
                    return `¡Hola ${firstName}! 🎾💛💙 ¿Cómo va todo? Hace días que no coincidimos por pista en Somos Pádel Barcelona. ${statsPhrase}.\n\n${nextHook}\n\n¿Te animas a jugarlo?`;
                }

                case 'bring_partner': {
                    const pairEv = targetEvent || majorOpen || ev;
                    if (pairEv) {
                        const linkToUse = pairEv.playtomicUrl || pairEv.url;
                        return `¡Hola ${firstName}! 🤝🏆 Estamos montando los cuadros de *${pairEv.name}*${(pairEv.priceMember || pairEv.priceExternal) ? ` (${pairEv.priceMember || pairEv.priceExternal}€)` : ''} en *${pairEv.club}* el *${pairEv.date || 'próxima fecha'}* (${pairEv.pairMode}).\n\nAvísale a tu pareja habitual de pádel para apuntaros juntos en tu categoría (Nivel ${lvl}) — y si no tienes pareja cerrada dínoslo y te ayudamos a cuadrar con alguien de tu nivel 🙌.\n\nInscripción directa aquí 👉 ${linkToUse} ¡Os esperamos! 💛💙`;
                    }
                    return `¡Hola ${firstName}! 🤝🎾 Esta semana en Somos Pádel Barcelona estamos organizando nuevas competiciones por parejas equilibradas por nivel (${lvl}).\n\nSi tienes pareja de pádel o algún amigo/a que quiera venirse, podéis apuntaros en 👉 https://www.somospadel.eu/ . ¿Os reservamos hueco? 💛💙`;
                }

                case 'event_confirmation': {
                    if (enrolledEv) {
                        return `¡Hola ${firstName}! ✅🎾 Todo confirmado desde Somos Pádel Barcelona para tu partida en *${enrolledEv.name}*${enrolledEv.date ? ` el *${enrolledEv.date}*${enrolledEv.time ? ` (${enrolledEv.time})` : ''}` : ''} en ${enrolledEv.club}.\n\nRecuerda llegar 10-15 min antes para calentar. Puedes ver pistas, compañeros y cruces en vivo aquí 👉 ${enrolledEv.url} ¡Nos vemos en pista! 💛💙`;
                    }
                    return `¡Hola ${firstName}! 🎾💛💙 ¡Bienvenido/a a la comunidad de Somos Pádel Barcelona! Vemos que ya tienes tu ficha lista en la App (Nivel ${lvl}).\n\nCuando quieras estrenarte en una Americana o Entreno con gente maja de tu mismo nivel, tienes las convocatorias abiertas aquí 👉 https://www.somospadel.eu/ . ¿Qué días sueles jugar?`;
                }

                default:
                    return '';
            }
        }

        _parseLevelRangeFromEvent(ev) {
            if (Number.isFinite(ev.levelMin) && Number.isFinite(ev.levelMax)) {
                return { min: ev.levelMin, max: ev.levelMax };
            }
            const txt = String(ev.level || ev.name || '').replace(/,/g, '.');
            const rangeMatch = txt.match(/(\d(?:\.\d{1,2})?)\s*[-–a/]\s*(\d(?:\.\d{1,2})?)/i);
            if (rangeMatch) {
                const a = parseFloat(rangeMatch[1]);
                const b = parseFloat(rangeMatch[2]);
                if (Number.isFinite(a) && Number.isFinite(b)) {
                    return { min: Math.min(a, b), max: Math.max(a, b) };
                }
            }
            const singleMatch = txt.match(/\b([1-6]\.\d{1,2})\b/);
            if (singleMatch) {
                const v = parseFloat(singleMatch[1]);
                if (Number.isFinite(v)) return { min: Math.max(1, v - 0.45), max: v + 0.45 };
            }
            return null;
        }

        _isGenderCompatibleWithEvent(player, ev) {
            const evTxt = `${ev.name || ''} ${ev.category || ''} ${ev.genderTarget || ''}`.toLowerCase();
            const pg = String(player.gender || '').toLowerCase();
            const isFemalePlayer = pg.startsWith('f') || pg.includes('mujer') || pg.includes('chica');
            const isMalePlayer = (pg.startsWith('m') && !pg.includes('mix')) || pg.includes('hombre') || pg.includes('chico');

            if (/(femenin|chicas|women|dama)/.test(evTxt) && !/mixt/.test(evTxt)) {
                if (isMalePlayer) return false;
            }
            if (/(masculin|chicos)/.test(evTxt) && !/mixt/.test(evTxt)) {
                if (isFemalePlayer) return false;
            }
            return true;
        }

        computeSmartOutboundRecommendations({
            limit = 24,
            filterType = 'all',
            preferredEventId = 'auto',
            presetId = 'auto_ai'
        } = {}) {
            const todayKey = new Date().toISOString().slice(0, 10);
            const decisions = this.smartDecisions || {};
            const nowMs = Date.now();

            const allSelectableEvents = this.getActiveSelectableEvents();
            const forcedEvent = (preferredEventId && preferredEventId !== 'auto')
                ? (allSelectableEvents.find(e => e.id === preferredEventId) || null)
                : null;

            const openEvents = forcedEvent
                ? [forcedEvent]
                : allSelectableEvents.filter(ev => ev.free > 0);

            // Detectar últimos contactos salientes recientes para no ser repetitivos (cooldown 36h)
            const recentOutboundByPhone = new Map();
            (this.conversations || []).forEach(c => {
                if (!c || !c.phoneDigits || isDemoPhone(c.phoneDigits)) return;
                const lastOut = [...(c.messages || [])].reverse().find(m => m.direction === 'outbound');
                if (lastOut && lastOut.timestamp) {
                    const ts = Date.parse(lastOut.timestamp);
                    if (Number.isFinite(ts)) {
                        recentOutboundByPhone.set(c.phoneDigits, ts);
                    }
                }
            });

            const candidates = [];

            for (const pl of (this.appData.players || [])) {
                if (!pl || !pl.hasValidPhone || !pl.phoneDigits || isDemoPhone(pl.phoneDigits)) continue;

                // Respetar estrictamente bajas RGPD
                const consent = this.consents[pl.phoneDigits]?.status || pl.gdprConsent || 'pending';
                if (consent === 'revoked') continue;

                // Evitar contactos a los que ya se les escribió en las últimas 36 horas
                const lastSentTs = recentOutboundByPhone.get(pl.phoneDigits);
                if (lastSentTs && (nowMs - lastSentTs) < 36 * 3600 * 1000) continue;

                const pLvl = parseFloat(String(pl.level || '').replace(',', '.'));
                const hasNumericLvl = Number.isFinite(pLvl) && pLvl > 0;
                const isNewPlayer = (pl.matchesPlayed || 0) === 0 && (pl.enrolledActivities || []).length === 0;
                const isEnrolled = (pl.enrolledActivities || []).length > 0;

                // Buscar el mejor evento abierto compatible con su nivel y categoría
                let bestEvent = null;
                let bestEvScore = -1;
                let hasExactLevelRangeMatch = false;

                for (const ev of openEvents) {
                    if (ev.playerIds && ev.playerIds.includes(pl.id)) continue;
                    if (!this._isGenderCompatibleWithEvent(pl, ev)) continue;

                    let evScore = 38;
                    const range = this._parseLevelRangeFromEvent(ev);
                    if (range && hasNumericLvl) {
                        if (pLvl >= range.min - 0.1 && pLvl <= range.max + 0.1) {
                            evScore += 44;
                            hasExactLevelRangeMatch = true;
                        } else if (pLvl >= range.min - 0.35 && pLvl <= range.max + 0.35) {
                            evScore += 16;
                        } else if (!forcedEvent) {
                            continue;
                        }
                    } else {
                        evScore += 16; // Evento multinivel abierto (ej: AMERICANA + CAFÉ 6€)
                    }

                    if (ev.isMajorOpen) {
                        evScore += /\b5\s*[ºªo°]?\s*open\b/i.test(ev.name) ? 38 : 28; // Prioridad estrella para Gran Torneo Open del club
                    } else if (ev.free >= 1 && ev.free <= 2) {
                        evScore += 24;
                    } else if (ev.free <= 4) {
                        evScore += 16;
                    } else {
                        evScore += 6;
                    }

                    if (pl.club && ev.club && foldSearchText(ev.club).includes(foldSearchText(pl.club))) {
                        evScore += 10;
                    }

                    if (evScore > bestEvScore) {
                        bestEvScore = evScore;
                        bestEvent = ev;
                    }
                }

                // Clasificación inteligente equilibrada:
                // - Si ya está inscrito en un evento -> event_reminder
                // - Si es ficha nueva (0 partidos) y no tiene match de nivel cerrado -> onboarding
                // - Si es veterano habitual (12+ partidos) y el único evento abierto es genérico sin rango estricto -> reactivate (salvo que el admin haya fijado un evento concreto arriba)
                // - Si encaja en un evento abierto -> fill_spot
                let categoryType = null;
                let defaultPresetForCard = 'invite_event';
                let badge = '🎯 ENCAJE NIVEL IA';
                let badgeColor = '#0284c7';
                let badgeBg = '#e0f2fe';
                let score = 75;
                let reason = '';
                let refEvent = bestEvent;

                const enrolledEv = allSelectableEvents.find(ev => ev.playerIds && ev.playerIds.includes(pl.id)) || null;

                if (forcedEvent && forcedEvent.playerIds && forcedEvent.playerIds.includes(pl.id)) {
                    categoryType = 'event_reminder';
                    defaultPresetForCard = 'event_confirmation';
                    refEvent = forcedEvent;
                    badge = '✅ INSCRITO EN ESTE EVENTO';
                    badgeColor = '#15803d';
                    badgeBg = '#dcfce7';
                    score = 92;
                    reason = `Ya está inscrito en "${forcedEvent.name}" (${forcedEvent.date || 'próxima fecha'}) · Ideal para confirmación`;
                } else if (!forcedEvent && isEnrolled && enrolledEv) {
                    categoryType = 'event_reminder';
                    defaultPresetForCard = 'event_confirmation';
                    refEvent = enrolledEv;
                    badge = '✅ CONFIRMADO EN PISTA';
                    badgeColor = '#15803d';
                    badgeBg = '#dcfce7';
                    score = 88;
                    reason = `Inscrito en "${enrolledEv.name}" (${enrolledEv.date || 'próxima fecha'}) · Confirmación y enlace al cuadro`;
                } else if (!forcedEvent && isNewPlayer && !hasExactLevelRangeMatch) {
                    categoryType = 'onboarding';
                    defaultPresetForCard = 'event_confirmation';
                    badge = '🆕 NUEVO SIN ESTRENARSE';
                    badgeColor = '#ea580c';
                    badgeBg = '#ffedd5';
                    score = 78;
                    reason = `Jugador nuevo en la App (0 partidos · Nivel ${pl.level}) pendiente de jugar su primera partida`;
                } else if (!forcedEvent && !hasExactLevelRangeMatch && (pl.matchesPlayed || 0) >= 15) {
                    categoryType = 'reactivate';
                    defaultPresetForCard = 'vip_elo_reactivate';
                    badge = '💛💙 HABITUAL A REACTIVAR';
                    badgeColor = '#7c3aed';
                    badgeBg = '#f3e8ff';
                    score = Math.min(93, 72 + Math.round(Math.min(20, (pl.matchesPlayed || 0) * 0.4)));
                    reason = `Jugador muy habitual (${pl.matchesPlayed} partidos · Nivel ${pl.level}) sin inscripción activa esta semana`;
                } else if (bestEvent) {
                    categoryType = 'fill_spot';
                    defaultPresetForCard = bestEvent.isMajorOpen
                        ? 'major_open_promo'
                        : (bestEvent.free <= 3 ? 'urgent_last_spots' : 'invite_event');
                    badge = bestEvent.isMajorOpen
                        ? `🏆 ${bestEvent.name.slice(0, 22)}`
                        : (bestEvent.free <= 2 ? '🔥 CERRAR PISTA' : '🎯 ENCAJE NIVEL IA');
                    badgeColor = bestEvent.isMajorOpen ? '#b45309' : (bestEvent.free <= 2 ? '#dc2626' : '#0284c7');
                    badgeBg = bestEvent.isMajorOpen ? '#fef3c7' : (bestEvent.free <= 2 ? '#fee2e2' : '#e0f2fe');
                    const expBonus = Math.min(14, (pl.matchesPlayed || 0) * 0.6);
                    score = Math.min(99, Math.round(bestEvScore + expBonus));
                    const spotsTxt = bestEvent.isMajorOpen
                        ? `${bestEvent.pairMode} · ${bestEvent.free} plazas disponibles`
                        : (bestEvent.free <= 2 ? `¡últimas ${bestEvent.free} plazas!` : `quedan ${bestEvent.free} plazas libres`);
                    reason = `Prioridad Torneo: "${bestEvent.name}" (${spotsTxt}) · Nivel jugador ${pl.level} · ${pl.matchesPlayed || 0} part.`;
                } else if ((pl.matchesPlayed || 0) >= 3) {
                    categoryType = 'reactivate';
                    defaultPresetForCard = 'vip_elo_reactivate';
                    badge = '💛💙 REACTIVAR HABITUAL';
                    badgeColor = '#7c3aed';
                    badgeBg = '#f3e8ff';
                    score = Math.min(86, 66 + Math.min(18, pl.matchesPlayed || 0));
                    reason = `Jugador habitual (${pl.matchesPlayed} partidos · Nivel ${pl.level}) sin partida activa esta semana`;
                } else if (isNewPlayer) {
                    categoryType = 'onboarding';
                    defaultPresetForCard = 'event_confirmation';
                    badge = '🆕 NUEVO EN APP';
                    badgeColor = '#ea580c';
                    badgeBg = '#ffedd5';
                    score = 74;
                    reason = `Ficha creada en la App (Nivel ${pl.level}) pendiente de estrenarse`;
                }

                if (!categoryType) continue;

                const recKey = `${todayKey}::${pl.id}`;
                if (decisions[recKey]) continue;

                if (filterType !== 'all' && categoryType !== filterType) continue;

                const effectivePreset = (presetId && presetId !== 'auto_ai') ? presetId : defaultPresetForCard;
                const presetMeta = this.getSmartMessagePresets().find(p => p.id === effectivePreset) || this.getSmartMessagePresets()[1];
                const globalOrPresetCustom = (this.smartTemplates && (
                    (presetId === 'auto_ai' && this.smartTemplates.auto_ai)
                        ? this.smartTemplates.auto_ai
                        : this.smartTemplates[effectivePreset]
                )) || '';
                const finalMessageText = globalOrPresetCustom
                    ? this.renderSmartBulkTemplate(globalOrPresetCustom, pl, refEvent, effectivePreset)
                    : this.buildSmartMessageByPreset(effectivePreset, pl, refEvent);

                candidates.push({
                    id: recKey,
                    type: categoryType,
                    presetId: effectivePreset,
                    defaultPresetId: defaultPresetForCard,
                    badge,
                    badgeColor,
                    badgeBg,
                    score,
                    playerId: pl.id,
                    playerName: pl.name,
                    phoneDigits: pl.phoneDigits,
                    phoneDisplay: pl.phoneDisplay,
                    playerLevel: pl.level,
                    matchesPlayed: pl.matchesPlayed || 0,
                    agentId: presetMeta.agentId || 'wa_torneos',
                    eventId: refEvent ? refEvent.id : null,
                    eventName: refEvent ? refEvent.name : null,
                    reason,
                    text: finalMessageText
                });
            }

            candidates.sort((a, b) => b.score - a.score);
            this.smartQueue = limit > 0 ? candidates.slice(0, limit) : candidates;
            return this.smartQueue;
        }

        dismissSmartRecommendation(recId) {
            if (!recId) return;
            this.smartDecisions = this.smartDecisions || {};
            this.smartDecisions[recId] = { action: 'dismissed', at: new Date().toISOString() };
            this.smartQueue = (this.smartQueue || []).filter(r => r.id !== recId);
            this._persistAll();
            this._notify();
        }

        resetDismissedSmartRecommendations() {
            this.smartDecisions = {};
            this._persistAll();
            this.computeSmartOutboundRecommendations();
            this._notify();
        }

        async approveAndSendSmartRecommendation(recId, customText = null) {
            if (!this.smartQueue || this.smartQueue.length === 0) {
                this.computeSmartOutboundRecommendations();
            }
            const rec = (this.smartQueue || []).find(r => r.id === recId);
            if (!rec) throw new Error('Propuesta no encontrada o ya procesada.');

            const finalTxt = (customText !== null && String(customText).trim())
                ? String(customText).trim()
                : rec.text;

            const conv = this.openRealPlayerConversation(rec.playerId, rec.agentId);
            const ag = this.getAgentById(rec.agentId);

            const sentMsg = await this._appendOutboundReply(conv, finalTxt, {
                senderName: `${ag.emoji} ${ag.shortName} (IA Smart · Enviar SÍ)`,
                agentId: ag.id,
                provider: 'smart_targeting_ai',
                forceAutoSend: true
            });

            if (sentMsg && sentMsg.autoSent) {
                this.smartDecisions = this.smartDecisions || {};
                this.smartDecisions[recId] = { action: 'sent', at: new Date().toISOString(), phone: rec.phoneDigits };
                this.smartQueue = (this.smartQueue || []).filter(r => r.id !== recId);
                this._persistAll();
                this._notify();
            }

            return { conversation: conv, message: sentMsg, recommendation: rec };
        }

        toggleSimulatorAutopilot(enable) {
            const shouldRun = typeof enable === 'boolean' ? enable : !this.simAutopilotRunning;
            if (this._simAutopilotTimer) {
                clearInterval(this._simAutopilotTimer);
                this._simAutopilotTimer = null;
            }
            this.simAutopilotRunning = shouldRun;
            if (shouldRun) {
                // Asegurar Modo Automático e IA Global activa para que responda sola
                if (!this.config.globalAiEnabled || this.config.operationMode !== 'automatic') {
                    this.updateConfig({ globalAiEnabled: true, operationMode: 'automatic' });
                }
                this.runAutonomousSimulatorStep().catch(() => {});
                this._simAutopilotTimer = setInterval(() => {
                    if (!this.simAutopilotRunning) return;
                    this.runAutonomousSimulatorStep().catch(() => {});
                }, 8500);
            }
            this._notify();
            return this.simAutopilotRunning;
        }
    }

    window.WhatsAppBotsEngineClass = WhatsAppBotsEngine;
    window.WhatsAppBots = new WhatsAppBotsEngine();
    console.log('🤖 [WhatsAppBotsEngine] Motor WhatsApp AI Automation (+34 694 58 48 26 · Modo Sandbox €0) listo.');
})();
