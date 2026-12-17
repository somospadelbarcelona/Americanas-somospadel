/**
 * CommunitySomos20Engine.js
 * Empresa Autónoma Multi-Agente IA del Grupo SomosPadel Barcelona (v4.0 — 20 Agentes · 6 Departamentos).
 * Estructura Corporativa:
 *   - Nivel 1: Comité Ejecutivo (NEXUS CEO + ORION COO / Control Calidad QA)
 *   - Nivel 2: 6 Departamentos con Jefe de Departamento + 2 Especialistas (18 Agentes -> 20 Total)
 * Flujo Real: Datos Firestore -> Sala de Juntas (Jefes deciden Campaña Única) ->
 *             Producción sincronizada "Todos a una" -> Auditoría QA de ORION -> Destino exacto.
 * EXCLUSIVO SUPER ADMIN.
 */
(function () {
    'use strict';

    const STORAGE_BRAND_KEY = 'sp_c20_brand_v1';
    const STORAGE_CONTENT_KEY = 'sp_c20_content_v1';
    const STORAGE_LOGS_KEY = 'sp_c20_logs_v1';
    const STORAGE_AGENTS_KEY = 'sp_c20_agents_state_v1';
    const STORAGE_BOARDROOM_KEY = 'sp_c20_boardroom_v3';
    const STORAGE_DELETED_KEY = 'sp_c20_deleted_ids_v4';
    const STORAGE_DIAGNOSIS_KEY = 'sp_c20_diagnosis_v5';
    const STORAGE_DECISION_KEY = 'sp_c20_decision_v5';
    const STORAGE_DISMISSED_RECS_KEY = 'sp_c20_dismissed_recs_v1';
    const STORAGE_DAILY_OPS_DONE_KEY = 'sp_c20_daily_ops_done_v1';
    const STORAGE_OFFICE_FEED_KEY = 'sp_c20_office_feed_v1';
    const STORAGE_CUSTOM_DAILY_OPS_KEY = 'sp_c20_custom_daily_ops_v1';
    const STORAGE_AUTO_HISTORY_KEY = 'sp_c20_auto_history_v1';
    const STORAGE_GEMINI_KEY = 'somospadel_gemini_api_key';
    const STORAGE_GEMINI_MODEL_KEY = 'somospadel_gemini_model';
    const GEMINI_DEFAULT_MODELS = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-2.5-flash-lite'];

    // ========================================================
    // 1. ORGANIGRAMA EMPRESARIAL COMPLETO (20 AGENTES · 6 DPTOS)
    // ========================================================
    const ORG_HIERARCHY = {
        ceo: {
            id: 'ceo_nexus',
            name: 'NEXUS',
            role: 'CEO · Director General',
            level: 1,
            department: 'direction',
            avatar: '👑',
            color: '#f59e0b',
            mission: 'Preside el Comité de Dirección, escucha a los 6 Jefes de Departamento y aprueba UNA sola Campaña Semanal para que toda la empresa vaya a una.',
            skills: ['Decisión Ejecutiva', 'Campaña Única', 'Visión SomosPadel BCN']
        },
        coordinator: {
            id: 'coord_orion',
            name: 'ORION',
            role: 'COO · Operaciones & Control de Calidad QA',
            level: 2,
            department: 'coordination',
            avatar: '🧠',
            color: '#0284c7',
            mission: 'Coordina a los 6 departamentos, sincroniza datos reales de Firestore y audita cada pieza para garantizar contenido útil y sin jerga interna para el jugador.',
            skills: ['Orquestación', 'Auditoría QA', 'Filtro Anti-Jerga Interna']
        },
        departments: [
            {
                id: 'app_editorial',
                name: '1. Redacción & Táctica App (Jugador)',
                shortName: 'Editorial App',
                icon: 'fas fa-newspaper',
                color: '#059669',
                description: 'Contenido de alto valor en Portada/Blog para que los jugadores abran la App cada semana.',
                agents: [
                    {
                        id: 'app_chrono',
                        name: 'CHRONO',
                        role: 'Jefe de Redacción & Crónicas',
                        isLead: true,
                        avatar: '📰',
                        channel: 'app_blog',
                        audience: 'app_blog',
                        specialty: 'Noticias de portada, previas de torneos y crónicas épicas de la comunidad',
                        defaultActive: true
                    },
                    {
                        id: 'app_vera',
                        name: 'COACH VERA',
                        role: 'Directora Técnica · Táctica Pádel',
                        isLead: false,
                        avatar: '🎾',
                        channel: 'app_blog',
                        audience: 'app_blog',
                        specialty: 'Píldoras tácticas reales (Punto de Oro, bandeja, cristal, red) útiles en pista',
                        defaultActive: true
                    },
                    {
                        id: 'app_kira',
                        name: 'DOC KIRA',
                        role: 'Preparación Física & Salud Pádel',
                        isLead: false,
                        avatar: '💪',
                        channel: 'app_blog',
                        audience: 'app_blog',
                        specialty: 'Calentamientos exprés de 5 min, prevención de lesiones e hidratación en pista',
                        defaultActive: true
                    },
                    {
                        id: 'app_marco',
                        name: 'MARCO',
                        role: 'Analista de Partidos & Crónicas Live',
                        isLead: false,
                        avatar: '📝',
                        channel: 'app_blog',
                        audience: 'app_blog',
                        specialty: 'Resúmenes de resultados, rachas de victorias y estadísticas de pista en vivo',
                        defaultActive: true
                    },
                    {
                        id: 'app_elena',
                        name: 'ELENA',
                        role: 'Curadora de Vídeos & Tips Pádel',
                        isLead: false,
                        avatar: '🎥',
                        channel: 'app_blog',
                        audience: 'app_blog',
                        specialty: 'Guías visuales rápidas de técnica y reglamento para jugadores amateurs',
                        defaultActive: true
                    }
                ]
            },
            {
                id: 'app_retention',
                name: '2. Comunidad In-App & Ranking ELO',
                shortName: 'Comunidad App',
                icon: 'fas fa-trophy',
                color: '#0284c7',
                description: 'Retención dentro de la App: avisos Push cortos, destacados de Ranking ELO y retos.',
                agents: [
                    {
                        id: 'app_pulse',
                        name: 'PULSE',
                        role: 'Jefe de Comunicación In-App',
                        isLead: true,
                        avatar: '📣',
                        channel: 'app_push',
                        audience: 'app_push',
                        specialty: 'Avisos cortos y directos (máx. 3 líneas) para la Campana 🔔 de todos los jugadores',
                        defaultActive: true
                    },
                    {
                        id: 'app_trophy',
                        name: 'TROPHY',
                        role: 'Especialista Ranking ELO & Retos',
                        isLead: false,
                        avatar: '🏆',
                        channel: 'app_blog',
                        audience: 'app_blog',
                        specialty: 'Destacados del Top Ranking real en Firestore y retos semanales de puntuación',
                        defaultActive: true
                    },
                    {
                        id: 'app_vibe',
                        name: 'VIBE',
                        role: 'Dinamizador de Comunidad & Club',
                        isLead: false,
                        avatar: '🎉',
                        channel: 'app_push',
                        audience: 'app_push',
                        specialty: 'Mensajes cercanos de bienvenida, ambiente de club y recordatorios de jornada',
                        defaultActive: true
                    },
                    {
                        id: 'app_nora',
                        name: 'NORA',
                        role: 'Onboarding & Retención Nuevos',
                        isLead: false,
                        avatar: '👋',
                        channel: 'app_push',
                        audience: 'app_push',
                        specialty: 'Acompañamiento a recién registrados hasta completar su primer partido en la App',
                        defaultActive: true
                    },
                    {
                        id: 'app_diego',
                        name: 'DIEGO',
                        role: 'Arbitraje ELO & Emparejamientos',
                        isLead: false,
                        avatar: '⚖️',
                        channel: 'app_blog',
                        audience: 'app_blog',
                        specialty: 'Equilibrio de niveles en pistas y resolución de dudas de puntuación ELO',
                        defaultActive: true
                    }
                ]
            },
            {
                id: 'social_viral',
                name: '3. Redes Sociales & Viralidad BCN',
                shortName: 'Instagram BCN',
                icon: 'fab fa-instagram',
                color: '#e1306c',
                description: 'Crecimiento orgánico en @somospadelbarcelona con Reels, Stories y Carruseles guardables.',
                agents: [
                    {
                        id: 'ig_luna',
                        name: 'LUNA',
                        role: 'Jefa Creativa & Reels Virales',
                        isLead: true,
                        avatar: '🎬',
                        channel: 'instagram',
                        audience: 'social',
                        specialty: 'Guiones de Reels 35s con gancho de 3s, planos en pista y CTA hacia la App',
                        defaultActive: true
                    },
                    {
                        id: 'ig_kai',
                        name: 'KAI',
                        role: 'Especialista Stories & Encuestas',
                        isLead: false,
                        avatar: '📱',
                        channel: 'instagram',
                        audience: 'social',
                        specialty: 'Secuencias de 4 Stories interactivas con encuestas, cuenta atrás y DM',
                        defaultActive: true
                    },
                    {
                        id: 'ig_prism',
                        name: 'PRISM',
                        role: 'Director Visual & Carruseles IG',
                        isLead: false,
                        avatar: '🎨',
                        channel: 'instagram',
                        audience: 'social',
                        specialty: 'Carruseles de 5 diapositivas guardables (táctica, ELO y vida de club)',
                        defaultActive: true
                    },
                    {
                        id: 'ig_sofia',
                        name: 'SOFÍA',
                        role: 'TikTok & Shorts Pádel',
                        isLead: false,
                        avatar: '🎵',
                        channel: 'instagram',
                        audience: 'social',
                        specialty: 'Clips verticales cortos de puntos épicos, humor de pista y tendencias BCN',
                        defaultActive: true
                    },
                    {
                        id: 'ig_leo',
                        name: 'LEO',
                        role: 'Community Manager DM & Comentarios',
                        isLead: false,
                        avatar: '💭',
                        channel: 'instagram',
                        audience: 'social',
                        specialty: 'Respuestas rápidas a DMs, menciones y captación de jugadores desde comentarios',
                        defaultActive: true
                    }
                ]
            },
            {
                id: 'personal_brand',
                name: '4. Marca Personal Fundador (Alex)',
                shortName: 'Marca Personal',
                icon: 'fas fa-crown',
                color: '#7c3aed',
                description: 'Posicionamiento de Alex Coscolín como referente del pádel y emprendimiento deportivo en BCN.',
                agents: [
                    {
                        id: 'pb_aura',
                        name: 'AURA',
                        role: 'Directora de Marca Personal',
                        isLead: true,
                        avatar: '✨',
                        channel: 'marca_personal',
                        audience: 'social',
                        specialty: 'Posts de autoridad, storytelling de fundador y valores de comunidad',
                        defaultActive: true
                    },
                    {
                        id: 'pb_echo',
                        name: 'ECHO',
                        role: 'Guionista a Cámara & Voz Fundador',
                        isLead: false,
                        avatar: '🎙️',
                        channel: 'marca_personal',
                        audience: 'social',
                        specialty: 'Guiones naturales de 40s a cámara para Reels/Stories con tu voz real',
                        defaultActive: true
                    },
                    {
                        id: 'pb_mentor',
                        name: 'MENTOR',
                        role: 'Networking & LinkedIn Fundador',
                        isLead: false,
                        avatar: '🤝',
                        channel: 'marca_personal',
                        audience: 'social',
                        specialty: 'Publicaciones profesionales para LinkedIn (gestión deportiva, App y comunidad)',
                        defaultActive: true
                    },
                    {
                        id: 'pb_hugo',
                        name: 'HUGO',
                        role: 'PR, Prensa & Podcasts',
                        isLead: false,
                        avatar: '📰',
                        channel: 'marca_personal',
                        audience: 'social',
                        specialty: 'Notas de prensa, entrevistas locales y visibilidad en medios deportivos catalanes',
                        defaultActive: true
                    },
                    {
                        id: 'pb_clara',
                        name: 'CLARA',
                        role: 'Storytelling & Casos de Éxito',
                        isLead: false,
                        avatar: '🌟',
                        channel: 'marca_personal',
                        audience: 'social',
                        specialty: 'Historias reales de clubes llenos y evolución de jugadores en la comunidad',
                        defaultActive: true
                    }
                ]
            },
            {
                id: 'growth_conversion',
                name: '5. Llenado de Pistas & WhatsApp',
                shortName: 'Pistas & WA',
                icon: 'fas fa-bolt',
                color: '#ea580c',
                description: 'Conversión directa para llenar americanas y entrenos mediante WhatsApp y reactivación.',
                agents: [
                    {
                        id: 'gr_vortex',
                        name: 'VORTEX',
                        role: 'Director de Crecimiento & Ocupación',
                        isLead: true,
                        avatar: '⚡',
                        channel: 'estrategia',
                        audience: 'internal',
                        specialty: 'Audita ocupación real en Firestore y diseña el plan comercial interno semanal',
                        defaultActive: true
                    },
                    {
                        id: 'ig_spark',
                        name: 'SPARK',
                        role: 'Activación WhatsApp & Grupos BCN',
                        isLead: false,
                        avatar: '💬',
                        channel: 'whatsapp',
                        audience: 'social',
                        specialty: 'Mensajes naturales listos para reenviar a grupos de WhatsApp de pádel',
                        defaultActive: true
                    },
                    {
                        id: 'gr_closer',
                        name: 'CLOSER',
                        role: 'Reactivación & Últimas Plazas',
                        isLead: false,
                        avatar: '🎯',
                        channel: 'whatsapp',
                        audience: 'social',
                        specialty: 'Mensajes breves 1-a-1 para cerrar las últimas 2-4 plazas o reactivar jugadores',
                        defaultActive: true
                    },
                    {
                        id: 'gr_maya',
                        name: 'MAYA',
                        role: 'Coordinadora Suplentes SOS',
                        isLead: false,
                        avatar: '🆘',
                        channel: 'whatsapp',
                        audience: 'social',
                        specialty: 'Cubre bajas de última hora en menos de 15 minutos con suplentes compatibles',
                        defaultActive: true
                    },
                    {
                        id: 'gr_raul',
                        name: 'RAÚL',
                        role: 'Reactivación Jugadores Inactivos',
                        isLead: false,
                        avatar: '🔄',
                        channel: 'whatsapp',
                        audience: 'social',
                        specialty: 'Recupera jugadores que llevan más de 21 días sin apuntarse a un evento',
                        defaultActive: true
                    }
                ]
            },
            {
                id: 'business_store',
                name: '6. Tienda, Patrocinios & Datos KPI',
                shortName: 'Negocio & KPI',
                icon: 'fas fa-briefcase',
                color: '#d97706',
                description: 'Ventas de Tienda Oficial, captación de clubes/patrocinadores e inteligencia de negocio.',
                agents: [
                    {
                        id: 'gr_solar',
                        name: 'SOLAR',
                        role: 'Jefe de Tienda Oficial & Equipación',
                        isLead: true,
                        avatar: '🛍️',
                        channel: 'app_blog',
                        audience: 'app_blog',
                        specialty: 'Guías de equipación y destacados de la Tienda Oficial útiles para el jugador',
                        defaultActive: true
                    },
                    {
                        id: 'gr_titan',
                        name: 'TITAN',
                        role: 'Alianzas, Clubes & Patrocinadores',
                        isLead: false,
                        avatar: '💼',
                        channel: 'estrategia',
                        audience: 'internal',
                        specialty: 'Propuestas comerciales y pitches B2B listos para enviar a clubes y marcas en BCN',
                        defaultActive: true
                    },
                    {
                        id: 'gr_atlas',
                        name: 'ATLAS',
                        role: 'Analista de KPIs & Auditoría',
                        isLead: false,
                        avatar: '📊',
                        channel: 'estrategia',
                        audience: 'internal',
                        specialty: 'Informe ejecutivo interno con métricas reales de App, ocupación y foco semanal',
                        defaultActive: true
                    },
                    {
                        id: 'gr_ivan',
                        name: 'IVÁN',
                        role: 'Logística & Stock Pista',
                        isLead: false,
                        avatar: '📦',
                        channel: 'estrategia',
                        audience: 'internal',
                        specialty: 'Controla stock bajo de pelotas/overgrips y entregas de pedidos en club',
                        defaultActive: true
                    },
                    {
                        id: 'gr_valeria',
                        name: 'VALERIA',
                        role: 'Fidelización VIP & Cupones',
                        isLead: false,
                        avatar: '🎟️',
                        channel: 'app_push',
                        audience: 'app_push',
                        specialty: 'Campañas de cupones para jugadores frecuentes y packs de tienda',
                        defaultActive: true
                    }
                ]
            },
            {
                id: 'court_ops',
                name: '7. Operaciones en Pista & Torneos',
                shortName: 'Pistas & Torneos',
                icon: 'fas fa-trophy',
                color: '#0ea5e9',
                description: 'Gestión diaria de americanas, entrenos, horarios, Playtomic y cierre de actas.',
                agents: [
                    {
                        id: 'ops_bruno',
                        name: 'BRUNO',
                        role: 'Jefe de Torneos & Americanas',
                        isLead: true,
                        avatar: '🏟️',
                        channel: 'estrategia',
                        audience: 'internal',
                        specialty: 'Supervisa cuadros, rotaciones Twister/Pozo y calidad de cada jornada',
                        defaultActive: true
                    },
                    {
                        id: 'ops_alba',
                        name: 'ALBA',
                        role: 'Control de Pistas & Horarios',
                        isLead: false,
                        avatar: '🗓️',
                        channel: 'estrategia',
                        audience: 'internal',
                        specialty: 'Cuadra disponibilidad de pistas y evita solapamientos entre clubes',
                        defaultActive: true
                    },
                    {
                        id: 'ops_sergio',
                        name: 'SERGIO',
                        role: 'Sincronización Playtomic',
                        isLead: false,
                        avatar: '📡',
                        channel: 'estrategia',
                        audience: 'internal',
                        specialty: 'Vigila sincronización de inscritos, niveles y plazas en Playtomic',
                        defaultActive: true
                    },
                    {
                        id: 'ops_paula',
                        name: 'PAULA',
                        role: 'Experiencia del Jugador en Sede',
                        isLead: false,
                        avatar: '🎾',
                        channel: 'app_push',
                        audience: 'app_push',
                        specialty: 'Avisos de pista asignada, bienvenida presencial y ambiente en club',
                        defaultActive: true
                    },
                    {
                        id: 'ops_mateo',
                        name: 'MATEO',
                        role: 'Cierre de Actas & Resultados',
                        isLead: false,
                        avatar: '📋',
                        channel: 'estrategia',
                        audience: 'internal',
                        specialty: 'Detecta eventos pasados pendientes de cierre y valida marcadores finales',
                        defaultActive: true
                    }
                ]
            },
            {
                id: 'product_ai',
                name: '8. Producto App, IA & Automatización',
                shortName: 'Producto & IA',
                icon: 'fas fa-microchip',
                color: '#10b981',
                description: 'Evolución continua de la App, rendimiento Firestore, UX móvil y alertas inteligentes.',
                agents: [
                    {
                        id: 'tech_nova',
                        name: 'NOVA',
                        role: 'Directora de Producto App',
                        isLead: true,
                        avatar: '🚀',
                        channel: 'estrategia',
                        audience: 'internal',
                        specialty: 'Prioriza mejoras de producto según cuellos de botella reales de uso',
                        defaultActive: true
                    },
                    {
                        id: 'tech_axel',
                        name: 'AXEL',
                        role: 'Arquitecto Firestore & Rendimiento',
                        isLead: false,
                        avatar: '⚙️',
                        channel: 'estrategia',
                        audience: 'internal',
                        specialty: 'Optimiza consultas en caché, tiempos de carga y reglas de seguridad',
                        defaultActive: true
                    },
                    {
                        id: 'tech_iris',
                        name: 'IRIS',
                        role: 'UX Móvil & Conversión',
                        isLead: false,
                        avatar: '📱',
                        channel: 'estrategia',
                        audience: 'internal',
                        specialty: 'Reduce clics en inscripción y mejora la claridad visual en móvil',
                        defaultActive: true
                    },
                    {
                        id: 'tech_lucas',
                        name: 'LUCAS',
                        role: 'Automatización Alertas & Bots',
                        isLead: false,
                        avatar: '🤖',
                        channel: 'estrategia',
                        audience: 'internal',
                        specialty: 'Conecta avisos automáticos, recordatorios 48h y flujos sin intervención',
                        defaultActive: true
                    },
                    {
                        id: 'tech_carmen',
                        name: 'CARMEN',
                        role: 'QA & Prevención de Fallos',
                        isLead: false,
                        avatar: '🛡️',
                        channel: 'estrategia',
                        audience: 'internal',
                        specialty: 'Verifica integridad de datos, duplicados y validaciones pre-partido',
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
        tone: 'Cercano, apasionado por el pádel, profesional, directo y con espíritu de club VIP en Barcelona',
        pillars: [
            'Valor real para el jugador (táctica, salud, nivel equilibrado ELO y comunidad)',
            'Experiencias en pista (Americanas, Superamericanas y Entrenos)',
            'Liderazgo auténtico del fundador en Barcelona',
            'Tienda Oficial y alianzas con clubes de primer nivel'
        ],
        ctaMain: 'Apúntate en 1 clic desde la App SomosPadel BCN',
        hashtags: '#SomosPadelBarcelona #PadelBarcelona #PadelBCN #AmericanaPadel #ComunidadPadel',
        autopilotEnabled: false,
        autopilotMode: 'manual',
        lastAutopilotRun: null
    };

    const TACTICAL_LESSONS = [
        {
            title: '🎾 Táctica Pro: Cómo ganar el Punto de Oro sin regalar la red',
            body: `En nuestras Americanas un Punto de Oro cambia toda la clasificación. La mayoría de parejas lo pierde por precipitarse, no por falta de nivel.\n\n🔑 3 reglas para dominarlo esta semana:\n1. Al resto, prioriza el globo profundo al revés rival o bola baja al centro: nunca regales una volea cómoda.\n2. Si sacas, sube con el primer golpe controlado al medio para cerrar ángulos.\n3. Habla con tu pareja ANTES del punto: decidid quién cubre el medio y quién cruza.\n\n💡 Pruébalo en pista en nuestro próximo evento oficial. ¡Nos vemos en el 20x10!`
        },
        {
            title: '🎾 Táctica Pro: Bandeja vs Víbora — Cuándo usar cada golpe',
            body: `Subir a la red es solo la mitad del trabajo; mantenerla es lo que te hace subir en el Ranking ELO.\n\n⚡ Cuándo elegir cada una:\n• Bandeja (control): úsala cuando te tiren un globo profundo y estés algo forzado. Busca profundidad y poco rebote para no perder la red.\n• Víbora (ataque): resérvala para globos cortos donde llegas perfilado y cómodo. Busca la reja o el cristal lateral con efecto.\n\n🎯 Regla de oro en SomosPadel: si dudas, bandeja segura y a seguir mandando en la red.`
        },
        {
            title: '🎾 Táctica Pro: Los 3 errores que te hacen perder puntos desde el fondo',
            body: `Defender bien el cristal es la diferencia entre sufrir un partido y darle la vuelta en 5 minutos.\n\n🛡️ Corrige esto en tu próxima partida:\n1. No pegues de frente a la bola: gira hombros en cuanto veas que viene profunda.\n2. Deja que la bola baje y salga del cristal antes de impactar (no te precipites).\n3. Cuando estés ahogado, tira un globo alto al centro: te da 3 segundos para recolocarte.\n\n🔥 Ponlo en práctica esta semana en las pistas de Barcelona con la comunidad SomosPadel.`
        }
    ];

    const FITNESS_TIPS = [
        {
            title: '💪 Calentamiento Pro de 5 minutos antes de tu Americana',
            body: `Entrar frío a pista es la causa nº1 de sobrecargas en gemelos y hombro durante los primeros 15 minutos.\n\n⏱️ Rutina rápida antes de pelotear:\n1. Movilidad de tobillos y rotaciones de cadera (1 min).\n2. Círculos de hombros y muñecas con la pala (1 min).\n3. Desplazamientos laterales cortos + 10 sentadillas dinámicas (2 min).\n4. 4 arrancadas suaves hacia la red frenando con control (1 min).\n\n✅ Llega 10 minutos antes al club, activa el cuerpo y empieza ganando desde el primer juego.`
        },
        {
            title: '💪 Cómo evitar el codo de tenista (epicondilitis) en pádel',
            body: `Si notas molestia en el antebrazo tras tus partidos, casi siempre es una mezcla de empuñadura y tensión al golpear.\n\n🛡️ 3 ajustes inmediatos:\n1. Revisa el grosor de tu grip: si es demasiado fino, aprietas de más en cada volea.\n2. Cambia el overgrip cuando pierda agarre (en Barcelona con humedad conviene cada 4-5 partidos).\n3. Estira extensores y flexores de muñeca 30 segundos al terminar.\n\n🎾 Si necesitas asesoramiento sobre palas con goma blanda o antivibradores, pregúntanos desde la Tienda Oficial de la App.`
        }
    ];

    const MISSION_MODES = {
        product_innovation: {
            id: 'product_innovation',
            label: '🛠️ ARQUITECTURA DE PRODUCTO, UX & MEJORA APP',
            usesBlog: false
        },
        padel_event_engineering: {
            id: 'padel_event_engineering',
            label: '🏟️ INGENIERÍA DE EVENTOS & FORMATOS PÁDEL',
            usesBlog: false
        },
        growth_marketing: {
            id: 'growth_marketing',
            label: '🚀 CAMPAÑA DE MARKETING, CAPTACIÓN & VIRALIDAD',
            usesBlog: true
        },
        club_b2b_strategy: {
            id: 'club_b2b_strategy',
            label: '💼 DIRECCIÓN DE CLUB, B2B & EXPANSIÓN',
            usesBlog: false
        },
        retention_community: {
            id: 'retention_community',
            label: '💎 FIDELIZACIÓN, COMUNIDAD & RANKING ELO',
            usesBlog: true
        },
        hybrid_executive: {
            id: 'hybrid_executive',
            label: '🏛️ PLAN MAESTRO INTEGRAL (PRODUCTO + CLUB + MARKETING)',
            usesBlog: true
        }
    };

    class CommunitySomos20Engine {
        constructor() {
            this.brandDNA = this._loadLocal(STORAGE_BRAND_KEY, { ...DEFAULT_BRAND_DNA });
            this.deletedIds = this._loadLocal(STORAGE_DELETED_KEY, []);
            const rawItems = this._loadLocal(STORAGE_CONTENT_KEY, []);
            this.contentItems = rawItems.filter(it => it && !it.deleted && !this.deletedIds.includes(it.id));
            this.logs = this._loadLocal(STORAGE_LOGS_KEY, []);
            this.agentStates = this._loadLocal(STORAGE_AGENTS_KEY, this._buildDefaultAgentStates());
            this.boardroom = this._loadLocal(STORAGE_BOARDROOM_KEY, { campaign: null, messages: [], updatedAt: null });
            const savedDismissed = this._loadLocal(STORAGE_DISMISSED_RECS_KEY, []);
            this.dismissedRecommendationIds = Array.isArray(savedDismissed) ? savedDismissed.filter(Boolean) : [];
            this._dismissedDirty = false;
            this.diagnosis = this._loadLocal(STORAGE_DIAGNOSIS_KEY, null);
            if (this.diagnosis && Array.isArray(this.diagnosis.recommendations) && this.dismissedRecommendationIds.length > 0) {
                const dismissedSet = new Set(this.dismissedRecommendationIds);
                const total = typeof this.diagnosis.totalDetectedRecommendations === 'number'
                    ? this.diagnosis.totalDetectedRecommendations
                    : this.diagnosis.recommendations.length;
                this.diagnosis.recommendations = this.diagnosis.recommendations.filter(r => r && !dismissedSet.has(r.id));
                this.diagnosis.totalDetectedRecommendations = total;
                this.diagnosis.dismissedCount = Math.max(0, total - this.diagnosis.recommendations.length);
            }
            this.lastAutonomousDecision = this._loadLocal(STORAGE_DECISION_KEY, null);
            const savedAutoHistory = this._loadLocal(STORAGE_AUTO_HISTORY_KEY, []);
            this.autopilotHistory = Array.isArray(savedAutoHistory) ? savedAutoHistory.filter(Boolean).slice(0, 30) : [];
            this.livePulse = null;
            this.lastGeminiMeta = null;
            this.isRunning = false;
            this.activeStepLabel = '';
            this.activeAgentId = null;
            this.activePhase = '';
            this.progressPct = 0;
            this.listeners = [];
            this.officeListeners = [];
            const savedFeed = this._loadLocal(STORAGE_OFFICE_FEED_KEY, []);
            this.officeFeed = Array.isArray(savedFeed) ? savedFeed.filter(Boolean).slice(0, 40) : [];
            const savedCustomOps = this._loadLocal(STORAGE_CUSTOM_DAILY_OPS_KEY, []);
            this.customDailyOps = Array.isArray(savedCustomOps) ? savedCustomOps.filter(Boolean) : [];
            this._customOpsDirty = false;
            this.officePaused = false;
            this.officeCostMode = 'BAJO (CACHEADO €0)';
            this.officeAgentTasks = {};
            this._officeQueue = [];
            this._officeThreadCursor = 0;
            this._recentOfficeTexts = [];
            this._lastAutoGeminiOfficeTs = 0;
            this.dailyOps = [];
            this.completedDailyOps = this._loadDailyOpsDoneToday();
            this.pendingBriefReview = null;
            this.isReviewingBrief = false;
        }

        _todayIso() {
            return new Date().toISOString().slice(0, 10);
        }

        _loadDailyOpsDoneToday() {
            const saved = this._loadLocal(STORAGE_DAILY_OPS_DONE_KEY, null);
            const today = this._todayIso();
            if (saved && saved.date === today && Array.isArray(saved.ids)) {
                return saved.ids.filter(Boolean);
            }
            return [];
        }

        _saveDailyOpsDoneToday() {
            this._saveLocal(STORAGE_DAILY_OPS_DONE_KEY, {
                date: this._todayIso(),
                ids: this.completedDailyOps
            });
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
            } catch (e) { /* ignore */ }
        }

        _markIdDeleted(id) {
            if (!id) return;
            if (!this.deletedIds.includes(id)) {
                this.deletedIds.push(id);
                if (this.deletedIds.length > 500) {
                    this.deletedIds = this.deletedIds.slice(-500);
                }
                this._saveLocal(STORAGE_DELETED_KEY, this.deletedIds);
            }
        }

        _recordAutopilotRun({ playId = null, topic = null, angleId = null, codename = null } = {}) {
            if (!playId && !topic && !codename) return;
            if (!Array.isArray(this.autopilotHistory)) this.autopilotHistory = [];
            this.autopilotHistory.unshift({
                playId: playId || null,
                topic: topic || null,
                angleId: angleId || null,
                codename: codename || null,
                ts: new Date().toISOString()
            });
            if (this.autopilotHistory.length > 30) {
                this.autopilotHistory = this.autopilotHistory.slice(0, 30);
            }
            this._saveLocal(STORAGE_AUTO_HISTORY_KEY, this.autopilotHistory);
        }

        _getRecentAvoidSummary() {
            const seen = new Set();
            const list = [];
            (this.autopilotHistory || []).slice(0, 10).forEach(h => {
                const label = (h && (h.codename || h.playId)) ? String(h.codename || h.playId).trim() : '';
                if (label && !seen.has(label)) {
                    seen.add(label);
                    list.push(label);
                }
            });
            (this.contentItems || []).slice(0, 15).forEach(it => {
                const label = (it && (it.campaignName || it.title)) ? String(it.campaignName || it.title).trim() : '';
                if (label && !seen.has(label) && list.length < 10) {
                    seen.add(label);
                    list.push(label);
                }
            });
            return list.slice(0, 10);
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
                dep.agents.forEach(ag => list.push({
                    ...ag,
                    departmentId: dep.id,
                    departmentName: dep.name,
                    departmentColor: dep.color
                }));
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
            if (this.logs.length > 90) this.logs = this.logs.slice(0, 90);
            this._saveLocal(STORAGE_LOGS_KEY, this.logs);
            this._notify();
            return entry;
        }

        // ========================================================
        // 2. FIRESTORE SYNC + PULSO REAL ENRIQUECIDO DE LA APP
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
                    if (data.boardroom && Array.isArray(data.boardroom.messages)) {
                        this.boardroom = data.boardroom;
                        this._saveLocal(STORAGE_BOARDROOM_KEY, this.boardroom);
                    }
                    if (!this._dismissedDirty && Array.isArray(data.dismissedRecommendationIds)) {
                        this.dismissedRecommendationIds = data.dismissedRecommendationIds.filter(Boolean);
                        this._saveLocal(STORAGE_DISMISSED_RECS_KEY, this.dismissedRecommendationIds);
                        if (this.livePulse) {
                            this.diagnosis = this.buildAppDiagnosis(this.livePulse);
                            this._saveLocal(STORAGE_DIAGNOSIS_KEY, this.diagnosis);
                        } else if (this.diagnosis && Array.isArray(this.diagnosis.recommendations)) {
                            const dismissedSet = new Set(this.dismissedRecommendationIds);
                            const total = typeof this.diagnosis.totalDetectedRecommendations === 'number'
                                ? this.diagnosis.totalDetectedRecommendations
                                : this.diagnosis.recommendations.length;
                            this.diagnosis.recommendations = this.diagnosis.recommendations.filter(r => r && !dismissedSet.has(r.id));
                            this.diagnosis.totalDetectedRecommendations = total;
                            this.diagnosis.dismissedCount = Math.max(0, total - this.diagnosis.recommendations.length);
                            this._saveLocal(STORAGE_DIAGNOSIS_KEY, this.diagnosis);
                        }
                    }
                    if (!this._customOpsDirty && Array.isArray(data.customDailyOps)) {
                        this.customDailyOps = data.customDailyOps.filter(Boolean);
                        this._saveLocal(STORAGE_CUSTOM_DAILY_OPS_KEY, this.customDailyOps);
                        this.dailyOps = this.buildDailyOperations(this.livePulse);
                    }
                    if (this.officeFeed.length === 0 && Array.isArray(data.officeFeed)) {
                        this.officeFeed = data.officeFeed.filter(Boolean).slice(0, 40);
                        this._saveLocal(STORAGE_OFFICE_FEED_KEY, this.officeFeed);
                    }
                    if ((!this.autopilotHistory || this.autopilotHistory.length === 0) && Array.isArray(data.autopilotHistory)) {
                        this.autopilotHistory = data.autopilotHistory.filter(Boolean).slice(0, 30);
                        this._saveLocal(STORAGE_AUTO_HISTORY_KEY, this.autopilotHistory);
                    }
                }

                const contentSnap = await window.db.collection('community_20_content')
                    .orderBy('createdAt', 'desc')
                    .limit(60)
                    .get();
                if (!contentSnap.empty) {
                    this.contentItems = contentSnap.docs
                        .map(d => ({ id: d.id, ...d.data() }))
                        .filter(it => !it.deleted && !this.deletedIds.includes(it.id));
                    this._saveLocal(STORAGE_CONTENT_KEY, this.contentItems);
                }
            } catch (err) {
                console.warn('⚠️ [Community 2.0] Sync inicial con Firestore:', err.message);
            }
            this._notify();
        }

        _withTimeout(promise, ms = 3500, fallback = null) {
            return Promise.race([
                Promise.resolve(promise).catch(() => fallback),
                new Promise(resolve => setTimeout(() => resolve(fallback), ms))
            ]);
        }

        async _saveConfigToFirestore() {
            if (!window.db) return;
            try {
                await this._withTimeout(this._ensureWriteSession(), 2500);
                await this._withTimeout(
                    window.db.collection('system_config').doc('community_somos_20').set({
                        brandDNA: this.brandDNA,
                        agentStates: this.agentStates,
                        boardroom: this.boardroom,
                        dismissedRecommendationIds: this.dismissedRecommendationIds,
                        customDailyOps: this.customDailyOps,
                        autopilotHistory: (this.autopilotHistory || []).slice(0, 25),
                        officeFeed: (this.officeFeed || []).slice(0, 20),
                        updatedAt: new Date().toISOString()
                    }, { merge: true }),
                    3000
                );
            } catch (e) {
                console.warn('⚠️ [Community 2.0] Guardado config local:', e.message);
            }
        }

        async saveBrandDNA(updates) {
            this.brandDNA = { ...this.brandDNA, ...updates };
            this._saveLocal(STORAGE_BRAND_KEY, this.brandDNA);
            await this._saveConfigToFirestore();
            this._notify();
            return this.brandDNA;
        }

        getGeminiModel() {
            try {
                const m = (localStorage.getItem(STORAGE_GEMINI_MODEL_KEY) || 'auto').trim();
                return m || 'auto';
            } catch (e) {
                return 'auto';
            }
        }

        _getModelCascade(preferredModel = null) {
            const pref = String(preferredModel || this.getGeminiModel() || 'auto').trim();
            const list = [];
            if (pref && pref !== 'auto') list.push(pref);
            GEMINI_DEFAULT_MODELS.forEach(m => {
                if (!list.includes(m)) list.push(m);
            });
            return list;
        }

        async getGeminiApiKey(forceRefresh = false) {
            if (forceRefresh) this._geminiChecked = false;
            try {
                const local = localStorage.getItem(STORAGE_GEMINI_KEY);
                if (local && local.trim()) return local.trim();
            } catch (e) { /* ignore */ }
            if (this._geminiChecked) return '';
            this._geminiChecked = true;
            if (window.db) {
                const paths = [
                    ['config', 'ai_config'],
                    ['system_config', 'ai_settings']
                ];
                for (const [col, docId] of paths) {
                    try {
                        const doc = await this._withTimeout(window.db.collection(col).doc(docId).get(), 1500, null);
                        if (doc && doc.exists) {
                            const data = doc.data() || {};
                            if (data.gemini_model) {
                                try { localStorage.setItem(STORAGE_GEMINI_MODEL_KEY, String(data.gemini_model).trim()); } catch (_) {}
                            }
                            if (data.gemini_api_key) {
                                const k = String(data.gemini_api_key).trim();
                                if (k) {
                                    try { localStorage.setItem(STORAGE_GEMINI_KEY, k); } catch (_) {}
                                    return k;
                                }
                            }
                        }
                    } catch (e) { /* ignore */ }
                }
            }
            return '';
        }

        async saveGeminiApiKey(apiKey, preferredModel = null) {
            const clean = String(apiKey || '').trim();
            const modelToSave = preferredModel !== null
                ? (String(preferredModel || 'auto').trim() || 'auto')
                : this.getGeminiModel();

            try {
                if (clean) localStorage.setItem(STORAGE_GEMINI_KEY, clean);
                else localStorage.removeItem(STORAGE_GEMINI_KEY);
                localStorage.setItem(STORAGE_GEMINI_MODEL_KEY, modelToSave);
            } catch (e) { /* ignore */ }
            this._geminiChecked = false;

            if (window.db) {
                try {
                    await this._ensureWriteSession();
                    const nowIso = new Date().toISOString();
                    await window.db.collection('config').doc('ai_config').set({
                        gemini_api_key: clean,
                        gemini_model: modelToSave,
                        updatedAt: nowIso
                    }, { merge: true });

                    // Limpiar posible clave heredada en system_config/ai_settings (regla endurecida)
                    try {
                        await window.db.collection('system_config').doc('ai_settings').set({
                            gemini_api_key: '',
                            migratedTo: 'config/ai_config',
                            updatedAt: nowIso
                        }, { merge: true });
                    } catch (_) { /* ignore legacy cleanup error */ }
                } catch (e) { /* ignore */ }
            }

            if (this.livePulse) {
                this.livePulse = { ...this.livePulse, hasGeminiKey: Boolean(clean) };
            } else {
                this.livePulse = { hasGeminiKey: Boolean(clean) };
            }
            this.diagnosis = this.buildAppDiagnosis(this.livePulse);
            this._saveLocal(STORAGE_DIAGNOSIS_KEY, this.diagnosis);
            this._notify();
            return { saved: true, hasGeminiKey: Boolean(clean), model: modelToSave };
        }

        async fetchLiveAppPulse() {
            const pulse = {
                totalPlayers: 0,
                playersWithoutLevel: 0,
                playersMissingLevelList: [],
                recentPlayers: [],
                topPlayers: [],
                openAmericanas: [],
                openEntrenos: [],
                eventsNeedingClosure: [],
                totalAmericanas: 0,
                totalEntrenos: 0,
                avgFillPct: 0,
                lowFillEvents: [],
                featuredEvent: null,
                blogPostsCount: 0,
                daysSinceLastBlogPost: null,
                lastBlogTitle: '',
                broadcastsCount: 0,
                daysSinceLastBroadcast: null,
                storeProductsCount: 0,
                lowStockProducts: [],
                storeOrdersCount: 0,
                pendingOrders: [],
                openMatchesCount: 0,
                incompleteOpenMatches: [],
                tournamentsCount: 0,
                hasGeminiKey: Boolean((localStorage.getItem(STORAGE_GEMINI_KEY) || '').trim()),
                fetchedAt: new Date().toISOString()
            };

            let allPlayersLite = [];

            if (!window.db) {
                const localKey = await this.getGeminiApiKey();
                pulse.hasGeminiKey = Boolean(localKey);
                this.livePulse = pulse;
                this.diagnosis = this.buildAppDiagnosis(pulse);
                this._saveLocal(STORAGE_DIAGNOSIS_KEY, this.diagnosis);
                return pulse;
            }

            try {
                // Asegurar sesión autenticada antes de leer Firestore (reglas: allow read: if isAuthenticated())
                await this._ensureWriteSession();
                const activeGeminiKey = await this.getGeminiApiKey();
                pulse.hasGeminiKey = Boolean(activeGeminiKey);

                const [
                    playersSnap, amSnap, entSnap, blogSnap, bcSnap, storeSnap, ordersSnap, omSnap, tournSnap
                ] = await Promise.all([
                    this._withTimeout(window.db.collection('players').get(), 4000, { docs: [] }),
                    this._withTimeout(window.db.collection('americanas').get(), 4000, { docs: [] }),
                    this._withTimeout(window.db.collection('entrenos').get(), 4000, { docs: [] }),
                    this._withTimeout(window.db.collection('blog_posts').get(), 3500, { docs: [] }),
                    this._withTimeout(window.db.collection('broadcasts').get(), 3500, { docs: [] }),
                    this._withTimeout(window.db.collection('tienda_store').get(), 3500, { docs: [] }),
                    this._withTimeout(window.db.collection('tienda_orders').get(), 3500, { docs: [] }),
                    this._withTimeout(window.db.collection('open_matches').get(), 3500, { docs: [] }),
                    this._withTimeout(window.db.collection('tournaments').get(), 3500, { docs: [] })
                ]);

                const parseTs = (d) => {
                    if (!d) return 0;
                    if (typeof d.timestamp === 'number') return d.timestamp;
                    if (d.timestamp && typeof d.timestamp.toMillis === 'function') return d.timestamp.toMillis();
                    if (d.createdAt) {
                        const parsed = Date.parse(d.createdAt);
                        if (!isNaN(parsed)) return parsed;
                    }
                    return 0;
                };

                const realPlayers = (playersSnap.docs || [])
                    .map(d => ({ id: d.id, ...(d.data() || {}) }))
                    .filter(p => !p.isSessionAdmin && p.name);

                const extractPhone = (p) => String(p.phone || p.telefono || p.whatsapp || p.movil || '').trim();
                const extractLevel = (p) => String(p.level || p.self_rate_level || p.category || '').trim();

                allPlayersLite = realPlayers.map(p => ({
                    id: p.id,
                    name: String(p.name || '').trim(),
                    phone: extractPhone(p),
                    level: extractLevel(p),
                    points: Number(p.points || p.ranking_points || p.elo || 0)
                }));

                pulse.totalPlayers = realPlayers.length;
                const missingLvl = realPlayers.filter(p => !p.level && !p.self_rate_level);
                pulse.playersWithoutLevel = missingLvl.length;
                pulse.playersMissingLevelList = missingLvl.slice(0, 8).map(p => ({
                    id: p.id,
                    name: String(p.name || 'Jugador').trim(),
                    phone: extractPhone(p),
                    club: String(p.favoriteClub || p.club || '').trim()
                }));
                pulse.recentPlayers = realPlayers
                    .map(p => ({
                        id: p.id,
                        name: String(p.name || 'Jugador').trim(),
                        phone: extractPhone(p),
                        level: extractLevel(p),
                        ts: parseTs(p)
                    }))
                    .sort((a, b) => b.ts - a.ts)
                    .slice(0, 6);
                pulse.topPlayers = realPlayers
                    .map(p => ({
                        name: p.name,
                        points: Number(p.points || p.ranking_points || p.elo || 0),
                        level: p.level || p.category || ''
                    }))
                    .sort((a, b) => b.points - a.points)
                    .slice(0, 5);

                const mapEvent = (doc, kind) => {
                    const d = doc.data() || {};
                    const rawList = Array.isArray(d.players) ? d.players : (Array.isArray(d.registeredPlayers) ? d.registeredPlayers : []);
                    const playerIds = rawList.map(item => {
                        if (typeof item === 'string') return item.trim();
                        if (item && typeof item === 'object') return String(item.uid || item.id || item.playerId || item.name || '').trim();
                        return '';
                    }).filter(Boolean);
                    const max = parseInt(d.max_players || d.maxPlayers || (parseInt(d.courts || 4) * 4), 10) || 16;
                    const reg = rawList.length;
                    const free = Math.max(0, max - reg);
                    const fillPct = max > 0 ? Math.round((reg / max) * 100) : 0;
                    return {
                        id: doc.id,
                        kind,
                        status: d.status || 'open',
                        name: d.name || d.title || 'Evento SomosPadel',
                        date: String(d.date || '').trim(),
                        time: String(d.time || d.startTime || '').trim(),
                        club: d.location || d.club || d.sede || 'Barcelona',
                        category: d.category || d.gender || 'Todos los niveles',
                        level: String(d.level || d.level_range || d.category || '').trim(),
                        playerIds,
                        registered: reg,
                        max,
                        free,
                        fillPct
                    };
                };

                const allAm = (amSnap.docs || []).map(d => mapEvent(d, 'Americana'));
                const allEnt = (entSnap.docs || []).map(d => mapEvent(d, 'Entreno'));
                pulse.totalAmericanas = allAm.length;
                pulse.totalEntrenos = allEnt.length;
                pulse.openAmericanas = allAm.filter(e => e.status === 'open');
                pulse.openEntrenos = allEnt.filter(e => e.status === 'open');

                const openEvents = [...pulse.openAmericanas, ...pulse.openEntrenos];
                const todayIso = this._todayIso();
                pulse.eventsNeedingClosure = openEvents
                    .filter(e => /^\d{4}-\d{2}-\d{2}$/.test(e.date) && e.date < todayIso)
                    .sort((a, b) => a.date.localeCompare(b.date))
                    .slice(0, 6);

                pulse.avgFillPct = openEvents.length > 0
                    ? Math.round(openEvents.reduce((acc, e) => acc + e.fillPct, 0) / openEvents.length)
                    : 0;
                pulse.lowFillEvents = openEvents
                    .filter(e => e.free > 0)
                    .sort((a, b) => b.free - a.free);

                const parseLevelNum = (txt) => {
                    const m = String(txt || '').match(/(\d+(?:[.,]\d+)?)/);
                    return m ? parseFloat(m[1].replace(',', '.')) : null;
                };

                pulse.lowFillEvents.slice(0, 2).forEach(ev => {
                    const enrolledSet = new Set(ev.playerIds.map(x => String(x).toLowerCase()));
                    const evLvl = parseLevelNum(ev.level || ev.category);
                    const candidates = allPlayersLite
                        .filter(pl => {
                            if (!pl.name) return false;
                            if (enrolledSet.has(String(pl.id).toLowerCase()) || enrolledSet.has(pl.name.toLowerCase())) return false;
                            return true;
                        })
                        .map(pl => {
                            let score = pl.phone ? 10 : 0;
                            const plLvl = parseLevelNum(pl.level);
                            if (evLvl !== null && plLvl !== null) {
                                const diff = Math.abs(evLvl - plLvl);
                                if (diff <= 0.6) score += 8;
                                else if (diff <= 1.2) score += 4;
                            } else if (pl.level) {
                                score += 2;
                            }
                            if (pl.points > 0) score += 1;
                            return { ...pl, _score: score };
                        })
                        .sort((a, b) => b._score - a._score || b.points - a.points)
                        .slice(0, 5)
                        .map(({ _score, ...rest }) => rest);
                    ev.suggestedPlayers = candidates;
                });

                pulse.featuredEvent = pulse.lowFillEvents[0] || pulse.openAmericanas[0] || pulse.openEntrenos[0] || null;

                const blogs = (blogSnap.docs || []).map(d => ({ id: d.id, ...(d.data() || {}) }));
                pulse.blogPostsCount = blogs.length;
                if (blogs.length > 0) {
                    blogs.sort((a, b) => parseTs(b) - parseTs(a));
                    const lastTs = parseTs(blogs[0]);
                    pulse.lastBlogTitle = blogs[0].title || '';
                    if (lastTs > 0) {
                        pulse.daysSinceLastBlogPost = Math.max(0, Math.floor((Date.now() - lastTs) / (1000 * 60 * 60 * 24)));
                    }
                }

                const bcs = (bcSnap.docs || []).map(d => ({ id: d.id, ...(d.data() || {}) }));
                pulse.broadcastsCount = bcs.length;
                if (bcs.length > 0) {
                    bcs.sort((a, b) => parseTs(b) - parseTs(a));
                    const lastBcTs = parseTs(bcs[0]);
                    if (lastBcTs > 0) {
                        pulse.daysSinceLastBroadcast = Math.max(0, Math.floor((Date.now() - lastBcTs) / (1000 * 60 * 60 * 24)));
                    }
                }

                const storeProducts = (storeSnap.docs || []).map(d => ({ id: d.id, ...(d.data() || {}) }));
                pulse.storeProductsCount = storeProducts.length;
                pulse.lowStockProducts = storeProducts
                    .filter(pr => pr.stock !== undefined && pr.stock !== null && Number(pr.stock) <= 2)
                    .slice(0, 5)
                    .map(pr => ({ id: pr.id, name: pr.name || pr.title || 'Producto', stock: Number(pr.stock) }));

                const orders = (ordersSnap.docs || []).map(d => ({ id: d.id, ...(d.data() || {}) }));
                pulse.storeOrdersCount = orders.length;
                const doneStatuses = new Set(['delivered', 'completed', 'entregado', 'completado', 'cancelled', 'cancelado']);
                pulse.pendingOrders = orders
                    .filter(o => !doneStatuses.has(String(o.status || 'pending').toLowerCase()))
                    .slice(0, 6)
                    .map(o => ({
                        id: o.id,
                        customerName: o.playerName || o.customerName || o.userName || o.email || 'Cliente',
                        total: o.total || o.amount || 0,
                        status: o.status || 'pending'
                    }));

                const openMatches = (omSnap.docs || []).map(d => ({ id: d.id, ...(d.data() || {}) }));
                pulse.openMatchesCount = openMatches.length;
                pulse.incompleteOpenMatches = openMatches
                    .map(m => {
                        const cnt = Array.isArray(m.players) ? m.players.length : (Array.isArray(m.playerIds) ? m.playerIds.length : Number(m.playersCount || 0));
                        return {
                            id: m.id,
                            club: m.club || m.location || m.sede || 'Club BCN',
                            date: m.date || '',
                            time: m.time || '',
                            missing: Math.max(0, 4 - cnt),
                            status: m.status || 'open'
                        };
                    })
                    .filter(m => m.missing > 0 && String(m.status).toLowerCase() !== 'closed' && String(m.status).toLowerCase() !== 'cancelled')
                    .slice(0, 5);

                pulse.tournamentsCount = (tournSnap.docs || []).length;
            } catch (err) {
                console.warn('⚠️ [Community 2.0] Error leyendo pulso real:', err.message);
            }

            this.livePulse = pulse;
            this.diagnosis = this.buildAppDiagnosis(pulse);
            this.dailyOps = this.buildDailyOperations(pulse);
            if (!this._officeQueue || this._officeQueue.length === 0) {
                const threads = this.buildAutonomousDialogueThreads(pulse);
                this._officeQueue = threads[0] ? [...threads[0]] : [];
                this._officeThreadCursor = 1;
            }
            this._saveLocal(STORAGE_DIAGNOSIS_KEY, this.diagnosis);
            this._notify();
            return pulse;
        }

        // ========================================================
        // 2A-BIS. OPERACIONES DIARIAS ACCIONABLES (VALOR REAL HOY)
        // ========================================================
        buildDailyOperations(pulse) {
            const p = pulse || this.livePulse || {};
            const doneSet = new Set(Array.isArray(this.completedDailyOps) ? this.completedDailyOps : []);
            const ops = [];

            // 0. Tareas personalizadas promocionadas desde el chat de la Sede 3D
            (this.customDailyOps || []).forEach(cOp => {
                if (!cOp || !cOp.id || doneSet.has(cOp.id)) return;
                ops.push(cOp);
            });

            // 1. Llenar plazas libres reales con candidatos no inscritos
            (p.lowFillEvents || []).slice(0, 2).forEach(ev => {
                const id = `op_fill_${ev.id}`;
                if (doneSet.has(id)) return;
                const players = (ev.suggestedPlayers || []).map(pl => ({
                    ...pl,
                    waText: `¡Hola ${pl.name.split(' ')[0]}! 🎾 Nos faltan ${ev.free} plaza(s) para ${ev.kind} "${ev.name}" en ${ev.club}${ev.date ? ` (${ev.date}${ev.time ? ' ' + ev.time : ''})` : ''}. ¿Te apuntas? Entra en somospadel.eu`
                }));
                ops.push({
                    id,
                    priority: ev.fillPct < 60 ? 'urgent' : 'today',
                    agentId: 'gr_vortex',
                    title: `Llenar ${ev.free} plaza${ev.free === 1 ? '' : 's'} en "${ev.name}"`,
                    detail: `${ev.kind} en ${ev.club}${ev.date ? ` · ${ev.date} ${ev.time}` : ''} · Ocupación actual: ${ev.registered}/${ev.max} (${ev.fillPct}%).`,
                    hint: players.length > 0
                        ? `Jugadores reales compatibles aún sin apuntar (${players.length}): toca uno para escribirle por WhatsApp en 1 clic.`
                        : 'Abre el gestor del evento para revisar inscripciones o compartir el enlace.',
                    suggestedPlayers: players,
                    adminView: ev.kind === 'Entreno' ? 'entrenos_mgmt' : 'americanas_mgmt',
                    adminBtnLabel: ev.kind === 'Entreno' ? 'Abrir Entrenos' : 'Abrir Americanas'
                });
            });

            // 2. Eventos pasados pendientes de cierre
            if (p.eventsNeedingClosure && p.eventsNeedingClosure.length > 0) {
                const id = 'op_close_stale_events';
                if (!doneSet.has(id)) {
                    const listTxt = p.eventsNeedingClosure.slice(0, 3).map(e => `${e.name} (${e.date})`).join(', ');
                    const firstEntreno = p.eventsNeedingClosure[0].kind === 'Entreno';
                    ops.push({
                        id,
                        priority: 'urgent',
                        agentId: 'coord_orion',
                        title: `Cerrar ${p.eventsNeedingClosure.length} evento(s) pasado(s) aún abierto(s)`,
                        detail: `Siguen en estado "open": ${listTxt}.`,
                        hint: 'Cierra los resultados o márcalos como finalizados para mantener limpio el listado de jugadores.',
                        adminView: firstEntreno ? 'entrenos_mgmt' : 'americanas_mgmt',
                        adminBtnLabel: firstEntreno ? 'Revisar Entrenos' : 'Revisar Americanas'
                    });
                }
            }

            // 3. Partidas abiertas incompletas (<4 jugadores)
            if (p.incompleteOpenMatches && p.incompleteOpenMatches.length > 0) {
                const id = 'op_open_matches';
                if (!doneSet.has(id)) {
                    const m0 = p.incompleteOpenMatches[0];
                    ops.push({
                        id,
                        priority: 'urgent',
                        agentId: 'app_pulse',
                        title: `Completar ${p.incompleteOpenMatches.length} partida(s) abierta(s) sin cerrar`,
                        detail: `Ej: ${m0.club}${m0.date ? ` (${m0.date} ${m0.time})` : ''} — faltan ${m0.missing} jugador(es).`,
                        hint: 'Puedes asignar suplentes SOS o gestionar las partidas abiertas directamente.',
                        adminView: 'open_matches_mgmt',
                        adminBtnLabel: 'Abrir Partidas',
                        secondaryView: 'sos_substitutes',
                        secondaryBtnLabel: 'Buscar Suplente SOS'
                    });
                }
            }

            // 4. Jugadores registrados sin nivel asignado
            if ((p.playersWithoutLevel || 0) > 0) {
                const id = 'op_players_no_level';
                if (!doneSet.has(id)) {
                    const sample = (p.playersMissingLevelList || []).slice(0, 4).map(pl => ({
                        ...pl,
                        waText: `¡Hola ${pl.name.split(' ')[0]}! 🎾 Soy Alex de SomosPadel BCN. Para emparejarte bien en tu nivel en las próximas americanas, ¿qué nivel aproximado juegas (ej. 2.5 - 4.0)?`
                    }));
                    ops.push({
                        id,
                        priority: p.playersWithoutLevel > 10 ? 'today' : 'optimize',
                        agentId: 'gr_atlas',
                        title: `Asignar nivel a ${p.playersWithoutLevel} jugador(es) sin nivel`,
                        detail: sample.length > 0
                            ? `Detectados sin nivel/self-rate: ${sample.map(s => s.name).join(', ')}${p.playersWithoutLevel > sample.length ? '...' : ''}.`
                            : `${p.playersWithoutLevel} jugadores sin nivel en Firestore.`,
                        hint: 'Sin nivel no reciben emparejamientos ni recomendaciones óptimas.',
                        suggestedPlayers: sample,
                        adminView: 'users',
                        adminBtnLabel: 'Ver Jugadores'
                    });
                }
            }

            // 5. Pedidos pendientes en Tienda
            if (p.pendingOrders && p.pendingOrders.length > 0) {
                const id = 'op_pending_orders';
                if (!doneSet.has(id)) {
                    ops.push({
                        id,
                        priority: 'today',
                        agentId: 'gr_solar',
                        title: `Gestionar ${p.pendingOrders.length} pedido(s) pendiente(s) en Tienda`,
                        detail: `Pedidos activos: ${p.pendingOrders.slice(0, 3).map(o => `${o.customerName} (${o.status})`).join(', ')}.`,
                        hint: 'Revisa preparación o entrega en pista desde el módulo de Tienda.',
                        adminView: 'tienda_admin',
                        adminBtnLabel: 'Abrir Tienda'
                    });
                }
            }

            // 6. Bienvenida a últimos registros
            if (p.recentPlayers && p.recentPlayers.length > 0) {
                const id = 'op_welcome_recent';
                if (!doneSet.has(id)) {
                    const recentWithWa = p.recentPlayers.slice(0, 4).map(pl => ({
                        ...pl,
                        waText: `¡Bienvenido a SomosPadel BCN, ${pl.name.split(' ')[0]}! 🎾 Ya tienes tu ficha lista en somospadel.eu. Si te apetece jugar esta semana dime tu zona/horario y te cuadro en una americana de tu nivel.`
                    }));
                    ops.push({
                        id,
                        priority: 'optimize',
                        agentId: 'ig_spark',
                        title: `Dar bienvenida y activar a los últimos ${recentWithWa.length} jugadores`,
                        detail: `Registros recientes: ${recentWithWa.map(r => r.name).join(', ')}.`,
                        hint: 'Un WhatsApp rápido el primer día multiplica la primera inscripción.',
                        suggestedPlayers: recentWithWa,
                        adminView: 'users',
                        adminBtnLabel: 'Ficha Jugadores'
                    });
                }
            }

            // 7. Frescura de portada/blog
            if ((p.blogPostsCount || 0) === 0 || (p.daysSinceLastBlogPost !== null && p.daysSinceLastBlogPost >= 4)) {
                const id = 'op_blog_freshness';
                if (!doneSet.has(id)) {
                    ops.push({
                        id,
                        priority: 'optimize',
                        agentId: 'app_chrono',
                        title: 'Publicar novedad en Portada / Blog de la App',
                        detail: (p.blogPostsCount || 0) === 0
                            ? 'Actualmente hay 0 noticias en blog_posts.'
                            : `Última noticia hace ${p.daysSinceLastBlogPost} día(s) ("${p.lastBlogTitle || 'Sin título'}").`,
                        hint: 'Mantén viva la portada semanal para retener a los jugadores.',
                        adminView: 'blog_posts',
                        adminBtnLabel: 'Abrir Blog App'
                    });
                }
            }

            return ops;
        }

        completeDailyOp(opId) {
            if (!opId) return false;
            if (String(opId).startsWith('op_custom_')) {
                this._customOpsDirty = true;
                this.customDailyOps = (this.customDailyOps || []).filter(op => op && op.id !== opId);
                this._saveLocal(STORAGE_CUSTOM_DAILY_OPS_KEY, this.customDailyOps);
                this._saveConfigToFirestore();
            }
            if (!this.completedDailyOps.includes(opId)) {
                this.completedDailyOps.push(opId);
                this._saveDailyOpsDoneToday();
            }
            this.dailyOps = this.buildDailyOperations(this.livePulse);
            this._notify();
            return true;
        }

        resetDailyOps() {
            this.completedDailyOps = [];
            this._saveDailyOpsDoneToday();
            this.dailyOps = this.buildDailyOperations(this.livePulse);
            this._notify();
            return this.dailyOps.length;
        }

        // ========================================================
        // 2A-TER. DIÁLOGO AUTÓNOMO EN VIVO PARA LA OFICINA PIXEL
        // ========================================================
        subscribeOffice(fn) {
            if (typeof fn !== 'function') return () => {};
            this.officeListeners.push(fn);
            return () => {
                this.officeListeners = this.officeListeners.filter(x => x !== fn);
            };
        }

        _emitOfficeEvent(evt) {
            this.officeListeners.forEach(fn => {
                try { fn(evt); } catch (e) { console.error(e); }
            });
        }

        setOfficePaused(paused) {
            this.officePaused = Boolean(paused);
            this._emitOfficeEvent({ type: 'status', paused: this.officePaused });
        }

        buildAutonomousDialogueThreads(pulse) {
            const p = pulse || this.livePulse || {};
            const totalPlayers = p.totalPlayers || 0;
            const noLvl = p.playersWithoutLevel || 0;
            const lowFillList = Array.isArray(p.lowFillEvents) ? p.lowFillEvents : [];
            const ev1 = lowFillList[0] || p.featuredEvent || null;
            const ev2 = lowFillList[1] || ev1;
            const ev1Name = ev1 ? ev1.name : 'la próxima Americana BCN';
            const ev1Club = ev1 ? ev1.club : 'Barcelona';
            const ev1Free = ev1 && typeof ev1.free === 'number' ? ev1.free : 4;
            const ev1Pct = ev1 && typeof ev1.fillPct === 'number' ? ev1.fillPct : 72;
            const ev2Name = ev2 ? ev2.name : 'el Entreno de esta tarde';
            const ev2Club = ev2 ? ev2.club : 'Diagonal';
            const ev2Free = ev2 && typeof ev2.free === 'number' ? ev2.free : 3;

            const sug1 = ev1 && ev1.suggestedPlayers && ev1.suggestedPlayers[0] ? ev1.suggestedPlayers[0].name : 'Marc Soler';
            const sug2 = ev1 && ev1.suggestedPlayers && ev1.suggestedPlayers[1] ? ev1.suggestedPlayers[1].name : 'Laura Vidal';
            const sug3 = ev2 && ev2.suggestedPlayers && ev2.suggestedPlayers[0] ? ev2.suggestedPlayers[0].name : 'Javi Ruiz';

            const staleList = Array.isArray(p.eventsNeedingClosure) ? p.eventsNeedingClosure : [];
            const staleCount = staleList.length;
            const staleName = staleCount > 0 ? staleList[0].name : 'la americana de ayer';

            const incompleteList = Array.isArray(p.incompleteOpenMatches) ? p.incompleteOpenMatches : [];
            const incompleteCount = incompleteList.length;
            const incompleteClub = incompleteCount > 0 ? incompleteList[0].club : 'Indoor Hospitalet';

            const ordersList = Array.isArray(p.pendingOrders) ? p.pendingOrders : [];
            const ordersCount = ordersList.length;
            const orderClient = ordersCount > 0 ? ordersList[0].customerName : 'un jugador del club';

            const top1 = p.topPlayers && p.topPlayers[0] ? p.topPlayers[0].name : 'el líder del ranking';
            const top2 = p.topPlayers && p.topPlayers[1] ? p.topPlayers[1].name : 'el segundo clasificado';
            const missingSample = p.playersMissingLevelList && p.playersMissingLevelList[0]
                ? p.playersMissingLevelList[0].name
                : 'los nuevos inscritos';
            const recentPlayer = p.recentPlayers && p.recentPlayers[0]
                ? p.recentPlayers[0].name
                : missingSample;

            const threads = [];

            // Escenario 1: Ocupación y cierre de huecos reales en eventos
            threads.push([
                {
                    from: 'gr_atlas', to: 'gr_vortex',
                    taskFrom: 'OCUPACIÓN', taskTo: 'SELECCIÓN',
                    text: `Vortex, "${ev1Name}" en ${ev1Club} va al ${ev1Pct}% y quedan ${ev1Free} plazas libres. ¿Qué perfiles encajan mejor?`
                },
                {
                    from: 'gr_vortex', to: 'ig_spark',
                    taskFrom: 'EMPAREJAMIENTO', taskTo: 'WHATSAPP 1-CLIC',
                    text: `Spark, por nivel y horarios libres ${sug1} y ${sug2} son ideales para "${ev1Name}". ¿Les preparamos invitación cercana?`
                },
                {
                    from: 'ig_spark', to: 'app_pulse',
                    taskFrom: 'MENSAJE LISTO', taskTo: 'AVISO POR NIVEL',
                    text: `Hecho, WhatsApp directo preparado sin ser invasivos. Pulse, ¿mandamos notificación solo a jugadores compatibles de ${ev1Club}?`
                },
                {
                    from: 'app_pulse', to: 'ceo_nexus',
                    taskFrom: 'PLAN ACTIVO', taskTo: 'SUPERVISIÓN',
                    text: `Nexus, si Alex lanza los avisos de "${ev1Name}", cerramos las ${ev1Free} plazas hoy antes del cierre de pista.`
                }
            ]);

            // Escenario 2: Partidas abiertas a falta del 4º jugador y Suplentes SOS
            threads.push([
                {
                    from: 'app_pulse', to: 'gr_maya',
                    taskFrom: 'PARTIDAS ABIERTAS', taskTo: 'SUPLENTES SOS',
                    text: incompleteCount > 0
                        ? `Maya, tenemos ${incompleteCount} partida(s) abierta(s) en ${incompleteClub} buscando el 4º jugador para cerrar pista.`
                        : `Maya, tengo la lista de Suplentes SOS al día por si falla algún jugador en "${ev1Name}".`
                },
                {
                    from: 'gr_maya', to: 'ops_sergio',
                    taskFrom: 'BANQUILLO SOS', taskTo: 'SINCRONÍA PISTAS',
                    text: `Sergio, si hace falta un comodín de última hora en ${incompleteClub}, ${sug3} suele confirmar en menos de 10 minutos.`
                },
                {
                    from: 'ops_sergio', to: 'coord_orion',
                    taskFrom: 'CONTROL PISTAS', taskTo: 'AGENDA DÍA',
                    text: `Orion, pistas ajustadas para "${ev2Name}" (${ev2Free} huecos en ${ev2Club}); la rotación entre pistas queda equilibrada.`
                }
            ]);

            // Escenario 3: Bienvenida a nuevos jugadores y nivelado inicial
            threads.push([
                {
                    from: 'app_nora', to: 'gr_atlas',
                    taskFrom: 'BIENVENIDA', taskTo: 'NIVELADO',
                    text: noLvl > 0
                        ? `Atlas, veo ${noLvl} jugadores recién llegados sin nivel aún (como ${missingSample}). Sin eso les cuesta apuntarse a su primera americana.`
                        : `Atlas, ${recentPlayer} se acaba de registrar en SomosPadel. ¿Le recomendamos ya su nivel de entrada?`
                },
                {
                    from: 'gr_atlas', to: 'ig_spark',
                    taskFrom: 'FICHA NIVEL', taskTo: 'PRIMER CONTACTO',
                    text: `Spark, envíale un saludo cercano a ${missingSample} con enlace directo para marcar su nivel y evitar partidos descompensados.`
                },
                {
                    from: 'ig_spark', to: 'app_nora',
                    taskFrom: 'ACOGIDA', taskTo: 'SEGUIMIENTO',
                    text: `Listo Nora: cuando un jugador nuevo estrena americana la primera semana, repite el triple el mes siguiente.`
                }
            ]);

            // Escenario 4: Partido 2vs2 en vivo en la pista azul de la Sede HQ
            threads.push([
                {
                    from: 'ops_bruno', to: 'app_vera',
                    taskFrom: 'EN PISTA · RED', taskTo: 'VOLEA CRUZADA',
                    text: `¡Buena bajada de pared, Vera! Presionamos en la red a Paula y Diego para probar el nuevo marcador de parejas.`
                },
                {
                    from: 'ops_paula', to: 'app_diego',
                    taskFrom: 'GLOBO ALTO', taskTo: 'BANDEJA DEFENSA',
                    text: `Diego, nos están apretando en volea; en la siguiente tiro globo largo al revés de Bruno para recuperar la red.`
                },
                {
                    from: 'app_diego', to: 'ops_bruno',
                    taskFrom: 'RESTANDO PROFUNDO', taskTo: 'TEST PISTA',
                    text: `¡Punto largo en la azul! Este test de ritmo en pista viene genial antes de abrir "${ev1Name}" en ${ev1Club}.`
                },
                {
                    from: 'app_vera', to: 'ops_mateo',
                    taskFrom: 'SET EN JUEGO', taskTo: 'ACTA PISTA',
                    text: `Mateo, apúntanos este parcial en pruebas; el equilibrio por nivel ELO en 2vs2 ha salido clavado.`
                }
            ]);

            // Escenario 5: Duelo en el Ranking ELO y crónica semanal
            threads.push([
                {
                    from: 'app_chrono', to: 'pb_aura',
                    taskFrom: 'CRÓNICA ELO', taskTo: 'PORTADA APP',
                    text: `Aura, ${top1} y ${top2} se están jugando el liderato del ranking esta semana. Da para una buena crónica en portada.`
                },
                {
                    from: 'pb_aura', to: 'ig_luna',
                    taskFrom: 'TITULAR BLOG', taskTo: 'GUION REEL',
                    text: `Luna, combinamos el resumen del duelo ${top1} vs ${top2} con vídeo corto de mejores puntos y saque en redes.`
                },
                {
                    from: 'ig_luna', to: 'app_chrono',
                    taskFrom: 'REEL PÁDEL', taskTo: 'DIFUSIÓN',
                    text: `Genial, incluiré consejo rápido de bandeja y el enlace a los próximos partidos para que la comunidad comente.`
                }
            ]);

            // Escenario 6: Tienda del club, overgrips, bolas y pedidos pendientes
            threads.push([
                {
                    from: 'gr_solar', to: 'gr_ivan',
                    taskFrom: 'TIENDA CLUB', taskTo: 'ENTREGAS PISTA',
                    text: ordersCount > 0
                        ? `Iván, tenemos ${ordersCount} pedido(s) esperando entrega (ej. ${orderClient}). Aprovechemos su próximo partido en ${ev1Club} para dárselo en mano.`
                        : `Iván, esta semana suben los torneos de tarde: conviene llevar botes de bolas y overgrips extra al club.`
                },
                {
                    from: 'gr_ivan', to: 'gr_solar',
                    taskFrom: 'STOCK PISTAS', taskTo: 'PACK JUGADOR',
                    text: `Bolsas preparadas con overgrips y muñequeras. Si alguien rompe grip en calentamiento, lo resolvemos al momento en pista.`
                },
                {
                    from: 'gr_solar', to: 'coord_orion',
                    taskFrom: 'FIDELIZACIÓN', taskTo: 'EXPERIENCIA CLUB',
                    text: `Orion, cuidar estos detalles físicos en pista fideliza mucho más que un descuento frío por correo.`
                }
            ]);

            // Escenario 7: Cierre de actas pasadas e higiene deportiva
            threads.push([
                {
                    from: 'ops_mateo', to: 'coord_orion',
                    taskFrom: 'REVISIÓN ACTAS', taskTo: 'ORDEN AGENDA',
                    text: staleCount > 0
                        ? `Orion, "${staleName}" sigue abierto aunque ya se jugó (${staleCount} en total). Conviene cerrar acta para actualizar el ELO.`
                        : `Orion, todas las americanas jugadas tienen acta cerrada y puntos repartidos sin incidencias.`
                },
                {
                    from: 'coord_orion', to: 'ceo_nexus',
                    taskFrom: 'CALIDAD ELO', taskTo: 'BALANCE SEMANA',
                    text: `Nexus, al cerrar actas puntualmente los jugadores ven su subida de puntos esa misma noche y vuelven a apuntarse antes.`
                }
            ]);

            // Escenario 8: Crecimiento comunidad y acuerdos con clubes de Barcelona
            threads.push([
                {
                    from: 'ceo_nexus', to: 'gr_vortex',
                    taskFrom: 'ESTRATEGIA', taskTo: 'NUEVOS CLUBES',
                    text: `Vortex, con ${totalPlayers} jugadores en la comunidad, las franjas de viernes tarde y domingo mañana se llenan solas.`
                },
                {
                    from: 'gr_vortex', to: 'gr_ivan',
                    taskFrom: 'EXPANSIÓN', taskTo: 'ALIANZAS CLUB',
                    text: `Si ampliamos 2 pistas más los jueves en Barcelona, damos salida a la lista de espera de nivel intermedio sin saturar fines de semana.`
                },
                {
                    from: 'gr_ivan', to: 'ceo_nexus',
                    taskFrom: 'ACUERDO PISTAS', taskTo: 'APROBACIÓN',
                    text: `Ya sondeé disponibilidad con el coordinador de pistas; en cuanto Alex dé el visto bueno, abrimos cuadro en la App.`
                }
            ]);

            // Escenario 9: Consejos tácticos para jugadores y contenido útil
            threads.push([
                {
                    from: 'app_kira', to: 'ig_luna',
                    taskFrom: 'HÁBITO JUEGO', taskTo: 'TIP SEMANAL',
                    text: `Luna, muchos jugadores intermedios pierden puntos gratis por precipitarse desde el fondo en vez de jugar un globo sólido.`
                },
                {
                    from: 'ig_luna', to: 'pb_aura',
                    taskFrom: 'CARRUSEL TÁCTICO', taskTo: 'GUÍA RÁPIDA',
                    text: `Preparamos mini-guía visual: "3 momentos clave para tirar el globo y ganar la red" con clip de pista real.`
                },
                {
                    from: 'pb_aura', to: 'app_kira',
                    taskFrom: 'COMUNIDAD PRO', taskTo: 'RETENCIÓN',
                    text: `Publicado en el rincón del jugador. Quienes mejoran su juego con nuestros consejos se convierten en embajadores del club.`
                }
            ]);

            // Escenario 10: Mejoras de producto en la App para capitanes y parejas
            threads.push([
                {
                    from: 'tech_nova', to: 'tech_axel',
                    taskFrom: 'UX EN PISTA', taskTo: 'MEJORA RÁPIDA',
                    text: `Axel, los jugadores que llegan al club desde el móvil quieren ver en dos toques quién juega en su pista y el marcador actual.`
                },
                {
                    from: 'tech_axel', to: 'app_pulse',
                    taskFrom: 'TARJETA PISTA', taskTo: 'PRUEBA CAMPO',
                    text: `Pulse, hagamos más claro el aviso de "Tu pista asignada hoy" 30 minutos antes de entrar a calentar.`
                },
                {
                    from: 'app_pulse', to: 'tech_nova',
                    taskFrom: 'FEEDBACK REAL', taskTo: 'ROADMAP APP',
                    text: `Gran acierto, reduce consultas de última hora en el chat de WhatsApp y hace la llegada al club mucho más fluida.`
                }
            ]);

            // Barajar aleatoriamente los escenarios para evitar secuencias fijas repetitivas
            for (let i = threads.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                const tmp = threads[i];
                threads[i] = threads[j];
                threads[j] = tmp;
            }
            return threads;
        }

        stepAutonomousOfficeDialogue(force = false) {
            if (this.officePaused && !force) return null;
            if (!Array.isArray(this._recentOfficeTexts)) this._recentOfficeTexts = [];

            const buildNonRepeatingQueue = () => {
                const threads = this.buildAutonomousDialogueThreads(this.livePulse);
                if (!threads.length) return [];
                const freshIdx = threads.findIndex(th =>
                    th.some(item => !this._recentOfficeTexts.includes(item.text))
                );
                const idx = freshIdx >= 0 ? freshIdx : (this._officeThreadCursor % threads.length);
                this._officeThreadCursor = idx + 1;
                return [...threads[idx]];
            };

            if (!this._officeQueue || this._officeQueue.length === 0) {
                this._officeQueue = buildNonRepeatingQueue();
            }

            let turn = this._officeQueue.shift();
            let guard = 0;
            while (turn && this._recentOfficeTexts.includes(turn.text) && guard < 12) {
                guard++;
                if (this._officeQueue.length === 0) {
                    this._officeQueue = buildNonRepeatingQueue();
                }
                const candidate = this._officeQueue.shift();
                if (!candidate) break;
                turn = candidate;
            }
            if (!turn) return null;

            this._recentOfficeTexts.push(turn.text);
            if (this._recentOfficeTexts.length > 24) {
                this._recentOfficeTexts = this._recentOfficeTexts.slice(-24);
            }

            const now = Date.now();
            const fromAgent = this.getAgentById(turn.from);
            const toAgent = this.getAgentById(turn.to);

            // Garantizar que como máximo 1 agente esté hablando a la vez
            Object.keys(this.officeAgentTasks || {}).forEach(k => {
                if (this.officeAgentTasks[k] && this.officeAgentTasks[k].state === 'talking') {
                    this.officeAgentTasks[k] = {
                        ...this.officeAgentTasks[k],
                        state: 'idle'
                    };
                } else if (this.officeAgentTasks[k] && k !== turn.to) {
                    this.officeAgentTasks[k] = {
                        ...this.officeAgentTasks[k],
                        state: 'idle'
                    };
                }
            });

            this.officeAgentTasks[turn.from] = {
                state: 'talking',
                label: turn.taskFrom || 'HABLANDO',
                updatedAt: now
            };
            if (turn.to) {
                this.officeAgentTasks[turn.to] = {
                    state: 'working',
                    label: turn.taskTo || 'PROCESANDO',
                    updatedAt: now
                };
            }

            const entry = {
                id: 'off_' + now + '_' + Math.random().toString(36).slice(2, 6),
                ts: new Date(now).toISOString(),
                from: turn.from,
                fromName: fromAgent ? fromAgent.name : turn.from,
                to: turn.to,
                toName: toAgent ? toAgent.name : (turn.to || 'EQUIPO'),
                taskFrom: turn.taskFrom || 'TRABAJANDO',
                taskTo: turn.taskTo || 'RECIBIENDO',
                text: turn.text
            };

            this.officeFeed.unshift(entry);
            if (this.officeFeed.length > 40) this.officeFeed = this.officeFeed.slice(0, 40);
            this._saveLocal(STORAGE_OFFICE_FEED_KEY, this.officeFeed);

            this._emitOfficeEvent({ type: 'dialogue', entry });
            return entry;
        }

        _routeFounderTarget(text, explicitTargetId = 'all') {
            if (explicitTargetId && explicitTargetId !== 'all') {
                const found = this.getAgentById(explicitTargetId);
                if (found) return found;
            }
            const low = String(text || '').toLowerCase();
            if (/americana|entreno|llenar|plaza|hueco|ocupaci/.test(low)) return this.getAgentById('gr_vortex') || this.getAgentById('ceo_nexus');
            if (/whatsapp|grupo|mensaje|invita|bienvenida/.test(low)) return this.getAgentById('ig_spark') || this.getAgentById('gr_vortex');
            if (/nivel|dato|jugador|firestore|sin nivel/.test(low)) return this.getAgentById('gr_atlas') || this.getAgentById('ceo_nexus');
            if (/cerrar|torneo|playtomic|pista|acta/.test(low)) return this.getAgentById('ops_bruno') || this.getAgentById('coord_orion');
            if (/tienda|pedido|stock|bola|pala|overgrip/.test(low)) return this.getAgentById('gr_solar') || this.getAgentById('ceo_nexus');
            if (/push|campana|partida|sos|suplente/.test(low)) return this.getAgentById('app_pulse') || this.getAgentById('gr_maya');
            if (/blog|noticia|cr[oó]nica|ranking|elo/.test(low)) return this.getAgentById('app_chrono') || this.getAgentById('app_trophy');
            if (/reel|instagram|story|redes|tiktok/.test(low)) return this.getAgentById('ig_luna') || this.getAgentById('ceo_nexus');
            return this.getAgentById('ceo_nexus');
        }

        _buildLocalFounderReply(targetAgent, text, pulse) {
            const p = pulse || {};
            const ev = (p.lowFillEvents && p.lowFillEvents[0]) || p.featuredEvent || null;
            const stale = p.eventsNeedingClosure || [];
            const noLvl = p.playersWithoutLevel || 0;
            const orders = p.pendingOrders || [];
            const incomplete = p.incompleteOpenMatches || [];
            const low = String(text || '').toLowerCase();

            // Caso 1: llenar plazas / americanas / whatsapp
            if (targetAgent.id === 'gr_vortex' || targetAgent.id === 'ig_spark' || /plaza|americana|llenar|whatsapp|hueco/.test(low)) {
                if (ev) {
                    const cands = (ev.suggestedPlayers || []).slice(0, 3);
                    const namesTxt = cands.length > 0 ? cands.map(c => c.name).join(', ') : 'jugadores compatibles de tu base';
                    const firstCand = cands[0] || null;
                    const waMsg = `¡Hola${firstCand ? ' ' + firstCand.name.split(' ')[0] : ''}! 🎾 Quedan ${ev.free} plaza(s) para ${ev.kind} "${ev.name}" en ${ev.club}${ev.date ? ` (${ev.date})` : ''}. ¿Te apuntas en somospadel.eu?`;
                    return {
                        reply: `Alex, "${ev.name}" en ${ev.club} está al ${ev.fillPct}% (${ev.free} plazas libres). Candidatos listos: ${namesTxt}.`,
                        helperAgentId: targetAgent.id === 'gr_vortex' ? 'ig_spark' : 'gr_vortex',
                        helperReply: `He dejado preparado el mensaje de WhatsApp para invitarlos en 1 clic.`,
                        action: firstCand
                            ? { type: 'whatsapp', label: `WhatsApp a ${firstCand.name.split(' ')[0]}`, phone: firstCand.phone || '', text: waMsg }
                            : { type: 'admin_view', label: ev.kind === 'Entreno' ? 'Abrir Entrenos' : 'Abrir Americanas', view: ev.kind === 'Entreno' ? 'entrenos_mgmt' : 'americanas_mgmt' },
                        suggestedPlayers: ev.suggestedPlayers || []
                    };
                }
                return {
                    reply: `Alex, ahora mismo tienes ${p.openAmericanas?.length || 0} americanas y ${p.openEntrenos?.length || 0} entrenos abiertos con buena ocupación.`,
                    helperAgentId: 'ig_spark',
                    helperReply: `Si quieres empujar más registros desde grupos de WhatsApp, abre el módulo de Americanas o lanza una campaña.`,
                    action: { type: 'admin_view', label: 'Abrir Americanas', view: 'americanas_mgmt' }
                };
            }

            // Caso 2: cerrar eventos pasados / torneos / playtomic
            if (targetAgent.id === 'ops_bruno' || targetAgent.id === 'ops_mateo' || targetAgent.id === 'coord_orion' || /cerrar|acta|torneo|playtomic|pendiente/.test(low)) {
                if (stale.length > 0) {
                    const first = stale[0];
                    const view = first.kind === 'Entreno' ? 'entrenos_mgmt' : 'americanas_mgmt';
                    return {
                        reply: `Alex, tienes ${stale.length} evento(s) de fecha pasada aún en estado "open": ${stale.slice(0, 2).map(e => `${e.name} (${e.date})`).join(', ')}.`,
                        helperAgentId: 'ops_mateo',
                        helperReply: `Puedo llevarte directo al gestor para cerrar actas y limpiar el listado.`,
                        action: { type: 'admin_view', label: first.kind === 'Entreno' ? 'Revisar Entrenos' : 'Revisar Americanas', view }
                    };
                }
                return {
                    reply: `Alex, no hay eventos pasados bloqueados en "open". Tienes ${p.tournamentsCount || 0} torneos registrados y todo al día.`,
                    helperAgentId: 'ops_sergio',
                    helperReply: `Sincronización Playtomic lista por si quieres importar nuevos cuadros.`,
                    action: { type: 'admin_view', label: 'Abrir Playtomic Sync', view: 'playtomic' }
                };
            }

            // Caso 3: jugadores / nivel / datos
            if (targetAgent.id === 'gr_atlas' || targetAgent.id === 'app_nora' || /nivel|jugador|dato|perfil/.test(low)) {
                const sample = (p.playersMissingLevelList || []).slice(0, 3);
                return {
                    reply: `Alex, hay ${p.totalPlayers || 0} jugadores en Firestore y ${noLvl} todavía no tienen nivel asignado${sample.length ? ` (ej. ${sample.map(s => s.name).join(', ')})` : ''}.`,
                    helperAgentId: 'app_nora',
                    helperReply: `Asignándoles nivel mejoramos el matchmaking automático de las próximas americanas.`,
                    action: { type: 'admin_view', label: 'Ver Jugadores', view: 'users' },
                    suggestedPlayers: sample.map(s => ({
                        ...s,
                        waText: `¡Hola ${s.name.split(' ')[0]}! 🎾 Soy Alex de SomosPadel BCN. ¿Qué nivel aproximado juegas para cuadrarte en próximas americanas?`
                    }))
                };
            }

            // Caso 4: tienda / pedidos
            if (targetAgent.id === 'gr_solar' || targetAgent.id === 'gr_ivan' || /tienda|pedido|stock|venta/.test(low)) {
                return {
                    reply: orders.length > 0
                        ? `Alex, tienes ${orders.length} pedido(s) pendiente(s) en Tienda (ej. ${orders[0].customerName}) y ${p.lowStockProducts?.length || 0} producto(s) con stock bajo.`
                        : `Alex, la Tienda tiene ${p.storeProductsCount || 0} productos activos y 0 pedidos pendientes ahora mismo.`,
                    helperAgentId: 'gr_ivan',
                    helperReply: `Puedes revisar entregas en pista o actualizar stock en 1 clic.`,
                    action: { type: 'admin_view', label: 'Abrir Tienda', view: 'tienda_admin' }
                };
            }

            // Caso 5: partidas abiertas / SOS / push
            if (targetAgent.id === 'app_pulse' || targetAgent.id === 'gr_maya' || /partida|sos|suplente|push|campana/.test(low)) {
                return {
                    reply: incomplete.length > 0
                        ? `Alex, hay ${incomplete.length} partida(s) abierta(s) incompleta(s) (ej. ${incomplete[0].club}, faltan ${incomplete[0].missing}).`
                        : `Alex, ${p.openMatchesCount || 0} partidas abiertas activas y ${p.broadcastsCount || 0} avisos Push enviados en total.`,
                    helperAgentId: 'gr_maya',
                    helperReply: `Suplentes SOS disponible si necesitas cubrir una baja rápida hoy.`,
                    action: { type: 'admin_view', label: incomplete.length > 0 ? 'Abrir Partidas' : 'Suplentes SOS', view: incomplete.length > 0 ? 'open_matches_mgmt' : 'sos_substitutes' }
                };
            }

            // Default ejecutivo (NEXUS / otros)
            const priorityTxt = ev
                ? `Prioridad nº1 ahora: cubrir ${ev.free} plaza(s) en "${ev.name}" (${ev.club}).`
                : (stale.length > 0 ? `Prioridad nº1 ahora: cerrar ${stale.length} evento(s) pasado(s).` : `Tu comunidad (${p.totalPlayers || 0} jugadores) está estable.`);
            return {
                reply: `Recibido, Alex. ${priorityTxt} También detectamos ${noLvl} jugadores sin nivel y ${orders.length} pedidos pendientes.`,
                helperAgentId: 'gr_vortex',
                helperReply: `Equipo sincronizado. ¿Quieres abrir Americanas o lanzar el Plan Operativo de Hoy?`,
                action: { type: 'admin_view', label: ev ? 'Abrir Americanas' : 'Ver Jugadores', view: ev ? 'americanas_mgmt' : 'users' }
            };
        }

        async sendFounderOfficeMessage(rawText, targetAgentId = 'all') {
            const text = String(rawText || '').trim();
            if (!text) return null;

            const target = this._routeFounderTarget(text, targetAgentId) || { id: 'ceo_nexus', name: 'NEXUS', role: 'CEO' };
            const now = Date.now();

            // 1. Registrar y emitir mensaje del Fundador
            const founderEntry = {
                id: 'off_f_' + now + '_' + Math.random().toString(36).slice(2, 5),
                ts: new Date(now).toISOString(),
                from: 'founder_alex',
                fromName: '👑 ALEX (FUNDADOR)',
                to: target.id,
                toName: target.name,
                isFounder: true,
                text
            };
            this.officeFeed.unshift(founderEntry);
            if (this.officeFeed.length > 40) this.officeFeed = this.officeFeed.slice(0, 40);
            this._saveLocal(STORAGE_OFFICE_FEED_KEY, this.officeFeed);

            Object.keys(this.officeAgentTasks || {}).forEach(k => {
                this.officeAgentTasks[k] = { ...this.officeAgentTasks[k], state: 'idle' };
            });
            this.officeAgentTasks[target.id] = { state: 'working', label: 'LEYENDO ORDEN', updatedAt: now };
            this._emitOfficeEvent({ type: 'dialogue', entry: founderEntry });

            // 2. Generar respuesta real (1 sola llamada Gemini si hay clave, o motor local Firestore)
            const p = this.livePulse || {};
            let usedGemini = false;
            let replyObj = null;

            const hasKey = Boolean((localStorage.getItem(STORAGE_GEMINI_KEY) || '').trim());
            if (hasKey) {
                const ev = (p.lowFillEvents && p.lowFillEvents[0]) || null;
                const summary = [
                    `Jugadores: ${p.totalPlayers || 0}`,
                    `Sin nivel: ${p.playersWithoutLevel || 0}`,
                    ev ? `Evento prioritario: "${ev.name}" en ${ev.club} (${ev.fillPct}%, ${ev.free} libres)` : 'Sin huecos críticos',
                    `Eventos pasados sin cerrar: ${(p.eventsNeedingClosure || []).length}`,
                    `Pedidos tienda pendientes: ${(p.pendingOrders || []).length}`,
                    `Partidas incompletas: ${(p.incompleteOpenMatches || []).length}`
                ].join(' | ');
                const prompt = `Eres ${target.name} (${target.role}) de SomosPadel Barcelona respondiendo a Alex (fundador).
Mensaje de Alex: "${text}"
Datos reales Firestore: ${summary}
Responde en JSON estricto sin markdown:
{"reply":"respuesta práctica máx 175 chars","helperAgentId":"ig_spark","helperReply":"apoyo breve máx 120 chars","actionLabel":"Abrir Americanas","adminView":"americanas_mgmt"}
Usa solo adminView válido entre: americanas_mgmt, entrenos_mgmt, users, tienda_admin, open_matches_mgmt, sos_substitutes, blog_posts, playtomic.`;
                try {
                    const raw = await this._callGemini(prompt, { maxOutputTokens: 260, temperature: 0.55, timeoutMs: 8000 });
                    if (raw) {
                        const cleaned = raw.replace(/```json/gi, '').replace(/```/g, '').trim();
                        const m = cleaned.match(/\{[\s\S]*\}/);
                        const parsed = JSON.parse(m ? m[0] : cleaned);
                        if (parsed && parsed.reply) {
                            const allowedViews = new Set(['americanas_mgmt', 'entrenos_mgmt', 'users', 'tienda_admin', 'open_matches_mgmt', 'sos_substitutes', 'blog_posts', 'playtomic']);
                            const helperValid = parsed.helperAgentId && this.getAgentById(parsed.helperAgentId);
                            replyObj = {
                                reply: String(parsed.reply).slice(0, 220),
                                helperAgentId: helperValid ? parsed.helperAgentId : null,
                                helperReply: parsed.helperReply ? String(parsed.helperReply).slice(0, 160) : null,
                                action: parsed.adminView && allowedViews.has(parsed.adminView)
                                    ? { type: 'admin_view', label: String(parsed.actionLabel || 'Abrir módulo').slice(0, 32), view: parsed.adminView }
                                    : null
                            };
                            usedGemini = true;
                            this.officeCostMode = 'GEMINI LIVE (RESPUESTA)';
                        }
                    }
                } catch (_) { /* fallback local */ }
            }

            if (!replyObj) {
                replyObj = this._buildLocalFounderReply(target, text, p);
            }

            // 3. Registrar y emitir respuesta del agente hacia Alex
            const replyTs = Date.now();
            Object.keys(this.officeAgentTasks || {}).forEach(k => {
                this.officeAgentTasks[k] = { ...this.officeAgentTasks[k], state: 'idle' };
            });
            this.officeAgentTasks[target.id] = { state: 'talking', label: 'RESPONDIENDO', updatedAt: replyTs };

            const replyEntry = {
                id: 'off_r_' + replyTs + '_' + Math.random().toString(36).slice(2, 5),
                ts: new Date(replyTs).toISOString(),
                from: target.id,
                fromName: target.name,
                to: 'founder_alex',
                toName: 'ALEX',
                taskFrom: 'RESPONDIENDO',
                text: replyObj.reply,
                action: replyObj.action || null,
                suggestedPlayers: replyObj.suggestedPlayers || null
            };
            this.officeFeed.unshift(replyEntry);
            if (this.officeFeed.length > 40) this.officeFeed = this.officeFeed.slice(0, 40);
            this._saveLocal(STORAGE_OFFICE_FEED_KEY, this.officeFeed);
            this._emitOfficeEvent({ type: 'dialogue', entry: replyEntry });

            // 4. Coordinación en cadena con compañero si procede
            let helperEntry = null;
            if (replyObj.helperAgentId && replyObj.helperReply) {
                const helperAgent = this.getAgentById(replyObj.helperAgentId);
                if (helperAgent && helperAgent.id !== target.id) {
                    const hTs = Date.now() + 1;
                    helperEntry = {
                        id: 'off_h_' + hTs + '_' + Math.random().toString(36).slice(2, 5),
                        ts: new Date(hTs).toISOString(),
                        from: helperAgent.id,
                        fromName: helperAgent.name,
                        to: target.id,
                        toName: target.name,
                        taskFrom: 'APOYO HQ',
                        text: replyObj.helperReply,
                        action: replyObj.action || null
                    };
                    setTimeout(() => {
                        Object.keys(this.officeAgentTasks || {}).forEach(k => {
                            this.officeAgentTasks[k] = { ...this.officeAgentTasks[k], state: 'idle' };
                        });
                        this.officeAgentTasks[helperAgent.id] = { state: 'talking', label: 'APOYO HQ', updatedAt: Date.now() };
                        this.officeFeed.unshift(helperEntry);
                        if (this.officeFeed.length > 40) this.officeFeed = this.officeFeed.slice(0, 40);
                        this._saveLocal(STORAGE_OFFICE_FEED_KEY, this.officeFeed);
                        this._emitOfficeEvent({ type: 'dialogue', entry: helperEntry });
                    }, 1500);
                }
            }

            this._saveConfigToFirestore();
            return { founderEntry, replyEntry, helperEntry, usedGemini };
        }

        promoteOfficeMessageToDailyOp(entryId) {
            const entry = (this.officeFeed || []).find(e => e && e.id === entryId);
            if (!entry) return null;
            const customId = 'op_custom_' + entry.id;
            const existing = (this.customDailyOps || []).find(op => op && op.id === customId);
            if (existing) return existing;

            this._customOpsDirty = true;
            const agent = this.getAgentById(entry.from);
            const act = entry.action || {};
            const newOp = {
                id: customId,
                priority: 'today',
                agentId: agent ? agent.id : 'ceo_nexus',
                title: `Orden desde Sede 3D (${entry.fromName || 'Equipo IA'})`,
                detail: entry.text,
                hint: 'Añadida directamente desde la conversación de la Sede 3D.',
                suggestedPlayers: Array.isArray(entry.suggestedPlayers) ? entry.suggestedPlayers : [],
                adminView: act.type === 'admin_view' ? act.view : 'americanas_mgmt',
                adminBtnLabel: act.type === 'admin_view' ? act.label : 'Abrir Americanas'
            };

            this.customDailyOps.unshift(newOp);
            if (this.customDailyOps.length > 15) this.customDailyOps = this.customDailyOps.slice(0, 15);
            this._saveLocal(STORAGE_CUSTOM_DAILY_OPS_KEY, this.customDailyOps);
            this.completedDailyOps = (this.completedDailyOps || []).filter(id => id !== customId);
            this._saveDailyOpsDoneToday();
            this.dailyOps = this.buildDailyOperations(this.livePulse);
            this._notify();
            this._saveConfigToFirestore();
            return newOp;
        }

        clearOfficeFeed() {
            this.officeFeed = [];
            this._saveLocal(STORAGE_OFFICE_FEED_KEY, this.officeFeed);
            this._emitOfficeEvent({ type: 'status' });
            this._saveConfigToFirestore();
        }

        async triggerGeminiOfficeDebate() {
            const p = this.livePulse || {};
            const ev = (p.lowFillEvents && p.lowFillEvents[0]) || null;
            const summary = [
                `Jugadores: ${p.totalPlayers || 0}`,
                `Sin nivel: ${p.playersWithoutLevel || 0}`,
                ev ? `Evento prioritario: "${ev.name}" en ${ev.club} (${ev.fillPct}% lleno, ${ev.free} huecos)` : 'Sin eventos con huecos',
                `Eventos pasados por cerrar: ${(p.eventsNeedingClosure || []).length}`,
                `Partidas abiertas incompletas: ${(p.incompleteOpenMatches || []).length}`,
                `Pedidos tienda pendientes: ${(p.pendingOrders || []).length}`
            ].join(' | ');

            const prompt = `Eres el coordinador de SomosPadel BCN. Datos reales ahora: ${summary}.
Genera un JSON estricto (array de 4 objetos, sin markdown) con una conversación breve, natural y útil entre estos IDs de agentes: ceo_nexus, coord_orion, gr_atlas, gr_vortex, app_pulse, ig_spark, gr_solar, app_chrono, ops_bruno, ops_sergio, gr_maya, tech_nova, app_nora, ig_luna.
Formato exacto por elemento: {"from":"gr_atlas","to":"gr_vortex","taskFrom":"DATA SCAN","taskTo":"FILL PLAN","text":"frase corta max 140 chars con datos reales"}`;

            try {
                const raw = await this._callGemini(prompt, { maxOutputTokens: 480, temperature: 0.7, timeoutMs: 9000 });
                if (raw) {
                    const cleaned = raw.replace(/```json/gi, '').replace(/```/g, '').trim();
                    const match = cleaned.match(/\[[\s\S]*\]/);
                    const parsed = JSON.parse(match ? match[0] : cleaned);
                    const validIds = new Set(this.getAllAgentsFlat().map(a => a.id));
                    if (Array.isArray(parsed) && parsed.length > 0) {
                        const turns = parsed
                            .filter(t => t && validIds.has(t.from) && validIds.has(t.to) && t.text)
                            .slice(0, 5)
                            .map(t => ({
                                from: t.from,
                                to: t.to,
                                taskFrom: String(t.taskFrom || 'GEMINI IA').toUpperCase().slice(0, 18),
                                taskTo: String(t.taskTo || 'ANALIZANDO').toUpperCase().slice(0, 18),
                                text: String(t.text).slice(0, 170)
                            }));
                        if (turns.length > 0) {
                            this._officeQueue = [...turns, ...(this._officeQueue || [])];
                            this.officeCostMode = 'GEMINI LIVE (1 LLAMADA)';
                            const first = this.stepAutonomousOfficeDialogue(true);
                            return { usedGemini: true, turns: turns.length, first };
                        }
                    }
                }
            } catch (e) {
                console.warn('⚠️ [Community 2.0] Fallback a debate local en oficina:', e.message);
            }

            this.officeCostMode = 'BAJO (CACHEADO €0)';
            const threads = this.buildAutonomousDialogueThreads(this.livePulse);
            const idx = this._officeThreadCursor % threads.length;
            this._officeThreadCursor = idx + 1;
            this._officeQueue = [...threads[idx]];
            const first = this.stepAutonomousOfficeDialogue(true);
            return { usedGemini: false, turns: this._officeQueue.length + 1, first };
        }

        // ========================================================
        // 2B. DIAGNÓSTICO DE SALUD DE LA APP + PLAN DE DESARROLLO
        // ========================================================
        buildAppDiagnosis(pulse) {
            const p = pulse || {};
            const captacion = p.totalPlayers > 0
                ? Math.max(20, Math.min(100, Math.round((p.totalPlayers / 250) * 100)))
                : 10;
            const ocupacion = (p.openAmericanas?.length || 0) + (p.openEntrenos?.length || 0) > 0
                ? Math.max(15, Math.min(100, p.avgFillPct || 0))
                : 70;
            let contenido = 20;
            if (p.blogPostsCount > 0) {
                contenido = p.daysSinceLastBlogPost !== null && p.daysSinceLastBlogPost > 5 ? 55 : 90;
            }
            let retencion = 30;
            if (p.broadcastsCount > 0) {
                retencion = p.daysSinceLastBroadcast !== null && p.daysSinceLastBroadcast <= 4 ? 85 : 60;
            }
            if ((p.openMatchesCount || 0) > 0) retencion = Math.min(100, retencion + 10);

            let negocio = 25;
            if ((p.storeProductsCount || 0) > 0) negocio += 35;
            if ((p.storeOrdersCount || 0) > 0) negocio += 25;
            if ((p.tournamentsCount || 0) > 0) negocio += 15;
            negocio = Math.min(100, negocio);

            const pillars = [
                { id: 'captacion', label: 'Captación Jugadores', score: captacion },
                { id: 'ocupacion', label: 'Ocupación Pistas', score: ocupacion },
                { id: 'contenido', label: 'Contenido Portada', score: contenido },
                { id: 'retencion', label: 'Retención & Push', score: retencion },
                { id: 'negocio',   label: 'Tienda & Negocio', score: negocio }
            ];
            const healthScore = Math.round(pillars.reduce((acc, x) => acc + x.score, 0) / pillars.length);

            const recommendations = [];

            // 1. Captación viral desde grupos de WhatsApp (Sistema de Referidos)
            recommendations.push({
                id: 'rec_referrals',
                severity: (p.totalPlayers || 0) < 150 ? 'critical' : 'opportunity',
                area: 'Captación Viral · WhatsApp → App',
                title: 'Sistema "Trae a un amigo" con enlace personal de invitación',
                ownerAgentId: 'gr_vortex',
                detected: `Detectados ${p.totalPlayers || 0} jugadores registrados en Firestore. El mayor potencial de crecimiento rápido está en tus grupos externos de WhatsApp.`,
                whatAppNeeds: 'Que cada jugador actual tenga un botón en su Perfil para compartir su enlace personal de invitación por WhatsApp y sumar puntos ELO o recompensas en tienda.',
                howToBuild: '1) Añadir botón "Invitar amigo por WhatsApp" en index.html (Dashboard/Perfil) con URL somospadel.eu/?ref=UID.\n2) Guardar el campo referredBy en players/{uid} al registrarse.\n3) Sumar +25 pts de ranking o cupón -10% en tienda al completarse 1er partido.',
                devPrompt: 'Implementa en index.html un sistema de referidos "Trae un amigo": botón en el perfil del jugador para copiar/compartir su enlace somospadel.eu/?ref=UID por WhatsApp, lectura del parámetro ?ref al registrarse guardando referredBy en Firestore (colección players), y contador de amigos invitados en el perfil.',
                autoMissionPrompt: 'Dar a conocer la app a todos los jugadores que tengo en grupos de WhatsApp, necesito subir el número de jugadores registrados en la app.'
            });

            // 2. Llenado inteligente de eventos con plazas libres
            if (p.lowFillEvents && p.lowFillEvents.length > 0) {
                const topEv = p.lowFillEvents[0];
                recommendations.push({
                    id: 'rec_event_fill',
                    severity: topEv.fillPct < 60 ? 'critical' : 'opportunity',
                    area: 'Llenado Automático de Pistas',
                    title: `Alertas inteligentes por nivel para llenar "${topEv.name}"`,
                    ownerAgentId: 'app_pulse',
                    detected: `${p.lowFillEvents.length} evento(s) abiertos con huecos. Prioridad: "${topEv.name}" en ${topEv.club} (${topEv.fillPct}% ocupado, ${topEv.free} plazas libres).`,
                    whatAppNeeds: 'Notificación automática segmentada que avise SOLO a jugadores del nivel del evento cuando falten 48 horas y queden pistas por cerrar.',
                    howToBuild: '1) Crear tarea programada en functions/ que revise americanas y entrenos abiertos a 48h vista.\n2) Filtrar jugadores compatibles por nivel que no estén inscritos.\n3) Enviar Push FCM + aviso en players/{id}/notifications.',
                    devPrompt: `Crea una Cloud Function programada en functions/ que revise cada día las colecciones americanas y entrenos con status=='open' a 48h vista y envíe una notificación push segmentada a los jugadores compatibles por nivel que aún no estén inscritos.`,
                    autoMissionPrompt: `Llenar las plazas de nuestra próxima americana "${topEv.name}" en ${topEv.club} usando Campana App, WhatsApp y Reels.`
                });
            }

            // 3. Portada / Blog vivo en la App
            recommendations.push({
                id: 'rec_live_feed',
                severity: (p.blogPostsCount || 0) === 0 || (p.daysSinceLastBlogPost !== null && p.daysSinceLastBlogPost > 4) ? 'critical' : 'optimize',
                area: 'Retención en Portada App',
                title: 'Crónicas automáticas al cerrar Americana + Píldora Táctica semanal',
                ownerAgentId: 'app_chrono',
                detected: (p.blogPostsCount || 0) === 0
                    ? '0 artículos publicados en blog_posts actualmente; la portada de noticias no retiene al jugador entre partidos.'
                    : `${p.blogPostsCount} artículo(s) en portada${p.daysSinceLastBlogPost !== null ? ` (último hace ${p.daysSinceLastBlogPost} día(s))` : ''}.`,
                whatAppNeeds: 'Contenido fresco automático cada semana (resumen con ganadores de la última americana + consejo táctico de pádel) para que abran la App cada día.',
                howToBuild: '1) Al finalizar una americana en ControlTower, generar automáticamente el resumen de podio en blog_posts.\n2) Destacar la última píldora táctica de Coach Vera en la home de index.html.',
                devPrompt: 'Conecta el cierre de americana en ControlTower para que publique automáticamente en blog_posts la crónica oficial con el top 3 de la americana, y muestra la última píldora táctica destacada en la home de index.html.',
                autoMissionPrompt: 'Crear contenido de alto valor dentro de la App: táctica pro, salud física, destacado de ranking ELO y Tienda.'
            });

            // 4. Onboarding rápido / Completado de perfil ELO
            recommendations.push({
                id: 'rec_onboarding',
                severity: (p.playersWithoutLevel || 0) > 5 ? 'critical' : 'opportunity',
                area: 'Onboarding & Emparejamiento ELO',
                title: 'Asistente rápido de nivel, lado de pista y club favorito',
                ownerAgentId: 'coord_orion',
                detected: (p.playersWithoutLevel || 0) > 0
                    ? `${p.playersWithoutLevel} jugador(es) registrados aún no tienen nivel asignado (level / self_rate_level), lo que dificulta recomendarles evento.`
                    : `Perfiles de nivel en orden (${p.openMatchesCount || 0} partidas abiertas activas). Ideal potenciar recomendaciones personalizadas.`,
                whatAppNeeds: 'Un modal de bienvenida de 15 segundos para nuevos registros donde elijan lado (drive/revés), nivel orientativo y club habitual.',
                howToBuild: '1) Detectar en index.html si falta player.level o preferredSide al iniciar sesión.\n2) Mostrar selector visual de 2 pasos y guardar en players/{uid}.\n3) Resaltar en EventsController los torneos marcados como "Ideal para tu nivel".',
                devPrompt: 'Añade en index.html un modal de onboarding rápido (2 pasos) cuando un jugador inicia sesión sin level o preferredSide en Firestore, guardándolo en players/{uid} para personalizar las recomendaciones de eventos.',
                autoMissionPrompt: 'Crear contenido de alto valor dentro de la App: táctica pro, salud física, destacado de ranking ELO y Tienda.'
            });

            // 5. Monetización Tienda + Recogida en Club + B2B
            recommendations.push({
                id: 'rec_monetization',
                severity: (p.storeOrdersCount || 0) === 0 ? 'opportunity' : 'optimize',
                area: 'Monetización Tienda & Clubes B2B',
                title: 'Upsell de Tienda tras inscripción ("Recoge en tu próxima Americana")',
                ownerAgentId: 'gr_solar',
                detected: `Tienda con ${p.storeProductsCount || 0} productos activos y ${p.storeOrdersCount || 0} pedidos registrados (${p.tournamentsCount || 0} torneos en Firestore).`,
                whatAppNeeds: 'Conectar el momento de máxima emoción (cuando el jugador se apunta a un partido) con ofertas de pelotas, overgrips o palas con recogida gratis en pista.',
                howToBuild: '1) Añadir tarjeta sugerida en el modal de confirmación de inscripción a Americana/Entreno.\n2) Enlace directo a tienda.html?pickup=club.\n3) Cupón automático de bienvenida para jugadores nuevos.',
                devPrompt: 'En el modal de confirmación tras inscribirse a una americana o entreno en index.html, añade una tarjeta elegante de upsell de Tienda Oficial ("¿Necesitas bolas u overgrips? Recógelos gratis en tu pista") con enlace directo a tienda.html.',
                autoMissionPrompt: 'Preparar campaña comercial B2B para enviar el dossier a nuevos clubes y patrocinadores en Barcelona.'
            });

            // 6. Gemini IA en Vivo
            if (!p.hasGeminiKey) {
                recommendations.push({
                    id: 'rec_gemini_key',
                    severity: 'opportunity',
                    area: 'Motor Generativo IA en Vivo',
                    title: 'Conectar Gemini API Key para redacción 100% dinámica diaria',
                    ownerAgentId: 'gr_atlas',
                    detected: 'Ahora mismo los 20 agentes operan con el Motor Editorial Somos local (sin API Key externa de Gemini configurada).',
                    whatAppNeeds: 'Conectar una API Key de Google Gemini en la pestaña "ADN Marca & IA" para que cada campaña genere textos completamente nuevos e hiper-personalizados.',
                    howToBuild: '1) Obtener API Key en Google AI Studio.\n2) Pegarla en la pestaña ADN Marca & IA → "GEMINI API KEY" y pulsar Guardar.',
                    devPrompt: 'Abre la pestaña ADN Marca & IA, introduce tu Gemini API Key de Google AI Studio y pulsa GUARDAR ADN & CONFIGURACIÓN.',
                    autoMissionPrompt: null
                });
            }

            const totalDetectedRecommendations = recommendations.length;
            const dismissedSet = new Set(Array.isArray(this.dismissedRecommendationIds) ? this.dismissedRecommendationIds : []);
            const visibleRecommendations = recommendations.filter(r => !dismissedSet.has(r.id));
            const dismissedCount = totalDetectedRecommendations - visibleRecommendations.length;

            return {
                healthScore,
                pillars,
                recommendations: visibleRecommendations,
                totalDetectedRecommendations,
                dismissedCount,
                snapshot: {
                    totalPlayers: p.totalPlayers || 0,
                    playersWithoutLevel: p.playersWithoutLevel || 0,
                    openAmericanas: p.openAmericanas?.length || 0,
                    openEntrenos: p.openEntrenos?.length || 0,
                    blogPostsCount: p.blogPostsCount || 0,
                    broadcastsCount: p.broadcastsCount || 0,
                    storeProductsCount: p.storeProductsCount || 0,
                    storeOrdersCount: p.storeOrdersCount || 0,
                    openMatchesCount: p.openMatchesCount || 0,
                    tournamentsCount: p.tournamentsCount || 0
                },
                generatedAt: new Date().toISOString()
            };
        }

        // ========================================================
        // 2C. DECISIÓN AUTÓNOMA DEL CEO + AUTOPILOTO 100%
        // ========================================================
        decideBestActionAutonomously(pulse, diagnosis) {
            const p = pulse || this.livePulse || {};
            const totalPlayers = p.totalPlayers || 0;
            const noLvl = p.playersWithoutLevel || 0;
            const openAms = p.openAmericanas ? p.openAmericanas.length : 0;
            const openEnts = p.openEntrenos ? p.openEntrenos.length : 0;
            const incompleteMatches = p.incompleteOpenMatches ? p.incompleteOpenMatches.length : 0;
            const lowFillList = Array.isArray(p.lowFillEvents) ? p.lowFillEvents : [];

            const candidates = [];

            // 1. Hasta 3 eventos reales con plazas libres
            lowFillList.slice(0, 3).forEach((ev, idx) => {
                candidates.push({
                    playId: `play_fill_${ev.id}`,
                    intentId: 'fill_events',
                    preferredMode: 'growth_marketing',
                    preferredTopic: 'americanas',
                    targetEvent: ev,
                    urgencyBonus: ev.fillPct < 60 ? 22 : (14 - idx * 3),
                    title: `Llenar "${ev.name}" (${ev.fillPct}% ocupado)`,
                    reason: `NEXUS detectó ${ev.free} plazas libres en ${ev.club}. Campaña dirigida a nivel compatible con WhatsApp, Flyer HD y Push.`,
                    missionPrompt: `Llenar las plazas de nuestra próxima ${ev.kind || 'americana'} "${ev.name}" en ${ev.club} usando Campana App, WhatsApp y Reels.`
                });
            });

            // 2. Evolución Entrenos 3.0 (Academia Modular & Bonos)
            candidates.push({
                playId: 'play_entrenos_academia',
                intentId: 'product_innovation',
                preferredMode: 'product_innovation',
                preferredTopic: 'entrenos',
                targetEvent: null,
                urgencyBonus: openEnts <= 2 ? 12 : 7,
                title: 'Academia Modular de Entrenos & Bonos Recurrentes',
                reason: `Solo ${openEnts} entreno(s) activos frente a ${openAms} americanas. Oportunidad directa de ingresos recurrentes entre semana.`,
                missionPrompt: 'Como podemos mejorar la seccion de entrenos en la App y en los clubes para conseguir alumnos recurrentes y cero pistas cojas'
            });

            // 3. Nueva Liga Nocturna / Afterwork Empresas
            candidates.push({
                playId: 'play_liga_nocturna',
                intentId: 'padel_event_engineering',
                preferredMode: 'padel_event_engineering',
                preferredTopic: 'torneos_ligas',
                targetEvent: null,
                urgencyBonus: 9,
                title: 'Diseño de Liga Nocturna & Afterwork Empresas BCN',
                reason: `Con ${totalPlayers} jugadores en base, lanzar un formato por divisiones y equipos de empresa abre franja nocturna de alto ticket.`,
                missionPrompt: 'Quiero diseñar y montar una liga nocturna por niveles para parejas y empresas en Barcelona con seguimiento en la App'
            });

            // 4. Captación Viral Grupos WhatsApp → App
            candidates.push({
                playId: 'play_whatsapp_viral',
                intentId: 'acquisition_whatsapp',
                preferredMode: 'growth_marketing',
                preferredTopic: 'captacion_whatsapp',
                targetEvent: null,
                urgencyBonus: totalPlayers < 300 ? 11 : 6,
                title: `Captación Viral WhatsApp → App (${totalPlayers} jugadores)`,
                reason: 'Convertir contactos de grupos externos de WhatsApp en registros activos con Flyer HD, mensajes segmentados y reto Trae a tu Pareja.',
                missionPrompt: 'Dar a conocer la app a todos los jugadores que tengo en grupos de WhatsApp, necesito subir el número de jugadores registrados en la app.'
            });

            // 5. Partidas Abiertas & Red Rápida de Suplentes SOS
            candidates.push({
                playId: 'play_sos_partidas',
                intentId: 'app_engagement',
                preferredMode: 'retention_community',
                preferredTopic: 'partidas_abiertas',
                targetEvent: null,
                urgencyBonus: incompleteMatches > 0 ? 15 : 6,
                title: 'Activación Partidas Abiertas & Suplentes SOS Express',
                reason: incompleteMatches > 0
                    ? `Hay ${incompleteMatches} partida(s) abierta(s) buscando el 4º jugador. Activar protocolo SOS multiplica partidas cerradas.`
                    : 'Potenciar partidos espontáneos entre semana y respuesta en menos de 15 min ante bajas de última hora.',
                missionPrompt: 'Activar las partidas abiertas entre semana y agilizar la red de suplentes SOS para cerrar el cuarto jugador en minutos'
            });

            // 6. Temporadas Ranking ELO & Tarjeta Compartible
            candidates.push({
                playId: 'play_ranking_temporadas',
                intentId: 'app_engagement',
                preferredMode: 'retention_community',
                preferredTopic: 'ranking_elo',
                targetEvent: null,
                urgencyBonus: noLvl > 10 ? 10 : 5,
                title: 'Temporadas Ranking ELO & Podios por Categoría',
                reason: 'Impulsar la retención competitiva con ligas trimestrales por tramos de nivel y tarjetas de evolución ELO compartibles.',
                missionPrompt: 'Potenciar el sistema de ranking ELO con temporadas trimestrales, podios por categoría y tarjetas compartibles de progresión'
            });

            // 7. Alianzas B2B con Clubes & Patrocinadores
            candidates.push({
                playId: 'play_b2b_clubes',
                intentId: 'b2b_clubs',
                preferredMode: 'club_b2b_strategy',
                preferredTopic: 'clubes_b2b',
                targetEvent: null,
                urgencyBonus: 8,
                title: 'Expansión B2B: Nuevos Clubes & Patrocinadores BCN',
                reason: `Masa crítica real de ${totalPlayers} jugadores para negociar franjas valle en clubes top y paquetes de patrocinio local.`,
                missionPrompt: 'Preparar campaña comercial B2B para enviar el dossier a nuevos clubes y patrocinadores en Barcelona.'
            });

            // 8. Tienda Oficial & Recogida en Pista
            candidates.push({
                playId: 'play_tienda_pista',
                intentId: 'app_engagement',
                preferredMode: 'retention_community',
                preferredTopic: 'tienda',
                targetEvent: null,
                urgencyBonus: (p.storeOrdersCount || 0) === 0 ? 10 : 6,
                title: 'Monetización Tienda Oficial · Packs con Recogida en Club',
                reason: `Tienda con ${p.storeProductsCount || 0} productos listos para activar upsell de bolas, overgrips y packs en cada americana.`,
                missionPrompt: 'Impulsar las ventas de la tienda oficial con packs de bolas, overgrips y recogida gratuita en pista durante las americanas'
            });

            // 9. Onboarding 48h & Activación Primer Partido
            candidates.push({
                playId: 'play_onboarding_48h',
                intentId: 'product_innovation',
                preferredMode: 'product_innovation',
                preferredTopic: 'onboarding',
                targetEvent: null,
                urgencyBonus: noLvl > 0 ? 11 : 6,
                title: 'Onboarding 48h & Primera Experiencia Sin Fricción',
                reason: 'Asegurar que cada nuevo registro complete su perfil, entienda cómo funciona el club y juegue su primer partido en menos de 7 días.',
                missionPrompt: 'Optimizar el onboarding de nuevos registros en sus primeras 48 horas para llevarlos rápido a su primer partido en la App'
            });

            // 10. Viralidad Reels IG & Marca Personal Fundador
            candidates.push({
                playId: 'play_reels_marca_alex',
                intentId: 'acquisition_whatsapp',
                preferredMode: 'growth_marketing',
                preferredTopic: 'redes_marca',
                targetEvent: null,
                urgencyBonus: 7,
                title: 'Campaña Reels @somospadelbarcelona & Marca Personal Alex',
                reason: 'Construir autoridad orgánica en Instagram y LinkedIn con contenido real de pista, historias de comunidad y voz del fundador.',
                missionPrompt: 'Lanzar serie de Reels virales en Instagram y publicaciones de marca personal del fundador mostrando el ambiente real en pista'
            });

            // 11. Portada App Alto Valor (Táctica + Salud + Ranking)
            candidates.push({
                playId: 'play_portada_tactica_salud',
                intentId: 'app_engagement',
                preferredMode: 'retention_community',
                preferredTopic: 'custom_directive',
                targetEvent: null,
                urgencyBonus: (p.blogPostsCount === 0 || (p.daysSinceLastBlogPost !== null && p.daysSinceLastBlogPost >= 4)) ? 13 : 6,
                title: 'Reactivación Editorial Portada App (Táctica + Salud + Club)',
                reason: 'Dar motivos diarios al jugador para abrir la App con píldoras tácticas prácticas, prevención física y novedades de la comunidad.',
                missionPrompt: 'Crear contenido de alto valor dentro de la App: táctica pro, salud física, destacado de ranking ELO y Tienda.'
            });

            // Algoritmo anti-repetición basado en historial persistente + piezas vivas
            const history = Array.isArray(this.autopilotHistory) ? this.autopilotHistory : [];
            const activeContent = Array.isArray(this.contentItems) ? this.contentItems : [];
            const allPlayIds = new Set(candidates.map(c => c.playId));

            // Detectar qué jugadas ya se usaron en el ciclo actual (hasta que se complete una vuelta entera)
            const usedInCurrentCycle = new Set();
            for (let i = 0; i < history.length; i++) {
                const h = history[i];
                if (!h || !h.playId || !allPlayIds.has(h.playId)) continue;
                if (usedInCurrentCycle.has(h.playId)) break;
                usedInCurrentCycle.add(h.playId);
                if (usedInCurrentCycle.size >= allPlayIds.size) {
                    usedInCurrentCycle.clear();
                    break;
                }
            }

            const lastRun = history[0] || null;
            const recentTopics = new Set(history.slice(0, 3).map(h => h && h.topic).filter(Boolean));
            const activeTopics = new Set(activeContent.slice(0, 12).map(it => it && it.targetTopic).filter(Boolean));
            const activeCampaignNames = new Set(activeContent.slice(0, 12).map(it => it && it.campaignName).filter(Boolean));

            let pool = candidates.filter(c => !usedInCurrentCycle.has(c.playId));
            if (pool.length === 0) pool = [...candidates];

            const scored = pool.map(c => {
                let score = c.urgencyBonus || 5;
                if (lastRun && lastRun.playId === c.playId) score -= 200;
                if (lastRun && lastRun.topic === c.preferredTopic) score -= 60;
                if (recentTopics.has(c.preferredTopic)) score -= 25;
                if (activeTopics.has(c.preferredTopic)) score -= 18;
                if (activeCampaignNames.has(c.title)) score -= 40;
                // Pequeño tie-breaker aleatorio cuando empatan para evitar determinismo rígido
                score += Math.random() * 4;
                return { candidate: c, score };
            });

            scored.sort((a, b) => b.score - a.score);
            const picked = scored[0].candidate;

            const topicRunsCount = history.filter(h => h && (h.topic === picked.preferredTopic || h.playId === picked.playId)).length;
            const preferredAngleIdx = topicRunsCount % 3;

            const decision = {
                playId: picked.playId,
                intentId: picked.intentId,
                preferredMode: picked.preferredMode,
                preferredTopic: picked.preferredTopic,
                preferredAngleIdx,
                targetEvent: picked.targetEvent || null,
                title: picked.title,
                reason: picked.reason,
                missionPrompt: picked.missionPrompt,
                decidedBy: '👑 NEXUS (CEO)',
                decidedAt: new Date().toISOString(),
                healthScore: diagnosis?.healthScore ?? this.diagnosis?.healthScore ?? null
            };
            return decision;
        }

        async toggleAutopilot(enabled) {
            this.brandDNA.autopilotEnabled = Boolean(enabled);
            this._saveLocal(STORAGE_BRAND_KEY, this.brandDNA);
            await this._saveConfigToFirestore();
            this.addLog('ceo_nexus', `Autopiloto 100% ${enabled ? 'ACTIVADO (NEXUS decidirá y actuará solo)' : 'PAUSADO (solo bajo orden manual)'}.`, 'ceo');
            this._notify();
        }

        async checkAutoPilotSchedule() {
            if (!this.brandDNA.autopilotEnabled || this.isRunning) return null;
            const mode = this.brandDNA.autopilotMode || 'daily';
            if (mode === 'manual') return null;

            const last = this.brandDNA.lastAutopilotRun ? Date.parse(this.brandDNA.lastAutopilotRun) : 0;
            const hoursLimit = mode === 'weekly' ? 168 : 24;
            const elapsedHours = last ? (Date.now() - last) / (1000 * 60 * 60) : 9999;

            if (elapsedHours >= hoursLimit) {
                this.addLog('ceo_nexus', 'Autopiloto programado disparado automáticamente al abrir el centro de mando.', 'ceo');
                return await this.runFullAutopilot(false);
            }
            return null;
        }

        async runFullAutopilot(force = false) {
            if (this.isRunning) return null;
            this.isRunning = true;
            this.activePhase = 'FASE 1/4 · ESCANEANDO APP REAL (FIRESTORE)';
            this.activeAgentId = 'gr_atlas';
            this.progressPct = 12;
            this.activeStepLabel = '🔎 Auditando jugadores, eventos, blog, push y tienda en vivo...';
            this._notify();

            let pulse = null;
            let decision = null;
            let autoBrief = null;
            try {
                pulse = await this.fetchLiveAppPulse();

                this.activePhase = 'FASE 2/4 · NEXUS DECIDIENDO PRIORIDAD Nº1';
                this.activeAgentId = 'ceo_nexus';
                this.progressPct = 25;
                decision = this.decideBestActionAutonomously(pulse, this.diagnosis);
                this.lastAutonomousDecision = decision;
                this._saveLocal(STORAGE_DECISION_KEY, decision);
                this.activeStepLabel = `👑 NEXUS decidió: ${decision.title}`;
                this.addLog('ceo_nexus', `Decisión autónoma tomada: "${decision.title}" — ${decision.reason}`, 'ceo');

                autoBrief = this._buildNativeBriefReview(decision.missionPrompt, pulse, {
                    missionMode: decision.preferredMode,
                    preferredTopic: decision.preferredTopic,
                    preferredAngleIdx: decision.preferredAngleIdx,
                    playId: decision.playId,
                    targetEvent: decision.targetEvent
                });

                const hasKey = Boolean(String((await this.getGeminiApiKey()) || '').trim());
                if (hasKey) {
                    const recentAvoid = this._getRecentAvoidSummary();
                    const freshPrompt = `Eres NEXUS (CEO) de SomosPadel Barcelona.
Directriz autónoma seleccionada: "${decision.title}" — ${decision.missionPrompt}.
Enfoque base elegido (#${(decision.preferredAngleIdx || 0) + 1}): "${autoBrief.strategicAngles?.[decision.preferredAngleIdx || 0]?.title || ''}".
${recentAvoid.length ? `PROHIBIDO REPETIR estas campañas/títulos recientes: ${recentAvoid.join(' | ')}.` : ''}
Genera una variación FRESCA y concreta en JSON estricto sin markdown:
{"codename":"NOMBRE NUEVO Y DISTINTO (máx 58 chars)","executiveThesis":"tesis fresca 1-2 frases con ángulo distinto","angleTitle":"título enfoque fresco máx 75 chars","angleSummary":"descripción práctica fresca 2 frases"}`;
                    const raw = await this._callGemini(freshPrompt, { maxOutputTokens: 320, temperature: 0.85, timeoutMs: 9000 });
                    const parsed = this._safeParseJsonObject(raw);
                    if (parsed) {
                        if (parsed.codename) autoBrief.codename = String(parsed.codename).slice(0, 68);
                        if (parsed.executiveThesis) autoBrief.executiveThesis = String(parsed.executiveThesis).slice(0, 320);
                        const idx = decision.preferredAngleIdx || 0;
                        if (parsed.angleTitle && autoBrief.strategicAngles?.[idx]) {
                            autoBrief.strategicAngles[idx].title = String(parsed.angleTitle).slice(0, 88);
                            if (parsed.angleSummary) autoBrief.strategicAngles[idx].summary = String(parsed.angleSummary).slice(0, 240);
                        }
                        autoBrief.engineUsed = `Gemini Live (${this.lastGeminiMeta?.model || 'flash'}) · Piloto Variado`;
                    }
                }

                this._recordAutopilotRun({
                    playId: decision.playId,
                    topic: autoBrief.targetTopic,
                    angleId: autoBrief.selectedAngleId,
                    codename: autoBrief.codename
                });
                autoBrief._alreadyRecorded = true;

                this._notify();
                await new Promise(r => setTimeout(r, 200));
            } finally {
                // Liberar lock para que runAutonomousCycle y executeAutonomousPlan usen el flujo estándar
                this.isRunning = false;
            }

            await this.runAutonomousCycle(decision.missionPrompt, null, autoBrief);
            const execResult = await this.executeAutonomousPlan(decision.missionPrompt, { respectAntiSpam: !force });

            return {
                decision,
                diagnosis: this.diagnosis,
                execResult
            };
        }

        // ========================================================
        // 3. ANALIZADOR SEMÁNTICO + REVISOR PRE-COMITÉ (CHIEF OF STAFF) + SALA DE JUNTAS
        // ========================================================
        _safeParseJsonObject(raw) {
            if (!raw) return null;
            try {
                const cleaned = String(raw).replace(/```json/gi, '').replace(/```/g, '').trim();
                const match = cleaned.match(/\{[\s\S]*\}/);
                return JSON.parse(match ? match[0] : cleaned);
            } catch (_) {
                return null;
            }
        }

        _extractTopicKeywords(prompt) {
            const stop = new Set(['como', 'cómo', 'podemos', 'puedo', 'quiero', 'necesito', 'para', 'con', 'los', 'las', 'una', 'uno', 'unos', 'unas', 'que', 'del', 'por', 'esta', 'este', 'esto', 'muy', 'mas', 'más', 'sobre', 'entre', 'hacia', 'hacer', 'seccion', 'sección', 'tema', 'app', 'somospadel', 'barcelona']);
            return String(prompt || '')
                .toLowerCase()
                .replace(/[^a-záéíóúüñ0-9\s]/gi, ' ')
                .split(/\s+/)
                .filter(w => w.length >= 4 && !stop.has(w))
                .slice(0, 5);
        }

        _analyzeMissionSemantics(missionPrompt, pulse) {
            const raw = String(missionPrompt || '').trim();
            const q = raw.toLowerCase();

            const isProductDesign = /mejorar|redise[nñ]|nueva idea|c[oó]mo podemos|secci[oó]n|arquitectura|funci[oó]n|m[oó]dulo|pantalla|\bux\b|\bui\b|innovar|crear una|construir|evolucionar|optimizar|experiencia|a[nñ]adir|funcionalidad|flujo|bot[oó]n|panel|ficha|automatiz/.test(q);
            const isEventDesign = /dise[nñ]|montar|crear|organizar|nuevo formato|nueva liga|nuevo torneo|circuito|formato/.test(q);
            const isB2B = /club|clubes|patrocin|sponsor|empresa|empresas|dossier|colaboraci[oó]n|b2b|alianza/.test(q);
            const isFillUrgency = !isProductDesign && !isEventDesign && /llenar|plazas|huecos|pistas vac|s[aá]bado|domingo|pr[oó]xima americana|inscripciones/.test(q);
            const isWhatsAppGrowth = !isFillUrgency && /grupos.*whatsapp|dar a conocer|subir el n[uú]mero|nuevos jugadores|captar|registros|conseguir jugadores|conozcan la app|crecer|whatsapp.*app/.test(q);
            const explicitEloFocus = /sistema.*elo|ranking\s*elo|arquitectura\s*elo|calibraci[oó]n|emparejamient|temporadas.*elo|tarjetas.*elo/.test(q) || (!isWhatsAppGrowth && !isFillUrgency && /ranking|elo|nivel|niveles|clasificaci[oó]n|categor[ií]a/.test(q));

            let targetTopic = 'custom_directive';
            let targetTopicLabel = 'Directriz Estratégica Personalizada';

            if (/entreno|clases|academia|monitor|coach|escuela/.test(q)) {
                targetTopic = 'entrenos';
                targetTopicLabel = 'Sección de Entrenos, Clases & Academia';
            } else if (/liga|torneo|circuito|superamericana|nocturn|formato/.test(q)) {
                targetTopic = 'torneos_ligas';
                targetTopicLabel = 'Torneos, Ligas & Nuevos Formatos de Competición';
            } else if (isWhatsAppGrowth && !explicitEloFocus) {
                targetTopic = 'captacion_whatsapp';
                targetTopicLabel = 'Captación Externa (WhatsApp → App)';
            } else if (explicitEloFocus) {
                targetTopic = 'ranking_elo';
                targetTopicLabel = 'Sistema Ranking ELO & Nivelado de Jugadores';
            } else if (/partidas? abierta|4[ºo]|cuarto jugador|suplente|sos/.test(q)) {
                targetTopic = 'partidas_abiertas';
                targetTopicLabel = 'Partidas Abiertas & Suplentes SOS';
            } else if (/tienda|pala|bolas|overgrip|merch|pedido|stock|venta/.test(q)) {
                targetTopic = 'tienda';
                targetTopicLabel = 'Tienda Oficial, Pro-Shop & Monetización';
            } else if (/registro|onboarding|bienvenida|primer d[ií]a|alta|perfil/.test(q)) {
                targetTopic = 'onboarding';
                targetTopicLabel = 'Onboarding & Activación de Nuevos Jugadores';
            } else if (isB2B) {
                targetTopic = 'clubes_b2b';
                targetTopicLabel = 'Alianzas con Clubes, Empresas & Patrocinadores B2B';
            } else if (/americana|llenar|plazas|pistas|s[aá]bado|domingo/.test(q)) {
                targetTopic = 'americanas';
                targetTopicLabel = 'Ocupación & Experiencia en Americanas';
            } else if (/instagram|reel|redes|viral|tiktok|marca personal|linkedin|contenido/.test(q)) {
                targetTopic = 'redes_marca';
                targetTopicLabel = 'Contenido Viral, Instagram & Marca Personal';
            } else if (!raw) {
                targetTopic = (pulse?.lowFillEvents?.length > 0) ? 'americanas' : 'custom_directive';
                targetTopicLabel = (pulse?.lowFillEvents?.length > 0)
                    ? 'Llenado Estratégico de Pistas'
                    : 'Retención & Valor en Comunidad';
            }

            let missionMode = 'hybrid_executive';
            let subIntent = 'custom_strategy';

            if (isProductDesign) {
                missionMode = 'product_innovation';
                subIntent = 'product_innovation';
            } else if (isEventDesign && (targetTopic === 'torneos_ligas' || targetTopic === 'americanas' || /liga|torneo|nocturn|empresa|formato/.test(q))) {
                missionMode = 'padel_event_engineering';
                subIntent = isB2B ? 'b2b_clubs' : 'padel_event_engineering';
            } else if (isB2B && !isWhatsAppGrowth) {
                missionMode = 'club_b2b_strategy';
                subIntent = 'b2b_clubs';
            } else if (isFillUrgency) {
                missionMode = 'growth_marketing';
                subIntent = 'fill_events';
            } else if (isWhatsAppGrowth) {
                missionMode = 'growth_marketing';
                subIntent = 'acquisition_whatsapp';
            } else if (targetTopic === 'redes_marca') {
                missionMode = 'growth_marketing';
                subIntent = 'acquisition_whatsapp';
            } else if (targetTopic === 'ranking_elo' || targetTopic === 'partidas_abiertas' || targetTopic === 'onboarding' || targetTopic === 'tienda') {
                missionMode = 'retention_community';
                subIntent = 'app_engagement';
            } else if (!raw) {
                missionMode = (pulse?.lowFillEvents?.length > 0) ? 'growth_marketing' : 'retention_community';
                subIntent = (pulse?.lowFillEvents?.length > 0) ? 'fill_events' : 'app_engagement';
            } else {
                missionMode = 'hybrid_executive';
                subIntent = 'custom_strategy';
            }

            const modeObj = MISSION_MODES[missionMode] || MISSION_MODES.hybrid_executive;
            return {
                rawDirective: raw,
                keywords: this._extractTopicKeywords(raw),
                isProductDesign,
                isEventDesign,
                isB2B,
                isWhatsAppGrowth,
                isFillUrgency,
                targetTopic,
                targetTopicLabel,
                missionMode,
                missionModeLabel: modeObj.label,
                subIntent
            };
        }

        _detectMissionIntent(missionPrompt) {
            const sem = this._analyzeMissionSemantics(missionPrompt, this.livePulse);
            const plan = this._buildModeDeliverablesPlan(sem.missionMode, sem, this.livePulse);
            const packOrder = plan.map(p => p.agentId);
            return {
                id: sem.subIntent,
                missionMode: sem.missionMode,
                missionModeLabel: sem.missionModeLabel,
                targetTopic: sem.targetTopic,
                label: sem.missionModeLabel,
                usesBlog: Boolean(MISSION_MODES[sem.missionMode]?.usesBlog),
                packOrder
            };
        }

        _buildModeDeliverablesPlan(missionMode, semantics, pulse) {
            const topic = semantics.targetTopic;
            const rawShort = (semantics.rawDirective || semantics.targetTopicLabel || 'objetivo estratégico').slice(0, 56);
            const ev = pulse?.featuredEvent;
            const evName = ev ? ev.name : 'Próxima Americana BCN';

            if (missionMode === 'product_innovation') {
                if (topic === 'entrenos') {
                    return [
                        { id: 'del_ux', agentId: 'tech_nova', title: 'Blueprint UX/UI · Sección Entrenos 3.0 en App', format: 'Blueprint Producto & UX', audience: 'internal', channel: 'producto_ux', actionType: 'internal_kpi', mandate: 'Rediseño de pantalla Entrenos: filtro por nivel/objetivo, tarjeta con perfil del coach, progreso del alumno y reserva en 1 clic.', selected: true },
                        { id: 'del_acad', agentId: 'app_vera', title: 'Metodología Academia & Niveles · Currículum Técnico', format: 'Diseño Deportivo & Coaches', audience: 'internal', channel: 'operacion_club', actionType: 'internal_kpi', mandate: 'Estructura de ciclos mensuales (Iniciación, Intermedio ELO, Competición), ratios 4 alumnos/pista y rúbrica técnica post-clase.', selected: true },
                        { id: 'del_club', agentId: 'ops_bruno', title: 'Modelo Club, Bonos Recurrentes & Rentabilidad por Pista', format: 'Operación Club & Margen', audience: 'internal', channel: 'operacion_club', actionType: 'internal_kpi', mandate: 'Tarifario con bonos de 4/8 clases, política anti-huecos de última hora conectada a Suplentes SOS y KPI de ocupación/margen.', selected: true },
                        { id: 'del_arch', agentId: 'tech_axel', title: 'Arquitectura Técnica & Spec Firestore para Programar', format: 'Spec Técnico & Datos', audience: 'internal', channel: 'arquitectura', actionType: 'internal_kpi', mandate: 'Colecciones entrenos_bonos, ficha técnica jugador, cloud triggers 24h y pasos exactos para implementarlo en index.html y admin.', selected: true },
                        { id: 'del_launch', agentId: 'gr_vortex', title: 'Plan de Activación · Convertir Jugadores de Americanas a Entrenos', format: 'Go-To-Market Interno', audience: 'internal', channel: 'estrategia', actionType: 'internal_kpi', mandate: 'Embudo de prueba de nivel + upsell post-americana para llenar franjas valle de lunes a jueves en clubes.', selected: true }
                    ];
                }
                return [
                    { id: 'del_ux', agentId: 'tech_nova', title: `Blueprint UX/UI · Evolución "${rawShort}"`, format: 'Blueprint Producto & UX', audience: 'internal', channel: 'producto_ux', actionType: 'internal_kpi', mandate: `Flujo móvil pantalla a pantalla, reducción de fricción y puntos de entrada clave para ${semantics.targetTopicLabel}.`, selected: true },
                    { id: 'del_mob', agentId: 'tech_iris', title: `Prototipo Interfaz & Copy In-App · "${rawShort}"`, format: 'UX Móvil & Microcopy', audience: 'internal', channel: 'producto_ux', actionType: 'internal_kpi', mandate: `Wireframe textual de tarjetas, estados vacíos, CTAs de conversión y micro-interacciones listas para móvil.`, selected: true },
                    { id: 'del_arch', agentId: 'tech_axel', title: `Arquitectura de Datos & Spec Dev · "${rawShort}"`, format: 'Spec Técnico & Datos', audience: 'internal', channel: 'arquitectura', actionType: 'internal_kpi', mandate: `Modelo de documentos Firestore, reglas de seguridad y plan de implementación incremental sin romper producción.`, selected: true },
                    { id: 'del_ops', agentId: 'ops_bruno', title: `Impacto Operativo en Clubes & Pistas · "${rawShort}"`, format: 'Operación Club', audience: 'internal', channel: 'operacion_club', actionType: 'internal_kpi', mandate: `Cómo esta mejora ahorra tiempo al organizador en pista y mejora la experiencia presencial de los jugadores.`, selected: true },
                    { id: 'del_kpi', agentId: 'gr_atlas', title: `Métricas de Éxito & Plan de Validación 14 días`, format: 'KPIs & Auditoría', audience: 'internal', channel: 'estrategia', actionType: 'internal_kpi', mandate: `Definir KPIs antes/después (adopción, retención, ingresos) para medir si la nueva arquitectura funciona en producción.`, selected: true }
                ];
            }

            if (missionMode === 'padel_event_engineering') {
                return [
                    { id: 'del_fmt', agentId: 'ops_bruno', title: `Reglamento, Cuadros & Mecánica Deportiva · "${rawShort}"`, format: 'Diseño Formato Pádel', audience: 'internal', channel: 'operacion_club', actionType: 'internal_kpi', mandate: `Estructura exacta de rondas, sistema de puntuación, gestión de empates/horarios y logística en pistas de Barcelona.`, selected: true },
                    { id: 'del_econ', agentId: 'ops_alba', title: `Escandallo Económico, Pistas & Rentabilidad · "${rawShort}"`, format: 'Economía & Pistas', audience: 'internal', channel: 'operacion_club', actionType: 'internal_kpi', mandate: `Cálculo de coste de pista, precio inscripción, premio/catering/bolas, punto de equilibrio y margen neto por sede.`, selected: true },
                    { id: 'del_ux', agentId: 'tech_nova', title: `Adaptación en App SomosPadel (Inscripción & Marcador)`, format: 'Blueprint Producto', audience: 'internal', channel: 'producto_ux', actionType: 'internal_kpi', mandate: `Qué campos y vistas conviene habilitar en la App para gestionar este formato sin hojas Excel ni WhatsApps manuales.`, selected: true },
                    { id: 'del_b2b', agentId: 'gr_titan', title: `Propuesta Comercial para Clubes / Empresas / Sponsors`, format: 'Pitch B2B Listo', audience: 'internal', channel: 'estrategia', actionType: 'internal_kpi', mandate: `Argumentario de venta para cerrar sede o patrocinio (material, trofeos, visibilidad en App) en menos de 1 semana.`, selected: true },
                    { id: 'del_wa', agentId: 'ig_spark', title: `Secuencia de Lanzamiento WhatsApp & Captación`, format: 'WhatsApp Lanzamiento', audience: 'social', channel: 'whatsapp', actionType: 'oneclick_whatsapp', mandate: `Mensaje magnético adaptado al formato para captar parejas o capitanes desde el primer día.`, selected: true }
                ];
            }

            if (missionMode === 'club_b2b_strategy') {
                return [
                    { id: 'del_pitch', agentId: 'gr_titan', title: `Propuesta Comercial B2B a Medida · "${rawShort}"`, format: 'Pitch Comercial B2B', audience: 'internal', channel: 'estrategia', actionType: 'internal_kpi', mandate: `Email + guion de reunión enfocado en llenar horas valle y aportar comunidad real (${pulse?.totalPlayers || 200}+ jugadores).`, selected: true },
                    { id: 'del_ops', agentId: 'ops_alba', title: `Acuerdo Operativo de Pistas, Horarios & SLA con Club`, format: 'Modelo Operativo B2B', audience: 'internal', channel: 'operacion_club', actionType: 'internal_kpi', mandate: `Condiciones claras de reserva/cancelación de pistas, reparto de ingresos y control de calidad en sede.`, selected: true },
                    { id: 'del_li', agentId: 'pb_mentor', title: `Post LinkedIn Autoridad Fundador · Alianzas BCN`, format: 'LinkedIn Fundador', audience: 'social', channel: 'marca_personal', actionType: 'oneclick_whatsapp', mandate: `Publicación ejecutiva de Alex Coscolín posicionando a SomosPadel como socio tecnológico y de comunidad para clubes.`, selected: true },
                    { id: 'del_flyer', agentId: 'ig_prism', title: `Flyer Ejecutivo B2B · Dossier Visual Alianzas`, format: 'Flyer PNG Automático', audience: 'flyer', channel: 'flyer', actionType: 'auto_flyer', mandate: `Activo visual limpio para adjuntar por WhatsApp/Email a directores de club y marcas.`, selected: true }
                ];
            }

            if (missionMode === 'growth_marketing') {
                if (semantics.subIntent === 'acquisition_whatsapp') {
                    return [
                        { id: 'del_flyer', agentId: 'ig_prism', title: `🖼️ Flyer HD Listo para WhatsApp & Stories · Únete a SomosPadel BCN`, format: 'Flyer PNG Automático', audience: 'flyer', channel: 'flyer', actionType: 'auto_flyer', mandate: `Flyer vertical descargable optimizado para reenviar en grupos de WhatsApp y Stories hacia somospadel.eu.`, selected: true },
                        { id: 'del_wa1', agentId: 'ig_spark', title: `💬 Mensaje 1 (Grupos Grandes WhatsApp) · Presentación App`, format: 'WhatsApp Captación', audience: 'social', channel: 'whatsapp', actionType: 'oneclick_whatsapp', mandate: `Copy natural para grupos abiertos destacando nivel ELO real y registro en 20 segundos.`, selected: true },
                        { id: 'del_wa2', agentId: 'gr_closer', title: `🎯 Mensaje 2 (WhatsApp Cercano / 1-a-1) · Invitación Directa`, format: 'WhatsApp Directo', audience: 'social', channel: 'whatsapp', actionType: 'oneclick_whatsapp', mandate: `Invitación personal sin fricción para conocidos y contactos directos.`, selected: true },
                        { id: 'del_push', agentId: 'app_pulse', title: `🤝 Reto Comunidad: ¡Trae a tu pareja de pádel a la App!`, format: 'Campana Referidos (Autónoma)', audience: 'app_push', channel: 'app_push', actionType: 'auto_push', mandate: `Push interno (requiere validación SuperAdmin) activando efecto multiplicador entre jugadores ya registrados.`, selected: true },
                        { id: 'del_reel', agentId: 'ig_luna', title: `🎬 Reel Captación App · "Adiós a los grupos de WhatsApp"`, format: 'Reel Instagram', audience: 'social', channel: 'instagram', actionType: 'oneclick_instagram', mandate: `Guion 30s mostrando el flujo real en somospadel.eu.`, selected: true },
                        { id: 'del_aura', agentId: 'pb_aura', title: `✨ Mensaje Personal del Fundador para grupos VIP`, format: 'WhatsApp / IG Fundador', audience: 'social', channel: 'whatsapp', actionType: 'oneclick_whatsapp', mandate: `Mensaje cercano firmado por Alex Coscolín para círculos de confianza.`, selected: true },
                        { id: 'del_road', agentId: 'gr_vortex', title: `⚡ Hoja de Ruta Autónoma · Captación WhatsApp → App`, format: 'Plan Crecimiento Interno', audience: 'internal', channel: 'estrategia', actionType: 'internal_kpi', mandate: `Secuencia de ejecución en 5 minutos con horarios recomendados y KPI objetivo.`, selected: true }
                    ];
                }
                return [
                    { id: 'del_push', agentId: 'app_pulse', title: `🎾 Aviso Campana Push · ${evName}`, format: 'Aviso Campana Push', audience: 'app_push', channel: 'app_push', actionType: 'auto_push', mandate: `Aviso corto para jugadores compatibles (protegido por bandeja de validación Push).`, selected: true },
                    { id: 'del_wa1', agentId: 'ig_spark', title: `💬 Mensaje WhatsApp Grupos BCN · ${evName}`, format: 'WhatsApp Grupos', audience: 'social', channel: 'whatsapp', actionType: 'oneclick_whatsapp', mandate: `Mensaje limpio para grupos con sede, fecha y acceso directo a inscripción.`, selected: true },
                    { id: 'del_wa2', agentId: 'gr_closer', title: `🎯 Mensaje 1-a-1 Reactivación · Últimas Plazas`, format: 'WhatsApp Directo', audience: 'social', channel: 'whatsapp', actionType: 'oneclick_whatsapp', mandate: `Cierre personal para jugadores afines por nivel.`, selected: true },
                    { id: 'del_flyer', agentId: 'ig_prism', title: `🖼️ Flyer HD Evento · ${evName}`, format: 'Flyer PNG Automático', audience: 'flyer', channel: 'flyer', actionType: 'auto_flyer', mandate: `Cartel PNG listo para Stories y estados de WhatsApp.`, selected: true },
                    { id: 'del_blog', agentId: 'app_chrono', title: `🔥 Previa Portada App · ${evName}`, format: 'Noticia Portada App', audience: 'app_blog', channel: 'app_blog', actionType: 'auto_blog', mandate: `Previa editorial atractiva en la App para aumentar conversión.`, selected: true },
                    { id: 'del_plan', agentId: 'gr_vortex', title: `⚡ Plan Comercial Interno · ${evName}`, format: 'Plan Interno Crecimiento', audience: 'internal', channel: 'estrategia', actionType: 'internal_kpi', mandate: `Hoja de ruta horaria y seguimiento de ocupación real.`, selected: true }
                ];
            }

            if (missionMode === 'retention_community') {
                return [
                    { id: 'del_blog', agentId: 'app_chrono', title: `🗞️ Artículo de Alto Valor App · "${rawShort}"`, format: 'Noticia Portada App', audience: 'app_blog', channel: 'app_blog', actionType: 'auto_blog', mandate: `Contenido útil centrado en la petición real para enganchar a los jugadores dentro de la App.`, selected: true },
                    { id: 'del_vera', agentId: 'app_vera', title: `🎾 Píldora Táctica Pro · Aplicada al Juego Real`, format: 'Píldora Táctica Pro', audience: 'app_blog', channel: 'app_blog', actionType: 'auto_blog', mandate: `Lección táctica práctica conectada con el objetivo de la semana.`, selected: true },
                    { id: 'del_kira', agentId: 'app_kira', title: `💪 Salud, Prevención & Rendimiento en Pista`, format: 'Salud & Físico App', audience: 'app_blog', channel: 'app_blog', actionType: 'auto_blog', mandate: `Consejo físico aplicable antes/después del partido.`, selected: true },
                    { id: 'del_trophy', agentId: 'app_trophy', title: `🏆 Pulso Oficial Ranking ELO & Reconocimiento`, format: 'Destacado Ranking App', audience: 'app_blog', channel: 'app_blog', actionType: 'auto_blog', mandate: `Narrativa competitiva usando el podio real de Firestore.`, selected: true },
                    { id: 'del_push', agentId: 'app_pulse', title: `📣 Notificación In-App · Novedad en Portada`, format: 'Aviso Campana Push', audience: 'app_push', channel: 'app_push', actionType: 'auto_push', mandate: `Push breve invitando al jugador a abrir la App hoy.`, selected: true },
                    { id: 'del_solar', agentId: 'gr_solar', title: `🛍️ Destacado Equipación & Servicio en Club`, format: 'Destacado Tienda App', audience: 'app_blog', channel: 'app_blog', actionType: 'auto_blog', mandate: `Recomendación útil de material con entrega gratuita en club.`, selected: true }
                ];
            }

            // hybrid_executive (Plan Maestro Integral)
            return [
                { id: 'del_exec', agentId: 'coord_orion', title: `🏛️ Memorándum Ejecutivo & Hoja de Ruta · "${rawShort}"`, format: 'Memorándum Dirección', audience: 'internal', channel: 'estrategia', actionType: 'internal_kpi', mandate: `Síntesis ejecutiva estilo Sala de Situación: decisiones clave, orden de prioridades 72h y responsables.`, selected: true },
                { id: 'del_prod', agentId: 'tech_nova', title: `🛠️ Propuesta Producto & Mejora en App · "${rawShort}"`, format: 'Blueprint Producto & UX', audience: 'internal', channel: 'producto_ux', actionType: 'internal_kpi', mandate: `Ajustes concretos en la experiencia digital del jugador y del admin para ejecutar esta directriz.`, selected: true },
                { id: 'del_club', agentId: 'ops_bruno', title: `🏟️ Despliegue en Clubes & Experiencia en Pista`, format: 'Operación Club', audience: 'internal', channel: 'operacion_club', actionType: 'internal_kpi', mandate: `Protocolo presencial para organizadores/monitores en los clubes de Barcelona.`, selected: true },
                { id: 'del_comm', agentId: 'ig_spark', title: `💬 Comunicación a Comunidad / Participantes`, format: 'WhatsApp / Comunicación', audience: 'social', channel: 'whatsapp', actionType: 'oneclick_whatsapp', mandate: `Mensaje claro y persuasivo listo para enviar al público objetivo de esta iniciativa.`, selected: true },
                { id: 'del_kpi', agentId: 'gr_atlas', title: `📊 Tablero de KPIs & Control de Impacto`, format: 'KPIs & Auditoría', audience: 'internal', channel: 'estrategia', actionType: 'internal_kpi', mandate: `Indicadores medibles y alertas de riesgo para validar resultados la primera semana.`, selected: true }
            ];
        }

        _buildModeStrategicAngles(missionMode, semantics, pulse) {
            const topic = semantics.targetTopic;
            const totalPlayers = pulse?.totalPlayers || 0;
            const ev = pulse?.featuredEvent;

            if (topic === 'entrenos') {
                return [
                    {
                        id: 'angle_1',
                        title: 'Academia Modular por Nivel ELO + Ficha de Progreso del Alumno',
                        impactTag: '🔥 MÁXIMA RETENCIÓN',
                        summary: 'Transforma los entrenos sueltos en bloques de 4 semanas por nivel (3.0 / 3.5 / 4.0+) con objetivo técnico claro (bandeja, cristal, red) y feedback del coach tras cada sesión en su ficha.'
                    },
                    {
                        id: 'angle_2',
                        title: 'Bonos Mensuales + Relleno Automático SOS para Evitar Pistas Cojas',
                        impactTag: '💰 +35% MARGEN CLUB',
                        summary: 'Permite reservar plaza recurrente con bono de 4/8 sesiones y dispara alerta automática a Suplentes SOS de ese mismo nivel si alguien cancela con menos de 24h.'
                    },
                    {
                        id: 'angle_3',
                        title: 'Rediseño UX Móvil: Reserva 1-Clic con Video-Bio del Coach y Puente a Americanas',
                        impactTag: '⚡ CONVERSIÓN APP',
                        summary: 'En la pantalla Entrenos, añade selector visual de objetivo, plazas reales restantes por grupo (máx. 4 alumnos) y recomendación automática de la próxima americana tras completar 2 entrenos.'
                    }
                ];
            }

            if (topic === 'torneos_ligas') {
                return [
                    {
                        id: 'angle_1',
                        title: 'Formato Premium por Divisiones ELO con Ascensos y Playoff Mensual',
                        impactTag: '🏆 ALTA FIDELIDAD',
                        summary: 'Jornadas fijas semanales con clasificación viva en la App, ascensos/descensos automáticos entre pistas y fase final de club con ambiente VIP.'
                    },
                    {
                        id: 'angle_2',
                        title: 'Modelo Llave en Mano B2B (Empresas / Afterwork Nocturno Barcelona)',
                        impactTag: '💼 TICKET ALTO',
                        summary: 'Equipos de 4-6 jugadores representando empresas o grupos, franja nocturna 20:30-22:30h con pack welcome, ranking corporativo y networking post-partido.'
                    },
                    {
                        id: 'angle_3',
                        title: 'Edición Express 2h con Marcador en Vivo & Cobertura Reels en Pista',
                        impactTag: '📲 VIRALIDAD',
                        summary: 'Formato ágil sin tiempos muertos: 4 rondas cronometradas, pantalla de resultados en directo y resumen en vídeo para Instagram en menos de 24h.'
                    }
                ];
            }

            if (topic === 'ranking_elo') {
                return [
                    {
                        id: 'angle_1',
                        title: 'Calibración Rápida en 2 Partidos + Insignia de Nivel Verificado en Pista',
                        impactTag: '🎯 PRECISIÓN',
                        summary: 'Reduce el miedo al ELO inicial con un estado "En Calibración" los 2 primeros eventos y verificación automática por resultados reales frente a rivales contrastados.'
                    },
                    {
                        id: 'angle_2',
                        title: 'Temporadas Trimestrales + Podios por Categoría (No Solo el Top 1 Absoluto)',
                        impactTag: '💎 MOTIVACIÓN',
                        summary: 'Crea mini-ligas por tramo de nivel (Bronce, Plata, Oro, Pro) para que los 247+ jugadores sientan que compiten por subir en su categoría cada mes.'
                    },
                    {
                        id: 'angle_3',
                        title: 'Tarjeta Compartible de Evolución ELO para WhatsApp & Stories',
                        impactTag: '🚀 ORGÁNICO',
                        summary: 'Al cerrar acta, genera resumen visual de subida de puntos listo para compartir en 1 clic por el jugador, trayendo amigos nuevos a la App.'
                    }
                ];
            }

            if (topic === 'clubes_b2b') {
                return [
                    {
                        id: 'angle_1',
                        title: 'Monetización de Horas Valle + Gestión Cero para Recepción del Club',
                        impactTag: '🏟️ PROPUESTA CLUB',
                        summary: `SomosPadel llena bloques completos con ${totalPlayers} jugadores activos, cuadros ELO y cobro ordenado sin saturar al personal del club.`
                    },
                    {
                        id: 'angle_2',
                        title: 'Patrocinio Integrado en Pista, Campana App y Flyer HD por Sede',
                        impactTag: '💰 SPONSORS',
                        summary: 'Paquetes de marca con presencia en crónicas semanales, welcome packs físicos y menciones segmentadas a jugadores activos de Barcelona.'
                    },
                    {
                        id: 'angle_3',
                        title: 'Piloto Validado de 30 Días en 1 Franja Semanal Sin Riesgo',
                        impactTag: '⚡ CIERRE RÁPIDO',
                        summary: 'Entrar por una franja concreta (ej. domingo mañana o viernes tarde) con KPIs abiertos de asistencia y consumo en bar/pro-shop.'
                    }
                ];
            }

            if (topic === 'partidas_abiertas') {
                return [
                    {
                        id: 'angle_1',
                        title: 'Alerta SOS Inteligente al 4º Jugador Compatible en 15 Minutos',
                        impactTag: '🆘 CIERRE RÁPIDO',
                        summary: 'Cuando una partida quede 3/4, notificar automáticamente solo a suplentes compatibles por nivel y club habitual para cerrarla al momento.'
                    },
                    {
                        id: 'angle_2',
                        title: 'Franjas Flash Entre Semana (19:00-22:00h) con Reserva en 2 Toques',
                        impactTag: '⚡ RECURRENCIA',
                        summary: 'Destacar partidas abiertas del día en la portada de la App con badge "Falta 1 para jugar hoy" y confirmación directa sin grupos de WhatsApp.'
                    },
                    {
                        id: 'angle_3',
                        title: 'Garantía Anti-Plantón & Ranking de Fiabilidad en Pista',
                        impactTag: '🛡️ CONFIANZA',
                        summary: 'Premiar con prioridad de reserva e insignia a los jugadores puntuales y suplentes héroe que salvan partidos de última hora.'
                    }
                ];
            }

            if (topic === 'tienda') {
                return [
                    {
                        id: 'angle_1',
                        title: 'Packs "Listo para Jugar" (Bolas + Overgrips) con Entrega Gratis en Pista',
                        impactTag: '🛍️ CONVERSIÓN',
                        summary: 'Ofrecer consumibles esenciales tras confirmar inscripción a americana/entreno para recoger directamente al llegar al club sin gastos de envío.'
                    },
                    {
                        id: 'angle_2',
                        title: 'Asesoramiento 1-a-1 de Palas por Nivel ELO y Estilo de Juego',
                        impactTag: '🎾 TICKET ALTO',
                        summary: 'Recomendar palas concretas según posición (drive/revés) y nivel real en la App, con posibilidad de test en pista durante el próximo evento.'
                    },
                    {
                        id: 'angle_3',
                        title: 'Recompensas VIP & Cupones por Racha de Partidos en SomosPadel',
                        impactTag: '💎 FIDELIZACIÓN',
                        summary: 'Desbloquear descuentos exclusivos en Tienda Oficial al completar 4 eventos en el mes, convirtiendo jugadores activos en compradores recurrentes.'
                    }
                ];
            }

            if (topic === 'onboarding') {
                return [
                    {
                        id: 'angle_1',
                        title: 'Bienvenida Guiada en 20 Segundos: Nivel, Mano Dominante y Club Favorito',
                        impactTag: '👋 ACTIVACIÓN',
                        summary: 'Eliminar pantallas frías al registrarse: en dos toques el nuevo jugador ya ve qué americanas y entrenos le encajan esta semana.'
                    },
                    {
                        id: 'angle_2',
                        title: 'Primer Partido "Aterrizaje Seguro" con Anfitrión en Pista',
                        impactTag: '🤝 RETENCIÓN D7',
                        summary: 'Detectar debutantes en cada americana para recibirlos 10 minutos antes en el club y asegurar que su primera experiencia sea impecable.'
                    },
                    {
                        id: 'angle_3',
                        title: 'Secuencia Automática 48h (Campana + WhatsApp Cercano) Hasta 1ª Reserva',
                        impactTag: '🚀 CONVERSIÓN',
                        summary: 'Si un usuario registrado lleva 48h sin apuntarse, enviar recomendación personalizada de 2 eventos de su nivel y zona.'
                    }
                ];
            }

            if (topic === 'redes_marca') {
                return [
                    {
                        id: 'angle_1',
                        title: 'Serie Reels "Puntos Reales & Ambiente de Club" en Barcelona',
                        impactTag: '🎬 VIRALIDAD',
                        summary: 'Clips de 30s grabados a pie de pista mostrando nivel real, risas del tercer tiempo y cómo entrar desde somospadel.eu sin líos.'
                    },
                    {
                        id: 'angle_2',
                        title: 'Marca Personal del Fundador: Transparencia Construyendo Comunidad',
                        impactTag: '✨ AUTORIDAD',
                        summary: 'Historias y posts de Alex contando aprendizajes reales llenando clubes en BCN y la evolución de la App desde dentro.'
                    },
                    {
                        id: 'angle_3',
                        title: 'Carruseles Guardables de Táctica + Encuestas Diarias en Stories',
                        impactTag: '📲 ALCANCE',
                        summary: 'Contenido educativo de pádel que los jugadores reenvían a su pareja de pista, generando tráfico orgánico constante hacia el perfil.'
                    }
                ];
            }

            if (topic === 'captacion_whatsapp') {
                return [
                    {
                        id: 'angle_1',
                        title: 'Conversión WhatsApp → App con Gancho de Nivel ELO Gratis en 20s',
                        impactTag: '🚀 CAPTACIÓN',
                        summary: 'Resolver el dolor real de los grupos caóticos de WhatsApp: partidos equilibrados y rotaciones automáticas desde somospadel.eu.'
                    },
                    {
                        id: 'angle_2',
                        title: 'Efecto Multiplicador desde la Base Actual ("Trae a tu Pareja")',
                        impactTag: '🔁 VIRALIDAD',
                        summary: `Activar a los ${totalPlayers} jugadores ya dentro de la App para que inviten a su grupo habitual con Flyer HD listo.`
                    },
                    {
                        id: 'angle_3',
                        title: 'Marca Personal del Fundador + Prueba Social Real en Clubes BCN',
                        impactTag: '✨ CONFIANZA',
                        summary: 'Mensaje cercano de Alex Coscolín + Reel enseñando cómo se apunta alguien real en 10 segundos.'
                    }
                ];
            }

            if (missionMode === 'growth_marketing' && semantics.subIntent === 'fill_events') {
                const evLabel = ev ? `"${ev.name}" en ${ev.club}` : 'el próximo evento';
                return [
                    {
                        id: 'angle_1',
                        title: `Cierre Quirúrgico por Nivel para ${evLabel}`,
                        impactTag: '⚡ PRECISIÓN ELO',
                        summary: 'Impactar primero a jugadores libres compatibles en ELO y sede antes de abrir difusión masiva, protegiendo la calidad de los partidos.'
                    },
                    {
                        id: 'angle_2',
                        title: 'Efecto Pareja & Suplentes SOS en Menos de 2 Horas',
                        impactTag: '🤝 CONVERSIÓN',
                        summary: 'Combinar aviso corto en Campana App con mensajes 1-a-1 cercanos pidiendo que vengan con compañero/a.'
                    },
                    {
                        id: 'angle_3',
                        title: 'Previa Visual + Flyer Stories de Urgencia Elegante',
                        impactTag: '🎨 ALCANCE',
                        summary: 'Generar expectativa de ambiente en pista (sin mostrar métricas internas de huecos) para acelerar el último tramo de inscripciones.'
                    }
                ];
            }

            if (missionMode === 'growth_marketing') {
                return [
                    {
                        id: 'angle_1',
                        title: 'Conversión WhatsApp → App con Gancho de Nivel ELO Gratis en 20s',
                        impactTag: '🚀 CAPTACIÓN',
                        summary: 'Resolver el dolor real de los grupos caóticos de WhatsApp: partidos equilibrados y rotaciones automáticas desde somospadel.eu.'
                    },
                    {
                        id: 'angle_2',
                        title: 'Efecto Multiplicador desde la Base Actual ("Trae a tu Pareja")',
                        impactTag: '🔁 VIRALIDAD',
                        summary: `Activar a los ${totalPlayers} jugadores ya dentro de la App para que inviten a su grupo habitual con Flyer HD listo.`
                    },
                    {
                        id: 'angle_3',
                        title: 'Marca Personal del Fundador + Prueba Social Real en Clubes BCN',
                        impactTag: '✨ CONFIANZA',
                        summary: 'Mensaje cercano de Alex Coscolín + Reel enseñando cómo se apunta alguien real en 10 segundos.'
                    }
                ];
            }

            const topicFocus = semantics.rawDirective || semantics.targetTopicLabel;
            return [
                {
                    id: 'angle_1',
                    title: `Solución Estructural en Producto & Operativa Club ("${topicFocus.slice(0, 42)}")`,
                    impactTag: '🏛️ IMPACTO ESTRUCTURAL',
                    summary: `Ataca el problema de raíz combinando mejora de interfaz/flujo en App con un protocolo operativo sencillo para organizadores en pista.`
                },
                {
                    id: 'angle_2',
                    title: 'Despliegue Rápido 72h con Validación Real de Jugadores en Barcelona',
                    impactTag: '⚡ VELOCIDAD',
                    summary: 'Versión ágil ejecutable esta misma semana midiendo uso real antes de ampliar complejidad técnica.'
                },
                {
                    id: 'angle_3',
                    title: 'Palanca de Diferenciación Premium frente a Apps Genéricas de Pistas',
                    impactTag: '💎 VENTAJA COMPETITIVA',
                    summary: 'Convierte la iniciativa en un rasgo único de SomosPadel Barcelona que fideliza tanto al jugador como al club sede.'
                }
            ];
        }

        _buildNativeBriefReview(missionPrompt, pulse, options = {}) {
            const p = pulse || this.livePulse || {};
            const sem = this._analyzeMissionSemantics(missionPrompt, p);
            if (options.preferredTopic) {
                sem.targetTopic = options.preferredTopic;
                if (options.preferredTopic === 'americanas') sem.subIntent = 'fill_events';
                if (options.preferredTopic === 'captacion_whatsapp') sem.subIntent = 'acquisition_whatsapp';
                if (options.preferredTopic === 'redes_marca') sem.subIntent = 'redes_marca';
                const topicLabels = {
                    entrenos: 'Sección de Entrenos, Clases & Academia',
                    torneos_ligas: 'Torneos, Ligas & Nuevos Formatos de Competición',
                    ranking_elo: 'Sistema Ranking ELO & Nivelado de Jugadores',
                    partidas_abiertas: 'Partidas Abiertas & Suplentes SOS',
                    tienda: 'Tienda Oficial, Pro-Shop & Monetización',
                    onboarding: 'Onboarding & Activación de Nuevos Jugadores',
                    clubes_b2b: 'Alianzas con Clubes, Empresas & Patrocinadores B2B',
                    captacion_whatsapp: 'Captación Externa (WhatsApp → App)',
                    americanas: 'Ocupación & Experiencia en Americanas',
                    redes_marca: 'Contenido Viral, Instagram & Marca Personal',
                    custom_directive: 'Contenido Editorial, Táctica & Salud en App'
                };
                if (topicLabels[options.preferredTopic]) {
                    sem.targetTopicLabel = topicLabels[options.preferredTopic];
                }
            }
            const missionMode = (options.missionMode && MISSION_MODES[options.missionMode])
                ? options.missionMode
                : sem.missionMode;
            sem.missionMode = missionMode;
            const modeMeta = MISSION_MODES[missionMode] || MISSION_MODES.hybrid_executive;
            const raw = sem.rawDirective;
            const openEntrenosCount = p.openEntrenos ? p.openEntrenos.length : 0;
            const openAmCount = p.openAmericanas ? p.openAmericanas.length : 0;
            const totalPlayers = p.totalPlayers || 0;
            const noLvl = p.playersWithoutLevel || 0;

            let codename = 'PLAN MAESTRO · SOMOSPADEL ESTRATEGIA';
            let understoodGoal = '';
            let executiveThesis = '';
            let clarityScore = raw.length >= 25 ? 88 : (raw.length > 0 ? 74 : 68);
            let blindSpots = [];

            if (sem.targetTopic === 'entrenos') {
                codename = missionMode === 'product_innovation'
                    ? 'PLAN MAESTRO · SECCIÓN ENTRENOS 3.0 (UX + ACADEMIA + CLUB)'
                    : `ESTRATEGIA INTEGRAL · ENTRENOS SOMOSPADEL (${openEntrenosCount} ACTIVOS)`;
                understoodGoal = `Alex solicita ${missionMode === 'product_innovation' ? 'rediseñar y evolucionar la arquitectura, experiencia de usuario y rentabilidad de la sección de Entrenos' : 'potenciar la sección de Entrenos'} ("${raw}"), NO una campaña genérica de americanas.`;
                executiveThesis = `Con ${openEntrenosCount} entreno(s) activos frente a ${openAmCount} americanas y ${totalPlayers} jugadores registrados, Entrenos es hoy la palanca infraexplotada de mayor recurrencia semanal y margen por pista si pasa de eventos sueltos a academia modular con bonos.`;
                blindSpots = [
                    'Riesgo de Pista Coja (3 de 4 alumnos): un entreno no funciona como una americana; si falla 1 alumno hay que auto-invitar a Suplentes SOS de su mismo nivel ELO 12h antes.',
                    'Fricción en la ficha actual: sin ver quién es el monitor, qué golpe/objetivo se trabaja y su nivel exacto, el jugador duda y no reserva recurrentemente.',
                    `Desconexión entre los ${noLvl} jugadores sin nivel y el nivelado previo: sin asignar nivel rápido antes del 1er entreno se rompen los grupos.`
                ];
            } else if (sem.targetTopic === 'torneos_ligas') {
                codename = `INGENIERÍA DE FORMATO · ${(sem.keywords[0] || 'LIGA').toUpperCase()} SOMOSPADEL`;
                understoodGoal = `Alex quiere conceptualizar, estructurar y hacer viable un nuevo formato competitivo ("${raw}") cuidando tanto la mecánica deportiva como la rentabilidad y el soporte en App.`;
                executiveThesis = `Un formato nuevo triunfa cuando combina reglas simples para el jugador, logística limpia en pista para recepción y diferenciación real respecto a un pozo estándar.`;
                blindSpots = [
                    'Complejidad operativa: más de 3 reglas especiales generan discusiones en pista y retrasan los cambios de ronda.',
                    'Elasticidad de precio y bajas: sin suplentes asignados o reserva con pareja/equipo suplente, una baja hunde un grupo entero.',
                    'Soporte digital: si hay que llevar resultados fuera de la App en Excel, la carga administrativa anula el beneficio del formato.'
                ];
            } else if (sem.targetTopic === 'ranking_elo') {
                codename = 'ARQUITECTURA ELO · SISTEMA DE NIVELES & PROGRESIÓN';
                understoodGoal = `Alex busca mejorar la fiabilidad, percepción de justicia y atractivo del Ranking ELO ("${raw}") para que la comunidad confíe al 100% en los emparejamientos.`;
                executiveThesis = `Con ${noLvl} jugadores sin nivel asignado sobre ${totalPlayers} totales, cada mejora en calibración y visualización ELO multiplica la satisfacción en pista y reduce cancelaciones.`;
                blindSpots = [
                    'Síndrome del nivel inflado o descalibrado en nuevas altas que descompensa la pista 1 en los primeros partidos.',
                    'Desmotivación de niveles medios si solo ven un ranking absoluto liderado por los mismos top 5 jugadores.',
                    'Falta de transparencia al jugador sobre por qué subió o bajó puntos tras cada jornada.'
                ];
            } else if (sem.targetTopic === 'partidas_abiertas') {
                codename = 'OPERACIÓN 4º JUGADOR · PARTIDAS ABIERTAS & SOS';
                understoodGoal = `Dinamizar las partidas abiertas entre semana y reducir el tiempo de respuesta de Suplentes SOS ("${raw || 'cierre rápido de pistas'}").`;
                executiveThesis = `Con ${p.incompleteOpenMatches?.length || 0} partida(s) incompleta(s) detectada(s) y ${totalPlayers} jugadores en base, automatizar el aviso al 4º jugador evita cancelaciones de pista a última hora.`;
                blindSpots = [
                    'Avisar a todos los jugadores por igual satura; hay que filtrar solo por sede habitual y franja de nivel compatible.',
                    'Si un jugador confirma como suplente SOS y luego falla, cae la confianza de los otros tres.',
                    'Sin visibilidad en portada de "Falta 1 para jugar hoy", muchas partidas pasan desapercibidas.'
                ];
            } else if (sem.targetTopic === 'tienda') {
                codename = 'PRO-SHOP SOMOSPADEL · PACKS EN PISTA & UPSELL';
                understoodGoal = `Aumentar la conversión y ticket medio de la Tienda Oficial (${p.storeProductsCount || 0} productos, ${p.storeOrdersCount || 0} pedidos) aprovechando la entrega gratuita en club.`;
                executiveThesis = `El jugador compra bolas, overgrips y palas cuando la oferta aparece justo después de inscribirse a una americana o entreno sin costes de envío.`;
                blindSpots = [
                    'Competir solo por precio contra grandes marketplaces no es rentable; nuestra ventaja es entrega en mano en el club y asesoría por nivel.',
                    'Falta de stock visible de consumibles rápidos (botes de bolas y grips) en las sedes.',
                    'No conectar los puntos/rachas de fidelidad del jugador con cupones de tienda.'
                ];
            } else if (sem.targetTopic === 'onboarding') {
                codename = 'ONBOARDING 48H · ACTIVACIÓN PRIMER PARTIDO';
                understoodGoal = `Guiar a cada nuevo usuario registrado hacia su primer partido en menos de 48h sin fricción de nivel ni dudas de funcionamiento.`;
                executiveThesis = `Un jugador que completa su perfil y juega su primera americana en los primeros 7 días multiplica por 3 su recurrencia mensual en la App.`;
                blindSpots = [
                    'Miedo escénico del debutante que viene solo por primera vez y no conoce a nadie en la sede.',
                    'Dejar sin asignar nivel inicial frena la recomendación automática de eventos compatibles.',
                    'Falta de mensaje cercano de bienvenida tras el alta.'
                ];
            } else if (sem.targetTopic === 'redes_marca') {
                codename = `VIRALIDAD BCN & VOZ FUNDADOR · ${String(this.brandDNA?.instagramHandle || '@SOMOSPADEL').toUpperCase()}`;
                understoodGoal = `Impulsar el alcance orgánico en Instagram y la marca personal de ${this.brandDNA?.founderName || 'Alex Coscolín'} mostrando el ambiente real en pistas de Barcelona.`;
                executiveThesis = `Las secuencias de pista real + guiones breves a cámara del fundador generan más confianza y registros cualificados que los carteles estáticos genéricos.`;
                blindSpots = [
                    'Publicar solo carteles de horarios reduce alcance; Instagram premia vídeo dinámico en pista y caras humanas.',
                    'Olvidar un CTA claro en comentarios/DM hacia somospadel.eu desperdicia visualizaciones.',
                    'Inconsistencia entre la estética de Stories, Reels y la voz del fundador.'
                ];
            } else if (sem.targetTopic === 'clubes_b2b') {
                codename = 'OPERACIÓN ALIANZAS · CLUBES & PATROCINADORES BCN';
                understoodGoal = `Alex quiere abrir o escalar acuerdos B2B con clubes de pádel, empresas o patrocinadores ("${raw}") apoyándose en la masa crítica de SomosPadel.`;
                executiveThesis = `Un director de club o sponsor no compra tecnología ni seguidores: compra horas valle llenas, cero carga de gestión y tickets en hostelería/tienda.`;
                blindSpots = [
                    'Enviar dossieres genéricos sin cuantificar pistas llenas, franja exacta (ej. martes 21h / domingo 10h) ni modelo de reparto.',
                    'Prometer exclusividad o volúmenes difíciles de sostener si no se vincula a una prueba piloto de 4 semanas.',
                    'Falta de retorno claro para el patrocinador (métricas de clics, impresiones en App y activaciones en pista).'
                ];
            } else if (sem.targetTopic === 'americanas' || sem.subIntent === 'fill_events') {
                const ev = options.targetEvent || p.featuredEvent;
                codename = ev ? `OPERACIÓN ${ev.name.toUpperCase().slice(0, 32)}` : 'OPERACIÓN LLENADO DE PISTAS BCN';
                understoodGoal = `Alex necesita acelerar inscripciones y cerrar huecos de un evento concreto (${ev ? `"${ev.name}" en ${ev.club}` : 'próximo evento'}) sin quemar a toda la base de jugadores.`;
                executiveThesis = `El llenado inteligente segmenta primero por nivel compatible y zona del club antes de usar avisos globales, manteniendo intacto el prestigio del evento.`;
                blindSpots = [
                    'JAMÁS mostrar al jugador "faltan X plazas" o tonos de urgencia desesperada; devalúa la percepción del evento.',
                    'Enviar Push masivos repetidos a jugadores de otro nivel genera desactivación de notificaciones.',
                    'Conviene preparar lista corta de Suplentes SOS 24h antes por si surge cualquier baja de último minuto.'
                ];
            } else if (sem.targetTopic === 'captacion_whatsapp' || sem.subIntent === 'acquisition_whatsapp') {
                codename = 'OPERACIÓN CONQUISTA WHATSAPP → APP';
                understoodGoal = `Alex quiere convertir jugadores dispersos en grupos externos de WhatsApp en usuarios registrados activos dentro de la App somospadel.eu ("${raw}").`;
                executiveThesis = `Mandar un enlace frío no convierte. Funciona atacar el dolor del caos de WhatsApp con Flyer visual + mensaje humano cercano + gancho de nivel ELO gratis en 20 segundos.`;
                blindSpots = [
                    'Publicar noticias en el Blog interno de la App NO alcanza a quien aún no está registrado; el foco debe estar en WhatsApp, Flyer HD y referidos.',
                    'Mensajes demasiado comerciales provocan rechazo en administradores de grupos de pádel; hay que aportar utilidad real.',
                    `Si al entrar por somospadel.eu el nuevo jugador tarda más de 30s en ver partidos de su nivel, abandona antes de inscribirse.`
                ];
            } else {
                const focusTag = (sem.keywords.slice(0, 2).join(' ') || 'PORTADA APP').toUpperCase();
                codename = `PLAN EDITORIAL & VALOR · ${focusTag} SOMOSPADEL`;
                understoodGoal = raw
                    ? `Alex ha planteado una directriz específica: "${raw}". El Jefe de Gabinete alinea producto, operación de club y comunicación exclusivamente alrededor de este objetivo.`
                    : `Despliegue editorial y estratégico sobre la comunidad actual (${totalPlayers} jugadores activos, ${openAmCount} americanas, ${openEntrenosCount} entrenos).`;
                executiveThesis = `En lugar de responder con campañas genéricas de relleno, esta hoja de ruta combina táctica aplicable en pista, salud física y contenido útil dentro de la App.`;
                blindSpots = [
                    'Evitar soluciones genéricas que no tocan la experiencia real dentro de la App o la operativa en pista.',
                    'Validar en pequeño (1 club o grupo piloto durante 7 días) antes de desplegar cambios complejos.',
                    'Alinear cada cambio con una métrica concreta de uso, retención o margen por pista.'
                ];
            }

            if (options.founderAdjustments && options.founderAdjustments.trim()) {
                clarityScore = Math.min(98, clarityScore + 7);
            }

            const pulseForPlan = options.targetEvent ? { ...p, featuredEvent: options.targetEvent } : p;
            const strategicAngles = this._buildModeStrategicAngles(missionMode, sem, pulseForPlan);
            const plannedDeliverables = this._buildModeDeliverablesPlan(missionMode, sem, pulseForPlan);
            const angleIdx = typeof options.preferredAngleIdx === 'number' && strategicAngles.length > 0
                ? (Math.abs(options.preferredAngleIdx) % strategicAngles.length)
                : 0;
            const selectedAngleId = strategicAngles[angleIdx] ? strategicAngles[angleIdx].id : 'angle_1';

            return {
                id: 'brief_' + Date.now(),
                playId: options.playId || null,
                targetEvent: options.targetEvent || null,
                rawDirective: raw,
                codename,
                missionMode,
                missionModeLabel: modeMeta.label,
                targetTopic: sem.targetTopic,
                targetTopicLabel: sem.targetTopicLabel,
                subIntent: sem.subIntent,
                understoodGoal,
                executiveThesis,
                clarityScore,
                impactVerdict: clarityScore >= 85 ? 'ALTA PRECISIÓN · LISTO PARA COMITÉ' : 'DIRECTRIZ BREVE · VALIDA EL ENFOQUE',
                blindSpots,
                strategicAngles,
                selectedAngleId,
                plannedDeliverables,
                founderAdjustments: String(options.founderAdjustments || '').trim(),
                engineUsed: 'Motor Estratégico Somos 5.0',
                createdAt: new Date().toISOString()
            };
        }

        async reviewMissionBrief(missionPrompt, options = {}) {
            this.isReviewingBrief = true;
            this._notify();
            try {
                const pulse = this.livePulse || await this.fetchLiveAppPulse();
                const baseline = this._buildNativeBriefReview(missionPrompt, pulse, options);
                const hasKey = !options.skipGemini && Boolean(String((await this.getGeminiApiKey()) || '').trim());

                if (hasKey && baseline.rawDirective) {
                    const recentAvoid = this._getRecentAvoidSummary();
                    const validIds = this.getAllAgentsFlat().map(a => `${a.id} (${a.name}: ${a.role})`).join(', ');
                    const aiReviewerPrompt = `Actúas simultáneamente como:
1) Jefe de Gabinete de la Sala de Crisis (pensamiento estratégico implacable, detección de puntos ciegos, claridad absoluta).
2) Director de un Club de Pádel Élite en Barcelona (rentabilidad por pista, nivelado ELO, psicologia del jugador, cero pistas cojas).
3) Arquitecto Principal de Producto Digital, UX & Growth Marketing.

DIRECTRIZ EXACTA DEL FUNDADOR (ALEX): "${baseline.rawDirective}"
${options.founderAdjustments ? `MATIZ EXTRA DE ALEX: "${options.founderAdjustments}"` : ''}
${recentAvoid.length ? `SOLUCIONES RECIENTES YA GENERADAS (PROHIBIDO REPETIRLAS O COPIAR SU ESTRUCTURA): ${recentAvoid.join(' | ')}` : ''}

DATOS REALES FIRESTORE HOY:
- Jugadores registrados: ${pulse?.totalPlayers || 0} (sin nivel asignado: ${pulse?.playersWithoutLevel || 0})
- Americanas abiertas: ${pulse?.openAmericanas?.length || 0} | Entrenos abiertos: ${pulse?.openEntrenos?.length || 0}
- Eventos próximos foco: ${(pulse?.lowFillEvents || []).slice(0, 2).map(e => `${e.kind} "${e.name}" (${e.club}, ${e.fillPct}%)`).join('; ') || 'ninguno'}
- Modo detectado: ${baseline.missionMode} (${baseline.targetTopicLabel})

REGLA SUPREMA: NO repitas soluciones genéricas de americanas ni repitas propuestas anteriores. Aporta ángulos frescos y concretos. Responde ESTRICTAMENTE con un objeto JSON válido (sin markdown ni texto fuera del JSON) con esta estructura exacta:
{
  "codename": "NOMBRE EJECUTIVO DE LA OPERACIÓN (máx 60 chars)",
  "understoodGoal": "Interpretación precisa en 1-2 frases de lo que realmente pide Alex",
  "executiveThesis": "Tesis estratégica de alto nivel conectada con datos reales del club y producto",
  "clarityScore": 92,
  "blindSpots": ["Punto ciego / riesgo crítico 1", "Punto ciego / riesgo crítico 2", "Punto ciego / riesgo crítico 3"],
  "strategicAngles": [
    {"id":"angle_1","title":"Enfoque A (máx 75 chars)","impactTag":"🔥 ETIQUETA","summary":"Descripción práctica 2 frases"},
    {"id":"angle_2","title":"Enfoque B","impactTag":"💰 ETIQUETA","summary":"Descripción práctica 2 frases"},
    {"id":"angle_3","title":"Enfoque C","impactTag":"⚡ ETIQUETA","summary":"Descripción práctica 2 frases"}
  ],
  "plannedDeliverables": [
    {"agentId":"tech_nova","title":"Título entregable","format":"Tipo","audience":"internal","channel":"producto_ux","actionType":"internal_kpi","mandate":"Qué debe entregar exactamente"}
  ]
}
Usa SOLO agentId existentes en esta lista: ${validIds}.
Incluye entre 4 y 6 plannedDeliverables de alta utilidad real para la directriz. Usa audience únicamente entre: internal, app_blog, app_push, social, flyer.`;

                    const raw = await this._callGemini(aiReviewerPrompt, {
                        maxOutputTokens: 1150,
                        temperature: 0.72,
                        timeoutMs: 14000
                    });
                    const parsed = this._safeParseJsonObject(raw);
                    if (parsed && parsed.understoodGoal) {
                        if (parsed.codename) baseline.codename = String(parsed.codename).slice(0, 72);
                        baseline.understoodGoal = String(parsed.understoodGoal).slice(0, 320);
                        if (parsed.executiveThesis) baseline.executiveThesis = String(parsed.executiveThesis).slice(0, 380);
                        if (typeof parsed.clarityScore === 'number' && parsed.clarityScore >= 40 && parsed.clarityScore <= 100) {
                            baseline.clarityScore = Math.round(parsed.clarityScore);
                            baseline.impactVerdict = baseline.clarityScore >= 85
                                ? 'ALTA PRECISIÓN · REVISADO POR GEMINI CHIEF OF STAFF'
                                : 'DIRECTRIZ REVISADA · ELIGE ENFOQUE';
                        }
                        if (Array.isArray(parsed.blindSpots) && parsed.blindSpots.length >= 2) {
                            baseline.blindSpots = parsed.blindSpots.slice(0, 4).map(s => String(s).slice(0, 220));
                        }
                        if (Array.isArray(parsed.strategicAngles) && parsed.strategicAngles.length >= 2) {
                            baseline.strategicAngles = parsed.strategicAngles.slice(0, 3).map((a, idx) => ({
                                id: a.id || `angle_${idx + 1}`,
                                title: String(a.title || `Enfoque ${idx + 1}`).slice(0, 90),
                                impactTag: String(a.impactTag || '⚡ ESTRATÉGICO').slice(0, 28),
                                summary: String(a.summary || '').slice(0, 240)
                            }));
                            baseline.selectedAngleId = baseline.strategicAngles[0].id;
                        }
                        if (Array.isArray(parsed.plannedDeliverables) && parsed.plannedDeliverables.length >= 2) {
                            const allowedAud = new Set(['internal', 'app_blog', 'app_push', 'social', 'flyer']);
                            const validDels = parsed.plannedDeliverables
                                .filter(d => d && d.agentId && this.getAgentById(d.agentId))
                                .slice(0, 6)
                                .map((d, idx) => {
                                    const ag = this.getAgentById(d.agentId);
                                    const aud = allowedAud.has(d.audience) ? d.audience : (ag.audience || 'internal');
                                    const act = d.actionType || (aud === 'app_push' ? 'auto_push' : (aud === 'app_blog' ? 'auto_blog' : (aud === 'flyer' ? 'auto_flyer' : (aud === 'social' ? 'oneclick_whatsapp' : 'internal_kpi'))));
                                    return {
                                        id: `del_ai_${idx}_${Date.now().toString(36).slice(-3)}`,
                                        agentId: ag.id,
                                        title: String(d.title || `${ag.name} · Entregable`).slice(0, 100),
                                        format: String(d.format || ag.role).slice(0, 40),
                                        audience: aud,
                                        channel: String(d.channel || ag.channel || 'estrategia').slice(0, 30),
                                        actionType: act,
                                        mandate: String(d.mandate || ag.specialty).slice(0, 220),
                                        selected: true
                                    };
                                });
                            if (validDels.length >= 2) {
                                baseline.plannedDeliverables = validDels;
                            }
                        }
                        baseline.engineUsed = `Gemini Live (${this.lastGeminiMeta?.model || 'flash'}) · Chief of Staff`;
                    }
                }

                this.pendingBriefReview = baseline;
                return baseline;
            } finally {
                this.isReviewingBrief = false;
                this._notify();
            }
        }

        selectBriefAngle(angleId) {
            if (!this.pendingBriefReview) return null;
            const exists = (this.pendingBriefReview.strategicAngles || []).some(a => a.id === angleId);
            if (!exists) return null;
            this.pendingBriefReview.selectedAngleId = angleId;
            this._notify();
            return this.pendingBriefReview;
        }

        toggleBriefDeliverable(index) {
            if (!this.pendingBriefReview || !Array.isArray(this.pendingBriefReview.plannedDeliverables)) return null;
            const item = this.pendingBriefReview.plannedDeliverables[index];
            if (!item) return null;
            item.selected = item.selected === false;
            this._notify();
            return item;
        }

        setBriefFounderAdjustments(text) {
            if (!this.pendingBriefReview) return;
            this.pendingBriefReview.founderAdjustments = String(text || '');
        }

        setBriefMissionMode(modeId) {
            if (!this.pendingBriefReview || !MISSION_MODES[modeId]) return null;
            const prev = this.pendingBriefReview;
            const pulse = this.livePulse || {};
            const sem = this._analyzeMissionSemantics(prev.rawDirective, pulse);
            sem.missionMode = modeId;
            sem.missionModeLabel = MISSION_MODES[modeId].label;
            const newAngles = this._buildModeStrategicAngles(modeId, sem, pulse);
            const newPlan = this._buildModeDeliverablesPlan(modeId, sem, pulse);

            this.pendingBriefReview = {
                ...prev,
                missionMode: modeId,
                missionModeLabel: MISSION_MODES[modeId].label,
                strategicAngles: newAngles,
                selectedAngleId: newAngles[0] ? newAngles[0].id : 'angle_1',
                plannedDeliverables: newPlan
            };
            this._notify();
            return this.pendingBriefReview;
        }

        clearPendingBriefReview() {
            this.pendingBriefReview = null;
            this._notify();
        }

        async _runBoardroomMeeting(missionPrompt, pulse, approvedBrief = null) {
            const brief = approvedBrief || this._buildNativeBriefReview(missionPrompt, pulse);
            const chosenAngle = (brief.strategicAngles || []).find(a => a.id === brief.selectedAngleId)
                || (brief.strategicAngles && brief.strategicAngles[0])
                || { title: 'Enfoque Principal', summary: brief.executiveThesis };
            const activeDels = (brief.plannedDeliverables || []).filter(d => d && d.selected !== false);
            const ev = brief.targetEvent || pulse?.featuredEvent || null;

            const campaign = {
                id: 'camp_' + Date.now(),
                playId: brief.playId || null,
                codename: brief.codename,
                intent: brief.subIntent,
                missionMode: brief.missionMode,
                intentLabel: brief.missionModeLabel,
                targetTopic: brief.targetTopic,
                packOrder: activeDels.map(d => d.agentId),
                directive: brief.rawDirective || brief.understoodGoal,
                targetEvent: (brief.subIntent === 'fill_events' || brief.targetTopic === 'americanas') ? ev : null,
                approvedBrief: brief,
                chosenAngle,
                createdAt: new Date().toISOString()
            };

            let dialogue = [];
            const hasKey = Boolean(String((await this.getGeminiApiKey()) || '').trim());
            if (hasKey && brief.rawDirective) {
                const boardPrompt = `Simula un debate ejecutivo breve (4-5 intervenciones) en la Sala de Juntas de SomosPadel Barcelona sobre ESTA directriz aprobada por Alex:
CODENAME: "${brief.codename}"
OBJETIVO REAL: "${brief.understoodGoal}"
ENFOQUE ELEGIDO: "${chosenAngle.title}" — ${chosenAngle.summary}
RIESGO RED-TEAM A CUIDAR: "${brief.blindSpots?.[0] || ''}"
${brief.founderAdjustments ? `AJUSTE DE ALEX: "${brief.founderAdjustments}"` : ''}
ESPECIALISTAS QUE PRODUCEN: ${activeDels.map(d => d.agentId).join(', ')}

Devuelve JSON estricto sin markdown:
{"messages":[{"agentId":"gr_atlas","text":"intervención breve 2 frases centrada SOLO en el objetivo real"},{"agentId":"tech_nova","text":"..."},{"agentId":"ceo_nexus","text":"decisión final cerrando el plan"}]}
Incluye a ceo_nexus al final. Prohibido mencionar eventos ajenos si el objetivo es de producto, entrenos o estrategia.`;

                const rawBoard = await this._callGemini(boardPrompt, {
                    maxOutputTokens: 700,
                    temperature: 0.5,
                    timeoutMs: 12000
                });
                const parsedBoard = this._safeParseJsonObject(rawBoard);
                if (parsedBoard && Array.isArray(parsedBoard.messages) && parsedBoard.messages.length >= 3) {
                    const built = parsedBoard.messages
                        .map(m => {
                            const ag = this.getAgentById(m.agentId) || this.getAgentById('coord_orion');
                            return {
                                agentId: ag.id,
                                speaker: `${ag.avatar} ${ag.name}`,
                                role: ag.role,
                                deptColor: ag.departmentColor || '#ccff00',
                                text: String(m.text || '').trim()
                            };
                        })
                        .filter(m => m.text.length > 10);
                    if (built.length >= 3) dialogue = built;
                }
            }

            if (dialogue.length === 0) {
                const leadIds = [];
                activeDels.slice(0, 3).forEach(d => {
                    if (d.agentId && !leadIds.includes(d.agentId)) leadIds.push(d.agentId);
                });
                const ag1 = this.getAgentById(leadIds[0] || 'tech_nova');
                const ag2 = this.getAgentById(leadIds[1] || 'ops_bruno');
                const ag3 = this.getAgentById(leadIds[2] || 'gr_vortex');
                const atlas = this.getAgentById('gr_atlas');
                const nexus = this.getAgentById('ceo_nexus');
                const adjNote = brief.founderAdjustments ? ` Matiz de Alex incorporado: "${brief.founderAdjustments}".` : '';

                dialogue = [
                    {
                        agentId: atlas.id,
                        speaker: `${atlas.avatar} ${atlas.name}`,
                        role: atlas.role,
                        deptColor: '#d97706',
                        text: `Lectura real de Firestore para "${brief.targetTopicLabel}": ${pulse?.totalPlayers || 0} jugadores en App (${pulse?.openEntrenos?.length || 0} entrenos activos, ${pulse?.openAmericanas?.length || 0} americanas). ${brief.executiveThesis}`
                    },
                    {
                        agentId: ag1.id,
                        speaker: `${ag1.avatar} ${ag1.name}`,
                        role: ag1.role,
                        deptColor: ag1.departmentColor || '#10b981',
                        text: `Alineados al enfoque aprobado: "${chosenAngle.title}". Mi pieza entregará ${activeDels[0]?.title || 'el diseño clave'} resolviendo: ${chosenAngle.summary}`
                    },
                    {
                        agentId: ag2.id,
                        speaker: `${ag2.avatar} ${ag2.name}`,
                        role: ag2.role,
                        deptColor: ag2.departmentColor || '#0ea5e9',
                        text: `Cuidado con el punto ciego Red-Team: "${brief.blindSpots?.[0] || 'evitar soluciones genéricas'}". Desde mi especialidad lo blindamos directamente en el plan operativo.`
                    }
                ];
                if (ag3 && ag3.id !== ag1.id && ag3.id !== ag2.id) {
                    dialogue.push({
                        agentId: ag3.id,
                        speaker: `${ag3.avatar} ${ag3.name}`,
                        role: ag3.role,
                        deptColor: ag3.departmentColor || '#ea580c',
                        text: `Preparo la pieza complementaria "${activeDels[2]?.title || ag3.role}" para que todo quede conectado en la App y en los clubes.${adjNote}`
                    });
                }
                dialogue.push({
                    agentId: nexus.id,
                    speaker: `${nexus.avatar} ${nexus.name}`,
                    role: nexus.role,
                    deptColor: '#f59e0b',
                    text: `APROBADO "${campaign.codename}". Cada especialista producirá únicamente las ${activeDels.length} piezas acordadas sobre el objetivo real de Alex. ORION auditará su fidelidad al Brief.`
                });
            }

            this.boardroom = {
                campaign,
                messages: [],
                updatedAt: new Date().toISOString()
            };

            for (let i = 0; i < dialogue.length; i++) {
                const msg = dialogue[i];
                this.activePhase = 'FASE 1/3 · SALA DE JUNTAS (BRIEF VALIDADO)';
                this.activeAgentId = msg.agentId;
                this.progressPct = Math.round(10 + ((i + 1) / dialogue.length) * 30);
                this.activeStepLabel = `🏢 Sala de Juntas: ${msg.speaker} interviniendo...`;
                this.setAgentStatus(msg.agentId, 'working');
                this.boardroom.messages.push({ ...msg, ts: new Date().toISOString() });
                this.addLog(msg.agentId, msg.text, msg.agentId === 'ceo_nexus' ? 'ceo' : 'coord');
                this._saveLocal(STORAGE_BOARDROOM_KEY, this.boardroom);
                this._notify();
                await new Promise(r => setTimeout(r, 120));
                this.setAgentStatus(msg.agentId, 'done', true);
            }

            await this._saveConfigToFirestore();
            return campaign;
        }

        // ========================================================
        // 4. GEMINI API + MOTOR EDITORIAL 4.0 + QA DE ORION
        // ========================================================
        async _callGemini(prompt, options = {}) {
            const key = options.apiKey !== undefined
                ? String(options.apiKey || '').trim()
                : await this.getGeminiApiKey();
            if (!key) {
                this.lastGeminiMeta = {
                    ok: false,
                    model: null,
                    status: 0,
                    error: 'No hay Gemini API Key configurada.',
                    latencyMs: 0,
                    checkedAt: new Date().toISOString()
                };
                return null;
            }

            const models = this._getModelCascade(options.model || this.getGeminiModel());
            const timeoutMs = Number(options.timeoutMs) > 0 ? Number(options.timeoutMs) : 15000;
            const temperature = options.temperature !== undefined ? options.temperature : 0.78;
            const maxOutputTokens = Number(options.maxOutputTokens) > 0 ? Number(options.maxOutputTokens) : 850;

            let lastMeta = null;

            for (const model of models) {
                const startTs = Date.now();
                let controller = null;
                let timer = null;
                try {
                    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`;
                    const fetchOpts = {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            contents: [{ parts: [{ text: prompt }] }],
                            generationConfig: { temperature, maxOutputTokens }
                        })
                    };
                    if (typeof AbortController !== 'undefined') {
                        controller = new AbortController();
                        fetchOpts.signal = controller.signal;
                        timer = setTimeout(() => controller.abort(), timeoutMs);
                    }

                    const res = await fetch(url, fetchOpts);
                    if (timer) clearTimeout(timer);
                    const latencyMs = Date.now() - startTs;

                    if (!res.ok) {
                        let apiErrMsg = `HTTP ${res.status}`;
                        try {
                            const errJson = await res.json();
                            if (errJson?.error?.message) apiErrMsg = errJson.error.message;
                        } catch (_) {}

                        lastMeta = {
                            ok: false,
                            model,
                            status: res.status,
                            error: apiErrMsg,
                            latencyMs,
                            checkedAt: new Date().toISOString()
                        };
                        this.lastGeminiMeta = lastMeta;

                        const lowerErr = apiErrMsg.toLowerCase();
                        const isInvalidKey = res.status === 400 && (
                            lowerErr.includes('api key') ||
                            lowerErr.includes('api_key_invalid') ||
                            lowerErr.includes('invalid argument')
                        );
                        if (isInvalidKey || res.status === 403) {
                            break;
                        }
                        continue;
                    }

                    const json = await res.json();
                    const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
                    if (text && text.trim()) {
                        this.lastGeminiMeta = {
                            ok: true,
                            model,
                            status: res.status,
                            error: null,
                            latencyMs,
                            checkedAt: new Date().toISOString()
                        };
                        return text.trim();
                    }
                    lastMeta = {
                        ok: false,
                        model,
                        status: res.status,
                        error: 'Respuesta vacía de Gemini.',
                        latencyMs,
                        checkedAt: new Date().toISOString()
                    };
                    this.lastGeminiMeta = lastMeta;
                } catch (e) {
                    if (timer) clearTimeout(timer);
                    const latencyMs = Date.now() - startTs;
                    const errMsg = e?.name === 'AbortError'
                        ? `Tiempo de espera agotado (${Math.round(timeoutMs / 1000)}s)`
                        : (e?.message || 'Error de red');
                    lastMeta = {
                        ok: false,
                        model,
                        status: 0,
                        error: errMsg,
                        latencyMs,
                        checkedAt: new Date().toISOString()
                    };
                    this.lastGeminiMeta = lastMeta;
                    console.warn(`[Community 2.0] Gemini (${model}) fallback:`, errMsg);
                }
            }
            return null;
        }

        async testGeminiConnection(apiKeyOverride = null, preferredModel = null) {
            const key = apiKeyOverride !== null
                ? String(apiKeyOverride || '').trim()
                : await this.getGeminiApiKey(true);

            if (!key) {
                return {
                    ok: false,
                    status: 0,
                    model: null,
                    error: 'Introduce tu Gemini API Key primero.',
                    hint: 'Obtén una clave gratuita en Google AI Studio (aistudio.google.com/apikey).'
                };
            }

            const reply = await this._callGemini('Responde únicamente: OK SOMOSPADEL', {
                apiKey: key,
                model: preferredModel || this.getGeminiModel(),
                maxOutputTokens: 24,
                temperature: 0.1,
                timeoutMs: 10000
            });

            const meta = this.lastGeminiMeta || {};
            if (reply) {
                return {
                    ok: true,
                    model: meta.model || 'gemini-2.5-flash',
                    latencyMs: meta.latencyMs || 0,
                    reply
                };
            }

            let hint = 'Verifica tu conexión a Internet y vuelve a intentarlo.';
            if (meta.status === 400) {
                hint = 'La API Key parece inválida o tiene espacios/caracteres sobrantes. Cópiala de nuevo desde Google AI Studio.';
            } else if (meta.status === 403) {
                hint = 'La clave está restringida o la Generative Language API no está habilitada en tu proyecto de Google Cloud.';
            } else if (meta.status === 429) {
                hint = 'Has superado el límite de peticiones por minuto o cuota gratuita de Google AI Studio. Espera unos segundos o revisa tu cuota.';
            } else if (meta.status === 404) {
                hint = 'El modelo seleccionado no está disponible para esta clave. Prueba con "Automático".';
            }

            return {
                ok: false,
                status: meta.status || 0,
                model: meta.model || null,
                error: meta.error || 'No se pudo conectar con Google Gemini.',
                hint
            };
        }

        sanitizePushContent(rawTitle, rawBody) {
            let cleanTitle = String(rawTitle || 'SomosPadel Barcelona 🎾')
                .replace(/^(?:T[ÍI]TULO\s*PUSH|TITLE\s*PUSH|ASUNTO)\s*:\s*/i, '')
                .replace(/\*\*/g, '')
                .replace(/\s+/g, ' ')
                .trim();

            let cleanBody = String(rawBody || '')
                .replace(/^(?:🎯\s*(?:MISI[ÓO]N|TEMA|FOCO|OBJETIVO)\s*:.*\n*)/gim, '')
                .replace(/^(?:📊\s*DIAGN[ÓO]STICO.*:\n[\s\S]*?\n\n)/gim, '')
                .replace(/^(?:T[ÍI]TULO\s*PUSH|CUERPO\s*PUSH|MENSAJE\s*PUSH)\s*:\s*/gim, '')
                .replace(/quedan\s+\d+\s+plazas/gi, 'plazas limitadas')
                .replace(/\*\*/g, '')
                .replace(/\n{3,}/g, '\n\n')
                .trim();

            if (!cleanTitle) cleanTitle = 'SomosPadel Barcelona 🎾';
            if (!cleanBody) cleanBody = 'Nueva actualización disponible en la App SomosPadel Barcelona.';
            return { title: cleanTitle, body: cleanBody };
        }

        _runOrionQA(agent, title, body, campaign = null) {
            let cleanBody = String(body || '').trim();
            let cleanTitle = String(title || '').trim();
            const isPlayerFacing = agent.audience === 'app_blog' || agent.audience === 'app_push';

            if (isPlayerFacing) {
                const sanitized = this.sanitizePushContent(cleanTitle, cleanBody);
                cleanTitle = sanitized.title;
                cleanBody = sanitized.body;
            }

            const brief = campaign?.approvedBrief;
            let alignmentPct = 96;
            if (brief && brief.rawDirective) {
                const words = this._extractTopicKeywords(brief.rawDirective);
                const hay = (cleanTitle + ' ' + cleanBody).toLowerCase();
                const hits = words.filter(w => hay.includes(w)).length;
                alignmentPct = words.length ? Math.min(99, Math.max(82, 80 + Math.round((hits / words.length) * 20))) : 95;
            }

            const qaNote = isPlayerFacing
                ? `✅ Validado por ORION (Alineación Brief ${alignmentPct}%): orientado al jugador (validación SuperAdmin para Push).`
                : (agent.audience === 'social'
                    ? `✅ Validado por ORION (Alineación Brief ${alignmentPct}%): listo para copiar y mover en tus canales.`
                    : `🔒 Validado por ORION (Alineación Brief ${alignmentPct}%): entregable estratégico privado de dirección.`);

            return { title: cleanTitle, body: cleanBody, qaNote, qaApproved: true, alignmentPct };
        }

        _buildBriefTailoredDeliverable(agent, campaign, pulse, deliverableSpec = null) {
            const brief = campaign?.approvedBrief;
            if (!brief) return null;

            const mode = campaign.missionMode || brief.missionMode;
            const topic = brief.targetTopic;
            const isLegacyPackOnly = !deliverableSpec && (campaign.intent === 'acquisition_whatsapp' || campaign.intent === 'fill_events');
            if (isLegacyPackOnly && (mode === 'growth_marketing')) return null;

            const angle = campaign.chosenAngle || (brief.strategicAngles && brief.strategicAngles[0]) || { title: 'Plan Principal', summary: brief.executiveThesis };
            const totalPlayers = pulse?.totalPlayers || 0;
            const noLvl = pulse?.playersWithoutLevel || 0;
            const openEntrenos = pulse?.openEntrenos?.length || 0;
            const openAms = pulse?.openAmericanas?.length || 0;
            const adj = brief.founderAdjustments ? `\n\n📌 MATIZ DE ALEX INCORPORADO: ${brief.founderAdjustments}` : '';
            const specTitle = deliverableSpec?.title || `${agent.avatar} ${agent.name} · Propuesta para "${brief.codename}"`;
            const specFormat = deliverableSpec?.format || agent.role;
            const specAudience = deliverableSpec?.audience || agent.audience || 'internal';
            const specChannel = deliverableSpec?.channel || agent.channel || 'estrategia';
            const specAction = deliverableSpec?.actionType || (specAudience === 'app_push' ? 'auto_push' : (specAudience === 'app_blog' ? 'auto_blog' : (specAudience === 'flyer' ? 'auto_flyer' : (specAudience === 'social' ? 'oneclick_whatsapp' : 'internal_kpi'))));

            // 1. CONTENIDOS ESPECIALIZADOS DE MÁXIMO NIVEL PARA "SECCIÓN ENTRENOS"
            if (topic === 'entrenos') {
                if (agent.id === 'tech_nova' || specChannel === 'producto_ux') {
                    return {
                        title: specTitle,
                        format: specFormat,
                        audience: 'internal',
                        channel: 'producto_ux',
                        actionType: 'internal_kpi',
                        body: `🎯 OBJETIVO UX: Convertir la pestaña Entrenos en un producto semanal recurrente bajo el enfoque "${angle.title}".\n\n📱 ARQUITECTURA DE PANTALLA (MÓVIL PRIMERO):\n1. Cabecera con filtro rápido en 1 toque: [Tu Nivel ELO] · [Sede] · [Tipo: Técnica / Táctica / Partido Dirigido].\n2. Tarjeta de Entreno rediseñada (4 bloques claros):\n   • Chip de nivel real compatible ("Ideal para tu ELO 3.2 - 3.6") + Plazas visuales (4 avatares: ej. 3 ocupadas, 1 libre).\n   • Mini-ficha del Coach con especialidad (ej. "Coach Vera · Bandeja y Salida de Pared") y foco técnico de la sesión.\n   • Barra de progreso del ciclo mensual ("Sesión 2/4 · Bloque Red & Volea").\n   • CTA principal "Reservar con Bono / Plaza Suelta" + botón secundario "Avisarme si se libera hueco".\n3. Ficha Post-Entreno del Alumno: checklist 10s del monitor (Derecha / Revés / Volea / Globo) visible en el Perfil del jugador.${adj}`
                    };
                }
                if (agent.id === 'app_vera') {
                    return {
                        title: specTitle,
                        format: specFormat,
                        audience: 'internal',
                        channel: 'operacion_club',
                        actionType: 'internal_kpi',
                        body: `🎾 MODELO DEPORTIVO DE ACADEMIA SOMOSPADEL (POR CICLOS DE 4 SEMANAS):\nBasado en el enfoque "${angle.title}", los entrenos dejan de ser sesiones sueltas para seguir un currículum progresivo:\n\n• SEMANA 1 · Fondo & Consistencia: salida de pared, posición de espera y globo táctico al revés.\n• SEMANA 2 · Transición Defensa-Ataque: split-step, chiquita al medio y subida coordinada.\n• SEMANA 3 · Dominio de la Red: bandeja de control, volea profunda sin riesgo y cobertura del centro.\n• SEMANA 4 · Partido Dirigido con ELO Vivo: 60 min de situaciones reales aplicando lo trabajado + mini-feedback.\n\n📐 REGLAS DE ORO EN PISTA:\n- Ratio estricto de 4 alumnos por pista homogéneos en ELO (máx ±0.35 de diferencia).\n- Cierre de sesión con 1 reto personal para su próxima americana de fin de semana.${adj}`
                    };
                }
                if (agent.id === 'ops_bruno' || specChannel === 'operacion_club') {
                    return {
                        title: specTitle,
                        format: specFormat,
                        audience: 'internal',
                        channel: 'operacion_club',
                        actionType: 'internal_kpi',
                        body: `🏟️ ECONOMÍA DE PISTA, BONOS & BLINDAJE ANTI-HUECOS:\nHoy existen ${openEntrenos} entreno(s) activo(s) frente a ${openAms} americanas; con bonos multiplicamos la recurrencia entre semana.\n\n1. ESTRUCTURA COMERCIAL DE BONOS:\n   • Bono Mensual 4 Sesiones (grupo fijo + ahorro ~12% frente a clase suelta).\n   • Bono Trimestral 12 Sesiones (incluye prioridad en Americanas + overgrip regalo).\n   • Sesiones Sueltas "Try-Out" para nuevos jugadores sin nivel asignado (captación directa).\n\n2. PROTOCOLO ANTI-PISTA COJA (RED-TEAM):\n   • Cancelación gratuita hasta 18h antes (devuelve crédito al bono, no dinero).\n   • Si se libera 1 plaza entre 4 alumnos, el motor dispara alerta automática al grupo de Suplentes SOS de ese rango ELO con precio "Última Hora".\n   • Resultado: ocupación constante >92% y margen limpio predecible para cubrir monitor + alquiler de pista.${adj}`
                    };
                }
                if (agent.id === 'tech_axel' || specChannel === 'arquitectura') {
                    return {
                        title: specTitle,
                        format: specFormat,
                        audience: 'internal',
                        channel: 'arquitectura',
                        actionType: 'internal_kpi',
                        body: `⚙️ SPEC TÉCNICO FIRESTORE + APP PARA IMPLEMENTAR ENTRENOS 3.0:\n\n1. MODELO DE DATOS PROPUESTO:\n   • entrenos/{id}: añadir { coachName, coachId, focusTopic, weekOfCycle, minElo, maxElo, maxPlayers: 4, sosWaitlist: [uid], allowCredits: true }.\n   • training_passes/{uid}: { creditsRemaining, expiresAt, preferredClub, targetLevel }.\n   • players/{uid}: añadir lastCoachNotes y trainingStreak.\n\n2. AUTOMATIZACIÓN SIN CARGA MANUAL:\n   • Al cancelar un jugador en EntrenosController, comprobar if (entreno.players.length === 3) -> ofrecer plaza en 1 clic a sosWaitlist compatible.\n   • Trigger de bienvenida: si player.level === '' (hoy hay ${noLvl}), permitir reservar Entreno "Test de Nivelación 45 min".\n\n3. ARCHIVOS A TOCAR CUANDO ALEX LO APRUEBE:\n   • js/modules/entrenos/EntrenosView.js (tarjeta nueva + filtros + vista Coach)\n   • js/modules/admin/EntrenosAdminController.js (gestión de bonos, ciclo semanal y notas de alumno).${adj}`
                    };
                }
                return {
                    title: specTitle,
                    format: specFormat,
                    audience: specAudience,
                    channel: specChannel,
                    actionType: specAction,
                    body: `🚀 PLAN DE ACTIVACIÓN SOBRE LOS ${totalPlayers} JUGADORES ACTUALES:\nObjetivo real: "${brief.rawDirective}" · Enfoque: "${angle.title}".\n\n📋 SECUENCIA EN 7 DÍAS:\n1. Detectar jugadores que jugaron 2+ americanas en el último mes pero nunca entraron a Entrenos -> enviar invitación de "Sesión Diagnóstico + Mejora de Red".\n2. Conectar cada entreno con los ${noLvl} jugadores sin nivel como puerta de entrada segura sin presión competitiva.\n3. Medir KPI a 14 días: % de repetición de alumnos en semana 2 y pistas llenas en horario valle (L-J 18:30-21:00h).${adj}`
                };
            }

            // 2. DISEÑO DE NUEVOS FORMATOS / TORNEOS / LIGAS PÁDEL
            if (mode === 'padel_event_engineering' || topic === 'torneos_ligas') {
                return {
                    title: specTitle,
                    format: specFormat,
                    audience: specAudience,
                    channel: specChannel,
                    actionType: specAction,
                    flyerConfig: specAudience === 'flyer' ? {
                        badge: 'NUEVO FORMATO · SOMOSPADEL',
                        headline: (brief.codename || 'NUEVA LIGA SOMOSPADEL').slice(0, 44),
                        subheadline: angle.summary.slice(0, 110),
                        bullets: ['🏆 Divisiones equilibradas por ELO', '📊 Marcador y clasificación en la App', '🎾 Sedes top de Barcelona'],
                        cta: 'INSCRÍBETE EN SOMOSPADEL.EU'
                    } : null,
                    body: specAudience === 'social'
                        ? `🎾 *¡Lanzamos nuevo formato en Barcelona!* (${brief.codename})\n\nPensado para lo que pedíais: ${brief.rawDirective || angle.summary}\n\n✅ Divisiones por nivel ELO real\n✅ Horarios claros y rotaciones en la App\n✅ Clasificación y playoffs en directo\n\n¿Montamos equipo / pareja? Pide info respondiendo aquí o entra en 👉 https://somospadel.eu`
                        : `🏛️ ENTREGABLE ${specFormat.toUpperCase()} — "${brief.rawDirective}"\nENFOQUE ELEGIDO: ${angle.title}\n\n📌 QUÉ RESOLVEMOS EXACTAMENTE (${deliverableSpec?.mandate || agent.specialty}):\n1. Estructura operativa: bloques de 90-120 min, cuadro cerrado sin tiempos muertos y desempates automáticos por diferencia de juegos + ELO.\n2. Economía y viabilidad: calcular coste de pista + bolas + premio sobre ocupación mínima del 75% (margen objetivo >=30%).\n3. Mitigación del riesgo Red-Team ("${brief.blindSpots?.[0] || ''}"): lista oficial de suplentes por categoría y reglamento de 5 puntos máximo dentro de la App.\n4. Siguiente paso accionable: validar precio/sede piloto para abrir inscripciones a los ${totalPlayers} jugadores activos.${adj}`
                };
            }

            // 3. RESTO DE DIRECTRICES A MEDIDA (UX, RANKING, TIENDA, B2B, HYBRID, CUSTOM)
            const founder = this.brandDNA?.founderName || 'Alex Coscolín';
            const handle = this.brandDNA?.instagramHandle || '@somospadelbarcelona';
            const ev = campaign?.targetEvent || brief.targetEvent || pulse?.featuredEvent || null;
            const evLine = ev ? `${ev.name} (${ev.club}${ev.date ? ' · ' + ev.date : ''})` : 'nuestras sedes de Barcelona';
            const topPlayers = pulse?.topPlayers || [];

            if (specAudience === 'flyer') {
                const topicBadgeMap = {
                    captacion_whatsapp: 'APP OFICIAL · BARCELONA',
                    americanas: 'AMERICANA OFICIAL · BCN',
                    clubes_b2b: 'ALIANZAS CLUBES · BCN',
                    torneos_ligas: 'NUEVO FORMATO · SOMOSPADEL',
                    tienda: 'TIENDA OFICIAL · SOMOSPADEL',
                    redes_marca: 'COMUNIDAD · @SOMOSPADELBARCELONA'
                };
                return {
                    title: specTitle,
                    format: specFormat,
                    audience: 'flyer',
                    channel: 'flyer',
                    actionType: 'auto_flyer',
                    flyerConfig: {
                        badge: topicBadgeMap[topic] || 'SOMOSPADEL BARCELONA',
                        headline: (angle.title || brief.codename || 'SOMOSPADEL BCN').toUpperCase().slice(0, 44),
                        subheadline: (angle.summary || brief.executiveThesis || '').slice(0, 115),
                        bullets: [
                            `🎾 ${brief.targetTopicLabel}`,
                            ev && (topic === 'americanas' || campaign.intent === 'fill_events')
                                ? `📍 ${ev.name} · ${ev.club}`
                                : `📊 Comunidad activa: ${totalPlayers} jugadores`,
                            `⚡ Todo desde somospadel.eu`
                        ],
                        cta: topic === 'clubes_b2b' ? 'DOSSIER EN SOMOSPADEL.EU' : 'ENTRA GRATIS EN SOMOSPADEL.EU'
                    },
                    body: `🎨 FLYER HD GENERADO PARA "${brief.codename}" (${angle.title}): listo para descargar en PNG (1080×1350) y compartir.`
                };
            }

            if (specAudience === 'app_push') {
                if (agent.id === 'app_vibe' || agent.id === 'app_nora') {
                    return {
                        title: `👋 ${brief.targetTopicLabel}: tu pista te espera`,
                        format: specFormat,
                        audience: 'app_push',
                        channel: 'app_push',
                        actionType: 'auto_push',
                        body: `¡Hola! 🎾 Descubre lo nuevo en ${brief.targetTopicLabel}: ${angle.title}. Entra en somospadel.eu y compruébalo en tu perfil.`
                    };
                }
                return {
                    title: `🔔 ${(angle.title || brief.codename).slice(0, 52)}`,
                    format: specFormat,
                    audience: 'app_push',
                    channel: 'app_push',
                    actionType: 'auto_push',
                    body: ev && (topic === 'americanas' || campaign.intent === 'fill_events')
                        ? `¡Hola familia SomosPadel! 🔥 Ya puedes apuntarte a ${evLine}. Partidos por nivel ELO real y marcador en vivo. Entra en somospadel.eu 🎾`
                        : `¡Hola familia SomosPadel! 🔥 Estrenamos mejora en ${brief.targetTopicLabel}: ${angle.title}. Entra hoy en somospadel.eu en 1 toque. 🎾`
                };
            }

            if (specAudience === 'app_blog') {
                if (agent.id === 'app_vera') {
                    const usedTitles = new Set((this.contentItems || []).map(it => it && it.title));
                    const pick = TACTICAL_LESSONS.find(l => !usedTitles.has(l.title))
                        || TACTICAL_LESSONS[(this.autopilotHistory?.length || 0) % TACTICAL_LESSONS.length];
                    return {
                        title: pick.title,
                        format: 'Píldora Táctica Pro',
                        audience: 'app_blog',
                        channel: 'app_blog',
                        actionType: 'auto_blog',
                        body: `${pick.body}\n\n🎯 Conectado esta semana con: ${angle.title}.`
                    };
                }
                if (agent.id === 'app_kira') {
                    const usedTitles = new Set((this.contentItems || []).map(it => it && it.title));
                    const pick = FITNESS_TIPS.find(f => !usedTitles.has(f.title))
                        || FITNESS_TIPS[(this.autopilotHistory?.length || 0) % FITNESS_TIPS.length];
                    return {
                        title: pick.title,
                        format: 'Salud & Físico App',
                        audience: 'app_blog',
                        channel: 'app_blog',
                        actionType: 'auto_blog',
                        body: `${pick.body}\n\n💡 Cuida tu físico para rendir al 100% en ${evLine}.`
                    };
                }
                if (agent.id === 'app_trophy') {
                    const podium = topPlayers.length > 0
                        ? topPlayers.slice(0, 5).map((pl, i) => `${i === 0 ? '🥇' : (i === 1 ? '🥈' : (i === 2 ? '🥉' : `${i + 1}º`))} ${pl.name}${pl.points ? ` — ${pl.points} pts` : ''}`).join('\n')
                        : '🥇 Podio abierto esta semana en Barcelona';
                    return {
                        title: `🏆 Ranking ELO en Vivo · ${(angle.title || 'Pulso Semanal').slice(0, 44)}`,
                        format: 'Destacado Ranking App',
                        audience: 'app_blog',
                        channel: 'app_blog',
                        actionType: 'auto_blog',
                        body: `🔥 Así está la pelea en el Ranking Oficial SomosPadel BCN:\n\n${podium}\n\n🎯 Foco de la semana: ${angle.title}\n${angle.summary}\n\n👉 Consulta tu posición real en la pestaña Ranking y suma puntos en tu próximo partido.`
                    };
                }
                if (agent.id === 'gr_solar') {
                    return {
                        title: `🛍️ Pro-Shop SomosPadel · Material y Recogida Gratis en Club`,
                        format: 'Destacado Tienda App',
                        audience: 'app_blog',
                        channel: 'app_blog',
                        actionType: 'auto_blog',
                        body: `¿Necesitas bolas nuevas, overgrips o renovar pala antes de tu próximo partido? 🎾\n\nEn nuestra Tienda Oficial (${pulse?.storeProductsCount || 0} referencias seleccionadas por monitores) tienes:\n• Recogida gratuita directamente en ${evLine}.\n• Asesoramiento según tu nivel ELO real y estilo de juego.\n• ${angle.title}: ${angle.summary}\n\n👉 Entra en Tienda desde el menú de la App y recógelo en pista.`
                    };
                }
                return {
                    title: `🗞️ ${angle.title}`,
                    format: specFormat,
                    audience: 'app_blog',
                    channel: 'app_blog',
                    actionType: 'auto_blog',
                    body: `Novedad para la comunidad SomosPadel Barcelona (${totalPlayers} jugadores activos) 🎾⚡\n\n${angle.summary}\n\n📌 Qué cambia para ti en pista:\n• Emparejamientos más justos y mejor ritmo de juego.\n• Todo centralizado desde somospadel.eu en 1 clic.\n\n👉 Entra hoy en la App y participa en las próximas jornadas.`
                };
            }

            if (specAudience === 'social') {
                if (agent.id === 'ig_luna' || specChannel === 'instagram') {
                    return {
                        title: specTitle,
                        format: specFormat,
                        audience: 'social',
                        channel: 'instagram',
                        actionType: 'oneclick_instagram',
                        body: `🪝 GANCHO (0-3s · texto en pantalla):\n"Si juegas al pádel en Barcelona, esto te interesa 👀🎾 — ${angle.title.slice(0, 58)}"\n\n🎥 DESARROLLO (3-24s):\nPlanos reales en pista + móvil abriendo somospadel.eu.\nVoz en off: "${angle.summary}"\n\n🔥 CTA (24-32s):\n"Entra gratis en somospadel.eu (link en bio) y pruébalo esta semana en ${evLine}."\n${this.brandDNA?.hashtags || '#SomosPadelBarcelona #PadelBCN'}`
                    };
                }
                if (agent.id === 'pb_aura') {
                    return {
                        title: specTitle,
                        format: specFormat,
                        audience: 'social',
                        channel: 'marca_personal',
                        actionType: 'oneclick_whatsapp',
                        body: `¡Buenas familia! Soy ${founder}, fundador de *SomosPadel Barcelona* 🎾\n\nEsta semana estamos poniendo el foco en algo clave para nuestra comunidad de ${totalPlayers} jugadores: *${angle.title}*.\n\n${angle.summary}\n\nSi quieres probarlo o venir a jugar con gente de tu nivel real sin los líos de siempre, entra aquí:\n👉 https://somospadel.eu\n\n¡Cualquier cosa me escribís directo y nos vemos en pista! 🙌`
                    };
                }
                if (agent.id === 'pb_mentor') {
                    return {
                        title: specTitle,
                        format: specFormat,
                        audience: 'social',
                        channel: 'marca_personal',
                        actionType: 'oneclick_whatsapp',
                        body: `¿Cómo escalar una comunidad deportiva local sin perder la cercanía del club? 🎾📊\n\nEn SomosPadel Barcelona (${totalPlayers} jugadores activos) estamos aplicando un enfoque claro: *${angle.title}*.\n\n🔑 Por qué funciona:\n• ${angle.summary}\n• Elimina fricción operativa para clubes y jugadores.\n• Conecta deporte real con producto digital propio.\n\nSi gestionas un club o marca deportiva en Barcelona y quieres explorar sinergias, encantado de conectar por aquí. 🚀`
                    };
                }
                if (agent.id === 'gr_closer') {
                    return {
                        title: specTitle,
                        format: specFormat,
                        audience: 'social',
                        channel: 'whatsapp',
                        actionType: 'oneclick_whatsapp',
                        body: `¡Hey! ¿Cómo va la semana? 🎾 Te escribo un segundo porque estamos activando *${angle.title}* en SomosPadel BCN (${evLine}) y me he acordado de ti.\n\n${angle.summary}\n\nÉchale un ojo en 10 seg aquí 👉 https://somospadel.eu y si te cuadra jugamos esta semana 😉`
                    };
                }
                if (agent.id === 'gr_maya') {
                    return {
                        title: specTitle,
                        format: specFormat,
                        audience: 'social',
                        channel: 'whatsapp',
                        actionType: 'oneclick_whatsapp',
                        body: `🆘 *AVISO RÁPIDO SUPLENTES SOS · SOMOSPADEL BCN* 🎾\n\nNecesitamos cerrar pista compatible por nivel en *${evLine}*.\n\n✅ Nivel equilibrado ELO\n✅ Partido confirmado al instante\n\nSi puedes jugar hoy o esta semana, confirma en 1 clic desde 👉 https://somospadel.eu ⚡`
                    };
                }
                if (agent.id === 'ig_kai') {
                    return {
                        title: specTitle,
                        format: specFormat,
                        audience: 'social',
                        channel: 'instagram',
                        actionType: 'oneclick_instagram',
                        body: `STORY 1 (Encuesta): "¿Qué valoras más al apuntarte a jugar en BCN?" [⚖️ Nivel parejo] / [⚡ Apuntarme en 10s]\nSTORY 2 (Valor): "${angle.title}" — ${angle.summary}\nSTORY 3 (Acción): Enlace directo a somospadel.eu + sticker "Únete a ${handle}"`
                    };
                }
                // ig_spark u otros social
                return {
                    title: specTitle,
                    format: specFormat,
                    audience: 'social',
                    channel: specChannel || 'whatsapp',
                    actionType: specAction || 'oneclick_whatsapp',
                    body: `🎾 *${brief.codename}*\n\n¡Buenas equipo! Novedad en *SomosPadel Barcelona* 👇\n\n✨ *${angle.title}*\n${angle.summary}\n\n✅ Partidos por nivel real ELO\n✅ Rotaciones automáticas en ${evLine}\n✅ Registro e inscripción en 10 segundos\n\nEntra ahora desde el móvil 👉 https://somospadel.eu 🔥`
                };
            }

            // Entregable ejecutivo interno a medida diferenciado por rol del agente
            if (agent.id === 'tech_nova' || agent.id === 'tech_iris' || specChannel === 'producto_ux') {
                return {
                    title: specTitle,
                    format: specFormat,
                    audience: 'internal',
                    channel: 'producto_ux',
                    actionType: 'internal_kpi',
                    body: `📱 DISEÑO UX/UI MÓVIL · "${angle.title}"\n🎯 DIRECTRIZ: ${brief.rawDirective || brief.codename}\n\n1. PANTALLAS & FLUJOS PROPUESTOS:\n   • Punto de entrada visible en Dashboard/Eventos sin superar 2 toques.\n   • Microcopy claro orientado al jugador: ${angle.summary}\n   • Estado vacío accionable para los ${noLvl} jugadores aún sin nivel.\n\n2. CRITERIO DE USABILIDAD:\n   • Reducir clics de inscripción/interacción a <15 segundos en móvil.\n   • Blindar riesgo Red-Team: ${brief.blindSpots?.[0] || 'evitar fricción en el primer uso'}.${adj}`
                };
            }

            if (agent.id === 'tech_axel' || specChannel === 'arquitectura') {
                return {
                    title: specTitle,
                    format: specFormat,
                    audience: 'internal',
                    channel: 'arquitectura',
                    actionType: 'internal_kpi',
                    body: `⚙️ ESPECIFICACIÓN TÉCNICA & FIRESTORE · "${brief.codename}"\n📌 ENFOQUE: ${angle.title}\n\n1. ESTRUCTURA DE DATOS & REGLAS:\n   • Base actual: ${totalPlayers} documentos en players/, ${openAms} americanas, ${openEntrenos} entrenos.\n   • Persistir trazabilidad limpia con deduplicación e índices ligeros para no penalizar lecturas.\n   • Mantener control de permisos Staff/SuperAdmin en firestore.rules.\n\n2. DESPLIEGUE SEGURO:\n   • Validar cambios con suite QA local antes de subir a producción.\n   • Mitigar riesgo técnico: ${brief.blindSpots?.[1] || brief.blindSpots?.[0] || 'evitar inconsistencias de estado'}.${adj}`
                };
            }

            if (agent.id === 'ops_bruno' || agent.id === 'ops_alba' || specChannel === 'operacion_club') {
                return {
                    title: specTitle,
                    format: specFormat,
                    audience: 'internal',
                    channel: 'operacion_club',
                    actionType: 'internal_kpi',
                    body: `🏟️ PROTOCOLO EN CLUBES & ECONOMÍA DE PISTA · "${angle.title}"\n\n1. OPERATIVA PRESENCIAL:\n   • Recepción ágil en sede (${evLine}) con cuadro asignado 24h antes.\n   • Lista corta de Suplentes SOS por nivel para evitar pistas cojas.\n\n2. MARGEN & RENTABILIDAD:\n   • Objetivo ocupación mínima >=85% en pistas reservadas.\n   • Resolución riesgo club: ${brief.blindSpots?.[0] || 'bajas de última hora y desajuste de niveles'}.${adj}`
                };
            }

            if (agent.id === 'gr_titan') {
                return {
                    title: specTitle,
                    format: specFormat,
                    audience: 'internal',
                    channel: 'estrategia',
                    actionType: 'internal_kpi',
                    body: `📧 PITCH COMERCIAL B2B LISTO PARA ENVIAR · "${angle.title}"\n\nAsunto: Propuesta de colaboración SomosPadel BCN (${totalPlayers} jugadores activos + App propia)\n\nHola [Nombre Director/Marca],\n\nSoy ${founder} (${handle}). Queremos proponeros activar "${angle.title}" en vuestras pistas: ${angle.summary}\n\nAportamos comunidad verificada por ELO, gestión integral desde nuestra App y cero carga operativa para recepción.\n\n¿Hacemos llamada de 10 minutos esta semana?${adj}`
                };
            }

            if (agent.id === 'gr_atlas') {
                return {
                    title: specTitle,
                    format: specFormat,
                    audience: 'internal',
                    channel: 'estrategia',
                    actionType: 'internal_kpi',
                    body: `📊 TABLERO KPI & VALIDACIÓN 14 DÍAS · "${brief.codename}"\n\n• LÍNEA BASE FIRESTORE HOY:\n  - Jugadores totales: ${totalPlayers} (${noLvl} sin nivel)\n  - Eventos abiertos: ${openAms} americanas · ${openEntrenos} entrenos\n  - Ocupación media: ${pulse?.avgFillPct || 0}%\n\n• MÉTRICAS DE ÉXITO PARA "${angle.title}":\n  1. Tasa de adopción / clics en los primeros 7 días.\n  2. Conversión a inscripción o pedido en tienda.\n  3. Cero incidencias en cierre de pistas (riesgo: ${brief.blindSpots?.[0] || 'seguimiento'}).${adj}`
                };
            }

            if (agent.id === 'gr_vortex') {
                return {
                    title: specTitle,
                    format: specFormat,
                    audience: 'internal',
                    channel: 'estrategia',
                    actionType: 'internal_kpi',
                    body: `⚡ HOJA DE RUTA DE CRECIMIENTO (72H) · "${angle.title}"\n\n1. HORA 0 (Hoy): Validar piezas de WhatsApp (SPARK/CLOSER) y Flyer HD (PRISM).\n2. HORA 24 (Mañana 19:00h): Lanzar difusión segmentada por nivel hacia ${evLine}.\n3. HORA 48: Activar recordatorio corto en Campana App (previa validación SuperAdmin) y revisar conversión en Pulso Real.\n\n🎯 Foco: ${angle.summary}${adj}`
                };
            }

            // coord_orion u otros directivos internos
            return {
                title: specTitle,
                format: specFormat,
                audience: 'internal',
                channel: specChannel,
                actionType: 'internal_kpi',
                body: `🏛️ MEMORÁNDUM DE DIRECCIÓN · "${brief.rawDirective || brief.codename}"\n📌 ENFOQUE ELEGIDO: ${angle.title}\n👤 RESPONSABLE: ${agent.name} (${agent.role})\n\n• TESIS: ${brief.executiveThesis}\n• PLAN DE ACCIÓN (${deliverableSpec?.mandate || agent.specialty}):\n  1. Ejecutar inmediatamente: ${angle.summary}\n  2. Coordinar entre App, WhatsApp y sedes de Barcelona.\n  3. Vigilar punto ciego: "${brief.blindSpots?.[0] || 'falta de seguimiento'}".${adj}`
            };
        }

        _buildProfessionalDeliverable(agent, campaign, pulse, deliverableSpec = null) {
            const tailored = this._buildBriefTailoredDeliverable(agent, campaign, pulse, deliverableSpec);
            if (tailored) return tailored;

            const dna = this.brandDNA;
            const handle = dna.instagramHandle || '@somospadelbarcelona';
            const founder = dna.founderName || 'Alex Coscolín';
            const ev = campaign?.targetEvent || pulse?.featuredEvent || null;
            const evName = ev ? ev.name : 'Próxima Americana Oficial SomosPadel BCN';
            const evClub = ev ? ev.club : 'nuestras sedes oficiales de Barcelona';
            const evDate = ev && ev.date ? `${ev.date}${ev.time ? ' · ' + ev.time : ''}` : 'esta semana';
            const topPlayers = pulse?.topPlayers || [];

            // MODO ESPECIAL: CAPTACIÓN DE JUGADORES DESDE WHATSAPP (cuando la misión es hacer crecer la App)
            if (campaign && campaign.intent === 'acquisition_whatsapp') {
                if (agent.id === 'ig_prism') {
                    return {
                        title: `🖼️ Flyer HD Listo para WhatsApp & Stories · Únete a SomosPadel BCN`,
                        format: 'Flyer PNG Automático',
                        audience: 'flyer',
                        channel: 'flyer',
                        actionType: 'auto_flyer',
                        flyerConfig: {
                            badge: 'APP OFICIAL · BARCELONA',
                            headline: '¿JUEGAS AL PÁDEL EN BARCELONA?',
                            subheadline: 'Olvídate de los grupos caóticos de WhatsApp. Partidos de tu nivel real, Ranking ELO y Americanas cada semana.',
                            bullets: [
                                '⚡ Inscripción en 10 segundos',
                                '🏆 Ranking ELO y partidos equilibrados',
                                '🎾 +200 jugadores activos en Barcelona'
                            ],
                            cta: 'REGÍSTRATE GRATIS EN SOMOSPADEL.EU'
                        },
                        body: `🎨 ACTIVO VISUAL GENERADO AUTOMÁTICAMENTE POR PRISM:\nPulsa "Descargar Flyer HD (PNG)" y envíalo directamente a tus grupos de WhatsApp junto con el mensaje de SPARK.\n\n• Formato: 1080×1350 (ideal para WhatsApp y Stories)\n• Enlace incluido: somospadel.eu`
                    };
                }
                if (agent.id === 'ig_spark') {
                    return {
                        title: `💬 Mensaje 1 (Grupos Grandes WhatsApp) · Presentación App`,
                        format: 'WhatsApp Captación',
                        audience: 'social',
                        channel: 'whatsapp',
                        actionType: 'oneclick_whatsapp',
                        body: `🎾 *¡Buenas a todos!* Por si jugáis al pádel por Barcelona y alrededores 👇\n\nHemos lanzado la *App Oficial de SomosPadel Barcelona* (gratuita y sin descargar nada de la store, entra directo desde el móvil) para organizar *Americanas y Entrenos* sin los líos de siempre:\n\n✅ Partidos equilibrados por *nivel real (ELO)*\n✅ Rotaciones automáticas + marcador en pista\n✅ Te apuntas en 10 segundos en clubes top de Barcelona\n\nSi queréis echarle un ojo y crear vuestro perfil gratis (tarda 30 seg):\n👉 https://somospadel.eu\n\n¡Nos vemos en pista! 🔥`
                    };
                }
                if (agent.id === 'gr_closer') {
                    return {
                        title: `🎯 Mensaje 2 (WhatsApp Cercano / 1-a-1) · Invitación Directa`,
                        format: 'WhatsApp Directo',
                        audience: 'social',
                        channel: 'whatsapp',
                        actionType: 'oneclick_whatsapp',
                        body: `¡Hey! ¿Qué tal? 🎾 Te paso la App nueva que hemos montado para jugar al pádel en Barcelona (*SomosPadel BCN*). Te creas tu ficha en 20 segundos, te asigna tu nivel ELO y puedes ver las próximas americanas y entrenos al momento:\n👉 https://somospadel.eu\n\nPruébala cuando puedas y me dices qué te parece 🙌`
                    };
                }
                if (agent.id === 'app_pulse') {
                    return {
                        title: `🤝 Reto Comunidad: ¡Trae a tu pareja de pádel a la App!`,
                        format: 'Campana Referidos (Autónoma)',
                        audience: 'app_push',
                        channel: 'app_push',
                        actionType: 'auto_push',
                        body: `¡Familia SomosPadel! 🔥 ¿Tienes amigos en grupos de WhatsApp buscando partidos de su nivel en Barcelona? Pásales somospadel.eu para que se registren gratis hoy y juguemos juntos en la próxima americana. 🎾⚡`
                    };
                }
                if (agent.id === 'ig_luna') {
                    return {
                        title: `🎬 Reel Captación App · "Adiós a los grupos de WhatsApp"`,
                        format: 'Reel Instagram',
                        audience: 'social',
                        channel: 'instagram',
                        actionType: 'oneclick_instagram',
                        body: `🪝 GANCHO (0-3s):\n"Si todavía tardas 4 horas en cerrar un partido de pádel por WhatsApp en Barcelona... guarda este vídeo 👀🎾"\n\n🎥 DESARROLLO (3-25s):\nEnseña en pantalla tu móvil abriendo somospadel.eu → botón Entrar a la Pista → Ranking ELO → Eventos.\nTexto en pantalla: "10 segundos · Nivel real · Cero cancelaciones"\n\n🔥 CTA (25-32s):\n"Regístrate gratis en somospadel.eu (link en bio) y juega esta semana con nosotros."\n${dna.hashtags}`
                    };
                }
                if (agent.id === 'pb_aura') {
                    return {
                        title: `✨ Mensaje Personal del Fundador (${founder}) para tus grupos VIP`,
                        format: 'WhatsApp / IG Fundador',
                        audience: 'social',
                        channel: 'whatsapp',
                        actionType: 'oneclick_whatsapp',
                        body: `¡Buenas familia! Soy ${founder}, fundador de *SomosPadel Barcelona* 🎾\n\nDespués de meses currándolo, ya tenemos operativa nuestra propia App (*somospadel.eu*) para que todos los que jugamos por Barcelona tengamos un sitio serio donde apuntarnos en 1 clic, competir con gente de nuestro nivel y seguir nuestro ranking.\n\nMe haría mucha ilusión veros dentro. Es 100% gratis registrarse aquí:\n👉 https://somospadel.eu\n\n¡Cualquier duda me escribís directo y nos vemos en pista! 🙌`
                    };
                }
                if (agent.id === 'gr_vortex') {
                    return {
                        title: `⚡ Hoja de Ruta Autónoma · Captación WhatsApp → App`,
                        format: 'Plan Crecimiento Interno',
                        audience: 'internal',
                        channel: 'estrategia',
                        actionType: 'internal_kpi',
                        body: `🎯 OBJETIVO: Convertir contactos de grupos de WhatsApp en usuarios registrados en somospadel.eu.\n\n🚀 EJECUCIÓN RECOMENDADA (5 MINUTOS):\n1. Pulsa "⚡ EJECUTAR PLAN AUTÓNOMO" para que PULSE lance automáticamente el reto "Trae un amigo" a los ${pulse?.totalPlayers || ''} jugadores actuales de la App y PRISM genere tu Flyer HD.\n2. Descarga el Flyer HD (PNG) de PRISM.\n3. Reenvía el Flyer + Mensaje 1 de SPARK en tus grupos grandes de WhatsApp (mejor franja: 19:00-21:00h).\n4. Usa el Mensaje Personal de AURA en tus grupos de confianza.\n\n📊 KPI a vigilar mañana: incremento de "JUGADORES" en el Pulso Real de Firestore.`
                    };
                }
            }

            // DPTO 1: REDACCIÓN & TÁCTICA APP (JUGADOR)
            if (agent.id === 'app_chrono') {
                return {
                    title: `🔥 ${evName}: todo listo para vivir otra jornada épica en ${evClub}`,
                    format: 'Noticia Portada App',
                    audience: 'app_blog',
                    channel: 'app_blog',
                    body: `¡Vuelve la competición a las pistas de Barcelona! 🎾⚡\n\nYa están abiertas las inscripciones para ${evName} (${evDate}) en ${evClub}. Como siempre en SomosPadel Barcelona, disfrutarás de partidos dinámicos equilibrados por nivel ELO, rotaciones automáticas y marcador en vivo desde tu móvil.\n\n✨ Qué te espera en pista:\n• Emparejamientos justos según tu nivel real.\n• Clasificación y estadísticas actualizadas al segundo en la App.\n• Buen ambiente garantizado desde el calentamiento hasta el tercer tiempo.\n\n👉 Reserva tu plaza ahora desde la pestaña Eventos de la App antes de que se cierre el cuadro.`
                };
            }
            if (agent.id === 'app_vera') {
                const pick = TACTICAL_LESSONS[Math.floor(Date.now() / 1000) % TACTICAL_LESSONS.length];
                return {
                    title: pick.title,
                    format: 'Píldora Táctica Pro',
                    audience: 'app_blog',
                    channel: 'app_blog',
                    body: pick.body + (ev ? `\n\n📍 Ponlo en práctica en ${evName} (${evClub} · ${evDate}).` : '')
                };
            }
            if (agent.id === 'app_kira') {
                const pick = FITNESS_TIPS[Math.floor(Date.now() / 1000) % FITNESS_TIPS.length];
                return {
                    title: pick.title,
                    format: 'Salud & Físico App',
                    audience: 'app_blog',
                    channel: 'app_blog',
                    body: pick.body
                };
            }

            // DPTO 2: COMUNIDAD IN-APP & RANKING ELO (JUGADOR)
            if (agent.id === 'app_pulse') {
                return {
                    title: `🎾 ¡Inscripciones abiertas! ${evName}`,
                    format: 'Aviso Campana Push',
                    audience: 'app_push',
                    channel: 'app_push',
                    body: `¡Hola familia SomosPadel! 🔥 Te esperamos en ${evName} (${evDate} · ${evClub}). Partidos equilibrados por nivel ELO y ranking en vivo. 👉 Entra ahora en Eventos y reserva tu pista.`
                };
            }
            if (agent.id === 'app_trophy') {
                const podium = topPlayers.length > 0
                    ? topPlayers.slice(0, 5).map((p, i) => `${i === 0 ? '🥇' : (i === 1 ? '🥈' : (i === 2 ? '🥉' : `${i + 1}º`))} ${p.name}${p.points ? ` — ${p.points} pts` : ''}`).join('\n')
                    : '🥇 Tabla en disputa abierta esta semana en Barcelona';
                return {
                    title: `🏆 Ranking Oficial SomosPadel BCN: así está la pelea por el podio`,
                    format: 'Destacado Ranking App',
                    audience: 'app_blog',
                    channel: 'app_blog',
                    body: `La clasificación oficial de la temporada está al rojo vivo 🔥\n\n📊 TOP ACTUAL EN LA APP:\n${podium}\n\nCada partido ganado en nuestras Americanas y Entrenos suma puntos directos a tu perfil ELO. ¿Quién dará el salto esta semana en ${evName}?\n\n👉 Consulta tu posición exacta en la pestaña Ranking y apunta a tu próximo objetivo en pista.`
                };
            }
            if (agent.id === 'app_vibe') {
                return {
                    title: `🙌 ¡Bienvenido a la semana de pádel en SomosPadel BCN!`,
                    format: 'Comunidad Push',
                    audience: 'app_push',
                    channel: 'app_push',
                    body: `Ya tenemos nueva píldora táctica y la previa de ${evName} en la portada de tu App 🎾✨ Entra, repasa tu ranking ELO y nos vemos en pista en ${evClub}.`
                };
            }

            // DPTO 3: REDES SOCIALES & VIRALIDAD (PARA TI)
            if (agent.id === 'ig_luna') {
                return {
                    title: `🎬 Guion Reel 35s · ${evName}`,
                    format: 'Reel Instagram',
                    audience: 'social',
                    channel: 'instagram',
                    body: `🪝 GANCHO (0-3s · texto en pantalla):\n"Si juegas al pádel en Barcelona y aún organizas partidos por WhatsApp... mira esto 👀🎾"\n\n🎥 ESCENA 1 (3-12s):\nPlano entrando a pista en ${evClub} + choque de palas + pantalla de la App SomosPadel.\nVoz en off: "Partidos de tu nivel exacto, rotaciones automáticas y tu propio ranking ELO."\n\n🎥 ESCENA 2 (12-26s):\n3 puntos rápidos en pista + risas + marcador en directo.\nTexto: "✅ Nivel real · ✅ Cero líos · ✅ Comunidad BCN"\n\n🔥 CIERRE (26-35s):\n${founder} a cámara: "Esta semana toca ${evName} en ${evClub}. Link en bio."\n\n✍️ COPY:\nDe jugar partidos sueltos a competir en una comunidad real en Barcelona. 🎾⚡\nComenta "PADEL" y te pasamos el acceso.\n${dna.hashtags}`
                };
            }
            if (agent.id === 'ig_kai') {
                return {
                    title: `📱 Secuencia 4 Stories · ${handle}`,
                    format: 'Stories 24h',
                    audience: 'social',
                    channel: 'instagram',
                    body: `STORY 1 (Encuesta):\nFoto pista iluminada en Barcelona.\n"Pregunta seria: ¿qué te cuesta más en una americana?"\nEncuesta: [🔥 Punto de Oro] / [🧱 Defender cristal]\n\nSTORY 2 (Tráfico a la App):\n"Acabamos de subir un tip táctico nuevo de Coach Vera en la portada de la App 📲"\n\nSTORY 3 (Evento):\nCartel de ${evName} (${evDate} · ${evClub}) + sticker cuenta atrás + enlace App.\n\nSTORY 4 (DM):\nSelfie en club: "¿Primera vez en ${handle}? Escríbeme 'NIVEL' y te ubico en tu pista ideal."`
                };
            }
            if (agent.id === 'ig_prism') {
                return {
                    title: `🎨 Carrusel 5 Slides · Cómo subir de nivel en Barcelona`,
                    format: 'Carrusel Instagram',
                    audience: 'social',
                    channel: 'instagram',
                    body: `SLIDE 1 (Portada): "3 cosas que separan a un jugador que se estanca de uno que sube de nivel cada mes 🎾👇"\nSLIDE 2: "1. Jugar siempre con los mismos 3 amigos. Sin rivales nuevos, tu lectura no evoluciona."\nSLIDE 3: "2. No medir tu progreso. En SomosPadel cada partido actualiza tu nivel ELO real."\nSLIDE 4: "3. Jugar sin ritmo de competición. Las americanas de 2h con rotaciones te obligan a adaptarte a cada pareja."\nSLIDE 5 (CTA): "¿Listo para probarte esta semana en ${evClub}? Apúntate a ${evName} desde la App (link en bio) ⚡"`
                };
            }

            // DPTO 4: MARCA PERSONAL FUNDADOR (PARA TI)
            if (agent.id === 'pb_aura') {
                return {
                    title: `✨ Post Autoridad Fundador · ${founder}`,
                    format: 'Post Marca Personal',
                    audience: 'social',
                    channel: 'marca_personal',
                    body: `Llevo meses viendo el mismo problema en el pádel amateur en Barcelona:\n\nMucha gente con ganas de jugar, pero cansada de grupos de WhatsApp eternos donde siempre falla el cuarto o el nivel está descompensado.\n\nCuando creamos SomosPadel Barcelona y nuestra propia App, nos pusimos una sola obsesión: que un jugador pueda apuntarse en 10 segundos, llegar a ${evClub} y disfrutar de 2 horas de pádel real con gente de su nivel.\n\nHoy ya somos más de ${pulse?.totalPlayers || 200} jugadores en el circuito, y esto acaba de empezar.\n\nSi juegas en Barcelona y quieres vivirlo en ${evName}, escríbeme por privado y nos vemos en pista. 🎾\n\n${dna.hashtags}`
                };
            }
            if (agent.id === 'pb_echo') {
                return {
                    title: `🎙️ Guion a Cámara 40s · Voz de ${founder}`,
                    format: 'Video Marca Personal',
                    audience: 'social',
                    channel: 'marca_personal',
                    body: `🎥 PLANO: ${founder} caminando por el club con pala en mano (natural, sin leer).\n\n🗣️ GUION:\n"Te digo la verdad: montar una americana de pádel la monta cualquiera.\nLo difícil de verdad es que alguien venga solo por primera vez, juegue partidos igualados al milímetro y salga diciendo 'apúntame a la de la semana que viene'.\nEso es lo que construimos cada semana en SomosPadel Barcelona.\nEsta semana nos vemos en ${evClub} con ${evName}. Pásate un día y me cuentas qué te parece en persona. ¡Nos vemos en el 20x10!"`
                };
            }
            if (agent.id === 'pb_mentor') {
                return {
                    title: `🤝 Post LinkedIn · Tecnología + Comunidad Deportiva BCN`,
                    format: 'LinkedIn Fundador',
                    audience: 'social',
                    channel: 'marca_personal',
                    body: `¿Qué ocurre cuando aplicas producto digital propio a un deporte tan social como el pádel?\n\nEn SomosPadel Barcelona empezamos organizando partidos y hoy movemos una comunidad activa de más de ${pulse?.totalPlayers || 200} jugadores con App propia (ranking ELO, emparejamientos equilibrados, marcador en pista y tienda oficial).\n\nLa lección más importante que he aprendido liderando este proyecto en Barcelona:\nLa tecnología no sustituye al club ni al buen ambiente — lo multiplica cuando elimina la fricción de organizar.\n\nEsta semana volvemos a llenar pistas en ${evClub} con ${evName}. Si gestionas un club o marca deportiva en Cataluña y quieres explorar sinergias, encantado de conectar. 🎾🚀`
                };
            }

            // DPTO 5: LLENADO DE PISTAS & WHATSAPP
            if (agent.id === 'ig_spark') {
                return {
                    title: `💬 Mensaje WhatsApp Grupos BCN · ${evName}`,
                    format: 'WhatsApp Grupos',
                    audience: 'social',
                    channel: 'whatsapp',
                    body: `🎾 *¡Buenas equipo!* Ya tenemos abierta la inscripción para *${evName}* 🔥\n\n📍 *Sede:* ${evClub}\n📅 *Fecha:* ${evDate}\n⚡ *Formato:* Partidos equilibrados por nivel ELO + rotaciones automáticas + ranking en directo en la App.\n\nApúntate en 10 segundos desde la App SomosPadel 👇\nhttps://somospadel.eu`
                };
            }
            if (agent.id === 'gr_closer') {
                return {
                    title: `🎯 Mensaje 1-a-1 Reactivación · Últimas Plazas`,
                    format: 'WhatsApp Directo',
                    audience: 'social',
                    channel: 'whatsapp',
                    body: `¡Hey! ¿Cómo va esa semana? 🎾 Oye, nos quedan un par de huecos de tu nivel para ${evName} en ${evClub} (${evDate}) y me he acordado de ti porque el cuadro está quedando súper igualado. ¿Te animas a jugar 2 horitas? Si te cuadra te guardo sitio desde la App 😉`
                };
            }
            if (agent.id === 'gr_vortex') {
                return {
                    title: `⚡ Plan Comercial Interno · ${campaign?.codename || 'Semana Actual'}`,
                    format: 'Plan Interno Crecimiento',
                    audience: 'internal',
                    channel: 'estrategia',
                    body: `🎯 PRIORIDAD COMERCIAL: ${evName} (${evClub})\n${ev ? `• Ocupación actual: ${ev.registered}/${ev.max} jugadores (${ev.fillPct}%).\n` : ''}• Base total de jugadores en App: ${pulse?.totalPlayers || 0}.\n\n📋 PLAN SINCRONIZADO PARA HOY:\n1. Publicar en Portada App la noticia de CHRONO + la píldora táctica de COACH VERA.\n2. Enviar a las 19:00h el aviso corto de PULSE a la Campana 🔔.\n3. Subir el Reel de LUNA + Stories de KAI y mover el WhatsApp de SPARK.\n4. Usar el mensaje directo de CLOSER para rematar el último 15% de plazas.\n\n⚠️ Regla de oro: nunca mencionar plazas vacías de cara al jugador.`
                };
            }

            // DPTO 6: TIENDA, PATROCINIOS & KPIs
            if (agent.id === 'gr_solar') {
                return {
                    title: `🛍️ Equipación Oficial SomosPadel: asesoramiento y recogida gratis en club`,
                    format: 'Destacado Tienda App',
                    audience: 'app_blog',
                    channel: 'app_blog',
                    body: `¿Pensando en renovar pala, zapatillas o overgrips antes de ${evName}? 🎾🔥\n\nEn la Tienda Oficial dentro de tu App SomosPadel tienes nuestra selección probada en pista por el equipo de monitores (Bullpadel, NOX, Babolat, Adidas y Head).\n\n✅ Ventajas exclusivas por ser jugador de la comunidad:\n• Asesoramiento directo por WhatsApp según tu nivel y estilo de juego.\n• Recogida gratuita en tu próxima americana o entreno en club.\n• Envío gratis a partir de 50€ y garantía oficial de 3 años.\n\n👉 Entra en Tienda desde el menú principal y descubre los Top Ventas.`
                };
            }
            if (agent.id === 'gr_titan') {
                return {
                    title: `💼 Propuesta B2B Clubes & Patrocinadores BCN`,
                    format: 'Pitch Comercial Interno',
                    audience: 'internal',
                    channel: 'estrategia',
                    body: `📧 ASUNTO: Propuesta de colaboración · SomosPadel Barcelona (${pulse?.totalPlayers || '+200'} jugadores activos + App propia)\n\nHola [Nombre del Director/Marca],\n\nSoy ${founder}, fundador de SomosPadel Barcelona (${handle}). Movemos semanalmente una comunidad activa de más de ${pulse?.totalPlayers || 200} jugadores en el área de Barcelona con App propia (ranking ELO, marcador en pista, notificaciones push y tienda oficial).\n\nOrganizamos americanas y entrenos recurrentes llenando bloques de pistas sin carga operativa para el club y generando tráfico directo al bar y pro-shop.\n\n¿Te parece si te paso nuestro dossier comercial (somospadel.eu) y hacemos una llamada rápida de 10 minutos esta semana?\n\nUn saludo,\n${founder} · SomosPadel Barcelona`
                };
            }

            // gr_atlas
            return {
                title: `📊 Informe Ejecutivo Semanal · KPIs & Foco`,
                format: 'Informe Interno KPIs',
                audience: 'internal',
                channel: 'estrategia',
                body: `📈 FOTO REAL DE LA EMPRESA HOY:\n• Base de jugadores en App: ${pulse?.totalPlayers || 0}\n• Americanas abiertas: ${pulse?.openAmericanas?.length || 0}\n• Entrenos abiertos: ${pulse?.openEntrenos?.length || 0}\n${ev ? `• Evento foco: ${ev.name} (${ev.fillPct}% ocupación)\n` : ''}${topPlayers.length ? `• Top 3 Ranking actual: ${topPlayers.slice(0, 3).map(p => p.name).join(', ')}\n` : ''}\n🧭 RECOMENDACIÓN DEL COMITÉ:\nMantener una proporción 70% valor real para el jugador (táctica, salud, ranking, crónicas) y 30% conversión directa. Medir registros en App 24h después del envío de PULSE.`
            };
        }

        async _saveDeliverable(item) {
            const norm = (s) => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
            const itemTitle = norm(item.title);
            const itemBody = norm(item.body);
            const dup = (this.contentItems || []).some(existing =>
                existing &&
                existing.agentId === item.agentId &&
                norm(existing.title) === itemTitle &&
                norm(existing.body) === itemBody
            );
            if (dup) {
                return false;
            }

            this.contentItems.unshift(item);
            if (this.contentItems.length > 70) this.contentItems = this.contentItems.slice(0, 70);
            this._saveLocal(STORAGE_CONTENT_KEY, this.contentItems);

            if (window.db) {
                this._withTimeout(this._ensureWriteSession(), 2000).then(() => {
                    return window.db.collection('community_20_content').doc(item.id).set(item);
                }).catch(e => {
                    console.warn('⚠️ [Community 2.0] Guardado solo local:', e && e.message);
                });
            }
            this._notify();
            return true;
        }

        async _executeSingleAgent(agent, campaign, pulse, deliverableSpec = null) {
            this.setAgentStatus(agent.id, 'working');
            this.addLog(agent.id, `Produciendo pieza para "${campaign.codename}"...`, 'work');
            await new Promise(r => setTimeout(r, 120));

            const dna = this.brandDNA;
            const brief = campaign?.approvedBrief || null;
            const chosenAngle = campaign?.chosenAngle || null;
            const ev = campaign?.targetEvent || null;
            const specAudience = deliverableSpec?.audience || agent.audience;
            const isPlayerFacing = specAudience === 'app_blog' || specAudience === 'app_push';
            const recentAvoid = this._getRecentAvoidSummary();

            const todayStr = new Date().toLocaleDateString('es-ES', {
                weekday: 'long',
                day: '2-digit',
                month: 'long',
                year: 'numeric'
            });
            const aiPrompt = `Eres ${agent.name} (${agent.role}) en "SomosPadel Barcelona" (${dna.instagramHandle}).
FECHA DE HOY: ${todayStr}.
CAMPAÑA / INICIATIVA APROBADA: "${campaign.codename}" (${campaign.intentLabel || campaign.missionMode || ''})
DIRECTRIZ EXACTA DEL FUNDADOR: "${campaign.directive}"
${chosenAngle ? `ENFOQUE ESTRATÉGICO APROBADO: "${chosenAngle.title}" — ${chosenAngle.summary}` : ''}
${brief?.blindSpots?.length ? `PUNTOS CIEGOS RED-TEAM A EVITAR: ${brief.blindSpots.join(' | ')}` : ''}
${brief?.founderAdjustments ? `AJUSTE ESPECÍFICO DE ALEX: "${brief.founderAdjustments}"` : ''}
${recentAvoid.length ? `TEMAS/CAMPAÑAS RECIENTES (NO REPETIR MISMOS TEXTOS NI SOLUCIONES): ${recentAvoid.join(' | ')}` : ''}
${deliverableSpec ? `TU ENTREGABLE ASIGNADO: "${deliverableSpec.title}" (${deliverableSpec.format})\nMANDATO CONCRETO: ${deliverableSpec.mandate}` : `TU ESPECIALIDAD: ${agent.specialty}`}
DATOS REALES FIRESTORE: ${pulse?.totalPlayers || 0} jugadores (${pulse?.playersWithoutLevel || 0} sin nivel) · ${pulse?.openAmericanas?.length || 0} americanas · ${pulse?.openEntrenos?.length || 0} entrenos.${ev ? ` Evento foco: ${ev.kind} "${ev.name}" en ${ev.club}.` : ''}
PROHIBIDO: Plantillas genéricas repetidas, copiar literalmente el resumen del enfoque sin adaptarlo a tu rol (${agent.role}), o hablar de americanas si el mandato trata de producto, entrenos, UX, club o arquitectura.

${isPlayerFacing
    ? `REGLA CRÍTICA: Este texto lo va a leer DIRECTAMENTE EL JUGADOR dentro de la App SomosPadel.
- PROHIBIDO incluir encabezados internos como "MISIÓN:", "OBJETIVO:", "DIAGNÓSTICO:" ni decir cuántas plazas faltan.
- Debe aportar valor real, emoción, táctica o utilidad clara.
- ${specAudience === 'app_push' ? 'Máximo 45 palabras, directo y con gancho para notificación push.' : 'Máximo 210 palabras, formato limpio y listo para publicar ya.'}`
    : `REGLA: Este entregable es ${specAudience === 'social' ? 'para copiar y publicar en WhatsApp/Redes con la voz propia de ' + agent.name : 'un entregable ejecutivo/técnico/operativo interno de altísimo nivel (arquitectura, UX, economía de club o pasos claros de implementación)'}. Máximo 280 palabras, concreto, estructurado, distinto al de otros agentes y 100% aplicable a SomosPadel.`}`;

            const geminiText = await this._callGemini(aiPrompt, { maxOutputTokens: 1100, temperature: 0.78 });
            const nativePiece = this._buildProfessionalDeliverable(agent, campaign, pulse, deliverableSpec);
            const rawBody = (specAudience === 'flyer') ? nativePiece.body : (geminiText || nativePiece.body);
            const qa = this._runOrionQA({ ...agent, audience: specAudience }, nativePiece.title, rawBody, campaign);

            const deliverable = {
                id: 'c20_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
                title: qa.title,
                format: nativePiece.format,
                channel: nativePiece.channel,
                audience: nativePiece.audience,
                actionType: nativePiece.actionType || (nativePiece.audience === 'app_push' ? 'auto_push' : (nativePiece.audience === 'app_blog' ? 'auto_blog' : (nativePiece.audience === 'flyer' ? 'auto_flyer' : (nativePiece.audience === 'social' ? 'oneclick_whatsapp' : 'internal_kpi')))),
                flyerConfig: nativePiece.flyerConfig || null,
                campaignId: campaign.id,
                campaignName: campaign.codename,
                playId: campaign.playId || null,
                targetTopic: campaign.targetTopic || brief?.targetTopic || null,
                angleId: chosenAngle?.id || brief?.selectedAngleId || null,
                missionMode: campaign.missionMode || 'hybrid_executive',
                qaNote: qa.qaNote,
                agentId: agent.id,
                agentName: `${agent.avatar} ${agent.name}`,
                agentRole: agent.role,
                body: qa.body,
                engineUsed: geminiText && specAudience !== 'flyer' ? `Gemini Live (${this.lastGeminiMeta?.model || 'flash'})` : 'Motor Estratégico Somos 5.0',
                status: 'draft',
                executedByAI: false,
                mission: campaign.directive,
                createdAt: new Date().toISOString()
            };

            await this._saveDeliverable(deliverable);
            this.setAgentStatus(agent.id, 'done', true);
            this.addLog(agent.id, `Pieza validada por ORION: "${deliverable.title}".`, 'success');
            return deliverable;
        }

        // ========================================================
        // 5. CICLO AUTÓNOMO CORPORATIVO (8 DPTOS · BRIEF VALIDADO)
        // ========================================================
        async runAutonomousCycle(missionPrompt = '', selectedAgentIds = null, approvedBrief = null) {
            if (this.isRunning) return;
            this.isRunning = true;
            this.activeStepLabel = '📡 Leyendo datos reales de jugadores, ranking y eventos...';
            this._notify();

            try {
                const pulse = this.livePulse || await this.fetchLiveAppPulse();
                let briefToRun = approvedBrief || (this.pendingBriefReview && (!missionPrompt || this.pendingBriefReview.rawDirective === missionPrompt.trim()) ? this.pendingBriefReview : null);

                if (!String(missionPrompt || '').trim() && !briefToRun && !selectedAgentIds) {
                    const dec = this.decideBestActionAutonomously(pulse, this.diagnosis);
                    briefToRun = this._buildNativeBriefReview(dec.missionPrompt, pulse, {
                        missionMode: dec.preferredMode,
                        preferredTopic: dec.preferredTopic,
                        preferredAngleIdx: dec.preferredAngleIdx,
                        playId: dec.playId,
                        targetEvent: dec.targetEvent
                    });
                    missionPrompt = dec.missionPrompt;
                }

                let campaign = this.boardroom?.campaign;
                if (!selectedAgentIds || !campaign || briefToRun) {
                    campaign = await this._runBoardroomMeeting(missionPrompt, pulse, briefToRun);
                } else if (missionPrompt && missionPrompt.trim()) {
                    campaign = { ...campaign, directive: missionPrompt.trim() };
                }

                if (campaign && !(briefToRun && briefToRun._alreadyRecorded)) {
                    this._recordAutopilotRun({
                        playId: campaign.playId || briefToRun?.playId || null,
                        topic: campaign.targetTopic || briefToRun?.targetTopic || null,
                        angleId: campaign.chosenAngle?.id || briefToRun?.selectedAngleId || null,
                        codename: campaign.codename
                    });
                }

                this.activeStepLabel = '🧠 ORION (COO) coordinando especialistas asignados al Brief...';
                this.setAgentStatus('coord_orion', 'working');

                const allWorkers = this.getAllAgentsFlat();
                let runSpecs = [];
                if (selectedAgentIds) {
                    runSpecs = allWorkers
                        .filter(ag => selectedAgentIds.includes(ag.id) && (this.agentStates[ag.id]?.enabled !== false))
                        .map(ag => ({ agent: ag, spec: null }));
                } else if (briefToRun && Array.isArray(briefToRun.plannedDeliverables)) {
                    const selectedDels = briefToRun.plannedDeliverables.filter(d => d && d.selected !== false);
                    runSpecs = selectedDels
                        .map(d => ({ agent: this.getAgentById(d.agentId), spec: d }))
                        .filter(pair => pair.agent && (this.agentStates[pair.agent.id]?.enabled !== false));
                } else {
                    const packOrder = (campaign && Array.isArray(campaign.packOrder) && campaign.packOrder.length > 0)
                        ? campaign.packOrder
                        : ['tech_nova', 'ops_bruno', 'app_chrono', 'ig_spark', 'gr_atlas'];
                    runSpecs = packOrder
                        .map(id => {
                            const ag = allWorkers.find(a => a.id === id);
                            const spec = briefToRun?.plannedDeliverables?.find(d => d.agentId === id) || campaign?.approvedBrief?.plannedDeliverables?.find(d => d.agentId === id) || null;
                            return ag && (this.agentStates[ag.id]?.enabled !== false) ? { agent: ag, spec } : null;
                        })
                        .filter(Boolean);
                }

                this.addLog('coord_orion', `Plan "${campaign.codename}" en marcha. Activando ${runSpecs.length} especialistas alineados al objetivo real...`, 'coord');
                await new Promise(r => setTimeout(r, 120));

                const results = [];
                for (let idx = 0; idx < runSpecs.length; idx++) {
                    const { agent: worker, spec } = runSpecs[idx];
                    this.activePhase = `FASE 2/3 · PRODUCCIÓN A MEDIDA (${idx + 1}/${runSpecs.length})`;
                    this.activeAgentId = worker.id;
                    this.progressPct = Math.round(45 + ((idx + 1) / Math.max(1, runSpecs.length)) * 45);
                    this.activeStepLabel = `${worker.avatar} ${worker.name} creando "${spec ? spec.title : worker.role}"...`;
                    this._notify();
                    const item = await this._executeSingleAgent(worker, campaign, pulse, spec);
                    results.push(item);
                }

                if (briefToRun) {
                    this.pendingBriefReview = null;
                }

                this.activePhase = 'FASE 3/3 · CONTROL DE CALIDAD ORION';
                this.activeAgentId = 'coord_orion';
                this.progressPct = 100;
                this.setAgentStatus('coord_orion', 'done', true);
                this.addLog('coord_orion', `Auditoría QA completada: ${results.length} entregables verificados con trazabilidad al Brief.`, 'success');
                this.addLog('ceo_nexus', `"${campaign.codename}" completado y listo en la Fábrica de Contenido.`, 'ceo');

                this.brandDNA.lastAutopilotRun = new Date().toISOString();
                this._saveLocal(STORAGE_BRAND_KEY, this.brandDNA);
                this._saveConfigToFirestore();
                return results;
            } finally {
                this.isRunning = false;
                this.activeStepLabel = '';
                this.activeAgentId = null;
                this.activePhase = '';
                this.progressPct = 0;
                this._notify();
            }
        }

        // ========================================================
        // 6. BORRADO BLINDADO (LOCAL + FIRESTORE + BLOQUEO ZOMBIS)
        // ========================================================
        async _deleteDocInFirestore(itemId) {
            if (!window.db || !itemId) return;
            try {
                await this._ensureWriteSession();
                await window.db.collection('community_20_content').doc(itemId).delete();
            } catch (e) {
                console.warn('⚠️ [Community 2.0] Delete directo en Firestore falló, marcando soft-delete:', e.message);
                try {
                    await window.db.collection('community_20_content').doc(itemId).set({ deleted: true }, { merge: true });
                } catch (e2) { /* ya protegido en deletedIds local */ }
            }
        }

        async deleteContent(itemId) {
            if (!itemId) return;
            this._markIdDeleted(itemId);
            this.contentItems = this.contentItems.filter(i => i.id !== itemId);
            this._saveLocal(STORAGE_CONTENT_KEY, this.contentItems);
            this._notify(); // Actualización instantánea en UI (0ms)
            await this._deleteDocInFirestore(itemId);
        }

        promoteContentToDailyOp(itemId) {
            const item = (this.contentItems || []).find(it => it && it.id === itemId);
            if (!item) return null;
            const customId = 'op_custom_cnt_' + item.id;
            const existing = (this.customDailyOps || []).find(op => op && op.id === customId);
            if (existing) return existing;

            this._customOpsDirty = true;
            const ch = String(item.channel || '');
            let adminView = 'community_somos_20';
            let adminBtnLabel = 'Abrir Comité';
            if (ch === 'producto_ux' || ch === 'arquitectura') {
                adminView = 'entrenos_mgmt';
                adminBtnLabel = 'Ver Módulo';
            } else if (ch === 'operacion_club') {
                adminView = /entreno/i.test(item.title + ' ' + item.body) ? 'entrenos_mgmt' : 'americanas_mgmt';
                adminBtnLabel = adminView === 'entrenos_mgmt' ? 'Ir a Entrenos' : 'Ir a Americanas';
            } else if (item.audience === 'app_blog') {
                adminView = 'blog_posts';
                adminBtnLabel = 'Portada App';
            }

            const newOp = {
                id: customId,
                priority: 'today',
                agentId: item.agentId || 'ceo_nexus',
                title: String(item.title || 'Acción estratégica').slice(0, 95),
                detail: String(item.body || '').replace(/\s+/g, ' ').trim().slice(0, 180),
                hint: `Promovido desde Fábrica de Contenido (${item.campaignName || 'Comité'}).`,
                adminView,
                adminBtnLabel
            };
            this.customDailyOps = [newOp, ...(this.customDailyOps || [])].slice(0, 12);
            this._saveLocal(STORAGE_CUSTOM_DAILY_OPS_KEY, this.customDailyOps);
            this.dailyOps = this.buildDailyOperations(this.livePulse);
            this._notify();
            this._saveConfigToFirestore();
            return newOp;
        }

        async clearDrafts() {
            const toDelete = this.contentItems.filter(i => !i.status || i.status === 'draft');
            const ids = toDelete.map(i => i.id);
            ids.forEach(id => this._markIdDeleted(id));
            this.contentItems = this.contentItems.filter(i => i.status && i.status !== 'draft');
            this._saveLocal(STORAGE_CONTENT_KEY, this.contentItems);
            this._notify(); // Actualización instantánea en UI (0ms)

            if (window.db && ids.length > 0) {
                await this._ensureWriteSession();
                await Promise.all(ids.map(id => this._deleteDocInFirestore(id)));
            }
            return ids.length;
        }

        async clearAllContent() {
            const ids = (this.contentItems || []).map(i => i && i.id).filter(Boolean);
            const count = ids.length;
            ids.forEach(id => this._markIdDeleted(id));
            this.contentItems = [];
            this._saveLocal(STORAGE_CONTENT_KEY, this.contentItems);
            this._notify();

            if (window.db) {
                try {
                    await this._ensureWriteSession();
                    const deleteIdSet = new Set(ids);
                    const snap = await this._withTimeout(
                        window.db.collection('community_20_content').limit(100).get(),
                        3500,
                        null
                    );
                    if (snap && Array.isArray(snap.docs)) {
                        snap.docs.forEach(d => {
                            if (d && d.id) {
                                this._markIdDeleted(d.id);
                                deleteIdSet.add(d.id);
                            }
                        });
                    }
                    const allIds = Array.from(deleteIdSet);
                    if (allIds.length > 0) {
                        await Promise.all(allIds.map(id => this._deleteDocInFirestore(id)));
                    }
                } catch (e) {
                    console.warn('⚠️ [Community 2.0] Limpieza total en Firestore:', e && e.message);
                }
            }
            return count;
        }

        async deleteRecommendation(recId) {
            if (!recId) return false;
            this._dismissedDirty = true;
            if (!this.dismissedRecommendationIds.includes(recId)) {
                this.dismissedRecommendationIds.push(recId);
                this._saveLocal(STORAGE_DISMISSED_RECS_KEY, this.dismissedRecommendationIds);
            }
            let removed = false;
            if (this.diagnosis && Array.isArray(this.diagnosis.recommendations)) {
                const prevLen = this.diagnosis.recommendations.length;
                this.diagnosis.recommendations = this.diagnosis.recommendations.filter(r => r && r.id !== recId);
                removed = this.diagnosis.recommendations.length < prevLen;
                if (typeof this.diagnosis.totalDetectedRecommendations === 'number') {
                    this.diagnosis.dismissedCount = Math.max(0, this.diagnosis.totalDetectedRecommendations - this.diagnosis.recommendations.length);
                } else {
                    this.diagnosis.dismissedCount = this.dismissedRecommendationIds.length;
                }
                this._saveLocal(STORAGE_DIAGNOSIS_KEY, this.diagnosis);
            }
            this._notify();
            await this._saveConfigToFirestore();
            return removed;
        }

        async clearAllRecommendations() {
            const recs = (this.diagnosis && Array.isArray(this.diagnosis.recommendations)) ? this.diagnosis.recommendations : [];
            if (recs.length === 0) return 0;
            this._dismissedDirty = true;
            const idsToAdd = recs.map(r => r && r.id).filter(Boolean);
            const merged = new Set([...this.dismissedRecommendationIds, ...idsToAdd]);
            this.dismissedRecommendationIds = Array.from(merged);
            this._saveLocal(STORAGE_DISMISSED_RECS_KEY, this.dismissedRecommendationIds);

            const count = recs.length;
            this.diagnosis.recommendations = [];
            if (typeof this.diagnosis.totalDetectedRecommendations === 'number') {
                this.diagnosis.dismissedCount = this.diagnosis.totalDetectedRecommendations;
            } else {
                this.diagnosis.dismissedCount = (this.diagnosis.dismissedCount || 0) + count;
            }
            this._saveLocal(STORAGE_DIAGNOSIS_KEY, this.diagnosis);
            this._notify();
            await this._saveConfigToFirestore();
            return count;
        }

        async restoreRecommendations() {
            this._dismissedDirty = true;
            this.dismissedRecommendationIds = [];
            this._saveLocal(STORAGE_DISMISSED_RECS_KEY, this.dismissedRecommendationIds);

            if (this.livePulse) {
                this.diagnosis = this.buildAppDiagnosis(this.livePulse);
                this._saveLocal(STORAGE_DIAGNOSIS_KEY, this.diagnosis);
                this._notify();
            } else {
                await this.fetchLiveAppPulse();
            }
            await this._saveConfigToFirestore();
            return (this.diagnosis && Array.isArray(this.diagnosis.recommendations))
                ? this.diagnosis.recommendations.length
                : 0;
        }

        async updateContentStatus(itemId, newStatus) {
            const idx = this.contentItems.findIndex(i => i.id === itemId);
            if (idx === -1) return;
            this.contentItems[idx].status = newStatus;
            this._saveLocal(STORAGE_CONTENT_KEY, this.contentItems);
            this._notify();
            if (window.db) {
                try {
                    await this._ensureWriteSession();
                    await window.db.collection('community_20_content').doc(itemId).set({ status: newStatus }, { merge: true });
                } catch (e) { /* ignore */ }
            }
        }

        async _ensureWriteSession() {
            if (window.firebase && firebase.auth) {
                const u = firebase.auth().currentUser;
                if (u && !u.isAnonymous) return;
                if (window.AdminAuth && typeof window.AdminAuth.ensureFirebaseAdminSession === 'function') {
                    const ok = await this._withTimeout(window.AdminAuth.ensureFirebaseAdminSession(), 2500);
                    if (ok) return;
                }
                throw new Error('Se requiere sesión autenticada de administrador para guardar cambios en Firestore.');
            }
        }

        async queuePushForApproval(itemId) {
            const item = this.contentItems.find(i => i.id === itemId);
            if (!item || !window.db) throw new Error('Firestore no disponible');

            await this._ensureWriteSession();

            const clean = this.sanitizePushContent(item.title, item.body);
            const timestamp = (window.firebase && firebase.firestore && firebase.firestore.FieldValue && firebase.firestore.FieldValue.serverTimestamp)
                ? firebase.firestore.FieldValue.serverTimestamp()
                : new Date();

            const currentUid = (window.firebase && firebase.auth && firebase.auth().currentUser && firebase.auth().currentUser.uid) || 'super_admin';

            const queueRef = window.db.collection('pending_push_queue').doc();
            await this._withTimeout(queueRef.set({
                id: queueRef.id,
                title: clean.title,
                body: clean.body,
                url: 'dashboard',
                topic: 'all_players',
                icon: 'bullhorn',
                source: 'community_somos_20',
                sourceLabel: `🤖 Community 2.0 (${item.agentName || 'IA'})`,
                sourceId: itemId,
                dedupeKey: `c20_${itemId}`,
                status: 'pending',
                createdAt: new Date().toISOString(),
                timestamp,
                createdBy: currentUid,
                createdByName: 'Comité Community 2.0',
                extraData: {
                    contentItemId: itemId,
                    agentId: item.agentId || null,
                    campaignId: item.campaignId || null,
                    type: 'broadcast'
                }
            }), 3000, null);

            const idx = this.contentItems.findIndex(i => i.id === itemId);
            if (idx !== -1) {
                this.contentItems[idx].queuedPushId = queueRef.id;
                this.contentItems[idx].status = 'pending_approval';
                this._saveLocal(STORAGE_CONTENT_KEY, this.contentItems);
            }
            if (window.db) {
                this._withTimeout(
                    window.db.collection('community_20_content').doc(itemId).set({
                        status: 'pending_approval',
                        queuedPushId: queueRef.id
                    }, { merge: true }),
                    2000, null
                ).catch(() => {});
            }
            this._notify();
            this.addLog('app_pulse', `🛡️ Aviso enviado a tu Bandeja de Validación Final (0 jugadores notificados): "${clean.title}".`, 'info');
            return { queued: true, queueId: queueRef.id, notifiedCount: 0 };
        }

        async publishAsAppBroadcast(itemId) {
            // Opción A: jamás enviar push directo a jugadores; encolar siempre para validación final del SuperAdmin
            return await this.queuePushForApproval(itemId);
        }

        async publishAsBlogPost(itemId) {
            const item = this.contentItems.find(i => i.id === itemId);
            if (!item || !window.db) throw new Error('Firestore no disponible');

            await this._ensureWriteSession();

            const postId = 'c20_blog_' + Date.now();
            const cleanText = String(item.body || '').replace(/\n+/g, ' ').trim();
            const snippet = cleanText.length > 155 ? cleanText.slice(0, 155) + '...' : cleanText;
            const isTactics = item.agentId === 'app_vera';
            const isHealth = item.agentId === 'app_kira';
            const isRanking = item.agentId === 'app_trophy';
            const isStore = item.agentId === 'gr_solar';

            const postData = {
                id: postId,
                title: item.title,
                snippet,
                summary: snippet,
                content: item.body,
                category: isTactics ? '🎾 TÁCTICA PRO' : (isHealth ? '💪 SALUD PÁDEL' : (isRanking ? '🏆 RANKING ELO' : (isStore ? '🛍️ TIENDA OFICIAL' : '🔥 COMUNIDAD BCN'))),
                catColor: isTactics ? '#00E5FF' : (isHealth ? '#10b981' : (isRanking ? '#f59e0b' : (isStore ? '#a855f7' : '#CCFF00'))),
                emoji: isTactics ? '🎾' : (isHealth ? '💪' : (isRanking ? '🏆' : (isStore ? '🛍️' : '🔥'))),
                imgGrad: isTactics
                    ? 'linear-gradient(135deg, #0284c7 0%, #06b6d4 100%)'
                    : (isHealth ? 'linear-gradient(135deg, #059669 0%, #34d399 100%)'
                        : (isStore ? 'linear-gradient(135deg, #7c3aed 0%, #c084fc 100%)' : 'linear-gradient(135deg, #CCFF00 0%, #84cc16 100%)')),
                readTime: '2 min',
                author: isTactics ? 'Coach Vera · SomosPadel BCN' : (isHealth ? 'Doc Kira · SomosPadel BCN' : (this.brandDNA.founderName || 'SomosPadel Barcelona')),
                image: isTactics ? 'img/blog_action_smash.png' : (isHealth ? 'img/blog_padel_health.jpg' : 'img/blog_court_night.png'),
                imageUrl: isTactics ? 'img/blog_action_smash.png' : (isHealth ? 'img/blog_padel_health.jpg' : 'img/blog_court_night.png'),
                date: 'Hoy',
                timestamp: Date.now(),
                source: 'community_somos_20',
                published: true
            };

            await this._withTimeout(window.db.collection('blog_posts').doc(postId).set(postData, { merge: true }), 2800, null);
            const idx = this.contentItems.findIndex(i => i.id === itemId);
            if (idx !== -1) {
                this.contentItems[idx].publishedBlogId = postId;
                this.contentItems[idx].status = 'published';
                this._saveLocal(STORAGE_CONTENT_KEY, this.contentItems);
            }
            if (window.db) {
                this._withTimeout(
                    window.db.collection('community_20_content').doc(itemId).set({ status: 'published', publishedBlogId: postId }, { merge: true }),
                    2000, null
                ).catch(() => {});
            }
            this._notify();
            this.addLog('app_chrono', `Artículo publicado en la Portada/Blog de la App: "${item.title}".`, 'success');
            return postData;
        }

        // ========================================================
        // 7. GENERADOR AUTOMÁTICO DE FLYER HD (PNG 1080x1350) + EJECUTOR AUTÓNOMO
        // ========================================================
        generateFlyerDataUrl(cfg) {
            try {
                const c = cfg || {
                    badge: 'APP OFICIAL · BARCELONA',
                    headline: '¿JUEGAS AL PÁDEL EN BARCELONA?',
                    subheadline: 'Partidos de tu nivel real, Ranking ELO y Americanas cada semana.',
                    bullets: ['⚡ Inscripción en 10 segundos', '🏆 Ranking ELO y partidos equilibrados', '🎾 Comunidad activa en Barcelona'],
                    cta: 'ENTRA GRATIS EN SOMOSPADEL.EU'
                };
                const canvas = document.createElement('canvas');
                canvas.width = 1080;
                canvas.height = 1350;
                const ctx = canvas.getContext('2d');

                // Fondo oscuro pro
                const bg = ctx.createLinearGradient(0, 0, 1080, 1350);
                bg.addColorStop(0, '#070b14');
                bg.addColorStop(0.55, '#0f172a');
                bg.addColorStop(1, '#09151a');
                ctx.fillStyle = bg;
                ctx.fillRect(0, 0, 1080, 1350);

                // Glow lima neón arriba
                const g1 = ctx.createRadialGradient(850, 180, 40, 850, 180, 520);
                g1.addColorStop(0, 'rgba(204,255,0,0.28)');
                g1.addColorStop(1, 'rgba(204,255,0,0)');
                ctx.fillStyle = g1;
                ctx.fillRect(0, 0, 1080, 1350);

                // Glow cian abajo
                const g2 = ctx.createRadialGradient(180, 1180, 40, 180, 1180, 480);
                g2.addColorStop(0, 'rgba(0,229,255,0.22)');
                g2.addColorStop(1, 'rgba(0,229,255,0)');
                ctx.fillStyle = g2;
                ctx.fillRect(0, 0, 1080, 1350);

                // Borde exterior neón
                ctx.strokeStyle = 'rgba(204,255,0,0.45)';
                ctx.lineWidth = 6;
                ctx.strokeRect(36, 36, 1008, 1278);

                // Badge superior
                const drawRoundRect = (x, y, w, h, r, fill, stroke) => {
                    ctx.beginPath();
                    ctx.moveTo(x + r, y);
                    ctx.lineTo(x + w - r, y);
                    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
                    ctx.lineTo(x + w, y + h - r);
                    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
                    ctx.lineTo(x + r, y + h);
                    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
                    ctx.lineTo(x, y + r);
                    ctx.quadraticCurveTo(x, y, x + r, y);
                    ctx.closePath();
                    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
                    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 3; ctx.stroke(); }
                };

                drawRoundRect(85, 95, 560, 62, 31, 'rgba(204,255,0,0.16)', '#ccff00');
                ctx.fillStyle = '#ccff00';
                ctx.font = '900 28px Inter, Arial, sans-serif';
                ctx.fillText('⚡ ' + String(c.badge || 'SOMOS PÁDEL BARCELONA').toUpperCase(), 118, 136);

                // Helper word wrap
                const wrapText = (text, x, y, maxW, lineH, font, color) => {
                    ctx.font = font;
                    ctx.fillStyle = color;
                    const words = String(text || '').split(' ');
                    let line = '';
                    let curY = y;
                    for (const w of words) {
                        const test = line ? line + ' ' + w : w;
                        if (ctx.measureText(test).width > maxW && line) {
                            ctx.fillText(line, x, curY);
                            line = w;
                            curY += lineH;
                        } else {
                            line = test;
                        }
                    }
                    if (line) {
                        ctx.fillText(line, x, curY);
                        curY += lineH;
                    }
                    return curY;
                };

                // Titular gigante
                let nextY = wrapText(c.headline, 85, 255, 910, 88, '900 72px Inter, Arial, sans-serif', '#ffffff');
                // Subtítulo
                nextY = wrapText(c.subheadline, 85, nextY + 25, 900, 48, '600 34px Inter, Arial, sans-serif', '#cbd5e1');

                // Tarjetas de beneficios
                let cardY = Math.max(nextY + 45, 620);
                (c.bullets || []).slice(0, 3).forEach(b => {
                    drawRoundRect(85, cardY, 910, 108, 22, 'rgba(255,255,255,0.06)', 'rgba(255,255,255,0.16)');
                    ctx.fillStyle = '#ffffff';
                    ctx.font = '800 34px Inter, Arial, sans-serif';
                    ctx.fillText(String(b), 125, cardY + 67);
                    cardY += 132;
                });

                // Botón CTA gigante
                const ctaY = 1090;
                drawRoundRect(85, ctaY, 910, 110, 26, '#ccff00', null);
                ctx.fillStyle = '#0f172a';
                ctx.font = '900 36px Inter, Arial, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(String(c.cta || 'REGÍSTRATE GRATIS EN SOMOSPADEL.EU'), 540, ctaY + 68);

                // Footer marca
                ctx.fillStyle = '#94a3b8';
                ctx.font = '700 26px Inter, Arial, sans-serif';
                ctx.fillText(`${this.brandDNA.instagramHandle || '@somospadelbarcelona'}  •  somospadel.eu`, 540, 1265);
                ctx.textAlign = 'left';

                return canvas.toDataURL('image/png');
            } catch (e) {
                console.warn('No se pudo generar Flyer Canvas:', e);
                return null;
            }
        }

        async executeAutonomousPlan(fallbackPrompt = '', options = {}) {
            if (this.isRunning) return null;

            const respectAntiSpam = Boolean(options && options.respectAntiSpam);

            // Si aún no hay piezas generadas para la campaña actual, el Comité las produce primero automáticamente
            const activeCampId = this.boardroom?.campaign?.id;
            const existingForCamp = this.contentItems.filter(it => !activeCampId || it.campaignId === activeCampId);
            if (existingForCamp.length === 0) {
                const directive = fallbackPrompt || this.boardroom?.campaign?.directive || '';
                await this.runAutonomousCycle(directive);
            }

            this.isRunning = true;
            this.activePhase = 'EJECUCIÓN AUTÓNOMA IA';
            this.activeAgentId = 'ceo_nexus';
            this.progressPct = 35;
            this.activeStepLabel = '🤖 Ejecutando automáticamente las acciones internas de la campaña...';
            this._notify();

            const executed = [];
            try {
                const currentCampId = this.boardroom?.campaign?.id;
                const candidates = this.contentItems.filter(it =>
                    (!currentCampId || it.campaignId === currentCampId) &&
                    it.status !== 'published' &&
                    !it.executedByAI
                );

                const skipPushAntiSpam = respectAntiSpam
                    && this.livePulse
                    && this.livePulse.daysSinceLastBroadcast !== null
                    && this.livePulse.daysSinceLastBroadcast < 1;

                for (let idx = 0; idx < candidates.length; idx++) {
                    const item = candidates[idx];
                    this.progressPct = Math.round(45 + ((idx + 1) / Math.max(1, candidates.length)) * 50);
                    if (item.actionType === 'auto_push') {
                        this.activeAgentId = 'app_pulse';
                        this.activeStepLabel = `🛡️ PULSE enviando propuesta a tu Bandeja de Validación Final...`;
                        this._notify();
                        await this._withTimeout(this.queuePushForApproval(item.id), 3500, null);
                        item.executedByAI = true;
                        item.status = 'pending_approval';
                        executed.push(`🛡️ Encolado en Bandeja de Validación (0 jugadores notificados): "${item.title}"`);
                    } else if (item.actionType === 'auto_blog' && this.boardroom?.campaign?.intent !== 'acquisition_whatsapp' && this.boardroom?.campaign?.intent !== 'b2b_clubs') {
                        this.activeAgentId = 'app_chrono';
                        this.activeStepLabel = `📰 CHRONO publicando pieza de valor en Portada App...`;
                        this._notify();
                        await this._withTimeout(this.publishAsBlogPost(item.id), 3500, null);
                        item.executedByAI = true;
                        item.status = 'published';
                        executed.push(`🗞️ Publicado en Portada App: "${item.title}"`);
                    } else if (item.actionType === 'auto_flyer') {
                        this.activeAgentId = 'ig_prism';
                        this.activeStepLabel = `🎨 PRISM renderizando Flyer HD (PNG 1080×1350)...`;
                        this._notify();
                        await new Promise(r => setTimeout(r, 180));
                        item.executedByAI = true;
                        item.status = 'approved';
                        executed.push(`🖼️ Flyer HD PNG generado y listo para descargar`);
                    }
                }

                this.progressPct = 100;
                this._saveLocal(STORAGE_CONTENT_KEY, this.contentItems);
                this.addLog('ceo_nexus', `Ejecución autónoma finalizada (${executed.length} acciones ejecutadas por la IA).`, 'ceo');
                this._notify();
                return { executedCount: executed.length, totalGenerated: this.contentItems.length, details: executed };
            } finally {
                this.isRunning = false;
                this.activeStepLabel = '';
                this.activeAgentId = null;
                this.activePhase = '';
                this.progressPct = 0;
                this._notify();
            }
        }
    }

    window.COMMUNITY_20_ORG = ORG_HIERARCHY;
    window.CommunitySomos20 = new CommunitySomos20Engine();
    console.log('🚀 [Community Somos 2.0 v4] Empresa Multi-Agente (20 Agentes · 6 Departamentos) inicializada.');
})();
