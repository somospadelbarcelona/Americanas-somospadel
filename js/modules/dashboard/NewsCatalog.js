/**
 * NewsCatalog.js - Catálogo Masivo y Fototeca Curada para SomosPadel Journal
 * Multiplica por 100 el abanico de contenidos eliminando repeticiones de noticias y fotografías.
 */
(function () {
    'use strict';

    const PHOTO_LIBRARY = {
        // Pistas panorámicas profesionales de cristal, moqueta azul e iluminación nocturna
        courts: [
            'img/blog/padel_night_tournament.jpg',
            'img/blog/padel_training_clinic.jpg',
            'img/pista_padel_azul.png',
            'img/blog_court_night.png',
            'img/americana-mixed.png',
            'img/americana-night.png',
            'img/americana-pro.png'
        ],
        // Palas de carbono, pelotas amarillas sobre moqueta, overgrips y equipación
        material: [
            'img/blog/padel_carbon_macro.jpg',
            'img/blog_racket_ball.png',
            'img/blog_ball_glass.png',
            'img/americana-pro.png',
            'img/sudadera.jpg'
        ],
        // Acción de juego en pista: smash en suspensión, volea cortada, choque de palas
        action: [
            'img/blog/padel_volley_net.jpg',
            'img/blog/padel_sunset_smash.jpg',
            'img/blog/padel_training_clinic.jpg',
            'img/blog_padel_twister_team.jpg',
            'img/blog_action_smash.png',
            'img/padel-event.jpg',
            'img/blog_ball_glass.png'
        ],
        // Salud, fisioterapia de pádel, calentamiento y prevención de lesiones
        health: [
            'img/blog/padel_warmup_health.jpg',
            'img/blog_padel_health.jpg',
            'img/blog/padel_hydration_bench.jpg',
            'img/blog_padel_nutrition.jpg',
            'img/blog_action_smash.png'
        ],
        // Nutrición deportiva, sales, hidratación y energía en descansos de americana
        nutrition: [
            'img/blog/padel_hydration_bench.jpg',
            'img/blog_padel_nutrition.jpg',
            'img/blog_club_lounge.png',
            'img/blog_padel_health.jpg'
        ],
        // Psicología de pista: concentración en punto de oro, guardia en el resto y química de pareja
        mental: [
            'img/blog/padel_doubles_team.jpg',
            'img/blog/padel_sunset_smash.jpg',
            'img/blog_player_victory.png',
            'img/blog_padel_twister_team.jpg',
            'img/blog_ball_glass.png'
        ],
        // Comunidad, Fair Play, compañerismo y choque de palas en la red
        community: [
            'img/blog/padel_doubles_team.jpg',
            'img/blog_padel_twister_team.jpg',
            'img/blog_club_lounge.png',
            'img/blog_player_victory.png'
        ],
        // Torneos, trofeos de campeonato, podiums y medallas de americana
        tournaments: [
            'img/blog/padel_night_tournament.jpg',
            'img/blog/padel_sunset_smash.jpg',
            'img/blog_padel_trophy.jpg',
            'img/padel-event.jpg',
            'img/blog_player_victory.png',
            'img/americana-night.png',
            'img/americana-pro.png',
            'img/pista_padel_azul.png'
        ]
    };

    // Pool aplanado y único para deduplicación masiva
    const ALL_PHOTOS = Array.from(new Set([
        ...PHOTO_LIBRARY.courts,
        ...PHOTO_LIBRARY.material,
        ...PHOTO_LIBRARY.action,
        ...PHOTO_LIBRARY.health,
        ...PHOTO_LIBRARY.nutrition,
        ...PHOTO_LIBRARY.mental,
        ...PHOTO_LIBRARY.community,
        ...PHOTO_LIBRARY.tournaments
    ]));

    // Prompts fotográficos 100% de pádel para generación de imágenes siempre nuevas cada día
    const AI_PHOTO_PROMPTS = {
        courts: [
            'photorealistic wide angle sports photography of modern blue glass padel court in Barcelona at golden sunset, dramatic stadium lighting, crisp turf, no text',
            'cinematic architectural shot of indoor blue padel courts with neon lime LED lighting and reflections on tempered glass walls, ultra sharp sports magazine style, no text',
            'aerial dynamic view of outdoor blue padel club courts in sunny Barcelona with players rallying, vivid Mediterranean sky, 8k sports photography, no text'
        ],
        action: [
            'dynamic action sports photography of athletic padel player hitting a sharp forehand volley at the net, motion blur on yellow padel ball, blue indoor court, dramatic lighting, no text',
            'padel player leaping mid-air for an explosive overhead smash remate inside glass padel court, sunset rays, crisp sports photojournalism, no text',
            'low angle intense shot of padel player executing a sliced bandeja against glass wall, blue artificial turf, stadium floodlights, no text'
        ],
        material: [
            'macro studio sports photography of modern carbon fiber padel racket and three fresh neon yellow padel balls on blue padel turf, dramatic rim lighting, no text',
            'close up of textured 3D carbon padel racket face with yellow ball bouncing off glass wall, sharp focus bokeh background, sports magazine photography, no text',
            'flat lay luxury padel gear on court bench, carbon racket, fresh white overgrip, padel clay court shoes and pressurized ball tube, crisp lighting, no text'
        ],
        health: [
            'athletic padel player doing dynamic shoulder mobility warm-up with resistance band next to blue glass padel court, morning sunlight, fitness editorial photography, no text',
            'sports physiotherapy and leg stretching routine on blue padel court sideline before tournament, authentic athletic photography, no text',
            'focused padel athlete performing footwork agility ladder warm-up beside modern padel courts, bright crisp photography, no text'
        ],
        nutrition: [
            'close up of frosted sports bottle with citrus isotonic electrolyte drink, banana, nuts and towel on padel court bench, blurred blue court behind, editorial photo, no text',
            'padel player hydrating with electrolyte bottle during changeover break beside glass padel court, sunlit outdoor club atmosphere, no text',
            'healthy pre-match sports snack and hydration setup next to padel racket bag at modern Barcelona padel club, bright natural light, no text'
        ],
        mental: [
            'focused intense close up of padel player waiting to return serve at golden point, calm determination, glass court reflections, cinematic sports portrait, no text',
            'two padel doubles teammates talking strategy and fist bumping between points on blue court, authentic sports emotion, shallow depth of field, no text',
            'padel player celebrating a crucial break point with raised fist on illuminated night padel court, dramatic stadium lights, no text'
        ],
        community: [
            'smiling mixed padel doubles partners celebrating a great rally by tapping rackets at the net, vibrant Barcelona outdoor padel club, golden hour, no text',
            'lively amateur padel tournament social gathering around illuminated blue glass courts at dusk, players cheering, warm community atmosphere, no text',
            'four friendly padel players shaking hands over the net after an exciting americana match, authentic sports photography, no text'
        ],
        tournaments: [
            'dramatic night tournament atmosphere at outdoor blue glass padel courts packed with spectators under LED floodlights, championship vibe, no text',
            'gleaming silver padel tournament trophy resting on blue court turf with padel balls and glowing stadium lights in background, editorial photography, no text',
            'championship match point rally in a packed blue glass padel arena at night, cinematic sports photography, no text'
        ]
    };

    // Banco editorial diario para generar 6+ noticias COMPLETAMENTE NUEVAS cada día del año
    const DAILY_FRESH_TEMPLATES = [
        {
            slot: 'tactica',
            category: '💡 CONSEJOS',
            catColor: '#f59e0b',
            emoji: '🎯',
            theme: 'courts',
            imgGrad: 'linear-gradient(135deg, #f59e0b 0%, #ea580c 100%)',
            angles: [
                {
                    title: 'Plan de Juego del Día: Cómo Castigar el Medio con Voleas Bajas',
                    snippet: 'Aplica la regla del embudo central hoy en pista para desarmar parejas coordinadas sin regalar ángulos.',
                    lead: 'Hoy ponemos el foco en el patrón táctico que más partidos decide en las pistas de Barcelona: presionar la línea divisoria con voleas cortadas a baja altura.',
                    drill: 'Durante el calentamiento, juega 10 bolas seguidas al centro buscando que el segundo bote muera antes de la línea de saque.',
                    coachKey: 'No busques potencia extrema en el centro: busca peso, profundidad y cero rebote en el cristal.'
                },
                {
                    title: 'Lectura del Globo Rival: Cuándo Esperar Cristal y Cuándo Volear de Aire',
                    snippet: 'Un segundo de decisión marca la diferencia entre mantener la red o regalar el contraataque.',
                    lead: 'Decidir en décimas de segundo si impactar una bandeja de aire o dejar pasar la bola al cristal de fondo separa a los jugadores reactivos de los estrategas.',
                    drill: 'Si el globo supera tu hombro de golpeo y cae detrás de tu línea de cuerpo, gira rápido y usa el cristal para salir con bajada controlada.',
                    coachKey: 'Tu regla de oro hoy: si te caes hacia atrás al pegar, esa bola era para dejarla pasar al cristal.'
                },
                {
                    title: 'El Resto Inteligente: Cómo Anular el Primer Saque a la T y al Cristal',
                    snippet: 'El 60% de los breaks empiezan con un resto profundo y sin riesgos que frena la subida del sacador.',
                    lead: 'Muchos jugadores intentan ganar el punto directamente con el resto y acumulan errores evitables. El resto profesional busca neutralizar la iniciativa rival.',
                    drill: 'Acorta el armado de la pala y bloquea usando la velocidad del servicio contrario, dirigiendo la bola a los pies del jugador que sube.',
                    coachKey: 'Un resto lento pero bajo a la cinta vale el triple que un pelotazo plano que rebota cómodo en el cristal.'
                },
                {
                    title: 'Táctica de Cobertura en Paralelo: Cierra el Hueco Cuando tu Pareja Abre Ángulo',
                    snippet: 'Muévete como un limpiaparabrisas sincronizado para que los rivales nunca encuentren pasillo libre.',
                    lead: 'En el pádel por parejas no defiendes tu mitad de pista: defiendes en función de dónde está la bola en cada instante.',
                    drill: 'Cada vez que tu compañero volee cruzado a la reja, da dos pasos inmediatos hacia el centro para cerrar el hueco del medio.',
                    coachKey: 'Si entre tu compañero y tú caben más de dos metros con los rivales cómodos, os van a pasar por el centro.'
                },
                {
                    title: 'Chiquita + Subida en Bloque: El Combo Que Roba la Red en Dos Golpes',
                    snippet: 'Cómo pasar de estar acorralado en defensa a dominar la red en apenas tres segundos.',
                    lead: 'Cuando el globo no entra por culpa del techo o del viento, la chiquita suave a los pies es tu llave maestra para desactivar la volea rival.',
                    drill: 'Tras soltar una chiquita rasa por debajo de la red, avanza dos pasos en bloque junto a tu pareja y clava el split-step antes de su impacto.',
                    coachKey: 'La chiquita sin subida no sirve de nada: es un golpe de preparación para atacar la siguiente bola alta.'
                },
                {
                    title: 'Cómo Desactivar a Rivales Que Solo Juegan Globos Altos',
                    snippet: 'Paciencia táctica, bandejas al pie y cambios de ritmo para desgastar a parejas defensivas.',
                    lead: 'Enfrentarse a una pareja que devuelve todo por arriba desespera a cualquiera que intente definir en la primera bola.',
                    drill: 'Encadena tres bandejas profundas al rincón del revés antes de apretar la cuarta bola al centro o a la reja.',
                    coachKey: 'Gana el punto por acumulación de presión: cada bandeja profunda les hace dar un paso más atrás.'
                }
            ]
        },
        {
            slot: 'clinic',
            category: '🏫 CLINIC',
            catColor: '#ec4899',
            emoji: '⚡',
            theme: 'action',
            imgGrad: 'linear-gradient(135deg, #ec4899 0%, #8b5cf6 100%)',
            angles: [
                {
                    title: 'Clinic Express: La Víbora Cortada Que Muere en la Reja',
                    snippet: 'Ajusta el punto de impacto a la altura de la sien y consigue un efecto lateral imposible de leer.',
                    lead: 'La víbora es el arma más temida en pistas rápidas cuando se ejecuta con aceleración de muñeca controlada y terminación envolvente.',
                    drill: 'Ponte de perfil rápido, señala la bola con tu mano libre y cepilla el lateral derecho de la pelota buscando profundidad al rincón.',
                    coachKey: 'La velocidad de la víbora nace de la rotación de cadera y hombro, nunca de apretar la empuñadura.'
                },
                {
                    title: 'Bajada de Pared de Derecha: Convierte Defensa en Misil Controlado',
                    snippet: 'Armado alto temprano y transferencia de peso hacia adelante para castigar globos cortos.',
                    lead: 'Cuando el globo rival rebota alto en tu cristal de fondo, tienes una oportunidad de oro para invertir el dominio del punto.',
                    drill: 'Arma la pala por encima del hombro antes del bote en cristal, flexiona piernas y acompaña el golpe hacia el pecho del rival.',
                    coachKey: 'Apunta a la cadera o al pie del voleador: es la zona más incómoda para bloquear una bajada rápida.'
                },
                {
                    title: 'Volea de Bloqueo en Red: Cómo Absorber Bolas Muy Rápidas Sin Fallar',
                    snippet: 'Ante un pelotazo rival, menos gesto es más control: usa la firmeza de la muñeca y el peso del cuerpo.',
                    lead: 'El error más frecuente frente a rivales pegadores es hacer un swing amplio en la red, llegando tarde al impacto.',
                    drill: 'Mantén la pala siempre delante del pecho, compacta el movimiento y deja que la propia velocidad de la bola haga el trabajo.',
                    coachKey: 'Una volea de bloqueo firme al centro desarma al pegador y te devuelve el mando en medio segundo.'
                },
                {
                    title: 'El Remate por 3 Liftado: Biomecánica del Arco y Punto de Impacto',
                    snippet: 'No hace falta fuerza bruta: la altura del impacto y el efecto liftado sacan la bola por la verja.',
                    lead: 'Sacar la bola por 3 metros depende mucho más de la coordinación de piernas y del cepillado ascendente que de la fuerza del brazo.',
                    drill: 'Impacta ligeramente por detrás de la cabeza con la muñeca suelta, buscando un bote profundo cerca de la línea de saque rival.',
                    coachKey: 'Si la bola bota demasiado cerca de tu red, no subirá lo suficiente tras el cristal para salir por 3.'
                },
                {
                    title: 'Salida de Doble Pared Cerrada: Giro Limpio y Globo de Rescate',
                    snippet: 'Deja de perseguir la bola en el rincón y aprende el paso de giro que te regala tiempo extra.',
                    lead: 'Las bolas que entran al rincón y abren hacia el centro son el talón de Aquiles en nivel intermedio, pero tienen una solución mecánica sencilla.',
                    drill: 'Pivota sobre el pie exterior acompañando la bola con la mirada y mantén la pala baja para levantar un globo profundo cruzado.',
                    coachKey: 'Nunca golpees de espaldas a la red: completa el giro con los pies antes de soltar la mano.'
                },
                {
                    title: 'La Dejada Sorpresa en Red: Cuándo Usarla para Romper el Partido',
                    snippet: 'El recurso técnico más elegante cuando los rivales se pegan al cristal esperando tu remate.',
                    lead: 'Cuando has obligado a los rivales a retroceder con dos bandejas profundas, una dejada suave junto a la cinta es punto prácticamente directo.',
                    drill: 'Finge el mismo armado que tu bandeja habitual y frena la cabeza de la pala en el último instante con toque cortado.',
                    coachKey: 'Usa la dejada máximo dos veces por set: su eficacia vive 100% del factor sorpresa.'
                }
            ]
        },
        {
            slot: 'torneos',
            category: '🏆 TORNEOS',
            catColor: '#CCFF00',
            emoji: '🏆',
            theme: 'tournaments',
            imgGrad: 'linear-gradient(135deg, #84cc16 0%, #15803d 100%)',
            angles: [
                {
                    title: 'Claves para Escalar a Pista 1 en tu Próxima Americana SomosPádel',
                    snippet: 'Gestión de rondas de 20 minutos, arranques en frío y cómo sumar juegos extra en el marcador.',
                    lead: 'En nuestras americanas cada minuto cuenta: empezar concentrado desde el primer saque suele decidir quién sube a Pista 1 en la ronda 2.',
                    drill: 'Aplica el pacto de 30 segundos al cambiar de pista: define lado, cobertura del centro y quién resta en punto de oro.',
                    coachKey: 'Aunque vayas 3-1 abajo, pelea cada juego hasta la bocina: un 3-2 puede darte el podio al final del torneo.'
                },
                {
                    title: 'Estrategia en Sistema Suizo: Por Qué Cada Juego Ganado Vale Doble',
                    snippet: 'Cómo gestionar el ritmo en 6 rondas express para mantenerte en el grupo de cabeza.',
                    lead: 'El formato Suizo premia la regularidad absoluta: aquí no basta con ganar partidos ajustados, hay que maximizar cada parcial.',
                    drill: 'Cuando lideres 4-1, no te relajes ni pruebes tiros de fantasía: cierra el marcador con volumen seguro al centro.',
                    coachKey: 'En 6 rondas de 20 minutos gana quien menos errores no forzados regala en los últimos 5 minutos de cada manga.'
                },
                {
                    title: 'Mentalidad Twister: Cómo Sacar la Mejor Versión de Cada Nuevo Compañero',
                    snippet: 'Adaptabilidad táctica y refuerzo positivo para liderar la clasificación individual.',
                    lead: 'Cambiar de pareja en cada ronda convierte el Twister en una prueba apasionante de inteligencia emocional y lectura rápida de pista.',
                    drill: 'En los dos primeros juegos observa cuál es el golpe favorito de tu compañero y constrúyele situaciones para que brille.',
                    coachKey: 'El mejor jugador de Twister hace que cualquiera que juegue a su lado sienta que está en su mejor día.'
                },
                {
                    title: 'Radar Competitivo: Cómo Defender tu Nivel ELO Frente a Rivales en Racha',
                    snippet: 'Analizamos qué puntos pesan más en el ranking oficial y cómo afrontar duelos de alta tensión.',
                    lead: 'Subir en el ranking ELO de SomosPádel exige constancia ante parejas de nivel similar y valentía táctica frente a cabezas de serie.',
                    drill: 'Identifica en el peloteo inicial cuál de los dos rivales tiene menor seguridad en el globo y carga ahí tu volumen.',
                    coachKey: 'Contra parejas de mayor ranking, simplifica tu juego: hazles jugar siempre una bola más.'
                },
                {
                    title: 'Protocolo Pre-Torneo: Los 15 Minutos Previos Que Deciden tu Primera Ronda',
                    snippet: 'Activa reflejos, piernas y visión de cristal antes de que suene el primer silbato.',
                    lead: 'Entrar frío a la primera ronda de una americana suele costar un break temprano difícil de remontar en formato express.',
                    drill: 'Llega 15 minutos antes, haz movilidad de hombros y tobillos y pelotea 3 minutos suaves buscando profundidad de fondo.',
                    coachKey: 'Quien entra sudando y activado al primer punto juega con dos marchas más que el resto de la pista.'
                }
            ]
        },
        {
            slot: 'salud',
            category: '💪 SALUD',
            catColor: '#ef4444',
            emoji: '💪',
            theme: 'health',
            imgGrad: 'linear-gradient(135deg, #ef4444 0%, #b91c1c 100%)',
            angles: [
                {
                    title: 'Blindaje de Rodillas y Tobillos: 4 Ejercicios Clave para Pistas de Césped',
                    snippet: 'Los giros y frenadas bruscas exigen estabilidad articular: rutina rápida de 5 minutos.',
                    lead: 'El césped artificial con arena somete a rodillas y tobillos a microfrenadas constantes en cada recuperación defensiva.',
                    drill: 'Incluye sentadillas isométricas de 30 segundos y apoyos monopolares suaves dos veces por semana para fortalecer estabilizadores.',
                    coachKey: 'Flexionar un poco más las rodillas en defensa no solo mejora tu golpeo: protege tu zona lumbar y meniscos.'
                },
                {
                    title: 'Prevención del Hombro Sobrecargado Tras Partidos de Muchos Remates',
                    snippet: 'Descarga del manguito rotador y movilidad escapular para volver a pista sin molestias.',
                    lead: 'Las jornadas largas con muchas bandejas y remates generan fatiga en la cápsula posterior del hombro que conviene descargar el mismo día.',
                    drill: 'Al terminar el partido, dedica 4 minutos a estiramiento cruzado suave de hombro y rotaciones externas sin carga.',
                    coachKey: 'Si notas tirantez en el hombro, prioriza bandejas de colocación sobre remates forzados durante una semana.'
                },
                {
                    title: 'Recuperación Express Post-Americana: Qué Hacer en las 2 Horas Siguientes',
                    snippet: 'Hidratación, descarga de gemelos y descanso para amanecer fresco al día siguiente.',
                    lead: 'La recuperación empieza en cuanto sales de la pista: lo que haces en la primera hora determina cómo responderán tus piernas mañana.',
                    drill: 'Camina 3 minutos suave para bajar pulsaciones, estira gemelos e isquios y repón líquidos con electrolitos y proteína ligera.',
                    coachKey: 'Dormir bien tras un torneo nocturno repara fibras musculares mejor que cualquier suplemento.'
                },
                {
                    title: 'Adiós a la Sobrecarga de Antebrazo: El Secreto de Soltar la Mano Entre Puntos',
                    snippet: 'Apretar la pala con tensión constante multiplica el riesgo de epicondilitis.',
                    lead: 'Muchos dolores de codo no vienen de la pala, sino de mantener el puño crispado durante los 90 minutos de partido.',
                    drill: 'Entre cada punto, pasa la pala a tu mano no dominante durante 5 segundos y sacude suavemente el brazo ejecutor.',
                    coachKey: 'Agarra la pala con una firmeza de 5 sobre 10 en espera y sube a 8 solo en el instante del impacto.'
                },
                {
                    title: 'Activación de Gemelos en 3 Minutos para Evitar Tirones en la Ronda 1',
                    snippet: 'El tríceps sural sufre el 70% de las arrancadas explosivas hacia la red.',
                    lead: 'Las arrancadas en frío hacia una dejada corta son la causa número uno de microrroturas de gemelo en pádel amateur.',
                    drill: 'Realiza 20 elevaciones de talón dinámicas y pequeños saltos de comba imaginaria antes de empezar el peloteo.',
                    coachKey: 'Unos gemelos calientes te dan medio segundo extra de velocidad en cada split-step.'
                }
            ]
        },
        {
            slot: 'material',
            category: '👟 MATERIAL',
            catColor: '#fb923c',
            emoji: '🎾',
            theme: 'material',
            imgGrad: 'linear-gradient(135deg, #fb923c 0%, #d97706 100%)',
            angles: [
                {
                    title: 'Presión de Pelotas y Temperatura: Cómo Cambia el Juego Hoy en Pista',
                    snippet: 'Con frío o humedad la bola bota menos y pesa más: adapta tu táctica y revisa tus botes.',
                    lead: 'Las pelotas de pádel pierden hasta un 25% de presión interna tras dos partidos intensos, alterando por completo el rebote en cristal.',
                    drill: 'Comprueba el bote antes de empezar: si la bola no rebota viva tras el cristal, juega más a los pies y evita buscar sacar por 3 forzado.',
                    coachKey: 'Un presurizador de pelotas te ahorra dinero y mantiene la respuesta elástica perfecta semana tras semana.'
                },
                {
                    title: 'Cuándo Cambiar el Overgrip: El Detalle de 2€ Que Salva tu Precisión',
                    snippet: 'Un overgrip gastado resbala en momentos de sudor y te hace perder control en la volea.',
                    lead: 'A menudo culpamos a la pala de fallar voleas fáciles cuando el verdadero culpable es un overgrip liso y saturado de humedad.',
                    drill: 'Renueva el overgrip cada 4 o 5 partidos y asegúrate de que el grosor te permita rodear el mango dejando un dedo de margen.',
                    coachKey: 'Un agarre fresco y seco te permite relajar el antebrazo y sentir mucho mejor el toque de la chiquita.'
                },
                {
                    title: 'Balance Alto vs Balance Bajo: Descubre Qué Pide tu Estilo de Juego',
                    snippet: 'Cómo el reparto de pesos en tu pala influye en tu velocidad de reacción en la red.',
                    lead: 'Dos palas con exactamente 365 gramos pueden sentirse completamente distintas en mano según dónde se concentre su masa.',
                    drill: 'Si priorizas reflejos rápidos en red y defensa cómoda, busca balance medio-bajo; si defines por arriba, un balance medio-alto te dará palanca.',
                    coachKey: 'No elijas pala por la que lleva tu jugador pro favorito: elige la que te hace fallar menos bolas fáciles.'
                },
                {
                    title: 'Caras Rugosas 3D vs Planas Lisas: ¿Cuánto Efecto Ganas Realmente?',
                    snippet: 'Analizamos la diferencia real entre acabado arenoso, relieve 3D y carbono liso.',
                    lead: 'El acabado rugoso ayuda a morder ligeramente la bola en bandejas y víboras cortadas, siempre que la técnica de cepillado acompañe.',
                    drill: 'Recuerda limpiar suavemente el polvo de arena de la cara de tu pala para mantener intacta su textura de agarre.',
                    coachKey: 'El 85% del efecto cortado viene del ángulo de tu muñeca y la trayectoria de arriba abajo, el 15% restante del plano.'
                },
                {
                    title: 'Cuidar tu Pala del Calor y el Frío: Errores Que Acortan su Vida Útil',
                    snippet: 'Dejar el paletero en el maletero del coche degrada la goma EVA y debilita el marco.',
                    lead: 'Los cambios bruscos de temperatura endurecen o reblandecen las resinas del carbono y envejecen prematuramente el núcleo.',
                    drill: 'Guarda siempre tu pala en el compartimento térmico del paletero y nunca la dejes al sol directo ni en el coche.',
                    coachKey: 'Una pala bien cuidada mantiene su punto dulce vivo y homogéneo durante toda la temporada.'
                }
            ]
        },
        {
            slot: 'mental',
            category: '🧠 MENTAL',
            catColor: '#38bdf8',
            emoji: '🧠',
            theme: 'mental',
            imgGrad: 'linear-gradient(135deg, #38bdf8 0%, #2563eb 100%)',
            angles: [
                {
                    title: 'Rutina de 10 Segundos Entre Puntos para Resetear Errores No Forzados',
                    snippet: 'El secreto mental de los jugadores más sólidos para que un fallo nunca se convierta en tres.',
                    lead: 'En pádel nadie pierde un partido por un error aislado, sino por arrastrar el enfado de ese error a los tres puntos siguientes.',
                    drill: 'Tras un fallo, da la espalda a la red, suelta el aire lento durante 4 segundos, choca palas con tu pareja y decide el plan del siguiente punto.',
                    coachKey: 'Tu mejor golpe mental es tener memoria de pez para el fallo y memoria de elefante para la táctica.'
                },
                {
                    title: 'Gestión del Punto de Oro: Frialdad Táctica en el 40-40 Decisivo',
                    snippet: 'Cómo elegir quién resta y qué patrón seguro maximiza tus opciones bajo presión.',
                    lead: 'El Punto de Oro concentra toda la adrenalina del juego en un solo intercambio. Aquí gana la pareja que mantiene la cabeza más fría.',
                    drill: 'Antes de restar el 40-40, acuerda con tu pareja un objetivo simple: meter el resto profundo al cuerpo o al centro sin arriesgar líneas.',
                    coachKey: 'En el punto decisivo, obliga siempre al rival a tener que ganar el punto; jamás se lo regales tú.'
                },
                {
                    title: 'Comunicación Positiva en Pareja: Las 3 Palabras Que Suman Puntos Gratis',
                    snippet: 'Cantar la posición rival y animar tras cada bola multiplica la confianza del tándem.',
                    lead: 'Cuando juegas en silencio, tu compañero golpea a ciegas sin saber si los rivales se han quedado atrás o han subido pegados a la red.',
                    drill: 'Usa avisos cortos y claros antes de cada impacto de tu pareja: "Atrás", "Pegados", "Centro" o "Tuya".',
                    coachKey: 'Una pareja que se habla con energía positiva remonta sets que parecían perdidos.'
                },
                {
                    title: 'Nutrición e Hidratación de Pista: Mantén el Foco Intacto en el Tercer Set',
                    snippet: 'Pequeños sorbos isotónicos y glucosa ligera evitan los despistes mentales del tramo final.',
                    lead: 'Cuando baja la hidratación o el glucógeno, lo primero que cae no son las piernas: es la velocidad de decisión y la concentración.',
                    drill: 'Da dos sorbos de agua con electrolitos en cada cambio de campo impar y lleva un plátano o dátiles en el paletero.',
                    coachKey: 'Si esperas a tener sed en pista, ya llevas 15 minutos compitiendo por debajo de tu nivel real.'
                },
                {
                    title: 'Cómo Cerrar un Partido Cuando Vas 5-3 Arriba Sin Que Tiemble el Brazo',
                    snippet: 'El miedo a ganar encoge el brazo: juega el último juego con la misma valentía que el primero.',
                    lead: 'Cerrar un set cuando tienes ventaja es una de las situaciones psicológicas más exigentes porque la mente se adelanta a la victoria.',
                    drill: 'En el juego de cierre, concéntrate únicamente en meter un alto porcentaje de primeros saques y volear profundo al centro.',
                    coachKey: 'No cambies el plan táctico que te llevó hasta el 5-3: confía en tu volumen de bola.'
                }
            ]
        }
    ];

    const CLUB_PLAYERS_POOL = [
        'Alejandro Coscolín',
        'Bernat Pecharromán',
        'Jordi Díaz',
        'Carlos Jiménez',
        'Alberto Javier Martín',
        'Marc Soler',
        'Laura Vidal',
        'Paula Martínez',
        'David Ruiz',
        'Elena Navarro'
    ];

    function getDateKey(date = new Date()) {
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const d = String(date.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }

    function getDaySeed(date = new Date()) {
        return date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
    }

    function getDayOfYear(date = new Date()) {
        const start = new Date(date.getFullYear(), 0, 0);
        return Math.floor((date - start) / (1000 * 60 * 60 * 24));
    }

    function hashString(str = '') {
        let h = 2166136261;
        for (let i = 0; i < str.length; i++) {
            h ^= str.charCodeAt(i);
            h = Math.imul(h, 16777619);
        }
        return Math.abs(h);
    }

    // Catálogo masivo de artículos curados y especializados de pádel
    const ARTICLES_DATABASE = [
        // ── 🚀 NOVEDADES APP ──────────────────────────────────────────────────
        {
            id: 'app-noticia-notificaciones-push-movil',
            imageUrl: 'img/americana-pro.png',
            title: '¡Llegan las Notificaciones Push en Vivo a SomosPadel Barcelona!',
            category: '🚀 NOVEDADES APP',
            catColor: '#0284c7',
            theme: 'tournaments',
            emoji: '🔔',
            imgGrad: 'linear-gradient(135deg, #0284c7 0%, #10b981 100%)',
            readTime: '2 min',
            snippet: 'Activa las alertas en tu móvil y entérate al instante de nuevas americanas, entrenos de tu nivel y plazas libres antes que nadie.',
            contentTemplate: `¡Gran avance en la plataforma de <strong>SomosPadel Barcelona</strong>! Ya están disponibles las <strong>Notificaciones Push en tiempo real</strong> directamente en tu móvil y navegador.<br><br>
            <strong>¿Qué ventajas obtendrás al activarlas?</strong><br>
            • <strong>Nuevas Americanas y Torneos:</strong> Sé el primero en enterarte en cuanto se abran las inscripciones para asegurar tu plaza sin esperas.<br>
            • <strong>Entrenos Especializados por Nivel:</strong> Recibe avisos directos cuando Alex publique sesiones de pádel adaptadas a tu nivel y objetivo técnico.<br>
            • <strong>Radar de Plazas Libres y Bajas de Última Hora:</strong> Cuando alguien cause baja en un partido o americana, recibirás una alerta instantánea para apuntarte en un solo toque.<br>
            • <strong>Avisos Oficiales del Club:</strong> Cambios de pista por climatología, eventos especiales y novedades de la comunidad al instante.<br><br>
            <strong>¿Cómo activarlas en 1 clic?</strong><br>
            Solo tienes que pulsar el icono de campana 🔔 en la barra superior o en el banner de novedades del Inicio y hacer clic en <strong>'ACTIVAR NOTIFICACIONES PUSH AHORA'</strong>. Una vez activadas, puedes usar el botón <strong>'PROBAR AVISO'</strong> para comprobar la vibración y el sonido en tu teléfono al instante.<br><br>
            El capitán <strong>{PLAYER1}</strong> destaca: <em>'Ahora ya no te quedas fuera de ninguna americana por no mirar el grupo de WhatsApp a tiempo. Te salta la alerta al móvil y reservas tu plaza al momento'</em>. Su compañero <strong>{PLAYER2}</strong> aconseja tenerlas activas para no perderse los entrenos tácticos.`
        },
        // ── 🎮 MODOS DE JUEGO SOMOSPADEL BCN ──────────────────────────────────
        {
            id: 'modos-juego-pareja-fija-vs-twister',
            imageUrl: 'img/blog_padel_twister_team.jpg',
            title: 'Pareja Fija vs Twister Individual: ¿En qué formato anotarte según tus objetivos?',
            category: '🎮 MODOS DE JUEGO',
            catColor: '#CCFF00',
            theme: 'tournaments',
            emoji: '🎮',
            imgGrad: 'linear-gradient(135deg, #0284c7 0%, #db2777 100%)',
            readTime: '4 min',
            snippet: 'Descubre las diferencias clave entre competir en tándem cerrado o en rotación individual dinámica en SomosPadel Barcelona.',
            contentTemplate: `En <strong>SomosPadel Barcelona</strong> contamos con dos formatos estelares diseñados para cubrir cualquier aspiración deportiva y social: <strong>Pareja Fija 👥</strong> y <strong>Twister Individual 🌪️</strong>.<br><br>
            <strong>1. Formato Pareja Fija (En Tándem):</strong><br>
            • <em>Dinámica:</em> Compites junto a tu compañero asignado o elegido de principio a fin del torneo.<br>
            • <em>Rotación de pistas:</em> Si ganáis vuestro partido en la ronda, <strong>subís juntos de pista</strong>; si perdéis, <strong>bajáis juntos</strong>. El objetivo es conquistar y retener la codiciada Pista 1 (Corona).<br>
            • <em>Puntuación:</em> Los juegos ganados y perdidos computan en equipo para vuestro ranking conjunto y oficial.<br>
            • <em>¿Para quién es?:</em> Ideal para parejas que compiten en ligas interclubs, torneos federados o buscan afianzar automatismos tácticos bajo presión.<br><br>
            <strong>2. Formato Twister Individual (Rotación Total):</strong><br>
            • <em>Dinámica:</em> <strong>Inscripción 100% individual</strong>. No necesitas buscar pareja previa: puedes venir solo y la plataforma organiza las pistas por niveles.<br>
            • <em>Rotación de pistas:</em> En cada ronda juegas con un compañero diferente. Si ganas tu partido, <strong>TÚ subes de pista y cambias de pareja</strong>; si pierdes, <strong>TÚ bajas de pista y cambias de pareja</strong>.<br>
            • <em>Puntuación:</em> Cada jugador suma sus propios juegos ganados. Al final, el podio individual se define por el total de juegos y el diferencial personal (+/-).<br>
            • <em>¿Para quién es?:</em> Perfecto para quienes buscan dinamismo, ampliar su círculo de pádel, mejorar su adaptabilidad y jugar siempre con y contra jugadores distintos en cada turno.<br><br>
            El capitán <strong>{PLAYER1}</strong> comenta: <em>'El Twister te enseña a leer el juego de cualquier compañero en dos puntos, mientras que la Pareja Fija pone a prueba la complicidad en momentos calientes'</em>. Su compañero <strong>{PLAYER2}</strong> recomienda alternar ambos modos a lo largo del mes para forjar un perfil de jugador completo.`
        },
        {
            id: 'modos-juego-suizo-americana-entreno',
            imageUrl: 'img/pista_padel_azul.png',
            title: 'Sistema Suizo en SomosPadel: 6 Rondas Express, Puntos Individuales y Reagrupación por Pistas',
            category: '🎮 MODOS DE JUEGO',
            catColor: '#ef4444',
            theme: 'tournaments',
            emoji: '🇨🇭',
            imgGrad: 'linear-gradient(135deg, #ef4444 0%, #0f172a 100%)',
            readTime: '4 min',
            snippet: 'Descubre las normas oficiales del Sistema Suizo en Americanas y Entrenos: 2 horas, 6 rondas express, juegos ganados acumulados y cruces equilibrados sin repetir compañero.',
            contentTemplate: `Llega a <strong>SomosPadel Barcelona</strong> la tercera y más vibrante modalidad de juego: el <strong>Sistema Suizo 🇨🇭</strong> (disponible tanto para <em>Americana Suiza</em> como para <em>Entreno Suizo</em>), diseñado para garantizar máxima equidad competitiva y partidos de altísimo ritmo.<br><br>
            <strong>Normativa Oficial del Sistema Suizo:</strong><br>
            • <strong>Duración y Formato:</strong> Evento de <strong>2 horas de duración</strong> (habitualmente organizado en 3 pistas con 12 jugadores o proporcional). La inscripción es <strong>100% individual</strong> y cambias de compañero en cada ronda.<br>
            • <strong>6 Rondas Express de Juego Efectivo:</strong> Se disputan exactamente 6 rondas express para ir perfecto de tiempos. En cuanto suena el silbato de Alex, se acaba el punto en juego de forma inmediata.<br>
            • <strong>Puntuación Individual Acumulada:</strong> Se contabilizan los <strong>juegos totales que ganes en tu partido</strong> como tus puntos personales en la tabla general. Por ejemplo: si tu partido finaliza 6-3, tú y tu compañero sumáis 6 puntos cada uno en la clasificación; los rivales suman 3 puntos.<br>
            • <strong>Reagrupación por Pistas tras cada Ronda:</strong> Tras finalizar cada ronda, la plataforma suma los puntos acumulados de cada jugador y reorganiza las pistas:<br>
            &nbsp;&nbsp;🥇 <em>Pista 1 (Top):</em> Los 4 jugadores más altos en la tabla suben a la Pista 1.<br>
            &nbsp;&nbsp;🥈 <em>Pista 2 (Medios):</em> Los 4 siguientes clasificados van a la Pista 2.<br>
            &nbsp;&nbsp;🥉 <em>Pista 3 (Bajos):</em> Los 4 restantes disputan la Pista 3.<br>
            • <strong>Compañeros Equilibrados sin Repetición:</strong> En cada pista se cruzan las parejas para que los duelos sean ultra equilibrados y el algoritmo evita repetir compañero si es posible según el historial del torneo.<br>
            • <strong>Campeón del Torneo:</strong> Al concluir las 6 rondas, el jugador que acumule el mayor número de juegos sumados en la tabla general se corona Campeón Oficial del Torneo.<br><br>
            El jugador <strong>{PLAYER1}</strong> señala: <em>'El formato Suizo te exige darlo todo en cada juego: aquí no te conformas con ganar el partido, cada juego extra te impulsa hacia la Pista 1'</em>. Por su parte, <strong>{PLAYER2}</strong> resalta que la dinámica de 6 rondas mantiene una intensidad física y mental incomparable.`
        },
        {
            id: 'modos-juego-twister-individual-guia',
            imageUrl: 'img/blog_padel_twister_team.jpg',
            title: 'Guía Táctica Twister: Cómo Adaptarte al Instante a una Nueva Pareja',
            category: '💡 CONSEJOS',
            catColor: '#ec4899',
            theme: 'action',
            emoji: '🌪️',
            imgGrad: 'linear-gradient(135deg, #ec4899 0%, #8b5cf6 100%)',
            readTime: '3 min',
            snippet: 'Comunicación express en 30 segundos, asignación de drive/revés y la clave psicológica para liderar en formato Twister.',
            contentTemplate: `Jugar una americana en formato <strong>Twister Individual</strong> es uno de los retos más divertidos y exigentes del pádel. Cambias de compañero en cada ronda, y el que mejor y más rápido se compenetre se lleva el diferencial de juegos hacia el podio.<br><br>
            <strong>Puntos clave para arrasar en Twister:</strong><br>
            1. <strong>Protocolo Express de 30 segundos:</strong> Nada más entrar a la pista con tu nueva pareja, acuerda dos cosas básicas: quién prefiere el revés y quién cubre el centro en globos entre medias.<br>
            2. <strong>Versatilidad de lado:</strong> Si dominas tanto el drive como el revés, tu porcentaje de victorias en Twister se dispara un 35%. Permites que tu nuevo compañero juegue en su zona de confort.<br>
            3. <strong>Refuerzo positivo inmediato:</strong> En rondas cortas no hay tiempo para reproches. Animar a tu pareja tras un error forzado genera confianza y evita que baje los brazos.<br>
            4. <strong>Liderazgo sin imposición:</strong> Marca las subidas a la red con voz clara pero tranquila ('subimos', 'tuya', 'mía').<br><br>
            <strong>{PLAYER1}</strong> nos cuenta: <em>'En el Twister no gana el mejor pegador individual, sino el jugador que hace jugar más cómodo al compañero que le toque en esa ronda'</em>. Por su parte, <strong>{PLAYER2}</strong> aconseja mantener una táctica sencilla en los dos primeros juegos de cada ronda para calibrar el ritmo antes de arriesgar.`
        },
        // ── 💡 TÁCTICA & ESTRATEGIA ─────────────────────────────────────────────
        {
            id: 'tactica-teoria-centro',
            imageUrl: 'img/blog_ball_glass.png',
            title: 'La Teoría del Centro: El Secreto Más Seguro del Pádel',
            category: '💡 CONSEJOS',
            catColor: '#f59e0b',
            theme: 'courts',
            emoji: '🎯',
            imgGrad: 'linear-gradient(135deg, #fb923c 0%, #f97316 100%)',
            readTime: '3 min',
            snippet: 'Reducir los ángulos del rival y provocar dudas en la pareja contraria jugando siempre al medio.',
            contentTemplate: `El centro de la pista es el área con mayor margen de error y mayor efectividad táctica del pádel moderno. Al dirigir la bola por el centro, reduces drásticamente los ángulos de rebote del rival, evitas que abran la bola con violencia hacia las rejas y generas dudas de comunicación ('¿tuya o mía?') entre la pareja contraria.<br><br>El jugador <strong>{PLAYER1}</strong> nos compartía su experiencia: <em>'Cuando jugamos bajo presión o vamos abajo en el marcador, tirar al centro nos calma el ritmo y obliga al rival a jugar bolas altas y sin ángulo'</em>. Por su parte, <strong>{PLAYER2}</strong> destaca que el centro debe combinarse con globos al rincón para abrir huecos definitivos.`
        },
        {
            id: 'tactica-transicion-defensa-ataque',
            imageUrl: 'img/blog_action_smash.png',
            title: 'El Arte de la Transición: Cómo Salir de la Pared y Ganar la Red',
            category: '💡 CONSEJOS',
            catColor: '#f59e0b',
            theme: 'action',
            emoji: '🏃‍♂️',
            imgGrad: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
            readTime: '4 min',
            snippet: 'Quedarse atrapado en el fondo es el error más común. Aprende el momento exacto para dar el salto ofensivo.',
            contentTemplate: `El pádel moderno se define por la velocidad de transición entre la fase defensiva y la ofensiva. Muchos jugadores cometen el error de subir a la red con cualquier bola o, por el contrario, quedarse anclados en el fondo por miedo.<br><br><strong>{PLAYER1}</strong> explica: <em>'Solo subimos a la red si nuestro globo ha sobrepasado claramente la línea de saque del rival y les obliga a retroceder de espaldas'</em>. <strong>{PLAYER2}</strong> añade que el 'split step' a mitad de pista antes de llegar a la red es obligatorio para no ser sorprendidos con una chiquita a los pies.`
        },
        {
            id: 'tactica-juego-contra-zurdos',
            imageUrl: 'img/blog_court_night.png',
            title: 'Cómo Jugar Frente a un Zurdo en el Lado Derecho',
            category: '💡 CONSEJOS',
            catColor: '#f59e0b',
            theme: 'courts',
            emoji: '🔄',
            imgGrad: 'linear-gradient(135deg, #ea580c 0%, #c2410c 100%)',
            readTime: '3 min',
            snippet: 'Los efectos cambian y los remates se invierten. Guía táctica para neutralizar la ventaja zurda.',
            contentTemplate: `Enfrentarse a un jugador zurdo ubicado en el drive descoloca a casi cualquier pareja. Su volea de revés va al centro y su bandeja sale con efecto invertido hacia la malla metálica.<br><br><strong>{PLAYER1}</strong> aconseja: <em>'Debes evitar cruzar bolas al cristal lateral de un zurdo porque le estás regalando su golpe de derecha más cómodo'</em>. Su compañero <strong>{PLAYER2}</strong> recalca que cargar el juego por el centro obliga al zurdo y a su pareja diestra a chocar sus palas o ceder la iniciativa.`
        },
        {
            id: 'tactica-romper-ritmo-partido',
            imageUrl: 'img/blog_ball_glass.png',
            title: 'Romper el Ritmo: Cómo Frenar a Rivales Rápidos y Pegadores',
            category: '💡 CONSEJOS',
            catColor: '#f59e0b',
            theme: 'mental',
            emoji: '⏳',
            imgGrad: 'linear-gradient(135deg, #f97316 0%, #b45309 100%)',
            readTime: '3 min',
            snippet: 'Si juegas a la misma velocidad que una pareja agresiva, perderás. Aprende a bajar los decibelios.',
            contentTemplate: `Cuando los rivales tienen remates potentes y voleas eléctricas, jugar rápido es caer en su trampa. La solución táctica es jugar lento: chiquitas suaves, globos a las nubes y pelotas sin peso.<br><br><em>'Nosotros solíamos perder ante parejas muy pegadoras hasta que empezamos a tirar bolas pesadas a la reja y globos de 8 metros de altura'</em>, revela <strong>{PLAYER1}</strong>. <strong>{PLAYER2}</strong> comenta: <em>'El pádel premia la paciencia; forzar tres bandejas seguidas del rival suele terminar en fallo no forzado'</em>.`
        },
        {
            id: 'tactica-defensa-doble-pared',
            imageUrl: 'img/blog_ball_glass.png',
            title: 'Domina la Doble Pared que Abre: Lectura y Giros Perfectos',
            category: '💡 CONSEJOS',
            catColor: '#f59e0b',
            theme: 'courts',
            emoji: '📐',
            imgGrad: 'linear-gradient(135deg, #fbbf24 0%, #d97706 100%)',
            readTime: '4 min',
            snippet: 'Girar con la bola o esperarla de frente. El secreto visual para no perder nunca la orientación.',
            contentTemplate: `La doble pared que abre hacia el centro es una de las situaciones más temidas en el fondo de pista. El error habitual es correr hacia la bola en lugar de acompañar su trayectoria de rebote.<br><br><strong>{PLAYER1}</strong> nos da su truco: <em>'Sigue la bola con la mirada y gira sobre el pie de apoyo antes de que toque el segundo cristal; así impactarás siempre por delante del cuerpo'</em>. <strong>{PLAYER2}</strong> insiste en que un golpe seguro al medio tras la doble pared es mucho más rentable que intentar un tiro ganador imposible.`
        },

        // ── 👟 MATERIAL & EQUIPAMIENTO ──────────────────────────────────────────
        {
            id: 'material-suela-clay-vs-omni',
            imageUrl: 'img/blog_racket_ball.png',
            title: 'Suela Omni vs. Suela Clay: ¿Qué Calzado Elegir en Pista?',
            category: '👟 MATERIAL',
            catColor: '#fb923c',
            theme: 'material',
            emoji: '👟',
            imgGrad: 'linear-gradient(135deg, #ffe066 0%, #facc15 100%)',
            readTime: '3 min',
            snippet: 'Analizamos las diferencias de tracción, durabilidad y protección articular según la cantidad de arena.',
            contentTemplate: `El tipo de suela de tus zapatillas determina tu velocidad de arrancada y protege tus rodillas y tobillos de torsiones peligrosas. La suela Clay (espiga profunda) es el estándar preferido para pistas con exceso de arena de sílice o moqueta rizada moderna.<br><br><strong>{PLAYER1}</strong> afirma: <em>'Con suela Clay puedo frenar en seco sin miedo a que el pie resbale en la red'</em>. Por contra, <strong>{PLAYER2}</strong> señala que en pistas indoor con moqueta monofilamento de última generación y poca arena, las suelas mixtas ofrecen un desplazamiento más fluido sin bloquearse en los giros.`
        },
        {
            id: 'material-goma-eva-vs-foam',
            imageUrl: 'img/blog_racket_ball.png',
            title: 'Goma EVA Soft vs. Black EVA vs. FOAM: ¿Cuál se Adapta a Ti?',
            category: '👟 MATERIAL',
            catColor: '#fb923c',
            theme: 'material',
            emoji: '🎾',
            imgGrad: 'linear-gradient(135deg, #fdba74 0%, #f97316 100%)',
            readTime: '3 min',
            snippet: 'Dureza, punto dulce y salida de bola: cómo influye el núcleo de tu pala en la potencia y el control.',
            contentTemplate: `El núcleo de la pala es el corazón de tu juego. Las palas con espuma de FOAM o EVA Soft tienen un tacto elástico y confortable que absorbe vibraciones y genera una gran salida de bola a baja velocidad. Las palas de Black EVA o alta densidad requieren más fuerza en el golpe pero ofrecen un control milimétrico y potencia en el smash.<br><br><strong>{PLAYER1}</strong> nos cuenta: <em>'Para invierno y pistas frías, una goma más blanda te devuelve la sensibilidad que se pierde con las bolas frías'</em>. <strong>{PLAYER2}</strong> añade que si juegas en la izquierda y buscas definición, el tacto medio-duro es insustituible.`
        },
        {
            id: 'material-overgrips-y-peso',
            imageUrl: 'img/blog_racket_ball.png',
            title: 'El Arte del Overgrip: Cómo un Milímetro Cambia el Balance',
            category: '👟 MATERIAL',
            catColor: '#fb923c',
            theme: 'material',
            emoji: '🔧',
            imgGrad: 'linear-gradient(135deg, #fde047 0%, #ca8a04 100%)',
            readTime: '2 min',
            snippet: '¿Grosor fino o doble overgrip? Aprende a ajustar el puño para evitar que la pala gire en el impacto.',
            contentTemplate: `Un puño demasiado fino hace que aprietes la mano con excesiva tensión, causando fatiga en el antebrazo y tendinitis. Añadir un segundo overgrip o usar overgrips microperforados de alto agarre mejora la absorción de sudor y desplaza ligeramente el balance hacia el puño, ganando manejabilidad.<br><br><strong>{PLAYER1}</strong> nos comparte su rutina: <em>'Cambio el overgrip cada 3 o 4 partidos oficiales; cuando pierde adherencia, pierdes la precisión en la volea'</em>. <strong>{PLAYER2}</strong> recomienda probar muñequeras de algodón para que el sudor del brazo no llegue a empapar el puño.`
        },
        {
            id: 'material-presurizadores-pelotas',
            imageUrl: 'img/blog_racket_ball.png',
            title: 'Presurizadores de Pelotas: ¿Ahorro Real o Mito en Padel?',
            category: '👟 MATERIAL',
            catColor: '#fb923c',
            theme: 'material',
            emoji: '⚡',
            imgGrad: 'linear-gradient(135deg, #fed7aa 0%, #f97316 100%)',
            readTime: '3 min',
            snippet: 'Probamos los tubos de presión hermética: cómo prolongar la vida útil de las bolas sin perder rebote.',
            contentTemplate: `Las pelotas de pádel pierden entre un 15% y un 25% de su presión interna tras su primer partido debido a la porosidad del caucho. Los botes presurizadores permiten almacenar las bolas a la presión adecuada (alrededor de 29-32 PSI), manteniendo el bote vivo durante semanas.<br><br><strong>{PLAYER1}</strong> destaca: <em>'Para los entrenamientos semanales, un bote presurizado te permite jugar 4 o 5 sesiones con el mismo tubo con sensación de bola recién abierta'</em>. <strong>{PLAYER2}</strong> recuerda que para partidos de liga oficial siempre es preferible abrir bote nuevo homologado.`
        },
        {
            id: 'material-palas-forma-balance',
            imageUrl: 'img/blog_racket_ball.png',
            title: 'Forma Redonda, Lágrima o Diamante: Encuentra Tu Pala Perfecta',
            category: '👟 MATERIAL',
            catColor: '#fb923c',
            theme: 'material',
            emoji: '⚖️',
            imgGrad: 'linear-gradient(135deg, #fbbf24 0%, #b45309 100%)',
            readTime: '3 min',
            snippet: 'El balance hacia la cabeza multiplica el remate pero penaliza la defensa. Claves de elección.',
            contentTemplate: `La geometría del marco define el comportamiento de la pala. Las palas redondas sitúan el punto dulce amplio y centrado cerca del puño, facilitando el control. Las palas de lágrima o gota de agua son las más versátiles y equilibradas. Las palas de diamante desplazan el peso hacia la cabeza para maximizar el efecto palanca en el remate.<br><br><strong>{PLAYER1}</strong> aconseja: <em>'A menos que tengas una técnica pulida y juegues a diario, una pala lágrima con balance medio te dará la mejor experiencia global'</em>. <strong>{PLAYER2}</strong> coincide en que las palas diamante demandan un físico muy trabajado para no lesionar el hombro.`
        },

        // ── 💪 SALUD, FISIOTERAPIA & PREVENCIÓN ──────────────────────────────────
        {
            id: 'salud-prevencion-epicondilitis',
            imageUrl: 'img/blog_padel_health.jpg',
            title: 'Cómo Prevenir y Tratar la Epicondilitis o Codo de Tenista',
            category: '💪 SALUD',
            catColor: '#ef4444',
            theme: 'health',
            emoji: '💪',
            imgGrad: 'linear-gradient(135deg, #f87171 0%, #ef4444 100%)',
            readTime: '3 min',
            snippet: 'Ejercicios excéntricos, estiramientos de extensores y consejos de peso para cuidar tu brazo.',
            contentTemplate: `La sobrecarga de los tendones extensores de la muñeca es la afección más frecuente en el pádel, provocada por impactos descentrados, bolas pesadas o exceso de vibraciones.<br><br><strong>{PLAYER1}</strong> relata cómo superó sus molestias: <em>'El fisioterapeuta me recomendó bajar 10 gramos al peso de mi pala y usar antivibradores de silicona en los agujeros centrales'</em>. <strong>{PLAYER2}</strong> subraya la necesidad de realizar ejercicios con goma elástica y estiramientos de antebrazo después de cada americana.`
        },
        {
            id: 'salud-fascitis-plantar-cesped',
            imageUrl: 'img/blog_padel_health.jpg',
            title: 'Fascitis Plantar en Césped Sintético: Síntomas y Cuidados',
            category: '💪 SALUD',
            catColor: '#ef4444',
            theme: 'health',
            emoji: '🦶',
            imgGrad: 'linear-gradient(135deg, #fca5a5 0%, #dc2626 100%)',
            readTime: '3 min',
            snippet: 'El impacto continuo sobre superficie dura exige plantillas adecuadas y trabajo con pelota de tenis.',
            contentTemplate: `El suelo de una pista de pádel tiene una base rígida de hormigón debajo del césped artificial. Si no calzas zapatillas con buena amortiguación en el talón, la fascia plantar sufre microtraumatismos en cada frenada.<br><br><strong>{PLAYER1}</strong> nos comparte su truco de recuperación: <em>'Hacer rodar una pelota de pádel o una botella congelada bajo la planta del pie durante 10 minutos al llegar a casa desinflama el arco del pie'</em>. <strong>{PLAYER2}</strong> recomienda realizar un estudio biomecánico de la pisada si juegas más de dos veces por semana.`
        },
        {
            id: 'salud-calentamiento-manguito-rotador',
            imageUrl: 'img/blog_padel_health.jpg',
            title: 'Protege Tus Hombros: 5 Minutos de Calentamiento Específico',
            category: '💪 SALUD',
            catColor: '#ef4444',
            theme: 'health',
            emoji: '🔥',
            imgGrad: 'linear-gradient(135deg, #f87171 0%, #b91c1c 100%)',
            readTime: '2 min',
            snippet: 'Remates y bandejas exigen al manguito rotador. Calienta antes de golpear la primera bola.',
            contentTemplate: `Entrar a pista y comenzar de inmediato a rematar con potencia en el peloteo es la receta perfecta para una tendinitis del supraespinoso. Los hombros requieren rotaciones activas, aperturas escapulares y sombras suaves con la pala antes de golpear bolas reales.<br><br><strong>{PLAYER1}</strong> confiesa: <em>'Dedicar 5 minutos a calentar hombros y cintura antes de entrar al 20x10 me ha evitado contracturas en los partidos nocturnos'</em>. <strong>{PLAYER2}</strong> insiste en que el estiramiento debe hacerse en caliente al finalizar el partido.`
        },
        {
            id: 'salud-calambres-tercer-set',
            imageUrl: 'img/blog_padel_health.jpg',
            title: 'Evita los Calambres en Gemelos en Partidos Largos de Liga',
            category: '💪 SALUD',
            catColor: '#ef4444',
            theme: 'health',
            emoji: '⚡',
            imgGrad: 'linear-gradient(135deg, #fca5a5 0%, #991b1b 100%)',
            readTime: '3 min',
            snippet: 'La pérdida de sodio y magnesio bloquea la contracción muscular. Pautas para aguantar 3 sets.',
            contentTemplate: `En partidos intensos que superan la hora y media, la contracción involuntaria del gemelo o sóleo suele aparecer de forma repentina. La causa no es solo el cansancio físico, sino la deshidratación y la pérdida masiva de electrolitos a través del sudor.<br><br><strong>{PLAYER1}</strong> comparte su solución: <em>'Tomo una cápsula de sales minerales antes del segundo set y un plátano en el cambio de pista'</em>. <strong>{PLAYER2}</strong> aconseja usar medias de compresión graduada para favorecer el retorno venoso durante torneos intensivos.`
        },

        // ── 🍎 NUTRICIÓN & RENDIMIENTO ──────────────────────────────────────────
        {
            id: 'nutricion-hidratacion-inteligente',
            imageUrl: 'img/blog_padel_nutrition.jpg',
            title: 'Hidratación Deportiva: Por Qué el Agua Sola No es Suficiente',
            category: '🍎 NUTRICIÓN',
            catColor: '#22c55e',
            theme: 'nutrition',
            emoji: '💧',
            imgGrad: 'linear-gradient(135deg, #6ee7b7 0%, #22c55e 100%)',
            readTime: '3 min',
            snippet: 'En una americana de 2 horas pierdes hasta 1.5 litros de líquidos y sales esenciales.',
            contentTemplate: `Beber exclusivamente agua destila los electrolitos corporales y puede generar hiponatremia y mareos bajo calor. Una bebida isotónica con sodio, potasio y carbohidratos de absorción rápida repone los depósitos de glucógeno y mantiene la agilidad mental.<br><br><strong>{PLAYER1}</strong> detalla su pauta: <em>'Bebo un sorbo en cada cambio de campo impar, sin esperar a tener sensación de sed, que ya es síntoma de deshidratación'</em>. <strong>{PLAYER2}</strong> recalca que la hidratación correcta comienza 24 horas antes del torneo.`
        },
        {
            id: 'nutricion-comida-pre-partido',
            imageUrl: 'img/blog_padel_nutrition.jpg',
            title: 'Qué Comer 2 Horas Antes de una Americana de Fin de Semana',
            category: '🍎 NUTRICIÓN',
            catColor: '#22c55e',
            theme: 'nutrition',
            emoji: '🥗',
            imgGrad: 'linear-gradient(135deg, #4ade80 0%, #15803d 100%)',
            readTime: '3 min',
            snippet: 'Evita digestiones pesadas que te resten velocidad de piernas en las primeras rondas.',
            contentTemplate: `Jugar con el estómago lleno desvía el flujo sanguíneo hacia el sistema digestivo, provocando pesadez y lentitud de reflejos. La comida pre-partido debe ser rica en carbohidratos de digestión fácil (avena, arroz, tostadas con pavo o plátano) y muy baja en grasas saturadas y fibras pesadas.<br><br><strong>{PLAYER1}</strong> nos cuenta: <em>'Una tostada con miel y crema de cacahuete hora y media antes de la americana me da energía continua sin molestias'</em>. <strong>{PLAYER2}</strong> recomienda evitar los refrescos con gas y comidas ultraprocesadas antes de jugar.`
        },
        {
            id: 'nutricion-recuperacion-post-partido',
            imageUrl: 'img/blog_padel_nutrition.jpg',
            title: 'La Ventana de Recuperación: El Tercer Tiempo Saludable',
            category: '🍎 NUTRICIÓN',
            catColor: '#22c55e',
            theme: 'nutrition',
            emoji: '🥪',
            imgGrad: 'linear-gradient(135deg, #86efac 0%, #16a34a 100%)',
            readTime: '2 min',
            snippet: 'Reponer glucógeno y proteínas en los primeros 45 minutos acelera la regeneración muscular.',
            contentTemplate: `El tercer tiempo es sagrado en SomosPadel, pero acompañar la charla con agua y nutrientes de calidad antes de las cervezas acelera la recuperación de tus piernas para el día siguiente. Combinar hidratos y 20g de proteína en los 45 minutos post-partido repara las microfibras musculares.<br><br><strong>{PLAYER1}</strong> bromea: <em>'Primero un batido proteico o un bocadillo de tortilla con agua fresca, y luego ya celebramos con los compañeros en la terraza'</em>. <strong>{PLAYER2}</strong> señala que descansar 8 horas de sueño es el suplemento natural más eficaz.`
        },

        // ── 🧠 PSICOLOGÍA & MINDSET ─────────────────────────────────────────────
        {
            id: 'match-point-oro',
            imageUrl: 'img/blog_player_victory.png',
            title: 'El Punto de Oro (40-40): Psicología y Táctica de Resto sin Margen de Error',
            category: '🧠 MENTAL',
            catColor: '#38bdf8',
            theme: 'mental',
            emoji: '🎯',
            imgGrad: 'linear-gradient(135deg, rgba(56, 189, 248, 0.25) 0%, #0f172a 100%)',
            readTime: '3 min',
            snippet: 'Sin ventajas ni segundas oportunidades: una sola bola decide el juego. Estrategias frías de resto, elección de lado y control de pulsaciones.',
            contentTemplate: `El <strong>Punto de Oro (Punto Decisivo)</strong> introducido en el pádel moderno transforma el 40-40 en una prueba de fuego psicológica absoluta. No hay segundas oportunidades: quien gana el punto, se anota el juego.<br><br>
            <strong>⚡ 3 Claves Tácticas de Élite para el Punto de Oro:</strong><br>
            • <strong>Elección Fría del Restador:</strong> La pareja restadora elige quién recibe el servicio. No elijas por orgullo o por quién tenga el remate más vistoso: debe restar el jugador con mayor solvencia y porcentaje de restos profundos dentro.<br>
            • <strong>Objetivo del Resto (Volumen de Bola):</strong> Jamás intentes un tiro ganador directo arriesgado contra la reja. El resto debe ser bajo, al centro o a los pies del sacador para obligarle a jugar una primera volea incómoda por debajo del plano de la cinta.<br>
            • <strong>Posicionamiento del Sacador:</strong> Si estás al servicio, asegura un primer saque con efecto cortado a la 'T' para eliminar ángulos. Tu compañero en la red debe cerrar el medio y no regalar la paralela.<br><br>
            <strong>⚠️ Error Frecuente:</strong> Acelerar la jugada en el segundo golpe por ansiedad de cerrar el punto. El 70% de los puntos de oro se deciden por error no forzado, no por golpe ganador.<br><br>
            <div class="journal-coach-tip-box" style="margin: 16px 0; background: rgba(204, 255, 0, 0.08); border-left: 4px solid #CCFF00; border-radius: 0 14px 14px 0; padding: 14px 16px;">
                <div style="font-weight: 950; color: #CCFF00; font-size: 0.85rem; margin-bottom: 5px; display: flex; align-items: center; gap: 6px;">
                    <i class="fas fa-lightbulb"></i> CONSEJO DEL COACH SOMOSPADEL
                </div>
                <div style="font-size: 0.82rem; color: rgba(255, 255, 255, 0.9); line-height: 1.5;">
                    <em>'Respira hondo dos veces antes de posicionarte en el resto para bajar las pulsaciones y visualizar la altura de la red. Entrena este punto simulándolo en cada entreno de los martes.'</em> — <strong>{PLAYER1}</strong> & <strong>{PLAYER2}</strong>
                </div>
            </div>`
        },
        {
            id: 'mental-gestion-punto-de-oro',
            imageUrl: 'img/blog_player_victory.png',
            title: 'El Punto de Oro (40-40): Psicología Bajo Máxima Presión',
            category: '🧠 MENTAL',
            catColor: '#38bdf8',
            theme: 'mental',
            emoji: '🎯',
            imgGrad: 'linear-gradient(135deg, rgba(56, 189, 248, 0.25) 0%, #0f172a 100%)',
            readTime: '3 min',
            snippet: 'Sin ventajas: una sola bola decide el juego. Estrategia mental para elegir el lado y no fallar.',
            contentTemplate: `El punto de oro es el momento de mayor tensión emocional en el pádel actual. No hay margen de error y quien se precipite suele cometer el fallo no forzado. La regla de oro es jugar con amplio margen sobre la red y hacia el rival más vulnerable mentalmente.<br><br>
            <strong>⚡ Protocolo Mental SomosPadel:</strong><br>
            • <strong>Ritual de Saque:</strong> Bota la bola 3 veces despacio para estabilizar el ritmo cardíaco.<br>
            • <strong>Contacto Visual con tu Pareja:</strong> Un choque de palas previo para recordar el plan: bola al centro y cerrar la red juntos.<br>
            • <strong>Cero Reproches:</strong> Sea cual sea el desenlace, mantener la cabeza alta para el siguiente juego.<br><br>
            <strong>{PLAYER1}</strong> analiza: <em>'En el punto de oro nunca inventes un golpe que no domines al 100%. Un saque seguro a la T y una volea firme al centro bastan'</em>. <strong>{PLAYER2}</strong> añade que respirar hondo dos veces antes de restar elimina los temblores de muñeca.`
        },
        {
            id: 'mental-remontar-marcador-adverso',
            imageUrl: 'img/blog_player_victory.png',
            title: 'Cómo Remontar un Set 0-3 Abajo sin Perder los Nervios',
            category: '🧠 MENTAL',
            catColor: '#38bdf8',
            theme: 'mental',
            emoji: '🧠',
            imgGrad: 'linear-gradient(135deg, #38bdf8 0%, #1d4ed8 100%)',
            readTime: '3 min',
            snippet: 'Los sets en pádel cambian en un parpadeo. Pautas para cambiar la dinámica del partido.',
            contentTemplate: `Empezar un set perdiendo 0-3 con break en contra suele desmoralizar a parejas novatas. Sin embargo, en pádel basta con consolidar un turno de saque para meter presión al rival.<br><br><strong>{PLAYER1}</strong> destaca: <em>'Nos recordamos que cada set tiene 6 juegos y que si rompemos un saque estamos de nuevo dentro del partido'</em>. <strong>{PLAYER2}</strong> insiste en que cambiar de estrategia táctica (por ejemplo, empezar a tirar globos más altos o cambiar de lado en el saque) desconcierta a los rivales que ya se veían ganadores.`
        },
        {
            id: 'mental-quimica-en-pareja',
            imageUrl: 'img/blog_padel_twister_team.jpg',
            title: 'La Química en Pista: Prohibido Reprochar Fallos a Tu Pareja',
            category: '🤝 COMUNIDAD',
            catColor: '#a855f7',
            theme: 'community',
            emoji: '🤝',
            imgGrad: 'linear-gradient(135deg, #d8b4fe 0%, #a855f7 100%)',
            readTime: '3 min',
            snippet: 'Un mal gesto o una mirada de desaprobación puede hundir el partido. Aprende a sumar en cada punto.',
            contentTemplate: `El pádel es un deporte de dos. La diferencia entre una pareja ganadora y una perdedora no suele ser la técnica, sino la solidez emocional conjunta. Cuando tu compañero comete un error, necesita apoyo inmediato (un choque de palas o una palabra de ánimo), jamás un reproche o silencio tenso.<br><br><strong>{PLAYER1}</strong> reflexiona: <em>'He visto partidos perdidos solo por el lenguaje corporal negativo entre compañeros tras un error tonto'</em>. <strong>{PLAYER2}</strong> coincide: <em>'Si tu pareja siente confianza, arriesgará en la volea con convicción y jugará su mejor versión'</em>.`
        },

        // ── 🏫 CLÍNIC & TÉCNICA DE GOLPES ───────────────────────────────────────
        {
            id: 'clinic-bandeja-vs-vibora',
            imageUrl: 'img/blog_action_smash.png',
            title: 'Bandeja vs. Víbora: Diferencias Técnicas y Cuándo Usar Cada Golpe',
            category: '🏫 CLINIC',
            catColor: '#ec4899',
            theme: 'action',
            emoji: '🐍',
            imgGrad: 'linear-gradient(135deg, #f472b6 0%, #be185d 100%)',
            readTime: '3 min',
            snippet: 'El armado, el punto de impacto y la trayectoria determinan si defiendes la red o buscas la definición.',
            contentTemplate: `La bandeja es un golpe de control defensivo con impacto por delante de la cabeza y efecto cortado suave cuyo fin es conservar la red. La víbora, en cambio, se impacta a la altura de la sien con efecto lateral violento para que la bola muerda el cristal y apenas levante.<br><br><strong>{PLAYER1}</strong> puntualiza: <em>'Uso la bandeja para globos muy pasados donde tengo que retroceder incómodo, y reservo la víbora cuando la bola me queda flotando a media pista'</em>. <strong>{PLAYER2}</strong> añade que en la víbora la terminación debe envolver el cuello con fluidez.`
        },
        {
            id: 'clinic-bajada-pared-potente',
            imageUrl: 'img/padel-event.jpg',
            title: 'La Bajada de Pared: Cómo Acelerar la Bola con Máxima Precisión',
            category: '🏫 CLINIC',
            catColor: '#ec4899',
            theme: 'action',
            emoji: '💥',
            imgGrad: 'linear-gradient(135deg, #fb7185 0%, #e11d48 100%)',
            readTime: '3 min',
            snippet: 'Armado alto, flexión de piernas y transferencia de peso hacia adelante para un tiro demoledor.',
            contentTemplate: `Cuando el rival tira un globo corto que rebota alto en el cristal de fondo, tienes la oportunidad de oro para ejecutar una bajada de pared ofensiva. La clave es armar la pala arriba antes de que la bola toque el cristal y avanzar el cuerpo hacia el impacto.<br><br><strong>{PLAYER1}</strong> enseña: <em>'No busques romper la bola; una bajada dirigida al cuerpo del rival en la red o hacia el espacio entre ambos es punto casi seguro'</em>. <strong>{PLAYER2}</strong> recalca no saltar durante el golpe para conservar el apoyo firme del suelo.`
        },
        {
            id: 'clinic-la-chiquita-al-pie',
            imageUrl: 'img/blog_action_smash.png',
            title: 'La Chiquita Milimétrica: El Golpe Que Desarma a Parejas Fuertes',
            category: '🏫 CLINIC',
            catColor: '#ec4899',
            theme: 'courts',
            emoji: '🎾',
            imgGrad: 'linear-gradient(135deg, #f472b6 0%, #db2777 100%)',
            readTime: '3 min',
            snippet: 'Obliga al rival a volear por debajo del nivel de la red y sube a contragolpear de inmediato.',
            contentTemplate: `La chiquita consiste en tirar una bola lenta, con poca fuerza, que caiga justamente en los pies de los rivales apostados en la red. Al verse forzados a volear de abajo hacia arriba, levantan la bola, dejándola a merced de una volea de definición.<br><br><strong>{PLAYER1}</strong> aconseja: <em>'La chiquita requiere muñeca suelta; si la golpeas con prisa cogerá demasiada altura y te rematarán'</em>. <strong>{PLAYER2}</strong> avisa: <em>'Tan pronto como sueltes la chiquita, avanza tres pasos hacia adelante para cazar la respuesta débil'</em>.`
        },
        {
            id: 'clinic-la-volea-bloqueo',
            imageUrl: 'img/blog_ball_glass.png',
            title: 'Volea de Bloqueo: Neutraliza los Tiros al Cuerpo en la Red',
            category: '🏫 CLINIC',
            catColor: '#ec4899',
            theme: 'action',
            emoji: '🛡️',
            imgGrad: 'linear-gradient(135deg, #fbcfe8 0%, #be185d 100%)',
            readTime: '2 min',
            snippet: 'Sin armar el brazo: utiliza la velocidad del tiro rival para devolver una bola muerta y profunda.',
            contentTemplate: `Cuando estás en la red y el rival lanza una bajada violenta directo a tu pecho, no hay tiempo físico para armar el golpe. Intentar golpear hacia adelante suele enviar la bola contra el cristal de fondo. La técnica correcta es la volea de bloqueo: colocar la pala firme como un muro y absorber el impacto.<br><br><strong>{PLAYER1}</strong> comparte: <em>'Mantener la pala arriba entre puntos te salva la vida ante tiros sorpresa'</em>. <strong>{PLAYER2}</strong> señala que amortiguar la muñeca deja la bola corta junto a la red.`
        },

        // ── 📡 REGLAMENTO OFICIAL & DUDAS EN PISTA ──────────────────────────────
        {
            id: 'reglamento-red-y-malla',
            imageUrl: 'img/blog_court_night.png',
            title: '¿Toca la Red y Luego la Malla? Qué Dice el Reglamento Oficial',
            category: '📡 REGLAMENTO',
            catColor: '#0ea5e9',
            theme: 'courts',
            emoji: '📖',
            imgGrad: 'linear-gradient(135deg, #38bdf8 0%, #0369a1 100%)',
            readTime: '2 min',
            snippet: 'Resolvemos la duda más discutida en partidos amistosos y de liga federada.',
            contentTemplate: `Si en el saque la bola toca la red (let) y tras botar en el recuadro de recepción toca la malla metálica antes del segundo bote, es falta de saque (no es let). En cambio, durante el transcurso normal del punto, si la bola toca la red rival y cae en campo contrario tocando luego la malla, la pelota sigue completamente viva.<br><br><strong>{PLAYER1}</strong> comenta: <em>'Conocer esta regla nos ahorró una discusión acalorada en la última jornada de liga'</em>. <strong>{PLAYER2}</strong> recuerda que en partidos sin árbitro el fair play y la buena fe priman ante todo.`
        },
        {
            id: 'reglamento-invasion-de-pista',
            imageUrl: 'img/blog_court_night.png',
            title: 'Invasión por Encima de la Red: Cuándo es Falta y Cuándo es Válido',
            category: '📡 REGLAMENTO',
            catColor: '#0ea5e9',
            theme: 'courts',
            emoji: '⚠️',
            imgGrad: 'linear-gradient(135deg, #7dd3fc 0%, #0284c7 100%)',
            readTime: '3 min',
            snippet: 'Aprende en qué casos tu pala puede pasar al campo rival sin perder el punto.',
            contentTemplate: `Como norma general, no se puede golpear la bola en campo contrario. Sin embargo, existe una excepción clave: si la pelota rival bota en tu campo y, debido a un efecto retroactivo o viento, regresa hacia su propio campo, el jugador SÍ puede pasar la pala por encima de la red para impactarla, siempre y cuando su cuerpo o ropa no toquen la red.<br><br><strong>{PLAYER1}</strong> aclara: <em>'Tocar la red con la pala, la ropa o cualquier parte del cuerpo en cualquier momento del punto es falta inmediata'</em>. <strong>{PLAYER2}</strong> añade que el cordón de seguridad de la pala es de uso obligatorio siempre.`
        },

        // ── 🏆 AMERICANAS, RANKING & COMUNIDAD SOMOSPADEL ──────────────────────
        {
            id: 'torneos-guia-americana-perfecta',
            imageUrl: 'img/blog_padel_trophy.jpg',
            title: 'Guía para Brillar en Tu Primera Americana en SomosPadel',
            category: '🏆 TORNEOS',
            catColor: '#facc15',
            theme: 'tournaments',
            emoji: '🏆',
            imgGrad: 'linear-gradient(135deg, #fde047 0%, #f59e0b 100%)',
            readTime: '3 min',
            snippet: 'Rotación de compañeros, gestión de energía en 120 minutos y cómo puntuar en cada ronda.',
            contentTemplate: `Las americanas de SomosPadel son el evento estrella de la comunidad: 2 horas ininterrumpidas de competición dinámica donde juegas con y contra diferentes compañeros. La clave para ganar es adaptarte rápidamente a las características de tu pareja ocasional.<br><br><strong>{PLAYER1}</strong> da su consejo maestro: <em>'Antes de sacar en la primera ronda, pregúntale a tu compañero en qué lado se siente más cómodo y cómo le gusta jugar'</em>. <strong>{PLAYER2}</strong> añade que cada punto ganado cuenta en el sumatorio global, por lo que jamás debes dar un juego por perdido.`
        },
        {
            id: 'ranking-como-funciona-algoritmo-elo',
            imageUrl: 'img/americana-night.png',
            title: 'Algoritmo ELO de SomosPadel: Cómo Subir de Nivel Rápido',
            category: '📈 RANKING',
            catColor: '#34d399',
            theme: 'tournaments',
            emoji: '📊',
            imgGrad: 'linear-gradient(135deg, #6ee7b7 0%, #059669 100%)',
            readTime: '3 min',
            snippet: 'Te explicamos la matemática que equilibra las pistas según tus victorias y la dificultad de los rivales.',
            contentTemplate: `El sistema de ranking de SomosPadel BCN no es una simple suma de partidos jugados: utiliza una fórmula ELO adaptada al deporte por parejas. Ganar a rivales que tienen mayor coeficiente que tú te otorga una bonificación de puntos multiplicada, mientras que perder ante parejas superiores apenas penaliza.<br><br><strong>{PLAYER1}</strong> señala: <em>'Es un sistema muy justo; premia el atreverse a competir contra los mejores y castiga la inactividad prolongada'</em>. <strong>{PLAYER2}</strong> destaca que el matchmaking automático genera partidos cada vez más igualados y entretenidos.`
        },
        {
            id: 'comunidad-cronica-equipos-guinotprunera',
            imageUrl: 'img/blog_club_lounge.png',
            title: 'Los 8 Equipos de SomosPadel en la Lliga GuinotPrunera 2026',
            category: '🤝 COMUNIDAD',
            catColor: '#a855f7',
            theme: 'community',
            emoji: '🇪🇸',
            imgGrad: 'linear-gradient(135deg, #c084fc 0%, #7c3aed 100%)',
            readTime: '3 min',
            snippet: 'Balance de la temporada de nuestras ramas Masculina, Femenina y Mixta en 2ª, 3ª y 4ª división.',
            contentTemplate: `Con 8 equipos oficiales y más de 140 jugadores convocados cada fin de semana, SomosPadel BCN se consolida como uno de los clubes más activos de Cataluña en la Lliga GuinotPrunera. Los 3 equipos masculinos (3MA, 3MB, 4M), los 2 femeninos (2F, 4FA) y los 3 mixtos (3XA, 4XA, 4XB) están cosechando grandes resultados.<br><br><strong>{PLAYER1}</strong> elogia: <em>'El compañerismo y los viajes en equipo para jugar fuera son lo mejor de la temporada'</em>. <strong>{PLAYER2}</strong> invita a todos los jugadores de las americanas a probar los entrenamientos específicos de equipo.`
        },

        // ── 🚀 NOVEDADES & SUCESOS OFICIALES DE LA APP SOMOSPADEL ──────────────
        {
            id: 'app-noticia-equipos-2027-preinscripcion',
            imageUrl: 'img/blog_club_lounge.png',
            title: 'Pre-Inscripciones Abiertas Liga 2027: ¡Asegura tu Plaza en los Equipos Oficiales!',
            category: '🚀 NOVEDADES APP',
            catColor: '#CCFF00',
            theme: 'tournaments',
            emoji: '🏆',
            imgGrad: 'linear-gradient(135deg, rgba(204, 255, 0, 0.25) 0%, #0f172a 100%)',
            readTime: '3 min',
            snippet: 'Abierto el formulario oficial para las divisiones Masculina, Femenina y Mixta. Descubre las pruebas de nivel y fechas de corte.',
            contentTemplate: `¡La familia de competición de SomosPadel Barcelona sigue creciendo! Tras el rotundo éxito de la presente temporada con 8 escuadras federadas en la Lliga GuinotPrunera, la dirección deportiva abre formalmente el periodo de pre-inscripción y pruebas de nivel para la <strong>Temporada 2027</strong>.<br><br>Para 2027 se sumarán dos nuevas divisiones (Veteranos +40 y Mixto Promoción), ampliando la cobertura para todos los niveles de juego. Cada equipo contará con capitán asignado, 2 entrenamientos mensuales dirigidos de táctica y jugadas a balón parado, Welcome Pack exclusivo de patrocinadores y seguimiento estadístico en la app.<br><br><strong>{PLAYER1}</strong> anima a todos: <em>'Jugar la liga en equipo transforma por completo tu visión del pádel; la adrenalina de los terceros sets compartidos no se compara con nada'</em>. <strong>{PLAYER2}</strong> recuerda que las plazas son estrictamente limitadas y se asignarán según compromiso en entrenos y rendimiento en americanas.<br><br>👉 <em>Puedes acceder a la sección de Equipos desde el menú inferior de la app para ver plantillas y rellenar tu solicitud.</em>`
        },
        {
            id: 'app-noticia-doble-ranking-inicio',
            imageUrl: 'img/americana-night.png',
            title: 'Nuevo Doble Ranking en Inicio: Alterna al Instante entre Entrenos y Americanas',
            category: '🚀 NOVEDADES APP',
            catColor: '#38bdf8',
            theme: 'tournaments',
            emoji: '📊',
            imgGrad: 'linear-gradient(135deg, rgba(56, 189, 248, 0.25) 0%, #0f172a 100%)',
            readTime: '2 min',
            snippet: 'El módulo Top 10 Élite del Inicio ahora incorpora un selector ultra-rápido para consultar la tabla de Entrenos o de Americanas por separado.',
            contentTemplate: `Escuchando las sugerencias de la comunidad, hemos evolucionado la pantalla de Inicio de SomosPadel. Ahora el módulo <strong>TOP 10 ÉLITE</strong> cuenta con un selector de pestañas que permite diferenciar con un solo toque el ranking de <strong>ENTRENOS</strong> y el de <strong>AMERICANAS</strong>.<br><br>Cada modalidad tiene su propia naturaleza competitiva: mientras que en los Entrenos se prima la consistencia táctica y la regularidad semanal en pista de prácticas, en las Americanas computa la velocidad de adaptación con compañeros rotativos y la presión del reloj de 120 minutos.<br><br><strong>{PLAYER1}</strong> comenta entusiasmado: <em>'Ahora se hace justicia con quienes destacan entrenando entre semana y con los especialistas de torneo de fin de semana'</em>. <strong>{PLAYER2}</strong> destaca el podio visual con los trofeos Oro, Plata y Bronce y el carrusel horizontal para el resto del Top 10.`
        },
        {
            id: 'app-noticia-cartas-fut-3d-interactivas',
            imageUrl: 'img/americana-pro.png',
            title: 'Cartas de Jugador 3D estilo FUT: Descubre tu Valoración Media (OVR) y Habilidades',
            category: '🚀 NOVEDADES APP',
            catColor: '#facc15',
            theme: 'action',
            emoji: '🃏',
            imgGrad: 'linear-gradient(135deg, rgba(250, 204, 21, 0.25) 0%, #0f172a 100%)',
            readTime: '3 min',
            snippet: 'Tu perfil personal ahora genera un cromo holográfico interactivo 3D con tus stats de Ataque, Defensa, Físico, Volea y Mentalidad.',
            contentTemplate: `¿Alguna vez te has preguntado qué media tendrías si el pádel tuviera cartas coleccionables como el FIFA / FC 25? ¡Ya está disponible en SomosPadel! Nuestro motor de estadísticas procesa tu historial de victorias, efectividad de quiebre, resiliencia en puntos de oro y partidos disputados para otorgarte tu <strong>Carta FUT Oficial</strong>.<br><br>La carta cuenta con efectos holográficos dorados, plateados o de leyenda, clasificaciones por atributos (ATA, DEF, FIS, MNT, PAS, TAC) y un botón de compartir directo a WhatsApp o Instagram Stories para presumir de cromo con tus compañeros de pista.<br><br><strong>{PLAYER1}</strong> bromea: <em>'Mi carta tiene 88 de smash pero 65 de globo defensivo... ¡la IA no miente!'</em>. <strong>{PLAYER2}</strong> subraya que ganar partidos contra parejas de mayor ELO es la forma más rápida de subir el OVR general de tu cromo.`
        },
        {
            id: 'app-noticia-sudadera-oficial-edicion-limitada',
            imageUrl: 'img/sudadera.jpg',
            title: 'Sudadera Oficial SomosPadel 2026: Tejido Premium de 320g y Edición Limitada',
            category: '🚀 NOVEDADES APP',
            catColor: '#fb923c',
            theme: 'material',
            emoji: '👕',
            imgGrad: 'linear-gradient(135deg, rgba(251, 146, 60, 0.25) 0%, #0f172a 100%)',
            readTime: '2 min',
            snippet: 'Llega la nueva prenda oficial de nuestra comunidad: algodón peinado térmico, capucha envolvente y logotipo bordado en amarillo flúor.',
            contentTemplate: `Para las noches frescas en los clubes y el indispensable tercer tiempo tras dos horas de intensidad en pista, presentamos la <strong>Sudadera Oficial SomosPadel Barcelona 2026</strong>.<br><br>Diseñada con tejido premium de 320 gramos (80% algodón peinado, 20% poliéster técnico), ofrece máxima calidez sin sacrificar transpirabilidad. Presenta costuras reforzadas, bolsillo delantero tipo canguro con compartimento interior para el móvil y detalles de alta visibilidad con el emblema icónico del club.<br><br><strong>{PLAYER1}</strong> señala: <em>'Es comodísima para el calentamiento previo y para quedarse comentando las jugadas con una cerveza en la terraza'</em>. <strong>{PLAYER2}</strong> recuerda que las primeras 50 unidades incluyen la personalización de nombre de jugador o dorsal en la espalda.`
        },
        {
            id: 'app-noticia-piloto-automatico-matchmaking',
            imageUrl: 'img/pista_padel_azul.png',
            title: 'Piloto Automático de Cruces: Matchmaking Inteligente 4 Horas Antes de Cada Evento',
            category: '🚀 NOVEDADES APP',
            catColor: '#a855f7',
            theme: 'courts',
            emoji: '⚡',
            imgGrad: 'linear-gradient(135deg, rgba(168, 85, 247, 0.25) 0%, #0f172a 100%)',
            readTime: '3 min',
            snippet: 'El algoritmo analiza el ELO dinámico de los inscritos para distribuir automáticamente las pistas y garantizar cruces disputados.',
            contentTemplate: `Atrás quedaron las dudas sobre qué pista le corresponde a cada pareja al llegar al club. La app de SomosPadel incorpora un sistema de <strong>Piloto Automático</strong> que se ejecuta exactamente 4 horas antes del pitido inicial de cada americana o entreno.<br><br>El algoritmo cruza el nivel ELO histórico de los inscritos, su racha de victorias en las últimas 3 semanas y la compatibilidad de lados (revés / drive) para conformar grupos de pista hiper-equilibrados, asegurando que desde la Ronda 1 los sets se definan por detalles y emoción máxima.<br><br><strong>{PLAYER1}</strong> recalca: <em>'La sensación de que cualquier pareja puede ganar la pista 1 hace que la americana mantenga la tensión competitiva de principio a fin'</em>. <strong>{PLAYER2}</strong> agradece que los cruces se notifiquen directamente a la app con tiempo para preparar la táctica.`
        },
        {
            id: 'app-noticia-comunidad-500-americanas-record',
            imageUrl: 'img/blog_club_lounge.png',
            title: '¡Hito Histórico! Superamos las 500 Americanas Disputadas y 1.200 Jugadores',
            category: '🚀 NOVEDADES APP',
            catColor: '#22c55e',
            theme: 'community',
            emoji: '🎉',
            imgGrad: 'linear-gradient(135deg, rgba(34, 197, 94, 0.25) 0%, #0f172a 100%)',
            readTime: '2 min',
            snippet: 'La comunidad de SomosPadel Barcelona pulveriza todas las marcas históricas con más de 12.000 juegos disputados en nuestras pistas.',
            contentTemplate: `Lo que comenzó como un grupo de amigos con ganas de jugar partidos igualados en Barcelona se ha convertido en el circuito social de pádel más vibrante de la ciudad. Este mes celebramos un hito histórico: más de <strong>500 eventos oficiales celebrados</strong> y una comunidad activa que supera ya los <strong>1.200 padeleros y padeleras</strong>.<br><br>Más allá de las estadísticas, el verdadero orgullo de SomosPadel reside en los lazos de amistad, las risas en el tercer tiempo, las parejas que se formaron en una americana y ahora compiten juntas en liga federada y el ambiente de respeto mutuo en cada bola.<br><br><strong>{PLAYER1}</strong> emocionado: <em>'Llegué sin conocer a nadie en la ciudad y hoy tengo un grupo de amigos inseparables gracias a SomosPadel'</em>. <strong>{PLAYER2}</strong> agradece a todos los organizadores y jugadores su fidelidad y pasión inquebrantable cada semana.`
        },
        {
            id: 'app-noticia-protocolo-pista-1-corona',
            imageUrl: 'img/pista_padel_azul.png',
            title: 'Protocolo Pista 1 "La Corona": Dinámica Oficial de Ascensos y Permanencia',
            category: '🚀 NOVEDADES APP',
            catColor: '#f59e0b',
            theme: 'courts',
            emoji: '👑',
            imgGrad: 'linear-gradient(135deg, rgba(245, 158, 11, 0.25) 0%, #0f172a 100%)',
            readTime: '3 min',
            snippet: 'Conoce a fondo las reglas de pista reina: cómo subir de pista tras vencer el juego y defender la corona de los retadores.',
            contentTemplate: `En los formatos de americana continua y pozo por niveles, la <strong>Pista 1 (La Corona)</strong> es el epicentro del torneo. Los ganadores de la Pista 1 conservan el reinado pero cambian de pareja, mientras que los perdedores descienden a la Pista 2 para volver a ganarse el ascenso.<br><br>Para evitar empates por tiempo, si el reloj de 20 minutos de la ronda suena con punto en juego, dicho punto se finaliza por completo. En caso de igualdad de juegos al sonar la bocina, se disputa un 'Punto de Oro' directo para decidir quién sube y quién baja de pista.<br><br><strong>{PLAYER1}</strong> revela su estrategia: <em>'En la Pista 1 la presión es doble; hay que jugar con mucho margen sobre la red y no precipitarse en las bolas de contraataque'</em>. <strong>{PLAYER2}</strong> concluye que mantenerse 3 rondas seguidas en la corona es la verdadera prueba de fuego.`
        },
        {
            id: 'app-noticia-radar-meteorologico-live',
            imageUrl: 'img/americana-mixed.png',
            title: 'Radar Meteorológico en Vivo: Humedad, Viento y su Efecto en el Bote de la Bola',
            category: '🚀 NOVEDADES APP',
            catColor: '#38bdf8',
            theme: 'courts',
            emoji: '🌦️',
            imgGrad: 'linear-gradient(135deg, rgba(56, 189, 248, 0.25) 0%, #0f172a 100%)',
            readTime: '2 min',
            snippet: 'El sensor de inicio monitoriza las condiciones ambientales del club para calcular el índice de salida de bola y fricción de cristales.',
            contentTemplate: `Jugar al nivel del mar en Barcelona significa que la meteorología transforma el partido por completo. Con temperaturas altas y baja humedad, el fieltro de la pelota se calienta y el rebote en pared de fondo se dispara más de 35 cm, haciendo que el remate x3 y x4 sea letal.<br><br>Por el contrario, en tardes y noches húmedas con condensación en el vidrio, la pelota patina al impactar y se cae al suelo a ras de moqueta. El widget meteorológico integrado en el Inicio te indica en tiempo real si las condiciones son propicias para el ataque rápido o si conviene optar por bandejas conservadoras y juego de fondo.<br><br><strong>{PLAYER1}</strong> comenta: <em>'Consultar el clima antes de elegir pala con goma blanda o dura te da una ventaja competitiva determinante'</em>. <strong>{PLAYER2}</strong> recuerda secar siempre los cristales antes del inicio de cada ronda.`
        },
        {
            id: 'cultura-fair-play',
            imageUrl: 'img/blog_padel_twister_team.jpg',
            title: 'Cultura Fair Play: Protocolo de Convivencia y Regla de "Dos Bolas" ante Dudas',
            category: '🤝 COMUNIDAD',
            catColor: '#a855f7',
            theme: 'community',
            emoji: '🤝',
            imgGrad: 'linear-gradient(135deg, rgba(168, 85, 247, 0.25) 0%, #0f172a 100%)',
            readTime: '2 min',
            snippet: 'En caso de discrepancia en una línea ajustada o roce de red, se repite el punto con nobleza. El respeto deportivo es innegociable.',
            contentTemplate: `En <strong>SomosPadel Barcelona</strong> el resultado siempre queda en segundo plano frente a los valores compartidos. Una comunidad sana y competitiva se construye punto a punto cuando ambos lados de la red compiten con máxima entrega pero con absoluta nobleza arbitral.<br><br>
            <strong>⚡ Decálogo de Etiqueta y Convivencia en el 20x10:</strong><br>
            • <strong>La Regla de las "Dos Bolas":</strong> Si una bola bota en el límite de la línea y la pareja restadora tiene una duda sincera sobre si fue dentro o fuera, el protocolo es cantar 'dos bolas' y repetir el saque al instante, sin discusiones ni polémicas.<br>
            • <strong>Autocantar Invasiones y Roce de Red:</strong> Cualquier roce involuntario de pala, zapatilla o cuerpo con la red o los postes debe ser cantado inmediatamente por el propio infractor.<br>
            • <strong>Cortesía en Pelotas Afortunadas:</strong> Pedir disculpas levantando la mano tras una bola de cinta o toque de verja fortuito, y jamás celebrar los errores no forzados del rival.<br><br>
            <div class="journal-coach-tip-box" style="margin: 16px 0; background: rgba(204, 255, 0, 0.08); border-left: 4px solid #CCFF00; border-radius: 0 14px 14px 0; padding: 14px 16px;">
                <div style="font-weight: 950; color: #CCFF00; font-size: 0.85rem; margin-bottom: 5px; display: flex; align-items: center; gap: 6px;">
                    <i class="fas fa-handshake"></i> FILOSOFÍA SOMOSPADEL
                </div>
                <div style="font-size: 0.82rem; color: rgba(255, 255, 255, 0.9); line-height: 1.5;">
                    <em>'Ganar un punto con trampa o tensión no tiene mérito. Preferimos repetir el punto y ganar el respeto de todos en el tercer tiempo.'</em> — <strong>{PLAYER1}</strong> & <strong>{PLAYER2}</strong>
                </div>
            </div>`
        },
        {
            id: 'app-noticia-fair-play-regla-dos-bolas',
            imageUrl: 'img/blog_padel_twister_team.jpg',
            title: 'Cultura Fair Play: Protocolo de Convivencia y Regla de "Dos Bolas" ante Dudas',
            category: '🤝 COMUNIDAD',
            catColor: '#a855f7',
            theme: 'community',
            emoji: '🤝',
            imgGrad: 'linear-gradient(135deg, rgba(168, 85, 247, 0.25) 0%, #0f172a 100%)',
            readTime: '2 min',
            snippet: 'En caso de discrepancia en una línea ajustada o roce de red, se repite el punto con elegancia. El respeto es innegociable.',
            contentTemplate: `En SomosPadel nos mueve la competitividad sana, pero por encima de cualquier trofeo o punto de ranking está la deportividad y el respeto hacia los compañeros de juego.<br><br>
            Si una bola bota en el límite de la línea y la pareja receptora tiene dudas honestas sobre si tocó fuera o dentro, la normativa estipula cantar 'dos bolas' y repetir el saque de inmediato, sin discusiones ni pérdidas de tiempo. Asimismo, cualquier invasión involuntaria o roce de pala con la red debe ser cantada por el propio infractor.<br><br>
            <strong>{PLAYER1}</strong> subraya: <em>'Ganar un punto con trampa o polémica no tiene ningún mérito; preferimos perder el punto y ganar el respeto de todos'</em>. <strong>{PLAYER2}</strong> aplaude que el fair play sea la seña de identidad del club.`
        },
        {
            id: 'palas-control-potencia',
            imageUrl: 'img/blog_racket_ball.png',
            title: 'Palas de Control vs Potencia: ¿Qué Formato Maximiza Tu Rendimiento Real?',
            category: '👟 MATERIAL',
            catColor: '#fb923c',
            theme: 'material',
            emoji: '🏓',
            imgGrad: 'linear-gradient(135deg, rgba(251, 146, 60, 0.25) 0%, #0f172a 100%)',
            readTime: '3 min',
            snippet: 'Redonda, lágrima o diamante: analiza el balance, la dureza del plano y el punto dulce para evitar lesiones de codo y definir con soltura.',
            contentTemplate: `Elegir la pala correcta es el primer paso para desbloquear tu verdadero potencial en pista. Una pala inadecuada no solo merma tu precisión defensiva, sino que sobrecarga las articulaciones del antebrazo y hombro por culpa de vibraciones descompensadas.<br><br>
            <strong>⚡ Claves según Formato Geométrico:</strong><br>
            • <strong>Formato Redondo (Control Total):</strong> Balance bajo hacia el puño y amplio punto dulce central. Ideal para jugadores de drive que priorizan volumen de bola, globos precisos y defensa en el fondo.<br>
            • <strong>Formato Diamante (Ataque Aéreo):</strong> Balance alto hacia la cabeza. Otorga palanca devastadora en el smash por tres y víboras rápidas, exigiendo técnica sólida para no fallar fuera del punto dulce.<br>
            • <strong>Formato Lágrima / Gota (Polivalencia):</strong> Balance medio equilibrado. La mejor opción si buscas alternar defensa rocosa y aceleración en la red.<br><br>
            <strong>{PLAYER1}</strong> comenta: <em>'Probar una pala con balance más equilibrado redujo mis dolores de antebrazo y me dio más confianza en la volea'</em>. <strong>{PLAYER2}</strong> sugiere no elegir una pala dura en invierno si juegas en pistas húmedas.`
        },
        {
            id: 'nutricion-hidratacion',
            imageUrl: 'img/blog_padel_nutrition.jpg',
            title: 'Hidratación Inteligente: Por Qué el Agua Sola No Evita el Bajón en el Tercer Set',
            category: '🍎 NUTRICIÓN',
            catColor: '#22c55e',
            theme: 'nutrition',
            emoji: '💧',
            imgGrad: 'linear-gradient(135deg, rgba(34, 197, 94, 0.25) 0%, #0f172a 100%)',
            readTime: '3 min',
            snippet: 'En 120 minutos de americana pierdes hasta 1.8 litros de sudor y electrolitos clave. Aprende a pautar sales minerales para evitar calambres y niebla mental.',
            contentTemplate: `Durante un partido intenso de pádel o una americana de dos horas en indoor, la temperatura corporal y la tasa de sudoración se disparan. Beber únicamente agua pura en grandes volúmenes puede diluir aún más los niveles de sodio en sangre, acelerando la aparición de fatiga central y calambres musculares.<br><br>
            <strong>⚡ Protocolo de Reposición en Pista:</strong><br>
            • <strong>Sorbos Cortos y Frecuentes:</strong> 100-150 ml en cada cambio de campo impar, sin esperar a tener sensación de sed.<br>
            • <strong>Electrolitos Esenciales:</strong> Añadir entre 400 y 600 mg de sodio y potasio por litro de agua para asegurar la contractilidad muscular.<br>
            • <strong>Aporte Glucídico:</strong> Un plátano maduro o gel suave en el descanso entre la ronda 3 y 4 previene el agotamiento glucogénico.<br><br>
            <strong>{PLAYER1}</strong> detalla: <em>'Desde que llevo sales minerales en el bidón no he vuelto a sufrir tirones en los gemelos en los finales de americana'</em>. <strong>{PLAYER2}</strong> recuerda que la hidratación correcta comienza el día anterior.`
        },
        {
            id: 'tactica-defensa-cristal',
            imageUrl: 'img/blog_ball_glass.png',
            title: 'Defensa de Doble Pared: Los Giros Mecánicos y la Lectura del Rebote',
            category: '💡 CONSEJOS',
            catColor: '#f59e0b',
            theme: 'courts',
            emoji: '📐',
            imgGrad: 'linear-gradient(135deg, rgba(245, 158, 11, 0.25) 0%, #0f172a 100%)',
            readTime: '4 min',
            snippet: 'Acompañar la trayectoria en lugar de perseguir la bola: domina la apertura de apoyos y sal del cristal con globos milimétricos al rincón.',
            contentTemplate: `La doble pared (fondo-lateral o lateral-fondo) es la pesadilla del jugador en progresión pero la gran aliada del jugador avanzado. El principio mecánico clave consiste en no correr hacia la bola, sino acompañar su parábola natural girando sobre el pie de apoyo.<br><br>
            <strong>⚡ 3 Pasos Biomecánicos Infalibles:</strong><br>
            • <strong>Identificación del Primer Contacto:</strong> Observa si toca primero fondo y abre hacia la pared lateral, o si entra por el lateral hacia el fondo.<br>
            • <strong>Armado Corto y Abajo:</strong> Mantén la pala preparada por debajo de la cadera. Si armas alto contra el cristal te faltará espacio y golpearás mordido.<br>
            • <strong>Salida por Globo Cruzado:</strong> Una vez recuperada la bola, no intentes ganar el punto con un tiro plano apresurado: ejecuta un globo alto y cruzado para dar tiempo a subir a la red.<br><br>
            <strong>{PLAYER1}</strong> explica: <em>'Flexionar las rodillas y esperar a que la bola pase el cuerpo antes de girar te da todo el tiempo del mundo'</em>. <strong>{PLAYER2}</strong> recalca no perder de vista la bola en ningún instante del giro.`
        },
        {
            id: 'salud-prevencion-epicondilitis',
            title: 'Blindaje del Codo: Prevención y Ejercicios Excéntricos para Evitar la Epicondilitis',
            category: '💪 SALUD',
            catColor: '#ef4444',
            theme: 'health',
            emoji: '🩺',
            imgGrad: 'linear-gradient(135deg, rgba(239, 68, 68, 0.25) 0%, #0f172a 100%)',
            readTime: '3 min',
            snippet: 'El codo de tenista es la molestia más común en el pádel. Rutinas de fortalecimiento del extensor radial, elección de grips y balance de pala.',
            contentTemplate: `La epicondilitis lateral se origina por microtraumatismos repetitivos en la inserción de los tendones extensores de la muñeca. En el pádel, suele detonarse por impactar la bola tarde con la muñeca flexionada o por usar palas excesivamente cabezonas.<br><br>
            <strong>⚡ Prevención Activa:</strong><br>
            • <strong>Grosor del Grip:</strong> Si el puño es muy fino, tienes que apretar con demasiada fuerza. Añade overgrips hasta que tu dedo índice quepa con holgura entre la punta de tus dedos y la palma.<br>
            • <strong>Calentamiento con Gomas:</strong> Realiza 2 minutos de extensiones y rotaciones de muñeca con banda elástica antes de entrar a pista.<br>
            • <strong>Impacto por Delante:</strong> Procura golpear siempre la bola por delante de la cadera para que la fuerza provenga del peso del cuerpo y no del codo.<br><br>
            <strong>{PLAYER1}</strong> aconseja: <em>'Aplicar hielo 10 minutos tras un partido exigente y estirar los extensores mantiene el codo como nuevo'</em>. <strong>{PLAYER2}</strong> recomienda revisar el estado de las pelotas y no jugar con bolas mojadas o apelmazadas.`
        },
        {
            id: 'app-noticia-pwa-instalacion-movil',
            imageUrl: 'img/americana-pro.png',
            title: 'Cómo Instalar SomosPadel como App Nativa en iPhone y Android sin Tiendas',
            category: '🚀 NOVEDADES APP',
            catColor: '#CCFF00',
            theme: 'material',
            emoji: '📱',
            imgGrad: 'linear-gradient(135deg, rgba(204, 255, 0, 0.25) 0%, #0f172a 100%)',
            readTime: '2 min',
            snippet: 'Añade el acceso directo a tu pantalla de inicio en 10 segundos: disfruta de pantalla completa, fluidez nativa y carga sin esperas.',
            contentTemplate: `Para disfrutar de la mejor experiencia visual en tu móvil, SomosPadel está construida como una <strong>Progressive Web App (PWA) de última generación</strong>. No necesitas descargar actualizaciones pesadas desde App Store o Google Play: se actualiza al instante cada vez que abres la app.<br><br><strong>En iPhone / Safari:</strong> Pulsa el botón 'Compartir' (icono con flecha hacia arriba en la barra inferior del navegador), baja en el menú y selecciona <em>'Añadir a pantalla de inicio'</em>.<br><br><strong>En Android / Chrome:</strong> Pulsa los tres puntos de la esquina superior derecha y toca en <em>'Instalar aplicación'</em> o <em>'Añadir a pantalla principal'</em>.<br><br><strong>{PLAYER1}</strong> señala: <em>'Al tener el icono en el escritorio del móvil se abre a pantalla completa como una app nativa y no gasta batería ni almacenamiento'</em>. <strong>{PLAYER2}</strong> recomienda hacerlo a todos los nuevos inscritos para recibir avisos de pista al momento.`
        }
    ];

    // Matrices para el generador procedural infinito (combinatoria sin repeticiones)
    const PROCEDURAL_TOPICS = [
        {
            topic: 'La Salida de Pared Plana',
            cat: '🏫 CLINIC',
            color: '#ec4899',
            emoji: '🎾',
            theme: 'courts',
            hook: 'Golpear con la pala paralela al cristal para una bola baja que resbala.',
            intro: 'La salida de pared plana es el golpe que más seguridad aporta al fondo de pista cuando la bola sale con fuerza.',
            tip: 'Mantén la flexión de rodillas y deja que la bola supere la línea de tu cuerpo antes de empujar hacia adelante.'
        },
        {
            topic: 'El Saque con Efecto a la Reja',
            cat: '💡 CONSEJOS',
            color: '#f59e0b',
            emoji: '🎯',
            theme: 'action',
            hook: 'Bote imprevisible en la malla lateral para arrancar el punto en ventaja.',
            intro: 'Un buen servicio en pádel no busca el ace directo, sino un rebote irregular en la reja que fuerce una devolución forzada.',
            tip: 'Impacta la bola a la altura máxima permitida (la cintura) cortando de arriba a abajo con la muñeca firme.'
        },
        {
            topic: 'La Volea Profunda al Rincón',
            cat: '💡 CONSEJOS',
            color: '#f59e0b',
            emoji: '⚡',
            theme: 'action',
            hook: 'Bolas rasas que mueren en la esquina obligando al rival a doblar la cintura.',
            intro: 'Volear sin profundidad permite al rival contraatacar con comodidad. La volea al rincón es el arma de control definitiva.',
            tip: 'Termina el golpe apuntando con la pala hacia el lugar exacto donde quieres que bote la bola.'
        },
        {
            topic: 'Manejo del Viento en Pistas Outdoor',
            cat: '💡 CONSEJOS',
            color: '#f59e0b',
            emoji: '💨',
            theme: 'courts',
            hook: 'Cómo compensar las rachas de aire jugando bolas más tensas y seguras.',
            intro: 'Jugar al aire libre en Barcelona implica lidiar con rachas de viento que alteran la parábola del globo y el rebote en cristal.',
            tip: 'A favor de viento acorta los globos para que no salgan por el fondo; en contra, tira con más profundidad y altura.'
        },
        {
            topic: 'El Calzado en Pistas Mojadas o Húmedas',
            cat: '👟 MATERIAL',
            color: '#fb923c',
            emoji: '👟',
            theme: 'material',
            hook: 'Pistas nocturnas con humedad: precauciones para no patinar en las frenadas.',
            intro: 'En las noches de invierno o primavera, el rocío en los cristales y la moqueta modifica el agarre de forma drástica.',
            tip: 'Limpia la suela de tus zapatillas entre puntos y no intentes remates en carrera forzada sobre superficie húmeda.'
        },
        {
            topic: 'Nutrición para Americanas Matinales',
            cat: '🍎 NUTRICIÓN',
            color: '#22c55e',
            emoji: '🥐',
            theme: 'nutrition',
            hook: 'El desayuno perfecto para competir con energía desde las 9:00 AM.',
            intro: 'Competir a primera hora de la mañana requiere planificar el desayuno con suficiente antelación para no sufrir picos de hipoglucemia.',
            tip: 'Despierta al menos 90 minutos antes del torneo y opta por carbohidratos complejos y un café suave sin lácteos pesados.'
        },
        {
            topic: 'Ritual de Respiración Antes de Sacar',
            cat: '🧠 MENTAL',
            color: '#38bdf8',
            emoji: '🧘‍♂️',
            theme: 'mental',
            hook: 'Tres botes de pelota y una inhalación profunda para resetear pulsaciones.',
            intro: 'Los mejores jugadores del circuito tienen un ritual sagrado antes de cada servicio para aislarse del ruido exterior.',
            tip: 'Inhala por la nariz, suelta el aire lentamente y visualiza la trayectoria exacta de tu saque antes de golpear.'
        },
        {
            topic: 'El Smash en Suspensión para Jugadores Ágiles',
            cat: '🏫 CLINIC',
            color: '#ec4899',
            emoji: '🚀',
            theme: 'action',
            hook: 'Impactar en el punto más alto para sacar la bola por 4 metros.',
            intro: 'El remate en salto permite alcanzar un ángulo de caída mucho más pronunciado, facilitando que la bola supere la verja de fondo.',
            tip: 'El salto debe ser vertical y hacia adelante, utilizando el brazo no dominante como guía visual del punto de caída.'
        },
        {
            topic: 'Cuidado de Articulaciones en Jugadores Veteranos',
            cat: '💪 SALUD',
            color: '#ef4444',
            emoji: '🩺',
            theme: 'health',
            hook: 'Cómo mantener el nivel competitivo a partir de los 40 años sin dolor.',
            intro: 'La experiencia táctica de un jugador veterano puede superar a la potencia juvenil si se cuida la recuperación articular.',
            tip: 'Incluye suplementación con colágeno y magnesio, y jamás saltes la sesión de estiramientos tras los partidos.'
        },
        {
            topic: 'El Juego Psicológico en el Tie-Break',
            cat: '🧠 MENTAL',
            color: '#38bdf8',
            emoji: '🔥',
            theme: 'mental',
            hook: 'Siete puntos que deciden un set: concentración punto a punto.',
            intro: 'El desempate a 7 puntos es una prueba de fuego para los nervios. Las prisas y los tiros milagrosos suelen costar el set.',
            tip: 'Concéntrate únicamente en el punto presente. Jugar a asegurar con margen es la estrategia estadística ganadora.'
        }
    ];

    // Objeto Exportado Global
    window.NewsCatalog = {
        photoLibrary: PHOTO_LIBRARY,
        allPhotos: ALL_PHOTOS,
        articles: ARTICLES_DATABASE,

        /**
         * Obtiene una foto local HD temática variada y rotada por semilla diaria
         */
        getPhoto(theme = 'courts', seed = 0) {
            const list = PHOTO_LIBRARY[theme] || PHOTO_LIBRARY.courts;
            return list[Math.abs(seed) % list.length];
        },

        /**
         * Genera una URL de imagen IA 100% nueva y única cada día para cada noticia,
         * garantizando variedad visual diaria real sobre pádel.
         */
        buildFreshAiImageUrl(post, slotIdx = 0, date = new Date()) {
            const theme = (post && post.theme) || this.detectTheme(post || {});
            const prompts = AI_PHOTO_PROMPTS[theme] || AI_PHOTO_PROMPTS.courts;
            const daySeed = getDaySeed(date);
            const idHash = hashString(`${post?.id || post?.title || 'padel'}-${slotIdx}`);
            const promptText = prompts[(daySeed + slotIdx + idHash) % prompts.length];
            const uniqueSeed = (daySeed * 131 + (slotIdx + 1) * 977 + (idHash % 9973)) % 99999999;
            return `https://image.pollinations.ai/prompt/${encodeURIComponent(promptText)}?width=960&height=540&nologo=true&seed=${uniqueSeed}`;
        },

        /**
         * Valida si una URL de imagen es apta para SomosPádel Journal
         */
        isValidJournalImage(url) {
            if (!url || typeof url !== 'string') return false;
            if (url.includes('unsplash.com')) return false;
            if (url.includes('soccer') || url.includes('football') || url.includes('nike')) return false;
            return url.startsWith('img/') ||
                   url.startsWith('https://image.pollinations.ai/') ||
                   url.startsWith('https://firebasestorage.googleapis.com/') ||
                   url.startsWith('https://storage.googleapis.com/');
        },

        /**
         * Devuelve un mapa de imágenes locales HD de respaldo (sin repetir) para onerror/offline
         */
        assignFallbackPhotos(posts, date = new Date()) {
            const fallbacks = {};
            const used = new Set();
            const dayOffset = getDayOfYear(date);

            (posts || []).forEach((post, idx) => {
                const theme = post.theme || this.detectTheme(post);
                const themePool = PHOTO_LIBRARY[theme] || PHOTO_LIBRARY.courts;
                const rotatedThemePool = themePool.map((_, i) => themePool[(i + dayOffset + idx) % themePool.length]);
                const rotatedAllPool = ALL_PHOTOS.map((_, i) => ALL_PHOTOS[(i + dayOffset + idx) % ALL_PHOTOS.length]);

                const localPreferred = (post.fallbackImageUrl && post.fallbackImageUrl.startsWith('img/'))
                    ? post.fallbackImageUrl
                    : (post.imageUrl && post.imageUrl.startsWith('img/') ? post.imageUrl : null);

                let chosen = null;
                if (localPreferred && !used.has(localPreferred)) {
                    chosen = localPreferred;
                } else {
                    chosen = rotatedThemePool.find(img => !used.has(img))
                          || rotatedAllPool.find(img => !used.has(img))
                          || rotatedAllPool[idx % rotatedAllPool.length];
                }
                used.add(chosen);
                fallbacks[post.id] = chosen;
            });

            return fallbacks;
        },

        /**
         * Obtiene una lista de fotos SIEMPRE NUEVAS y deduplicadas para un conjunto de posts.
         * Por defecto combina imágenes generadas únicas diarias (IA con seed por día+noticia)
         * para los slots principales, con respaldo automático a la fototeca local HD ampliada.
         */
        assignUniquePhotos(posts, options = {}) {
            const { preferFreshDaily = true, maxFreshAiSlots = 12, date = new Date() } = options;
            const assigned = {};
            const used = new Set();
            const fallbacks = this.assignFallbackPhotos(posts, date);

            (posts || []).forEach((post, idx) => {
                // Guardar siempre el fallback local único en el propio objeto si es mutable
                if (post && typeof post === 'object' && !post.fallbackImageUrl) {
                    post.fallbackImageUrl = fallbacks[post.id];
                }

                // 1. Si el post ya trae una imagen IA única generada o está en los primeros slots visibles, generar/usar imagen nueva diaria
                if (preferFreshDaily && idx < maxFreshAiSlots) {
                    const freshUrl = (post.freshImageUrl && this.isValidJournalImage(post.freshImageUrl))
                        ? post.freshImageUrl
                        : ((post.imageUrl && post.imageUrl.startsWith('https://image.pollinations.ai/'))
                            ? post.imageUrl
                            : this.buildFreshAiImageUrl(post, idx, date));
                    if (!used.has(freshUrl)) {
                        assigned[post.id] = freshUrl;
                        used.add(freshUrl);
                        return;
                    }
                }

                // 2. Para el resto de la hemeroteca (o si preferFreshDaily=false), usar fototeca local HD deduplicada y rotada por día
                assigned[post.id] = fallbacks[post.id] || this.getPhoto(this.detectTheme(post), idx + getDayOfYear(date));
                used.add(assigned[post.id]);
            });

            return assigned;
        },

        detectTheme(post) {
            const t = ((post.title || '') + ' ' + (post.category || '')).toLowerCase();
            if (t.includes('material') || t.includes('pala') || t.includes('suela') || t.includes('pelota') || t.includes('grip') || t.includes('overgrip') || t.includes('balance')) return 'material';
            if (t.includes('salud') || t.includes('codo') || t.includes('lesi') || t.includes('hombro') || t.includes('calambres') || t.includes('rodilla') || t.includes('gemelo') || t.includes('antebrazo')) return 'health';
            if (t.includes('nutrici') || t.includes('hidrat') || t.includes('comida') || t.includes('recupera') || t.includes('electrolit')) return 'nutrition';
            if (t.includes('mental') || t.includes('oro') || t.includes('concentra') || t.includes('nervios') || t.includes('resetear') || t.includes('cerrar un partido')) return 'mental';
            if (t.includes('torneo') || t.includes('americana') || t.includes('ranking') || t.includes('elo') || t.includes('novedad') || t.includes('push') || t.includes('suizo')) return 'tournaments';
            if (t.includes('comunidad') || t.includes('equipo') || t.includes('pareja') || t.includes('twister') || t.includes('comunicaci')) return 'community';
            if (t.includes('smash') || t.includes('bandeja') || t.includes('víbora') || t.includes('vibora') || t.includes('remate') || t.includes('volea') || t.includes('bajada') || t.includes('dejada') || t.includes('clinic')) return 'action';
            return 'courts';
        },

        /**
         * Genera 6 noticias COMPLETAMENTE NUEVAS cada día (fecha real, contenido editorial,
         * protagonistas rotativos e imagen única diaria).
         */
        generateDailyFreshPosts(date = new Date(), player1 = null, player2 = null) {
            const dateKey = getDateKey(date);
            const dayOfYear = getDayOfYear(date);
            const daySeed = getDaySeed(date);
            const prettyDate = new Intl.DateTimeFormat('es-ES', {
                day: 'numeric',
                month: 'short'
            }).format(date);

            // Rotar el orden de los 6 bloques cada día para que la Portada Hero cambie de categoría cada día
            const rotatedTemplates = DAILY_FRESH_TEMPLATES.map((_, i) =>
                DAILY_FRESH_TEMPLATES[(i + dayOfYear) % DAILY_FRESH_TEMPLATES.length]
            );

            return rotatedTemplates.map((tpl, idx) => {
                const angleIdx = (dayOfYear + idx * 2 + Math.floor(daySeed / 7)) % tpl.angles.length;
                const angle = tpl.angles[angleIdx];
                const p1 = player1 || CLUB_PLAYERS_POOL[(dayOfYear + idx * 3) % CLUB_PLAYERS_POOL.length];
                const p2 = player2 || CLUB_PLAYERS_POOL[(dayOfYear + idx * 3 + 4) % CLUB_PLAYERS_POOL.length];
                const id = `daily-${dateKey}-${tpl.slot}-${angleIdx}`;
                const fallbackImg = this.getPhoto(tpl.theme, dayOfYear + idx);

                const postObj = {
                    id,
                    title: angle.title,
                    category: tpl.category,
                    catColor: tpl.catColor,
                    emoji: tpl.emoji,
                    theme: tpl.theme,
                    imgGrad: tpl.imgGrad,
                    readTime: idx % 2 === 0 ? '3 min' : '4 min',
                    date: `Hoy · ${prettyDate}`,
                    isFreshDaily: true,
                    timestamp: Date.now() - idx * 60000,
                    snippet: angle.snippet,
                    fallbackImageUrl: fallbackImg,
                    content: `
                        <p><strong>Edición ${prettyDate} · SomosPádel Barcelona:</strong> ${angle.lead}</p>
                        <p><strong>📋 Aplicación directa en pista hoy:</strong> ${angle.drill}</p>
                        <p>En nuestras últimas jornadas del club, <strong>${p1}</strong> lo resumía así: <em>«Cuando aplicas este ajuste desde el calentamiento, sientes el control del partido incluso contra parejas muy pegadoras»</em>. Su compañero <strong>${p2}</strong> coincide en que trabajar este detalle durante las americanas semanales marca una diferencia inmediata en el marcador.</p>
                        <p><strong>💡 Clave del Coach para hoy:</strong> ${angle.coachKey}</p>
                    `.trim()
                };

                postObj.freshImageUrl = this.buildFreshAiImageUrl(postObj, idx, date);
                postObj.imageUrl = postObj.freshImageUrl;
                return postObj;
            });
        },

        /**
         * Devuelve un post procedural dinámico combinatorio
         */
        generateProceduralPost(player1, player2, seed = Date.now()) {
            const topic = PROCEDURAL_TOPICS[seed % PROCEDURAL_TOPICS.length];
            const img = this.getPhoto(topic.theme, seed);
            const id = `proc-${seed}-${topic.topic.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

            return {
                id: id,
                title: topic.topic,
                category: topic.cat,
                catColor: topic.color,
                emoji: topic.emoji,
                theme: topic.theme,
                imageUrl: img,
                fallbackImageUrl: img,
                snippet: topic.hook,
                readTime: '3 min',
                date: 'Reciente',
                imgGrad: 'linear-gradient(135deg, #1e293b, #0f172a)',
                content: `${topic.intro}<br><br>El jugador <strong>${player1}</strong> nos explicaba cómo lo aplica en pista: <em>'${topic.tip}'</em>. Su compañero <strong>${player2}</strong> recalca la importancia de practicar esta situación en los entrenamientos semanales antes de llevarla a la competición oficial.`
            };
        },

        /**
         * Obtiene el catálogo completo rotado diariamente:
         * 1) 6 noticias frescas generadas HOY con imágenes siempre nuevas
         * 2) Resto del catálogo curado + procedural rotado según el día del año
         */
        getFullCatalog(player1 = 'Alejandro Coscolín', player2 = 'Bernat Pecharromán', date = new Date()) {
            const dayOffset = getDayOfYear(date);

            // 1. 6 noticias frescas del día
            const dailyFresh = this.generateDailyFreshPosts(date);

            // 2. Artículos curados rotados por día para que nunca salgan siempre los mismos al inicio
            const baseMapped = ARTICLES_DATABASE.map((art, idx) => {
                const fallbackImg = art.imageUrl || this.getPhoto(art.theme, idx + dayOffset);
                const content = (art.contentTemplate || art.content || '')
                    .replace(/{PLAYER1}/g, player1)
                    .replace(/{PLAYER2}/g, player2);

                return {
                    ...art,
                    imageUrl: fallbackImg,
                    fallbackImageUrl: fallbackImg,
                    content: content,
                    date: art.date || 'Reciente'
                };
            });

            const shift = (dayOffset * 5) % Math.max(baseMapped.length, 1);
            const rotatedBase = [
                ...baseMapped.slice(shift),
                ...baseMapped.slice(0, shift)
            ];

            // 3. Posts procedurales también rotados
            const generated = PROCEDURAL_TOPICS.map((_, i) =>
                this.generateProceduralPost(player1, player2, i + 100 + dayOffset)
            );

            // Deduplicar por título normalizado
            const seenTitles = new Set();
            const combined = [];
            [...dailyFresh, ...rotatedBase, ...generated].forEach(item => {
                const key = (item.title || '').trim().toLowerCase();
                if (key && !seenTitles.has(key)) {
                    seenTitles.add(key);
                    combined.push(item);
                }
            });

            return combined;
        }
    };

    console.log(`📚 [NewsCatalog] Motor diario activo: 6 noticias frescas/día + ${ARTICLES_DATABASE.length + PROCEDURAL_TOPICS.length} artículos curados y fototeca HD de ${ALL_PHOTOS.length} imágenes + generación diaria única.`);
})();
