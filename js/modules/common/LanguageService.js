/**
 * SomosPadel BCN — Selector de Idioma Integral ES / CAT
 * Traduce textos visibles y placeholders en tiempo real con MutationObserver sin alterar datos internos.
 */
(function () {
    const APP_I18N = {
        es: {
            nav_home: 'Inicio',
            nav_americanas: 'Americanas',
            nav_entrenos: 'Entrenos',
            nav_equipos: 'Equipos',
            nav_ranking: 'Ranking',
            nav_tienda: 'Tienda',
            nav_perfil: 'Perfil',
            btn_messages: 'Mensajes',
            btn_notifications: 'Notificaciones'
        },
        ca: {
            nav_home: 'Inici',
            nav_americanas: 'Americanes',
            nav_entrenos: 'Entrenaments',
            nav_equipos: 'Equips',
            nav_ranking: 'Rànquing',
            nav_tienda: 'Botiga',
            nav_perfil: 'Perfil',
            btn_messages: 'Missatges',
            btn_notifications: 'Notificacions'
        }
    };

    // Frases ordenadas de más largas a más cortas para evitar reemplazos parciales
    const CA_PHRASE_REPLACEMENTS = [
        ['Torneos continuos con rotación de pista y puntos', 'Tornejos continus amb rotació de pista i punts'],
        ['¡Activas ahora! Reserva tu plaza en los próximos torneos.', 'Actives ara! Reserva la teva plaça als pròxims tornejos.'],
        ['Alejandro lidera el ranking. Consulta las posiciones y puntos.', 'Alejandro lidera el rànquing. Consulta les posicions i punts.'],
        ['Tira suave a los pies del rival al subir para forzar un globo cómodo.', 'Tira suau als peus del rival en pujar per forçar un globus còmode.'],
        ['Accesos rápidos y asistente en vivo', 'Accessos ràpids i assistent en directe'],
        ['Pregunta por americanas, plazas, nivel o sede...', 'Pregunta per americanes, places, nivell o seu...'],
        ['¡Tócame para saber más! 🎾', "Toca'm per saber-ne més! 🎾"],
        ['¿Buscas tu próxima americana? ¡Púlsame! 👀', "Busques la teva pròxima americana? Prem-me! 👀"],
        ['Prometo no tirarte un globo... ¡clícame! 😄', "Prometo no tirar-te un globus... clica'm! 😄"],
        ['¿Cómo vas en el ranking? ¡Te lo chivo! 🏆', "Com vas al rànquing? T'ho xivo! 🏆"],
        ['¡Eh! Todo SomosPadel a 1 clic ⚡', 'Ei! Tot SomosPadel a 1 clic ⚡'],
        ['¡Estás inscrito! Ver mi plaza', 'Estàs inscrit! Veure la meva plaça'],
        ['Inscribirme (Playtomic)', "Inscriure'm (Playtomic)"],
        ['Ideal para tu nivel', 'Ideal per al teu nivell'],
        ['Lista de espera', "Llista d'espera"],
        ['PLAZA CONFIRMADA', 'PLAÇA CONFIRMADA'],
        ['¡ESTÁS INSCRITO!', 'ESTÀS INSCRIT!'],
        ['¡Tienes plaza!', 'Tens plaça!'],
        ['Próximas americanas', 'Pròximes americanes'],
        ['Próximos entrenos', 'Pròxims entrenaments'],
        ['Mis inscripciones', 'Les meves inscripcions'],
        ['Entrenos abiertos', 'Entrenaments oberts'],
        ['Mi nivel y ranking', 'El meu nivell i rànquing'],
        ['ACCESO DIRECTO', 'ACCÉS DIRECTE'],
        ['EN DIRECTO', 'EN DIRECTE'],
        ['Pistas Centrales', 'Pistes Centrals'],
        ['Líder Semanal', 'Líder Setmanal'],
        ['Mis Mensajes', 'Els meus Missatges'],
        ['Centro de Notificaciones', 'Centre de Notificacions'],
        ['Ver Torneos', 'Veure Tornejos'],
        ['Ver plaza', 'Veure plaça'],
        ['Plaza reservada', 'Plaça reservada'],
        ['TU PRÓXIMA CITA CONFIRMADA', 'LA TEVA PRÒXIMA CITA CONFIRMADA'],
        ['en tu nivel', 'del teu nivell'],
        ['¡Últimas ', 'Últimes '],
        ['¡Hola, ', 'Hola, '],
        ['NAVIDAD', 'NADAL'],
        ['Americanas', 'Americanes'],
        ['AMERICANAS', 'AMERICANES'],
        ['Entrenos', 'Entrenaments'],
        ['ENTRENOS', 'ENTRENAMENTS'],
        ['Equipos', 'Equips'],
        ['EQUIPOS', 'EQUIPS'],
        ['Torneos', 'Tornejos'],
        ['TORNEOS', 'TORNEJOS'],
        ['Torneo', 'Torneig'],
        ['TORNEO', 'TORNEIG'],
        ['Ranking', 'Rànquing'],
        ['RANKING', 'RÀNQUING'],
        ['Tienda', 'Botiga'],
        ['TIENDA', 'BOTIGA'],
        ['Mensajes', 'Missatges'],
        ['Notificaciones', 'Notificacions'],
        ['Partidos', 'Partits'],
        ['PARTIDOS', 'PARTITS'],
        ['Partido', 'Partit'],
        ['Inicio', 'Inici'],
        ['INICIO', 'INICI'],
        ['Nivel ', 'Nivell '],
        ['Racha ', 'Ratxa '],
        ['Racha', 'Ratxa'],
        ['Victorias %', 'Victòries %'],
        ['inscritos', 'inscrits'],
        ['libres', 'lliures'],
        ['Completo', 'Complet'],
        ['Abierto', 'Obert'],
        ['Inscribirme', "Inscriure'm"],
        ['CARTEL', 'CARTELL'],
        ['Próximamente', 'Pròximament'],
        ['Siguiente:', 'Següent:'],
        ['Avisos', 'Avisos']
    ];

    let currentAppLang = 'es';
    let isTranslatingDom = false;
    let langObserver = null;
    let langObserverTimer = null;

    function translateTextEsToCa(text) {
        if (!text || !text.trim()) return text;
        let out = text;
        for (let i = 0; i < CA_PHRASE_REPLACEMENTS.length; i++) {
            const [es, ca] = CA_PHRASE_REPLACEMENTS[i];
            if (out.includes(es)) {
                out = out.split(es).join(ca);
            }
        }
        return out;
    }

    function translateSubtree(root, lang) {
        if (!root || isTranslatingDom) return;
        isTranslatingDom = true;
        try {
            const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
                acceptNode(node) {
                    const parent = node.parentElement;
                    if (!parent) return NodeFilter.FILTER_REJECT;
                    const tag = parent.tagName;
                    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'TEXTAREA' || tag === 'SVG') {
                        return NodeFilter.FILTER_REJECT;
                    }
                    if (parent.closest('[data-i18n]') || parent.closest('#lang-toggle-btn')) {
                        return NodeFilter.FILTER_REJECT;
                    }
                    if (!node.nodeValue || !node.nodeValue.trim()) {
                        return NodeFilter.FILTER_REJECT;
                    }
                    return NodeFilter.FILTER_ACCEPT;
                }
            });

            const nodes = [];
            let n;
            while ((n = walker.nextNode())) nodes.push(n);

            for (let i = 0; i < nodes.length; i++) {
                const node = nodes[i];
                if (lang === 'ca') {
                    if (node.__origEsText === undefined) {
                        node.__origEsText = node.nodeValue;
                    }
                    const translated = translateTextEsToCa(node.__origEsText);
                    if (node.nodeValue !== translated) {
                        node.nodeValue = translated;
                    }
                } else if (node.__origEsText !== undefined) {
                    if (node.nodeValue !== node.__origEsText) {
                        node.nodeValue = node.__origEsText;
                    }
                }
            }

            const inputs = root.querySelectorAll ? root.querySelectorAll('input[placeholder]') : [];
            inputs.forEach(inp => {
                if (lang === 'ca') {
                    if (inp.dataset.origEsPlaceholder === undefined) {
                        inp.dataset.origEsPlaceholder = inp.getAttribute('placeholder') || '';
                    }
                    const tr = translateTextEsToCa(inp.dataset.origEsPlaceholder);
                    if (inp.getAttribute('placeholder') !== tr) {
                        inp.setAttribute('placeholder', tr);
                    }
                } else if (inp.dataset.origEsPlaceholder !== undefined) {
                    inp.setAttribute('placeholder', inp.dataset.origEsPlaceholder);
                }
            });
        } finally {
            isTranslatingDom = false;
        }
    }

    function ensureLangObserver() {
        if (langObserver || typeof MutationObserver === 'undefined') return;
        langObserver = new MutationObserver(() => {
            if (currentAppLang !== 'ca' || isTranslatingDom) return;
            clearTimeout(langObserverTimer);
            langObserverTimer = setTimeout(() => {
                if (currentAppLang === 'ca') {
                    translateSubtree(document.body, 'ca');
                }
            }, 60);
        });
        if (document.body) {
            langObserver.observe(document.body, { childList: true, subtree: true, characterData: true });
        }
    }

    function applyAppLanguage(lang) {
        const code = lang === 'ca' ? 'ca' : 'es';
        currentAppLang = code;
        const dict = APP_I18N[code];
        document.documentElement.lang = code;

        document.querySelectorAll('[data-i18n]').forEach(el => {
            const key = el.getAttribute('data-i18n');
            if (dict[key]) el.textContent = dict[key];
        });

        const btn = document.getElementById('lang-toggle-btn');
        if (btn) {
            btn.textContent = code === 'ca' ? 'CAT' : 'ES';
            btn.classList.toggle('is-cat', code === 'ca');
        }

        translateSubtree(document.body, code);
        ensureLangObserver();
    }

    function toggleAppLanguage() {
        const current = localStorage.getItem('somospadel_lang') || 'es';
        const next = current === 'es' ? 'ca' : 'es';
        localStorage.setItem('somospadel_lang', next);
        window.PlayerView?.haptic?.(15);
        applyAppLanguage(next);
    }

    window.toggleAppLanguage = toggleAppLanguage;
    window.applyAppLanguage = applyAppLanguage;

    function bootLang() {
        const saved = localStorage.getItem('somospadel_lang');
        applyAppLanguage(saved === 'ca' ? 'ca' : 'es');
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bootLang);
    } else {
        bootLang();
    }
})();
