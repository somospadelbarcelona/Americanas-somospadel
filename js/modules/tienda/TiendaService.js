/**
 * TiendaService.js - Motor Comercial, Catálogo, Colaboradores y Analítica
 * Plataforma Oficial SomosPadel Barcelona
 */
(function (root, factory) {
    if (typeof define === 'function' && define.amd) {
        define([], factory);
    } else if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        root.TiendaService = factory();
    }
}(typeof self !== 'undefined' ? self : this, function () {

    const STORAGE_KEY_PRODS = 'somospadel_tienda_productos_v1';
    const STORAGE_KEY_PARTNERS = 'somospadel_tienda_proveedores_v1';
    const STORAGE_KEY_CLUBS = 'somospadel_tienda_clubes_v1';
    const STORAGE_KEY_PROMOS = 'somospadel_tienda_promociones_v1';
    const STORAGE_KEY_STATS = 'somospadel_tienda_stats_v1';
    const STORAGE_KEY_ROLE = 'somospadel_tienda_current_role';
    const STORAGE_KEY_ORDERS = 'somospadel_tienda_pedidos_v1';
    const STORAGE_KEY_ORDERS_CLOUD_SYNCED = 'somospadel_tienda_orders_cloud_synced_v1';
    const STORAGE_KEY_SETTINGS = 'somospadel_tienda_settings_v1';
    const SESSION_AUTH_KEY = 'sp_tienda_admin_auth';
    const STAFF_TIENDA_ROLES = ['admin', 'admin_player', 'super_admin', 'superadmin', 'organizador', 'organizer', 'organizador_bcn', 'organizer_bcn', 'marketing_tienda'];

    const DEFAULT_SETTINGS = {
        storeName: 'Tienda Oficial SomosPadel Barcelona',
        whatsappPhone: '34649219350',
        emailContact: 'tienda@somospadelbcn.com',
        freeShippingThreshold: 50,
        shippingCost: 4.95,
        announcementBanner: '🎾 Envíos express 24/48h · Recogida GRATIS en tu club o próxima Americana',
        announcementActive: true,
        couponsEnabled: false,
        storeStatus: 'open',
        currency: '€'
    };

    const DEFAULT_ORDERS = [
        {
            id: 'ORD-2026-1001',
            date: '2026-10-06 18:30',
            customerName: 'Carlos Santillana',
            customerPhone: '+34 654 998 877',
            customerEmail: 'carlos.padel@gmail.com',
            products: [
                { id: 'prod-bullpadel-hack', name: 'Bullpadel Hack 03 2026', qty: 1, price: 249.00 }
            ],
            totalAmount: 249.00,
            commission: 37.35,
            paymentMethod: 'Bizum',
            shippingMethod: 'Recogida en Club Pista Central',
            status: 'Pagado',
            notes: 'Entregar en la Americana del sábado 11:00h.'
        },
        {
            id: 'ORD-2026-1002',
            date: '2026-10-06 20:15',
            customerName: 'Marta Domínguez',
            customerPhone: '+34 611 223 344',
            customerEmail: 'marta.d@hotmail.com',
            products: [
                { id: 'prod-asics-gel-resolution', name: 'Zapatillas Asics Gel-Resolution 9 Padel', qty: 1, price: 119.00 },
                { id: 'prod-overgrips-wilson-12', name: 'Tambor Overgrips Wilson Pro (12 Uds)', qty: 1, price: 18.50 }
            ],
            totalAmount: 137.50,
            commission: 17.85,
            paymentMethod: 'Tarjeta de Crédito',
            shippingMethod: 'Envío a Domicilio (Barcelona)',
            status: 'Enviado',
            notes: 'Talla 39 de zapatillas confirmada.'
        },
        {
            id: 'ORD-2026-1003',
            date: '2026-10-07 11:45',
            customerName: 'Javier Navarro',
            customerPhone: '+34 677 334 455',
            customerEmail: 'javi.navarro@empresa.com',
            products: [
                { id: 'prod-cajon-24-head', name: 'Cajón 24 Botes HEAD Padel Pro S', qty: 1, price: 114.90 }
            ],
            totalAmount: 114.90,
            commission: 11.49,
            paymentMethod: 'Transferencia Bancaria',
            shippingMethod: 'Envío Express Club',
            status: 'Entregado',
            notes: 'Para el grupo de entrenos de competición.'
        },
        {
            id: 'ORD-2026-1004',
            date: '2026-10-07 17:10',
            customerName: 'Alejandro Morales',
            customerPhone: '+34 622 887 766',
            customerEmail: 'alex.morales@gmail.com',
            products: [
                { id: 'prod-nox-at10-18k', name: 'NOX AT10 Genius 18K Agustín Tapia', qty: 1, price: 265.00 }
            ],
            totalAmount: 265.00,
            commission: 37.10,
            paymentMethod: 'Bizum',
            shippingMethod: 'Recogida en Pista',
            status: 'Pendiente',
            notes: 'Pendiente de verificar comprobante de Bizum.'
        }
    ];

    // Categorías oficiales
    const CATEGORIES = [
        { id: 'todos', name: 'Todos los Productos', icon: 'fa-boxes-stacked' },
        { id: 'palas', name: 'Palas', icon: 'fa-table-tennis-paddle-ball' },
        { id: 'pelotas', name: 'Pelotas', icon: 'fa-circle-dot' },
        { id: 'paleteros', name: 'Paleteros', icon: 'fa-briefcase' },
        { id: 'mochilas', name: 'Mochilas', icon: 'fa-bag-shopping' },
        { id: 'overgrips', name: 'Overgrips', icon: 'fa-ribbon' },
        { id: 'protectores', name: 'Protectores', icon: 'fa-shield-halved' },
        { id: 'accesorios', name: 'Accesorios', icon: 'fa-toolbox' },
        { id: 'textil', name: 'Textil Deportivo', icon: 'fa-shirt' },
        { id: 'zapatillas', name: 'Zapatillas', icon: 'fa-shoe-prints' },
        { id: 'packs', name: 'Packs Promocionales', icon: 'fa-box-open' },
        { id: 'clubes', name: 'Material para Clubes', icon: 'fa-building' }
    ];

    // Clubes colaboradores oficiales (orden exacto de sedes SomosPadel BCN)
    const DEFAULT_COLLABORATOR_CLUBS = [
        {
            id: 'club-barcelona-padel-el-prat',
            order: 1,
            name: 'Barcelona Pádel el Prat',
            location: 'El Prat de Llobregat · Sede Oficial',
            logoUrl: 'img/clubes/barcelona_padel_el_prat.png?v=2',
            web: 'https://padelbarcelonaelprat.com'
        },
        {
            id: 'club-new-play-padel-pro',
            order: 2,
            name: 'New Play Padel Pro',
            location: 'Sede Oficial · Americanas & Entrenos',
            logoUrl: 'img/clubes/new_play_padel_pro.png?v=2',
            web: ''
        },
        {
            id: 'club-up-cornella',
            order: 3,
            name: 'UP Cornellà',
            location: 'Cornellà de Llobregat · Sede Oficial',
            logoUrl: 'img/clubes/up_cornella.png?v=2',
            web: 'https://www.uppadelclub.com/up-cornella.html'
        }
    ];

    // Colaboradores y proveedores por defecto
    const OFFICIAL_LIT_PARTNER = {
        id: 'partner-lit-salt',
        name: 'LIT',
        logoText: 'lit.',
        contactPerson: 'Isaque Nsi (Commercial Director)',
        email: 'isaque@litsalt.com',
        phone: '+34 642 458 284',
        web: 'https://litsalt.com',
        agreementType: 'Colaborador Oficial · Hidratación & Bienestar',
        agreedCommission: '0%',
        renewalDate: '2027-12-31',
        promoCode: 'LITXSomosPádelBCN',
        publicBenefit: '10 € de descuento en cualquier pedido en litsalt.com, sin compra mínima y válido para compras únicas (no acumulable a otros descuentos). Código: LITXSomosPádelBCN',
        internalNotes: 'Primer colaborador oficial con cupón exclusivo para la comunidad SomosPadel BCN. Contacto: Isaque Nsi (isaque@litsalt.com / +34 642 458 284).',
        totalGeneratedSales: 0,
        accumulatedCommission: 0
    };

    const DEFAULT_PARTNERS = [
        OFFICIAL_LIT_PARTNER,
        {
            id: 'partner-bullpadel',
            name: 'Bullpadel España',
            logoText: 'BP',
            contactPerson: 'Marc Soler',
            email: 'comercial.cat@bullpadel.com',
            phone: '+34 934 112 233',
            web: 'https://www.bullpadel.com',
            agreementType: 'Patrocinador Oro & Material Técnico',
            agreedCommission: '15%',
            renewalDate: '2027-06-30',
            internalNotes: 'Proveedor de palas de test y material para premios de Americanas élite. Descuento adicional 5% para monitores SomosPadel.',
            totalGeneratedSales: 4850,
            accumulatedCommission: 727.50
        },
        {
            id: 'partner-padelnuestro',
            name: 'Pádel Nuestro Barcelona',
            logoText: 'PN',
            contactPerson: 'Laura Méndez',
            email: 'bcn-partners@padelnuestro.com',
            phone: '+34 932 889 001',
            web: 'https://www.padelnuestro.com',
            agreementType: 'Afiliación Marketplace & Promociones',
            agreedCommission: '12%',
            renewalDate: '2027-12-31',
            internalNotes: 'Comisiones de afiliación pagaderas mensualmente. Cupón exclusivo SOMOSPADEL10 activo todo el año.',
            totalGeneratedSales: 6320,
            accumulatedCommission: 758.40
        },
        {
            id: 'partner-head',
            name: 'HEAD Padel & Balls',
            logoText: 'HD',
            contactPerson: 'Sergi Rovira',
            email: 'ventas@headpadel.es',
            phone: '+34 938 770 120',
            web: 'https://www.head.com',
            agreementType: 'Pelota Oficial Americanas SomosPadel',
            agreedCommission: '10%',
            renewalDate: '2027-09-15',
            internalNotes: 'Suministro de cajas de pelotas Head Padel Pro S a precio club cerrado con bonus por volumen semestral.',
            totalGeneratedSales: 3410,
            accumulatedCommission: 341.00
        },
        {
            id: 'partner-nox',
            name: 'NOX Sport BCN',
            logoText: 'NX',
            contactPerson: 'Jordi Vila',
            email: 'comercial@noxsport.es',
            phone: '+34 933 456 789',
            web: 'https://www.noxsport.es',
            agreementType: 'Colaborador Oficial Palas & Mochilas',
            agreedCommission: '14%',
            renewalDate: '2027-08-01',
            internalNotes: 'Test de palas serie Agustín Tapia AT10 en torneos organizados.',
            totalGeneratedSales: 3990,
            accumulatedCommission: 558.60
        },
        {
            id: 'partner-somospadel-merch',
            name: 'SomosPadel Merchandising Propio',
            logoText: 'SP',
            contactPerson: 'Álex Coscolín (Dirección)',
            email: 'direccion@somospadelbcn.com',
            phone: '+34 649 219 350',
            web: 'https://somospadelbcn.com',
            agreementType: 'Marca Propia & Merchandising Club',
            agreedCommission: '100%',
            renewalDate: '2030-01-01',
            internalNotes: 'Línea oficial de camisetas técnicas, sudaderas y protectores SomosPadel Barcelona. 100% de beneficio íntegro para el club.',
            totalGeneratedSales: 2150,
            accumulatedCommission: 2150.00
        }
    ];

    // Campañas promocionales activas por defecto
    const OFFICIAL_LIT_COUPON = {
        id: 'promo-lit-somospadelbcn',
        partnerId: 'partner-lit-salt',
        partnerName: 'LIT',
        title: '10 € de descuento en LIT',
        code: 'LITXSomosPádelBCN',
        discountText: '-10 € DTO',
        validUntil: 'Sin fecha límite',
        badge: 'COLABORADOR OFICIAL',
        externalUrl: 'https://litsalt.com',
        description: '10 € de descuento en cualquier pedido en la tienda online de LIT (litsalt.com). Sin compra mínima y válido para compras únicas. No acumulable a otros descuentos.',
        associatedProducts: []
    };

    const DEFAULT_PROMOTIONS = [
        OFFICIAL_LIT_COUPON,
        {
            id: 'promo-exclusiva-jugadores',
            title: 'Descuento Exclusivo Jugadores SomosPadel',
            code: 'SOMOSPADEL15',
            discountText: '15% DTO EXTRA',
            validUntil: '2027-12-31',
            badge: 'EXCLUSIVO JUGADORES',
            description: 'Válido en compras directas y en tiendas colaboradoras acreditando tu ficha de SomosPadel BCN.',
            associatedProducts: ['prod-bullpadel-hack', 'prod-asics-gel-resolution', 'prod-sp-camiseta-tecnica']
        },
        {
            id: 'promo-oferta-semana',
            title: 'Oferta de la Semana',
            code: 'SEMANAPADEL',
            discountText: 'SUPER OFERTA',
            validUntil: '2026-10-14',
            badge: 'OFERTA DE LA SEMANA',
            description: 'Pack de overgrips perforados pro y protector ultra-resistente con precio rebajado temporal.',
            associatedProducts: ['prod-overgrips-wilson-12', 'prod-head-pro-s-bote']
        },
        {
            id: 'promo-mes-recomendado',
            title: 'Producto Recomendado del Mes',
            code: 'TOPMES',
            discountText: 'TOP DEL MES',
            validUntil: '2026-10-31',
            badge: 'RECOMENDADO DEL MES',
            description: 'Nox AT10 Genius 18K seleccionada por nuestros organizadores por su manejabilidad y salida de bola.',
            associatedProducts: ['prod-nox-at10-18k']
        },
        {
            id: 'promo-pelota-americanas',
            title: 'Producto Oficial de las Americanas',
            code: 'AMERICANASBALL',
            discountText: 'PELOTA OFICIAL',
            validUntil: '2027-06-30',
            badge: 'OFICIAL AMERICANAS',
            description: 'La pelota de competición utilizada en todas las pistas de Americanas SomosPadel Barcelona.',
            associatedProducts: ['prod-head-pro-s-bote', 'prod-cajon-24-head']
        }
    ];

    // Catálogo inicial con los 11 tipos requeridos
    const DEFAULT_PRODUCTS = [
        {
            id: 'prod-bullpadel-hack',
            name: 'Bullpadel Hack 03 2026',
            brand: 'Bullpadel',
            category: 'palas',
            description: 'Pala de máxima potencia y alto rendimiento diseñada para jugadores profesionales o avanzados. Balance alto, carbono Tricarbon y núcleo MultiEva con sistema Air React Channel.',
            originalPrice: 320.00,
            promoPrice: 249.00,
            externalLink: 'https://www.bullpadel.com/es/palas-pro/hack-03.html?ref=somospadel',
            partnerId: 'partner-bullpadel',
            featured: true,
            badges: ['Recomendado por SomosPadel', 'Oferta', 'Producto oficial'],
            image: 'img/palas/bullpadel-hack.webp',
            gallery: [
                'img/palas/bullpadel-hack.webp',
                'img/palas/bullpadel-vertex.webp',
                'img/palas/bullpadel-neuron.webp'
            ],
            specs: {
                forma: 'Diamante (Potencia extrema)',
                balance: 'Alto (26.5 cm)',
                nucleo: 'MultiEva doble densidad',
                caras: 'Tricarbon 3D Rugoso',
                peso: '365 - 375 gramos',
                nivel: 'Avanzado / Competición Pro'
            },
            highlights: [
                'Sistema Air React Channel para mayor aerodinámica',
                'Protector Metalshield de aluminio ultraligero',
                'Grip Hesacore antivibración incluido de serie'
            ],
            variants: [
                { id: 'var-365', name: '365g (Equilibrado)', price: 249.00, originalPrice: 320.00 },
                { id: 'var-370', name: '370g (Más Pegada)', price: 249.00, originalPrice: 320.00 },
                { id: 'var-360', name: '360g (Ligera)', price: 249.00, originalPrice: 320.00 }
            ],
            playerReviews: [
                { name: 'Javier Navarro', level: 'Nivel 4.8 · Club Delfos', stars: 5, date: 'Hace 3 días', comment: 'Una auténtica bestia en los remates por 3 y víboras. El protector aguanta todo.' },
                { name: 'Pol Guitart', level: 'Nivel 4.2 · Prat Padel', stars: 5, date: 'Hace 1 semana', comment: 'Llegó en 24h para mi americana. Potencia brutal y tacto impecable.' }
            ],
            views: 420,
            clicks: 148,
            conversions: 18,
            commissionRate: 0.15
        },
        {
            id: 'prod-nox-at10-18k',
            name: 'NOX AT10 Genius 18K Agustín Tapia',
            brand: 'NOX',
            category: 'palas',
            description: 'La pala de Agustín Tapia para la temporada actual. Carbono aluminizado 18K y goma MLD Black Eva para una respuesta sólida en voleas y control quirúrgico desde el fondo.',
            originalPrice: 330.00,
            promoPrice: 265.00,
            externalLink: 'https://www.noxsport.es/products/at10-genius-18k?ref=somospadel',
            partnerId: 'partner-nox',
            featured: true,
            badges: ['Top ventas', 'Recomendado por SomosPadel'],
            image: 'img/palas/nox-at10.webp',
            gallery: [
                'img/palas/nox-at10.webp',
                'img/palas/nox-ml10.webp',
                'img/palas/nox-equation.webp'
            ],
            specs: {
                forma: 'Gota / Lágrima (Polivalente)',
                balance: 'Medio (Control total)',
                nucleo: 'MLD Black Eva',
                caras: 'Carbon Alum 18K Rugoso',
                peso: '360 - 375 gramos',
                nivel: 'Avanzado / Profesional'
            },
            highlights: [
                'Diseñada y empuñada por el Mozart de Catamarca: Agustín Tapia',
                'Tecnología Pulse System que absorbe el 90% de vibraciones de codo',
                'SmartStrap: cordón de seguridad reemplazable higiénico'
            ],
            variants: [
                { id: 'var-nox-365', name: '365g (Estándar)', price: 265.00, originalPrice: 330.00 },
                { id: 'var-nox-370', name: '370g (Firme)', price: 265.00, originalPrice: 330.00 }
            ],
            playerReviews: [
                { name: 'Sergi Puig', level: 'Nivel 5.0 · SomosPadel Elite', stars: 5, date: 'Hace 2 días', comment: 'El punto dulce es descomunal. No fallas una bajada de pared.' },
                { name: 'Marta Soler', level: 'Nivel 4.0 · Hospitalet', stars: 5, date: 'Hace 5 días', comment: 'Cero dolor en el codo después de jugar 3 americanas seguidas.' }
            ],
            views: 512,
            clicks: 194,
            conversions: 24,
            commissionRate: 0.14
        },
        {
            id: 'prod-head-pro-s-bote',
            name: 'Pelotas HEAD Padel Pro S (Bote 3 Bolas)',
            brand: 'HEAD',
            category: 'pelotas',
            description: 'Pelota oficial del circuito y de las Americanas SomosPadel BCN. Núcleo presurizado reforzado y fieltro de alta visibilidad para un juego rápido, dinámico y con máximo rebote.',
            originalPrice: 6.95,
            promoPrice: 5.20,
            externalLink: 'https://www.head.com/padel/balls/padel-pro-s?ref=somospadel',
            partnerId: 'partner-head',
            featured: true,
            badges: ['Producto oficial', 'Top ventas', 'Oferta'],
            image: 'https://images.unsplash.com/photo-1595435934249-5df7ed86e1c0?auto=format&fit=crop&w=800&q=80',
            gallery: [
                'https://images.unsplash.com/photo-1595435934249-5df7ed86e1c0?auto=format&fit=crop&w=800&q=80',
                'https://images.unsplash.com/photo-1587280501635-68a0e82cd5ff?auto=format&fit=crop&w=800&q=80',
                'https://images.unsplash.com/photo-1554068865-24cecd4e34b8?auto=format&fit=crop&w=800&q=80'
            ],
            specs: {
                tipo: 'Pelota rápida presurizada (Edición Speed)',
                homologacion: 'Oficial FEP / FIP / Torneos SomosPadel BCN',
                presentacion: 'Tubo presurizado al vacío (3 pelotas)',
                nucleo: 'Caucho técnico de alta densidad',
                fieltro: 'Fieltro sintético anti-humedad de máxima visibilidad',
                durabilidad: '3 - 4 partidos completos sin perder presión'
            },
            highlights: [
                'Pelota oficial en todas las Americanas y Torneos del club',
                'Velocidad y salida de bola óptima para pistas de Barcelona con humedad',
                'Homologada por la Federación Internacional de Pádel (FIP)'
            ],
            variants: [
                { id: 'var-bote-1', name: '1 Bote (3 Bolas)', price: 5.20, originalPrice: 6.95, badge: '-25% DTO' },
                { id: 'var-pack-3', name: 'Pack 3 Botes (9 Bolas)', price: 14.90, originalPrice: 20.85, badge: 'Ahorro Extra 🔥' },
                { id: 'var-cajon-24', name: 'Cajón 24 Botes (Club)', price: 118.00, originalPrice: 155.00, badge: 'Precio Mayorista' }
            ],
            playerReviews: [
                { name: 'Marc Ramos', level: 'Nivel 4.5 · Club Prat', stars: 5, date: 'Ayer', comment: 'La pelota con mejor bote y salida de pared. En Barcelona con humedad responde genial.' },
                { name: 'Laura Gómez', level: 'Nivel 3.5 · Hospitalet', stars: 5, date: 'Hace 4 días', comment: 'Compré 3 botes y llegaron rapidísimo al club antes de mi americana. Calidad 10/10.' },
                { name: 'David Ferrer', level: 'Nivel 4.1 · Delfos', stars: 5, date: 'Hace 1 semana', comment: 'Duran 3 partidos sin perder consistencia. La mejor opción calidad-precio.' }
            ],
            views: 890,
            clicks: 340,
            conversions: 85,
            commissionRate: 0.10
        },
        {
            id: 'prod-cajon-24-head',
            name: 'Cajón 24 Botes HEAD Padel Pro S',
            brand: 'HEAD',
            category: 'clubes',
            description: 'Cajón profesional de 24 botes para clubes, escuelas y organizadores de torneos. Precio exclusivo por volumen para colaboradores SomosPadel.',
            originalPrice: 155.00,
            promoPrice: 118.00,
            externalLink: 'https://www.head.com/padel/clubs/cajon-padel-pro-s?ref=somospadel',
            partnerId: 'partner-head',
            featured: false,
            badges: ['Oferta', 'Producto oficial', 'Precio Club'],
            image: 'https://images.unsplash.com/photo-1587280501635-68a0e82cd5ff?auto=format&fit=crop&w=800&q=80',
            gallery: [
                'https://images.unsplash.com/photo-1587280501635-68a0e82cd5ff?auto=format&fit=crop&w=800&q=80',
                'https://images.unsplash.com/photo-1595435934249-5df7ed86e1c0?auto=format&fit=crop&w=800&q=80',
                'https://images.unsplash.com/photo-1554068865-24cecd4e34b8?auto=format&fit=crop&w=800&q=80'
            ],
            specs: {
                contenido: '24 Botes presurizados (72 pelotas en total)',
                homologacion: 'Oficial FEP / FIP',
                uso: 'Torneos, americanas y escuelas de competición',
                ahorro: '4.91€ por bote (precio directo distribuidor)'
            },
            highlights: [
                'Tarifa reducida exclusiva para directores de torneos y clubes socios',
                'Entrega paletizada protegida en 24h a pistas',
                'Factura oficial con IVA desglosado'
            ],
            variants: [
                { id: 'var-cajon-1', name: '1 Cajón (24 Botes)', price: 118.00, originalPrice: 155.00 },
                { id: 'var-cajon-2', name: '2 Cajones (48 Botes)', price: 228.00, originalPrice: 310.00, badge: 'Envío Gratis' }
            ],
            playerReviews: [
                { name: 'Alex Coscolín', level: 'Organizador SomosPadel BCN', stars: 5, date: 'Hace 3 días', comment: 'Imprescindible para los fines de semana. Las bolas siempre frescas al abrir el bote.' }
            ],
            views: 210,
            clicks: 65,
            conversions: 12,
            commissionRate: 0.10
        },
        {
            id: 'prod-paletero-bullpadel-tour',
            name: 'Paletero Bullpadel Tour BPN Pro',
            brand: 'Bullpadel',
            category: 'paleteros',
            description: 'Capacidad para 4 palas con compartimento térmico Thermo, bolsillo independiente y aireado para calzado y ropa usada. Materiales ultraligeros de alta resistencia.',
            originalPrice: 85.00,
            promoPrice: 64.90,
            externalLink: 'https://www.bullpadel.com/es/paleteros/tour-pro.html?ref=somospadel',
            partnerId: 'partner-bullpadel',
            featured: false,
            badges: ['Oferta', 'Recomendado por SomosPadel'],
            image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80',
            gallery: [
                'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80',
                'https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=800&q=80'
            ],
            specs: {
                capacidad: 'Hasta 4 palas + equipación completa',
                compartimentos: 'Térmico Thermo + zapatillero ventilado + accesorios',
                dimensiones: '60 x 30 x 40 cm',
                material: 'Poliéster 600D reforzado repelente al agua'
            },
            highlights: [
                'Aislamiento térmico para proteger la goma de tu pala del calor',
                'Asas ergonómicas acolchadas en formato mochila'
            ],
            playerReviews: [
                { name: 'Guillem B.', level: 'Nivel 4.4', stars: 5, date: 'Hace 1 semana', comment: 'Cabe absolutamente todo: 2 palas, zapatillas, toalla y neceser. Muy cómodo de llevar en moto.' }
            ],
            views: 310,
            clicks: 88,
            conversions: 14,
            commissionRate: 0.15
        },
        {
            id: 'prod-mochila-nox-pro',
            name: 'Mochila NOX Pro Series Urban',
            brand: 'NOX',
            category: 'mochilas',
            description: 'Mochila técnica compacta y ergonómica. Diseñada para llevar 1 pala protegida, portátil, zapatillas y equipación deportiva.',
            originalPrice: 59.95,
            promoPrice: 44.95,
            externalLink: 'https://www.noxsport.es/products/mochila-pro-series?ref=somospadel',
            partnerId: 'partner-nox',
            featured: false,
            badges: ['Top ventas'],
            image: 'https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=800&q=80',
            gallery: [
                'https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=800&q=80',
                'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80'
            ],
            specs: {
                capacidad: '32 Litros',
                peso: '650 gramos',
                compartimentos: 'Pala acolchada + Calzado + Laptop 15" + Botella'
            },
            highlights: [
                'Diseño estilizado urbano apto para oficina y pista',
                'Espalda acolchada con canal de ventilación transpirable'
            ],
            playerReviews: [
                { name: 'Arnau F.', level: 'Nivel 3.8', stars: 5, date: 'Hace 4 días', comment: 'Perfecta si vas directo del trabajo a jugar la americana.' }
            ],
            views: 290,
            clicks: 92,
            conversions: 11,
            commissionRate: 0.14
        },
        {
            id: 'prod-overgrips-wilson-12',
            name: 'Overgrips Wilson Pro Comfort (Pack 12 uds)',
            brand: 'Wilson',
            category: 'overgrips',
            description: 'El overgrip número 1 preferido por los jugadores. Sensación de agarre insuperable, máxima absorción del sudor y grosor ultrafino.',
            originalPrice: 22.00,
            promoPrice: 16.50,
            externalLink: 'https://www.padelnuestro.com/overgrip-wilson-pro-12?ref=somospadel',
            partnerId: 'partner-padelnuestro',
            featured: true,
            badges: ['Top ventas', 'Oferta'],
            image: 'https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?auto=format&fit=crop&w=800&q=80',
            gallery: [
                'https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?auto=format&fit=crop&w=800&q=80',
                'https://images.unsplash.com/photo-1595435934249-5df7ed86e1c0?auto=format&fit=crop&w=800&q=80'
            ],
            specs: {
                unidades: '12 overgrips con cinta de cierre adhesiva',
                grosor: '0.6 mm (sensación táctil máxima)',
                tacto: 'Seco y absorbente (no resbala con sudor)'
            },
            highlights: [
                'Overgrip de referencia en el World Padel Tour y Premier Padel',
                'Fieltro ultra-elástico fácil de colocar sin arrugas'
            ],
            variants: [
                { id: 'var-wilson-blanco', name: 'Blanco Clásico (Pack 12)', price: 16.50, originalPrice: 22.00 },
                { id: 'var-wilson-negro', name: 'Negro Pro (Pack 12)', price: 16.50, originalPrice: 22.00 }
            ],
            playerReviews: [
                { name: 'Toni M.', level: 'Nivel 4.9', stars: 5, date: 'Hace 2 días', comment: 'El mejor overgrip que existe. No se me vuelve a girar la pala en volea.' }
            ],
            views: 640,
            clicks: 220,
            conversions: 46,
            commissionRate: 0.12
        },
        {
            id: 'prod-protector-3m-rugoso',
            name: 'Protector Marco 3M Rugoso Anti-Impactos',
            brand: 'SomosPadel',
            category: 'protectores',
            description: 'Protector adhesivo transparente con textura rugosa para salvaguardar el marco de la pala contra roces y golpes en pared o cristal.',
            originalPrice: 8.50,
            promoPrice: 5.90,
            externalLink: 'https://somospadelbcn.com/tienda/protector?ref=somospadel',
            partnerId: 'partner-somospadel-merch',
            featured: false,
            badges: ['Producto oficial', 'Recomendado por SomosPadel'],
            image: 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=800&q=80',
            gallery: [
                'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=800&q=80'
            ],
            specs: {
                adhesivo: 'Pegamento 3M extra fuerte de máxima fijación',
                textura: 'Superficie rugosa micro-hexagonal anti-arañazos',
                peso: 'Ligero (apenas 8g para no desbalancear la pala)'
            },
            highlights: [
                'Protege el marco de roturas en el cristal de pista',
                'Fácil de pegar con aire templado de secador'
            ],
            playerReviews: [
                { name: 'Raúl V.', level: 'Nivel 3.9', stars: 5, date: 'Hace 1 semana', comment: 'Me ha salvado la pala de un golpe directo contra la reja metálica.' }
            ],
            views: 395,
            clicks: 110,
            conversions: 35,
            commissionRate: 1.00
        },
        {
            id: 'prod-accesorios-munequeras',
            name: 'Pack Muñequeras Pro SomosPadel BCN (Par)',
            brand: 'SomosPadel',
            category: 'accesorios',
            description: 'Muñequeras deportivas de rizo de algodón de alta absorción bordadas con el emblema oficial de SomosPadel Barcelona.',
            originalPrice: 12.00,
            promoPrice: 8.90,
            externalLink: 'https://somospadelbcn.com/tienda/munequeras?ref=somospadel',
            partnerId: 'partner-somospadel-merch',
            featured: false,
            badges: ['Producto oficial'],
            image: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=800&q=80',
            gallery: [
                'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=800&q=80'
            ],
            specs: {
                material: '80% Algodón rizado, 15% Nylon, 5% Elastano',
                longitud: '12 cm de cobertura de muñeca',
                presentacion: '2 unidades (un par)'
            },
            highlights: [
                'Emblema bordado en hilo neón de alta calidad',
                'Absorbe el sudor antes de que llegue a la empuñadura'
            ],
            playerReviews: [
                { name: 'Sara L.', level: 'Nivel 3.7', stars: 5, date: 'Hace 3 días', comment: 'Muy suaves y no aprietan de más. El logo queda brutal.' }
            ],
            views: 310,
            clicks: 75,
            conversions: 28,
            commissionRate: 1.00
        },
        {
            id: 'prod-sp-camiseta-tecnica',
            name: 'Camiseta Técnica Oficial SomosPadel 2026',
            brand: 'SomosPadel',
            category: 'textil',
            description: 'Equipación transpirable oficial confeccionada con tejido Dry-Cool antimicrobiano. Corte atlético para máxima movilidad en pista.',
            originalPrice: 32.00,
            promoPrice: 24.00,
            externalLink: 'https://somospadelbcn.com/tienda/camiseta-2026?ref=somospadel',
            partnerId: 'partner-somospadel-merch',
            featured: true,
            badges: ['Producto oficial', 'Recomendado por SomosPadel'],
            image: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=800&q=80',
            gallery: [
                'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=800&q=80',
                'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=800&q=80'
            ],
            specs: {
                tejido: '100% Poliéster microperforado Dry-Cool',
                corte: 'Athletic Fit (ajuste cómodo deportivo)',
                cuello: 'Redondo ergonómico anti-roces',
                tallas: 'S, M, L, XL, XXL'
            },
            highlights: [
                'Camiseta oficial usada por los monitores y jugadores de torneos',
                'Secado ultra rápido y transpirabilidad continua'
            ],
            variants: [
                { id: 'talla-s', name: 'Talla S', price: 24.00, originalPrice: 32.00 },
                { id: 'talla-m', name: 'Talla M', price: 24.00, originalPrice: 32.00 },
                { id: 'talla-l', name: 'Talla L', price: 24.00, originalPrice: 32.00 },
                { id: 'talla-xl', name: 'Talla XL', price: 24.00, originalPrice: 32.00 }
            ],
            playerReviews: [
                { name: 'Dani O.', level: 'Nivel 4.3', stars: 5, date: 'Hace 5 días', comment: 'Tejido comodísimo, no pesa nada y transpira genial con el calor.' }
            ],
            views: 740,
            clicks: 280,
            conversions: 52,
            commissionRate: 1.00
        },
        {
            id: 'prod-asics-gel-resolution',
            name: 'Zapatillas Asics Gel Resolution 9 Padel Clay',
            brand: 'Asics',
            category: 'zapatillas',
            description: 'Suela de espiga específica para pistas de pádel con arena. Tecnología Dynawall y amortiguación Gel para una estabilidad suprema en desplazamientos laterales.',
            originalPrice: 150.00,
            promoPrice: 119.00,
            externalLink: 'https://www.padelnuestro.com/asics-gel-resolution-9-clay?ref=somospadel',
            partnerId: 'partner-padelnuestro',
            featured: true,
            badges: ['Top ventas', 'Oferta'],
            image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80',
            gallery: [
                'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80',
                'https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?auto=format&fit=crop&w=800&q=80'
            ],
            specs: {
                suela: 'Espiga profunda (Clay) para máximo agarre en césped con arena',
                amortiguacion: 'GEL visible en retropié y antepié',
                estabilidad: 'Tecnología Dynawall en mediopié para giros rápidos',
                peso: '385 gramos (talla 42)'
            },
            highlights: [
                'La zapatilla más estable y protectora de tobillos del circuito',
                'Puntera PGuard reforzada resistente a arrastres en pista'
            ],
            variants: [
                { id: 'talla-41', name: 'Talla 41 EU', price: 119.00, originalPrice: 150.00 },
                { id: 'talla-42', name: 'Talla 42 EU', price: 119.00, originalPrice: 150.00 },
                { id: 'talla-43', name: 'Talla 43 EU', price: 119.00, originalPrice: 150.00 },
                { id: 'talla-44', name: 'Talla 44 EU', price: 119.00, originalPrice: 150.00 }
            ],
            playerReviews: [
                { name: 'Carles M.', level: 'Nivel 4.6', stars: 5, date: 'Hace 3 días', comment: 'Agarre bestial en césped. Cero resbalones y amortigua perfecto los saltos.' }
            ],
            views: 580,
            clicks: 175,
            conversions: 21,
            commissionRate: 0.12
        },
        {
            id: 'prod-pack-iniciacion-somospadel',
            name: 'Pack Élite Jugador SomosPadel BCN',
            brand: 'SomosPadel',
            category: 'packs',
            description: 'Incluye Pala Bullpadel Hack 03 + Mochila NOX + Bote Pelotas HEAD Pro S + Camiseta Técnica SomosPadel Oficial con precio de ahorro especial.',
            originalPrice: 420.00,
            promoPrice: 329.00,
            externalLink: 'https://somospadelbcn.com/tienda/pack-elite?ref=somospadel',
            partnerId: 'partner-somospadel-merch',
            featured: true,
            badges: ['Oferta', 'Recomendado por SomosPadel', 'Producto oficial'],
            image: 'img/blog_racket_ball.png',
            gallery: [
                'img/blog_racket_ball.png',
                'https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=800&q=80',
                'https://images.unsplash.com/photo-1595435934249-5df7ed86e1c0?auto=format&fit=crop&w=800&q=80',
                'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=800&q=80'
            ],
            specs: {
                incluye: 'Pala Bullpadel Hack 03 + Mochila NOX Urban + Bote HEAD Pro S + Camiseta Técnica',
                ahorro_total: '91.00€ de ahorro frente a compra individual',
                regalo: 'Overgrip Wilson y Protector 3M incluidos de regalo'
            },
            highlights: [
                'El equipamiento definitivo para competir en todas las americanas',
                'Garantía total de 3 años y entrega en pistas del club'
            ],
            playerReviews: [
                { name: 'Ignasi S.', level: 'Nivel 4.0', stars: 5, date: 'Hace 6 días', comment: 'El pack más completo. Te ahorras casi 100€ y la equipación es de primera.' }
            ],
            views: 820,
            clicks: 310,
            conversions: 19,
            commissionRate: 0.25
        }
    ];

    class TiendaServiceClass {
        constructor() {
            this.initData();
        }

        initData() {
            try {
                const storedRaw = localStorage.getItem(STORAGE_KEY_PRODS);
                let storedProds = null;
                if (storedRaw) {
                    try { storedProds = JSON.parse(storedRaw); } catch (e) {}
                }

                if (!storedProds || !Array.isArray(storedProds) || storedProds.length === 0) {
                    localStorage.setItem(STORAGE_KEY_PRODS, JSON.stringify(DEFAULT_PRODUCTS));
                } else {
                    // Auto-heal broken images and enrich products with specs, variants and reviews
                    let needsSave = false;
                    storedProds = storedProds.map(p => {
                        const def = DEFAULT_PRODUCTS.find(d => d.id === p.id);
                        if (def) {
                            let updated = { ...p };
                            // Heal broken or missing images or legacy court images
                            if (!updated.image || updated.image.includes('photo-1568800262145') || updated.image.includes('photo-1517649763962') || (p.id === 'prod-pack-iniciacion-somospadel' && updated.image.includes('photo-1554068865-24cecd4e34b8'))) {
                                updated.image = def.image;
                                needsSave = true;
                            }
                            if (!updated.gallery || !updated.gallery.length || updated.gallery.some(g => g.includes('photo-1568800262145') || g.includes('photo-1517649763962')) || (p.id === 'prod-pack-iniciacion-somospadel' && updated.gallery.some(g => g.includes('photo-1554068865-24cecd4e34b8')))) {
                                updated.gallery = def.gallery;
                                needsSave = true;
                            }
                            if (!updated.specs && def.specs) { updated.specs = def.specs; needsSave = true; }
                            if (!updated.highlights && def.highlights) { updated.highlights = def.highlights; needsSave = true; }
                            if (!updated.variants && def.variants) { updated.variants = def.variants; needsSave = true; }
                            if (!updated.playerReviews && def.playerReviews) { updated.playerReviews = def.playerReviews; needsSave = true; }
                            return updated;
                        }
                        return p;
                    });
                    if (needsSave) {
                        localStorage.setItem(STORAGE_KEY_PRODS, JSON.stringify(storedProds));
                    }
                }

                if (!localStorage.getItem(STORAGE_KEY_PARTNERS)) {
                    localStorage.setItem(STORAGE_KEY_PARTNERS, JSON.stringify(DEFAULT_PARTNERS));
                }
                if (!localStorage.getItem(STORAGE_KEY_CLUBS)) {
                    localStorage.setItem(STORAGE_KEY_CLUBS, JSON.stringify(DEFAULT_COLLABORATOR_CLUBS));
                }
                if (!localStorage.getItem(STORAGE_KEY_PROMOS)) {
                    localStorage.setItem(STORAGE_KEY_PROMOS, JSON.stringify(DEFAULT_PROMOTIONS));
                }
                if (!localStorage.getItem(STORAGE_KEY_ROLE)) {
                    localStorage.setItem(STORAGE_KEY_ROLE, 'Jugador');
                }
                this._ensureOfficialCollaboratorSeed(false);
            } catch (e) {
                console.warn('[TiendaService] Error accediendo a localStorage:', e);
            }

            // Sincronización automática en segundo plano con Firebase Firestore si está disponible
            if (typeof window !== 'undefined') {
                setTimeout(() => {
                    this.syncFromCloud().catch(() => {});
                }, 450);
            }
        }

        // ==========================================
        // ☁️ SINCRONIZACIÓN CON FIREBASE FIRESTORE
        // ==========================================
        _getFirestore() {
            try {
                if (typeof window !== 'undefined' && window.db) return window.db;
                if (typeof firebase !== 'undefined' && firebase.firestore) return firebase.firestore();
            } catch (e) {}
            return null;
        }

        _getStoreCollection(baseName) {
            try {
                if (window.TenantService && typeof window.TenantService.getCollectionPath === 'function') {
                    return window.TenantService.getCollectionPath(baseName);
                }
            } catch (e) {}
            return baseName;
        }

        _getOrgId() {
            try {
                if (window.TenantService && typeof window.TenantService.getOrgId === 'function') {
                    return window.TenantService.getOrgId();
                }
            } catch (e) {}
            return 'somospadel-bcn';
        }

        _isCloudStaffWriteAllowed() {
            try {
                if (this.isStoreAdminAuthenticated()) return true;
                const u = window.Store?.getState?.('currentUser');
                const role = String(u?.role || '').toLowerCase();
                return STAFF_TIENDA_ROLES.includes(role);
            } catch (e) {
                return false;
            }
        }

        async _pushDocToCloud(docId, data) {
            const db = this._getFirestore();
            if (!db) return false;
            try {
                await db.collection(this._getStoreCollection('tienda_store')).doc(docId).set({
                    payload: data,
                    orgId: this._getOrgId(),
                    updatedAt: new Date().toISOString()
                }, { merge: true });
                return true;
            } catch (e) {
                // Silencioso si no hay permisos staff o sin conexión (localStorage ya guardó)
                return false;
            }
        }

        async _pushOrderToCloud(order) {
            const db = this._getFirestore();
            if (!db || !order || !order.id) return false;
            try {
                await db.collection(this._getStoreCollection('tienda_orders')).doc(order.id).set({
                    ...order,
                    orgId: this._getOrgId(),
                    updatedAt: new Date().toISOString()
                }, { merge: true });
                return true;
            } catch (e) {
                console.warn('[TiendaService] Pedido guardado en local; pendiente de nube:', e?.message || e);
                return false;
            }
        }

        async _deleteOrderFromCloud(orderId) {
            const db = this._getFirestore();
            if (!db || !orderId) return false;
            try {
                await db.collection(this._getStoreCollection('tienda_orders')).doc(orderId).delete();
                return true;
            } catch (e) {
                return false;
            }
        }

        async syncFromCloud() {
            if (this._isSyncingCloud) return false;
            const db = this._getFirestore();
            if (!db) return false;

            this._isSyncingCloud = true;
            let changed = false;
            try {
                const col = db.collection(this._getStoreCollection('tienda_store'));
                const [catSnap, partSnap, clubsSnap, promoSnap, setSnap] = await Promise.all([
                    col.doc('catalog').get().catch(() => null),
                    col.doc('partners').get().catch(() => null),
                    col.doc('clubs').get().catch(() => null),
                    col.doc('promotions').get().catch(() => null),
                    col.doc('settings').get().catch(() => null)
                ]);

                if (catSnap && catSnap.exists && Array.isArray(catSnap.data()?.payload)) {
                    const remoteProds = catSnap.data().payload;
                    if (remoteProds.length > 0) {
                        localStorage.setItem(STORAGE_KEY_PRODS, JSON.stringify(remoteProds));
                        changed = true;
                    }
                }
                if (partSnap && partSnap.exists && Array.isArray(partSnap.data()?.payload)) {
                    localStorage.setItem(STORAGE_KEY_PARTNERS, JSON.stringify(partSnap.data().payload));
                    changed = true;
                }
                if (clubsSnap && clubsSnap.exists && Array.isArray(clubsSnap.data()?.payload)) {
                    localStorage.setItem(STORAGE_KEY_CLUBS, JSON.stringify(clubsSnap.data().payload));
                    changed = true;
                }
                if (promoSnap && promoSnap.exists && Array.isArray(promoSnap.data()?.payload)) {
                    localStorage.setItem(STORAGE_KEY_PROMOS, JSON.stringify(promoSnap.data().payload));
                    changed = true;
                }
                if (setSnap && setSnap.exists && setSnap.data()?.payload && typeof setSnap.data().payload === 'object') {
                    localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify({ ...DEFAULT_SETTINGS, ...setSnap.data().payload }));
                    changed = true;
                }
                if (this._ensureOfficialCollaboratorSeed(true)) {
                    changed = true;
                }

                // Sincronizar pedidos solo si es staff/admin autenticado
                if (this._isCloudStaffWriteAllowed()) {
                    const ordersSnap = await db.collection(this._getStoreCollection('tienda_orders')).get().catch(() => null);
                    if (ordersSnap) {
                        localStorage.setItem(STORAGE_KEY_ORDERS_CLOUD_SYNCED, '1');
                        const remoteOrders = [];
                        ordersSnap.forEach(doc => {
                            const d = doc.data();
                            if (d && d.id) remoteOrders.push(d);
                        });
                        if (!ordersSnap.empty && remoteOrders.length > 0) {
                            const localOrders = this.getOrders();
                            const byId = new Map();
                            localOrders.forEach(o => byId.set(o.id, o));
                            remoteOrders.forEach(o => byId.set(o.id, o));
                            const merged = Array.from(byId.values()).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
                            localStorage.setItem(STORAGE_KEY_ORDERS, JSON.stringify(merged));
                            changed = true;
                        } else if (ordersSnap.empty && window.TenantService && !window.TenantService.isLegacyDefault()) {
                            localStorage.setItem(STORAGE_KEY_ORDERS, JSON.stringify([]));
                            changed = true;
                        }
                    }
                }

                if (changed && typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
                    window.dispatchEvent(new CustomEvent('sp-tienda-synced'));
                }
            } catch (e) {
                console.warn('[TiendaService] Error sincronizando con Firestore:', e?.message || e);
            } finally {
                this._isSyncingCloud = false;
            }
            return changed;
        }

        async pushAllToCloud() {
            const results = await Promise.all([
                this._pushDocToCloud('catalog', this.getProducts()),
                this._pushDocToCloud('partners', this.getPartners()),
                this._pushDocToCloud('promotions', this.getPromotions()),
                this._pushDocToCloud('settings', this.getSettings())
            ]);
            return results.every(Boolean);
        }

        // ==========================================
        // FAVORITOS / WISHLIST
        // ==========================================
        getFavorites() {
            try {
                const raw = localStorage.getItem('sp_tienda_favorites');
                return raw ? JSON.parse(raw) : [];
            } catch (e) {
                return [];
            }
        }

        isFavorite(productId) {
            const favs = this.getFavorites();
            return favs.includes(productId);
        }

        toggleFavorite(productId) {
            let favs = this.getFavorites();
            let isFav = false;
            if (favs.includes(productId)) {
                favs = favs.filter(id => id !== productId);
                isFav = false;
            } else {
                favs.push(productId);
                isFav = true;
            }
            try {
                localStorage.setItem('sp_tienda_favorites', JSON.stringify(favs));
            } catch (e) {}
            return isFav;
        }

        // ==========================================
        // ROLES & PERMISOS
        // ==========================================
        getCurrentRole() {
            try {
                if (this.isStoreAdminAuthenticated()) return 'SuperAdmin';
                // Verificar si hay rol en Store global de la app
                const currentUser = window.Store?.getState?.('currentUser');
                if (currentUser) {
                    if (currentUser.tiendaRole) return currentUser.tiendaRole;
                    const r = String(currentUser.role || '').toLowerCase();
                    if (['admin', 'admin_player', 'super_admin', 'superadmin'].includes(r)) return 'SuperAdmin';
                    if (['organizador', 'organizer', 'organizador_bcn'].includes(r)) return 'Organizador SomosPadel BCN';
                }
                const saved = localStorage.getItem(STORAGE_KEY_ROLE);
                return saved || 'Jugador';
            } catch (e) {
                return 'Jugador';
            }
        }

        setCurrentRole(role) {
            try {
                localStorage.setItem(STORAGE_KEY_ROLE, role);
            } catch (e) {}
        }

        hasPermission(action) {
            const role = this.getCurrentRole();
            switch (role) {
                case 'SuperAdmin':
                    return true;
                case 'Administrador':
                    return true;
                case 'Comercial SomosPadel BCN':
                    return ['manage_products', 'manage_partners', 'manage_promos', 'view_analytics'].includes(action);
                case 'Organizador SomosPadel BCN':
                    return ['view_products', 'view_partners', 'view_promos', 'assign_event_sponsors'].includes(action);
                case 'Jugador':
                default:
                    return ['view_products', 'share_products', 'click_external'].includes(action);
            }
        }

        // ==========================================
        // CATEGORÍAS & PRODUCTOS
        // ==========================================
        getCategories() {
            return CATEGORIES;
        }

        getProducts() {
            try {
                const data = localStorage.getItem(STORAGE_KEY_PRODS);
                const prods = data ? JSON.parse(data) : DEFAULT_PRODUCTS;
                return prods.map(p => ({
                    ...p,
                    stock: typeof p.stock === 'number' ? p.stock : 12,
                    active: p.active !== false
                }));
            } catch (e) {
                return DEFAULT_PRODUCTS.map(p => ({
                    ...p,
                    stock: typeof p.stock === 'number' ? p.stock : 12,
                    active: p.active !== false
                }));
            }
        }

        getProductById(id) {
            const products = this.getProducts();
            return products.find(p => p.id === id) || null;
        }

        saveProduct(productData) {
            const products = this.getProducts();
            const index = products.findIndex(p => p.id === productData.id);
            const sanitized = {
                ...productData,
                stock: typeof productData.stock === 'number' ? productData.stock : (parseInt(productData.stock, 10) || 10),
                active: productData.active !== false
            };
            if (index >= 0) {
                products[index] = { ...products[index], ...sanitized };
            } else {
                sanitized.id = sanitized.id || `prod-${Date.now()}`;
                sanitized.views = 0;
                sanitized.clicks = 0;
                sanitized.conversions = 0;
                products.unshift(sanitized);
            }
            try {
                localStorage.setItem(STORAGE_KEY_PRODS, JSON.stringify(products));
                this._pushDocToCloud('catalog', products);
            } catch (e) {
                console.error('[TiendaService] Error guardando producto:', e);
            }
            return sanitized;
        }

        deleteProduct(id) {
            let products = this.getProducts();
            products = products.filter(p => p.id !== id);
            try {
                localStorage.setItem(STORAGE_KEY_PRODS, JSON.stringify(products));
                this._pushDocToCloud('catalog', products);
            } catch (e) {}
            return true;
        }

        // ==========================================
        // PROVEEDORES & COLABORADORES
        // ==========================================
        getPartners() {
            try {
                const data = localStorage.getItem(STORAGE_KEY_PARTNERS);
                return data ? JSON.parse(data) : DEFAULT_PARTNERS;
            } catch (e) {
                return DEFAULT_PARTNERS;
            }
        }

        getPartnerById(id) {
            const partners = this.getPartners();
            return partners.find(p => p.id === id) || null;
        }

        getOrCreatePartner(name) {
            if (!name || typeof name !== 'string' || !name.trim()) return null;
            const cleanName = name.trim();
            const partners = this.getPartners();
            const existing = partners.find(p => p.name && p.name.trim().toLowerCase() === cleanName.toLowerCase());
            if (existing) return existing;

            // Generar siglas para el logotipo
            const words = cleanName.split(/\s+/).filter(Boolean);
            let logoText = 'SP';
            if (words.length >= 2) {
                logoText = (words[0][0] + words[1][0]).toUpperCase();
            } else if (cleanName.length >= 2) {
                logoText = cleanName.substring(0, 2).toUpperCase();
            }

            const newPartner = {
                id: `partner-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
                name: cleanName,
                logoText: logoText,
                contactPerson: 'Responsable ' + cleanName,
                email: '',
                phone: '',
                web: '',
                agreementType: 'Proveedor / Marca Oficial',
                agreedCommission: '10%',
                renewalDate: '2027-12-31',
                internalNotes: 'Proveedor añadido directamente desde el catálogo de productos.',
                totalGeneratedSales: 0,
                accumulatedCommission: 0
            };
            return this.savePartner(newPartner);
        }

        savePartner(partnerData) {
            const partners = this.getPartners();
            const index = partners.findIndex(p => p.id === partnerData.id);
            if (index >= 0) {
                partners[index] = { ...partners[index], ...partnerData };
            } else {
                partnerData.id = partnerData.id || `partner-${Date.now()}`;
                partnerData.totalGeneratedSales = partnerData.totalGeneratedSales || 0;
                partnerData.accumulatedCommission = partnerData.accumulatedCommission || 0;
                partners.unshift(partnerData);
            }
            try {
                localStorage.setItem(STORAGE_KEY_PARTNERS, JSON.stringify(partners));
                this._pushDocToCloud('partners', partners);
            } catch (e) {}
            return partnerData;
        }

        _ensureOfficialCollaboratorSeed(pushIfStaff = false) {
            try {
                if (window.TenantService && typeof window.TenantService.isLegacyDefault === 'function' && !window.TenantService.isLegacyDefault()) {
                    return false;
                }
                if (localStorage.getItem('sp_tienda_dismissed_lit_v1') === '1') {
                    return false;
                }

                let updated = false;
                const partners = this.getPartners();
                const hasLitPartner = Array.isArray(partners) && partners.some(p =>
                    p && (p.id === OFFICIAL_LIT_PARTNER.id || String(p.name || '').trim().toLowerCase() === 'lit')
                );
                if (!hasLitPartner) {
                    const nextPartners = [OFFICIAL_LIT_PARTNER, ...(Array.isArray(partners) ? partners : [])];
                    localStorage.setItem(STORAGE_KEY_PARTNERS, JSON.stringify(nextPartners));
                    if (pushIfStaff && this._isCloudStaffWriteAllowed()) {
                        this._pushDocToCloud('partners', nextPartners);
                    }
                    updated = true;
                }

                const promos = this.getPromotions();
                const hasLitPromo = Array.isArray(promos) && promos.some(pr =>
                    pr && (pr.id === OFFICIAL_LIT_COUPON.id || String(pr.code || '').trim() === OFFICIAL_LIT_COUPON.code)
                );
                if (!hasLitPromo) {
                    const nextPromos = [OFFICIAL_LIT_COUPON, ...(Array.isArray(promos) ? promos : [])];
                    localStorage.setItem(STORAGE_KEY_PROMOS, JSON.stringify(nextPromos));
                    if (pushIfStaff && this._isCloudStaffWriteAllowed()) {
                        this._pushDocToCloud('promotions', nextPromos);
                    }
                    updated = true;
                }

                return updated;
            } catch (e) {
                return false;
            }
        }

        deletePartner(id) {
            if (id === OFFICIAL_LIT_PARTNER.id) {
                try { localStorage.setItem('sp_tienda_dismissed_lit_v1', '1'); } catch (e) {}
            }
            let partners = this.getPartners();
            partners = partners.filter(p => p.id !== id);
            try {
                localStorage.setItem(STORAGE_KEY_PARTNERS, JSON.stringify(partners));
                this._pushDocToCloud('partners', partners);
            } catch (e) {}
            return true;
        }

        // ==========================================
        // CLUBES COLABORADORES (SEDES OFICIALES)
        // ==========================================
        getCollaboratorClubs() {
            try {
                const raw = localStorage.getItem(STORAGE_KEY_CLUBS);
                const list = raw !== null ? JSON.parse(raw) : DEFAULT_COLLABORATOR_CLUBS;
                let migrated = false;
                const normalized = (Array.isArray(list) ? list : []).map(c => {
                    if (c && c.logoUrl === 'img/clubes/barcelona_padel_el_prat.svg') {
                        migrated = true;
                        return { ...c, logoUrl: 'img/clubes/barcelona_padel_el_prat.png?v=2' };
                    }
                    if (c && c.logoUrl === 'img/clubes/new_play_padel_pro.png') {
                        migrated = true;
                        return { ...c, logoUrl: 'img/clubes/new_play_padel_pro.png?v=2' };
                    }
                    return c;
                });
                if (migrated) {
                    localStorage.setItem(STORAGE_KEY_CLUBS, JSON.stringify(normalized));
                }
                return normalized.slice().sort((a, b) => (Number(a.order) || 999) - (Number(b.order) || 999));
            } catch (e) {
                return DEFAULT_COLLABORATOR_CLUBS.slice();
            }
        }

        getCollaboratorClubById(id) {
            return this.getCollaboratorClubs().find(c => c.id === id) || null;
        }

        saveCollaboratorClub(clubData) {
            const clubs = this.getCollaboratorClubs();
            const index = clubs.findIndex(c => c.id === clubData.id);
            const normalized = {
                ...clubData,
                order: Number.isFinite(Number(clubData.order)) && Number(clubData.order) > 0
                    ? Number(clubData.order)
                    : (index >= 0 ? (clubs[index].order || index + 1) : clubs.length + 1)
            };
            if (index >= 0) {
                clubs[index] = { ...clubs[index], ...normalized };
            } else {
                normalized.id = normalized.id || `club-${Date.now()}`;
                clubs.push(normalized);
            }
            clubs.sort((a, b) => (Number(a.order) || 999) - (Number(b.order) || 999));
            try {
                localStorage.setItem(STORAGE_KEY_CLUBS, JSON.stringify(clubs));
                this._pushDocToCloud('clubs', clubs);
            } catch (e) {}
            return normalized;
        }

        deleteCollaboratorClub(id) {
            let clubs = this.getCollaboratorClubs();
            clubs = clubs.filter(c => c.id !== id);
            try {
                localStorage.setItem(STORAGE_KEY_CLUBS, JSON.stringify(clubs));
                this._pushDocToCloud('clubs', clubs);
            } catch (e) {}
            return true;
        }

        // ==========================================
        // PROMOCIONES
        // ==========================================
        getPromotions() {
            try {
                const data = localStorage.getItem(STORAGE_KEY_PROMOS);
                return data ? JSON.parse(data) : DEFAULT_PROMOTIONS;
            } catch (e) {
                return DEFAULT_PROMOTIONS;
            }
        }

        savePromotion(promoData) {
            const promos = this.getPromotions();
            const index = promos.findIndex(p => p.id === promoData.id);
            if (index >= 0) {
                promos[index] = { ...promos[index], ...promoData };
            } else {
                promoData.id = promoData.id || `promo-${Date.now()}`;
                promos.unshift(promoData);
            }
            try {
                localStorage.setItem(STORAGE_KEY_PROMOS, JSON.stringify(promos));
                this._pushDocToCloud('promotions', promos);
            } catch (e) {}
            return promoData;
        }

        deletePromotion(id) {
            if (id === OFFICIAL_LIT_COUPON.id) {
                try { localStorage.setItem('sp_tienda_dismissed_lit_v1', '1'); } catch (e) {}
            }
            let promos = this.getPromotions();
            promos = promos.filter(p => p.id !== id);
            try {
                localStorage.setItem(STORAGE_KEY_PROMOS, JSON.stringify(promos));
                this._pushDocToCloud('promotions', promos);
            } catch (e) {}
            return true;
        }

        validateCoupon(code) {
            const cleanCode = String(code || '').trim().toUpperCase();
            if (!cleanCode) return { valid: false, reason: 'Introduce un código de cupón.' };

            const promos = this.getPromotions();
            const matched = promos.find(pr => String(pr.code || '').trim().toUpperCase() === cleanCode);
            if (matched) {
                // Comprobar caducidad si existe validUntil (formato YYYY-MM-DD)
                if (matched.validUntil) {
                    const expDate = new Date(matched.validUntil + 'T23:59:59');
                    if (!isNaN(expDate.getTime()) && expDate < new Date()) {
                        return { valid: false, reason: `El cupón "${cleanCode}" caducó el ${matched.validUntil}.` };
                    }
                }
                let rate = typeof matched.discountRate === 'number' ? matched.discountRate : null;
                if (rate === null) {
                    const text = `${matched.discountText || ''} ${matched.title || ''} ${matched.description || ''}`;
                    const pctMatch = text.match(/(\d{1,2})\s*%/);
                    if (pctMatch) {
                        rate = Math.min(0.8, Math.max(0.01, parseInt(pctMatch[1], 10) / 100));
                    } else if (cleanCode === 'SOMOSPADEL15') {
                        rate = 0.15;
                    } else {
                        rate = 0.10;
                    }
                }
                return {
                    valid: true,
                    code: cleanCode,
                    rate,
                    title: matched.title || matched.discountText || cleanCode,
                    promoId: matched.id
                };
            }

            // Fallback de compatibilidad si las promos por defecto fueron borradas
            if (cleanCode === 'SOMOSPADEL15') {
                return { valid: true, code: 'SOMOSPADEL15', rate: 0.15, title: 'Descuento Exclusivo Jugadores' };
            }
            if (cleanCode === 'SEMANAPADEL') {
                return { valid: true, code: 'SEMANAPADEL', rate: 0.10, title: 'Oferta de la Semana' };
            }
            return { valid: false, reason: 'Cupón no válido o expirado.' };
        }

        // ==========================================
        // GESTIÓN DE STOCK & ESTADO DE PRODUCTOS
        // ==========================================
        updateProductStock(productId, deltaOrQty, isDelta = false) {
            const products = this.getProducts();
            const p = products.find(x => x.id === productId);
            if (!p) return null;

            if (isDelta) {
                p.stock = Math.max(0, (p.stock || 0) + deltaOrQty);
            } else {
                p.stock = Math.max(0, parseInt(deltaOrQty, 10) || 0);
            }

            try {
                localStorage.setItem(STORAGE_KEY_PRODS, JSON.stringify(products));
                this._pushDocToCloud('catalog', products);
            } catch (e) {}
            return p;
        }

        toggleProductActive(productId) {
            const products = this.getProducts();
            const p = products.find(x => x.id === productId);
            if (!p) return null;

            p.active = !p.active;
            try {
                localStorage.setItem(STORAGE_KEY_PRODS, JSON.stringify(products));
                this._pushDocToCloud('catalog', products);
            } catch (e) {}
            return p;
        }

        toggleProductFeatured(productId) {
            const products = this.getProducts();
            const p = products.find(x => x.id === productId);
            if (!p) return null;

            p.featured = !p.featured;
            try {
                localStorage.setItem(STORAGE_KEY_PRODS, JSON.stringify(products));
                this._pushDocToCloud('catalog', products);
            } catch (e) {}
            return p;
        }

        // ==========================================
        // 🛒 GESTIÓN DE PEDIDOS Y VENTAS (ÓRDENES)
        // ==========================================
        getOrders() {
            try {
                const data = localStorage.getItem(STORAGE_KEY_ORDERS);
                if (data) return JSON.parse(data);
                if (localStorage.getItem(STORAGE_KEY_ORDERS_CLOUD_SYNCED) === '1') return [];
                if (window.TenantService && !window.TenantService.isLegacyDefault()) return [];
                return DEFAULT_ORDERS;
            } catch (e) {
                return (window.TenantService && !window.TenantService.isLegacyDefault()) ? [] : DEFAULT_ORDERS;
            }
        }

        getOrderById(id) {
            const orders = this.getOrders();
            return orders.find(o => o.id === id) || null;
        }

        saveOrder(orderData) {
            const orders = this.getOrders();
            const index = orders.findIndex(o => o.id === orderData.id);
            if (index >= 0) {
                orders[index] = { ...orders[index], ...orderData };
            } else {
                orderData.id = orderData.id || `ORD-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
                orderData.date = orderData.date || new Date().toISOString().replace('T', ' ').substring(0, 16);
                orders.unshift(orderData);
            }
            try {
                localStorage.setItem(STORAGE_KEY_ORDERS, JSON.stringify(orders));
                this._pushOrderToCloud(orderData);
            } catch (e) {
                console.error('[TiendaService] Error guardando pedido:', e);
            }
            return orderData;
        }

        updateOrderStatus(orderId, newStatus) {
            const orders = this.getOrders();
            const order = orders.find(o => o.id === orderId);
            if (!order) return null;

            order.status = newStatus;
            try {
                localStorage.setItem(STORAGE_KEY_ORDERS, JSON.stringify(orders));
                this._pushOrderToCloud(order);
            } catch (e) {}
            return order;
        }

        deleteOrder(orderId) {
            let orders = this.getOrders();
            orders = orders.filter(o => o.id !== orderId);
            try {
                localStorage.setItem(STORAGE_KEY_ORDERS, JSON.stringify(orders));
                this._deleteOrderFromCloud(orderId);
            } catch (e) {}
            return true;
        }

        // ==========================================
        // ⚙️ AJUSTES & CONFIGURACIÓN DE LA TIENDA
        // ==========================================
        getSettings() {
            try {
                const data = localStorage.getItem(STORAGE_KEY_SETTINGS);
                const merged = data ? { ...DEFAULT_SETTINGS, ...JSON.parse(data) } : { ...DEFAULT_SETTINGS };
                const digits = String(merged.whatsappPhone || '').replace(/[^\d]/g, '');
                if (!digits || digits === '34623456789' || digits === '623456789' || digits === '34600000000' || digits === '600000000') {
                    merged.whatsappPhone = DEFAULT_SETTINGS.whatsappPhone;
                }
                if (typeof merged.announcementBanner === 'string' && merged.announcementBanner.includes('15% DTO')) {
                    merged.announcementBanner = DEFAULT_SETTINGS.announcementBanner;
                }
                merged.couponsEnabled = false;
                return merged;
            } catch (e) {
                return { ...DEFAULT_SETTINGS };
            }
        }

        saveSettings(settingsData) {
            const current = this.getSettings();
            const updated = { ...current, ...settingsData };
            try {
                localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(updated));
                this._pushDocToCloud('settings', updated);
            } catch (e) {}
            return updated;
        }

        // ==========================================
        // 🏪 ESTADO PÚBLICO DE LA TIENDA (ONLINE / OFFLINE)
        // ==========================================
        isStoreActive() {
            const settings = this.getSettings();
            return settings.storeStatus !== 'closed' && settings.storeStatus !== 'maintenance';
        }

        setStoreStatus(status) {
            const newStatus = status === 'closed' ? 'closed' : 'open';
            this.saveSettings({ storeStatus: newStatus });
            return newStatus === 'open';
        }

        toggleStoreStatus() {
            const isCurrentlyActive = this.isStoreActive();
            const newStatus = isCurrentlyActive ? 'closed' : 'open';
            this.setStoreStatus(newStatus);
            return newStatus === 'open';
        }

        // ==========================================
        // 🔒 SEGURIDAD & AUTENTICACIÓN ADMIN TIENDA (RBAC REAL)
        // ==========================================
        isStoreAdminAuthenticated() {
            try {
                if (window.AdminPermissionsService && typeof window.AdminPermissionsService.hasPermission === 'function') {
                    if (window.AdminPermissionsService.hasPermission('tienda_admin')) return true;
                }
                const adminUser = window.AdminAuth?.currentUser || window.Store?.getState?.('currentUser');
                if (adminUser) {
                    const role = String(adminUser.role || '').toLowerCase();
                    if (STAFF_TIENDA_ROLES.includes(role)) return true;
                }
                if (typeof firebase !== 'undefined' && firebase.auth && firebase.auth().currentUser) {
                    const currentPath = (typeof window !== 'undefined' && window.location) ? window.location.pathname : '';
                    if (currentPath.includes('admin.html')) return true;
                }
                return false;
            } catch (e) {
                return false;
            }
        }

        loginStoreAdmin() {
            return this.isStoreAdminAuthenticated();
        }

        logoutStoreAdmin() {
            try {
                sessionStorage.removeItem(SESSION_AUTH_KEY);
            } catch (e) {}
            return true;
        }

        // ==========================================
        // 🔄 RESTAURACIÓN & EXPORTACIÓN / IMPORTACIÓN
        // ==========================================
        resetToDefaults() {
            try {
                localStorage.setItem(STORAGE_KEY_PRODS, JSON.stringify(DEFAULT_PRODUCTS));
                localStorage.setItem(STORAGE_KEY_PARTNERS, JSON.stringify(DEFAULT_PARTNERS));
                localStorage.setItem(STORAGE_KEY_PROMOS, JSON.stringify(DEFAULT_PROMOTIONS));
                localStorage.setItem(STORAGE_KEY_ORDERS, JSON.stringify(DEFAULT_ORDERS));
                localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(DEFAULT_SETTINGS));
                return true;
            } catch (e) {
                console.error('[TiendaService] Error al restaurar valores por defecto:', e);
                return false;
            }
        }

        exportFullBackup() {
            return {
                timestamp: new Date().toISOString(),
                store: this.getSettings(),
                products: this.getProducts(),
                partners: this.getPartners(),
                promotions: this.getPromotions(),
                orders: this.getOrders()
            };
        }

        importBackup(backupData) {
            if (!backupData || typeof backupData !== 'object') return false;
            try {
                if (Array.isArray(backupData.products)) {
                    localStorage.setItem(STORAGE_KEY_PRODS, JSON.stringify(backupData.products));
                }
                if (Array.isArray(backupData.partners)) {
                    localStorage.setItem(STORAGE_KEY_PARTNERS, JSON.stringify(backupData.partners));
                }
                if (Array.isArray(backupData.promotions)) {
                    localStorage.setItem(STORAGE_KEY_PROMOS, JSON.stringify(backupData.promotions));
                }
                if (Array.isArray(backupData.orders)) {
                    localStorage.setItem(STORAGE_KEY_ORDERS, JSON.stringify(backupData.orders));
                }
                if (backupData.store && typeof backupData.store === 'object') {
                    localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(backupData.store));
                }
                return true;
            } catch (e) {
                console.error('[TiendaService] Error importando backup:', e);
                return false;
            }
        }

        // ==========================================
        // TRACKING DE VISITAS, CLICS Y CONVERSIONES
        // ==========================================
        recordView(productId) {
            const products = this.getProducts();
            const p = products.find(x => x.id === productId);
            if (p) {
                p.views = (p.views || 0) + 1;
                try {
                    localStorage.setItem(STORAGE_KEY_PRODS, JSON.stringify(products));
                } catch (e) {}
            }
        }

        recordClick(productId) {
            const products = this.getProducts();
            const p = products.find(x => x.id === productId);
            if (p) {
                p.clicks = (p.clicks || 0) + 1;
                try {
                    localStorage.setItem(STORAGE_KEY_PRODS, JSON.stringify(products));
                } catch (e) {}
            }
        }

        recordConversion(productId, saleAmount = null) {
            const products = this.getProducts();
            const p = products.find(x => x.id === productId);
            if (p) {
                p.conversions = (p.conversions || 0) + 1;
                const sale = saleAmount || p.promoPrice || p.originalPrice || 50;
                const commission = sale * (p.commissionRate || 0.12);

                // Actualizar en el partner correspondiente
                if (p.partnerId) {
                    const partners = this.getPartners();
                    const partner = partners.find(pt => pt.id === p.partnerId);
                    if (partner) {
                        partner.totalGeneratedSales = (partner.totalGeneratedSales || 0) + sale;
                        partner.accumulatedCommission = (partner.accumulatedCommission || 0) + commission;
                        try {
                            localStorage.setItem(STORAGE_KEY_PARTNERS, JSON.stringify(partners));
                        } catch (e) {}
                    }
                }

                try {
                    localStorage.setItem(STORAGE_KEY_PRODS, JSON.stringify(products));
                } catch (e) {}
            }
        }

        // ==========================================
        // CÁLCULO DE ANALÍTICAS Y PANEL ECONÓMICO
        // ==========================================
        getAnalytics(period = 'monthly') {
            const products = this.getProducts();
            const partners = this.getPartners();

            let factor = 1.0;
            if (period === 'monthly') factor = 0.35;
            else if (period === 'quarterly') factor = 0.65;
            else if (period === 'annual') factor = 0.90;
            else factor = 1.0; // total / histórico

            let totalProducts = products.length;
            let featuredCount = products.filter(p => p.featured).length;

            let totalViews = Math.round(products.reduce((acc, p) => acc + (p.views || 0), 0) * factor);
            let totalClicks = Math.round(products.reduce((acc, p) => acc + (p.clicks || 0), 0) * factor);
            let totalConversions = Math.round(products.reduce((acc, p) => acc + (p.conversions || 0), 0) * factor);

            let totalSalesAmount = Math.round(partners.reduce((acc, pt) => acc + (pt.totalGeneratedSales || 0), 0) * factor);
            let totalCommissions = Math.round(partners.reduce((acc, pt) => acc + (pt.accumulatedCommission || 0), 0) * factor);

            // Producto más visitado
            const sortedByViews = [...products].sort((a, b) => (b.views || 0) - (a.views || 0));
            const topProduct = sortedByViews[0] || null;

            // Proveedor más visitado / con más ventas
            const sortedPartners = [...partners].sort((a, b) => (b.totalGeneratedSales || 0) - (a.totalGeneratedSales || 0));
            const topPartner = sortedPartners[0] || null;

            const ctr = totalViews > 0 ? ((totalClicks / totalViews) * 100).toFixed(1) : 0;

            return {
                period,
                totalProducts,
                featuredCount,
                totalViews,
                totalClicks,
                ctr,
                totalConversions,
                totalSalesAmount,
                totalCommissions,
                topProduct,
                topPartner,
                productsTable: products.map(p => ({
                    id: p.id,
                    name: p.name,
                    brand: p.brand,
                    partnerName: partners.find(pt => pt.id === p.partnerId)?.name || 'SomosPadel',
                    views: Math.round((p.views || 0) * factor),
                    clicks: Math.round((p.clicks || 0) * factor),
                    conversions: Math.round((p.conversions || 0) * factor),
                    commission: Math.round(((p.conversions || 0) * (p.promoPrice || 50) * (p.commissionRate || 0.12)) * factor)
                })),
                partnersTable: partners.map(pt => ({
                    id: pt.id,
                    name: pt.name,
                    agreementType: pt.agreementType,
                    commissionRate: pt.agreedCommission,
                    totalSales: Math.round((pt.totalGeneratedSales || 0) * factor),
                    commission: Math.round((pt.accumulatedCommission || 0) * factor)
                }))
            };
        }

        // ==========================================
        // COMPARTIR EN REDES SOCIALES (WHATSAPP, IG, FB)
        // ==========================================
        getAbsolutePath(path) {
            if (!path) return 'https://somospadel.eu/img/logo_somospadel.png';
            const trimmed = String(path).trim();
            if (/^(https?:\/\/|data:|blob:)/i.test(trimmed)) return trimmed;
            const cleanPath = trimmed.startsWith('/') ? trimmed.slice(1) : trimmed;
            const isLocal = typeof window !== 'undefined' && window.location && 
                (window.location.origin.includes('localhost') || 
                 window.location.origin.includes('127.0.0.1') || 
                 window.location.origin.startsWith('file'));
            const base = (!isLocal && typeof window !== 'undefined' && window.location && window.location.origin)
                ? window.location.origin
                : 'https://somospadel.eu';
            return `${base}/${cleanPath}`;
        }

        getShareableImageUrl(path) {
            if (!path) return null;
            const trimmed = String(path).trim();
            if (/^(data:|blob:)/i.test(trimmed)) return null;
            return this.getAbsolutePath(trimmed);
        }

        async getProductImageFile(product) {
            if (!product || !product.image) return null;
            try {
                const imageUrl = this.getAbsolutePath(product.image);
                const response = await fetch(imageUrl, { mode: 'cors' });
                if (!response.ok) throw new Error(`HTTP error ${response.status}`);
                const blob = await response.blob();
                
                const mimeType = blob.type || 'image/jpeg';
                let extension = 'jpg';
                if (mimeType.includes('png')) extension = 'png';
                else if (mimeType.includes('webp')) extension = 'webp';
                else if (mimeType.includes('gif')) extension = 'gif';

                const safeName = (product.name || 'producto').toLowerCase().replace(/[^a-z0-9]/g, '_');
                return new File([blob], `${safeName}.${extension}`, { type: mimeType });
            } catch (err) {
                console.warn('[TiendaService] No se pudo obtener el archivo de imagen para compartir:', err);
                return null;
            }
        }

        getSharePayload(productId) {
            const product = this.getProductById(productId);
            if (!product) return null;

            const origin = (typeof window !== 'undefined' && window.location && window.location.origin && !window.location.origin.startsWith('file'))
                ? window.location.origin
                : 'https://somospadel.eu';
            let pathname = (typeof window !== 'undefined' && window.location && window.location.pathname) ? window.location.pathname : '/tienda.html';
            let appBaseUrl = origin + pathname;
            if (!appBaseUrl.includes('tienda.html') && !appBaseUrl.includes('index.html')) {
                if (!appBaseUrl.endsWith('/')) appBaseUrl += '/';
                appBaseUrl += 'tienda.html';
            }

            const productDeepLink = `${appBaseUrl}?producto=${product.id}#tienda?producto=${product.id}`;
            const productImageUrl = this.getShareableImageUrl(product.image);

            const badgesText = (product.badges && product.badges.length) ? `🏷️ ${product.badges.join(' | ')}\n\n` : '';
            const photoBlock = productImageUrl ? `📸 *Foto del producto:*\n${productImageUrl}\n\n` : '';

            const textWhatsApp = `🎾 *¡Mira este producto en la TIENDA SOMOSPADEL BCN!* 🎾\n\n` +
                `⭐ *${product.brand} - ${product.name}*\n` +
                `🔥 Precio Exclusivo Comunidad: *${product.promoPrice}€* (Antes ${product.originalPrice}€)\n` +
                badgesText +
                photoBlock +
                `👉 Descúbrelo aquí con descuento exclusivo:\n${productDeepLink}\n\n` +
                `_SomosPadel Barcelona - La mayor comunidad de pádel_`;

            const textInstagram = `🎾 TIENDA OFICIAL SOMOSPADEL BCN 🎾\n\n` +
                `⭐ ${product.brand} ${product.name}\n` +
                `💥 ${product.promoPrice}€ (PVP ${product.originalPrice}€)\n` +
                `🔥 Descuento y ventajas exclusivas para jugadores de SomosPadel Barcelona.\n\n` +
                `🔗 Enlace directo en nuestra app: ${productDeepLink}\n\n` +
                `#SomosPadelBCN #PadelBarcelona #PadelStore #OfertasPadel #${product.brand.replace(/\s+/g, '')}`;

            const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(productDeepLink)}&quote=${encodeURIComponent(`Ofertón en SomosPadel BCN: ${product.name} a solo ${product.promoPrice}€`)}`;

            return {
                product,
                productDeepLink,
                productImageUrl,
                textWhatsApp,
                textInstagram,
                facebookUrl
            };
        }

        // ==========================================
        // 🛒 CARRITO DE COMPRAS DE E-COMMERCE
        // ==========================================
        getCart() {
            let rawCart = null;
            if (Array.isArray(this._memoryCart)) {
                rawCart = this._memoryCart;
            } else {
                try {
                    const data = localStorage.getItem('sp_tienda_cart');
                    rawCart = data ? JSON.parse(data) : [];
                    if (!Array.isArray(rawCart)) rawCart = [];
                } catch (e) {
                    rawCart = [];
                }
                this._memoryCart = rawCart;
            }

            // Hidratar imagen desde el catálogo si se omitió en localStorage (ej. base64)
            return rawCart.map(item => {
                if (!item.image) {
                    const liveProd = this.getProductById(item.id);
                    if (liveProd && liveProd.image) {
                        return { ...item, image: liveProd.image };
                    }
                }
                return item;
            });
        }

        saveCart(cart) {
            const safeCart = Array.isArray(cart) ? cart : [];
            // Evitar guardar imágenes base64 pesadas en localStorage (causan QuotaExceededError)
            const lightweightCart = safeCart.map(item => ({
                ...item,
                image: (item.image && !/^data:/i.test(String(item.image))) ? item.image : ''
            }));
            this._memoryCart = lightweightCart;
            try {
                localStorage.setItem('sp_tienda_cart', JSON.stringify(lightweightCart));
            } catch (e) {
                console.warn('[TiendaService] localStorage lleno al guardar cesta, usando memoria de sesión:', e);
            }
        }

        addToCart(productId, qty = 1, variant = null) {
            const product = this.getProductById(productId);
            if (!product || product.active === false) return false;
            const parsedStock = (product.stock !== undefined && product.stock !== null && product.stock !== '')
                ? Number(product.stock)
                : 12;
            const availableStock = Number.isFinite(parsedStock) ? parsedStock : 12;
            if (availableStock <= 0) return false;

            const activeVariant = variant || (Array.isArray(product.variants) && product.variants.length ? product.variants[0] : null);
            const variantId = activeVariant ? activeVariant.id : null;
            const variantName = activeVariant ? activeVariant.name : null;
            const unitPrice = (activeVariant && activeVariant.price !== undefined) ? Number(activeVariant.price) : Number(product.promoPrice || 0);
            const cartKey = variantId ? `${product.id}__${variantId}` : product.id;

            const cart = this.getCart();
            const existing = cart.find(item => (item.cartKey || item.id) === cartKey);

            if (existing) {
                existing.qty = Math.min((existing.qty || 1) + qty, availableStock);
                existing.stock = availableStock;
                existing.price = unitPrice;
            } else {
                const safeImg = (product.image && !/^data:/i.test(String(product.image))) ? product.image : '';
                cart.push({
                    id: product.id,
                    cartKey: cartKey,
                    variantId: variantId,
                    variantName: variantName,
                    name: product.name,
                    brand: product.brand,
                    price: unitPrice,
                    image: safeImg,
                    qty: Math.min(qty, availableStock),
                    stock: availableStock
                });
            }

            this.saveCart(cart);
            return true;
        }

        updateCartQty(cartKeyOrProductId, qty) {
            let cart = this.getCart();
            const item = cart.find(i => (i.cartKey || i.id) === cartKeyOrProductId);
            if (item) {
                if (qty <= 0) {
                    cart = cart.filter(i => (i.cartKey || i.id) !== cartKeyOrProductId);
                } else {
                    const liveProd = this.getProductById(item.id);
                    const maxStock = liveProd && typeof liveProd.stock === 'number' ? liveProd.stock : (item.stock || 99);
                    item.qty = Math.min(qty, Math.max(1, maxStock));
                    item.stock = maxStock;
                }
                this.saveCart(cart);
            }
            return cart;
        }

        removeFromCart(cartKeyOrProductId) {
            let cart = this.getCart();
            cart = cart.filter(i => (i.cartKey || i.id) !== cartKeyOrProductId);
            this.saveCart(cart);
            return cart;
        }

        clearCart() {
            this.saveCart([]);
            return [];
        }

        getUpsellProducts(remainingAmount = 50, limit = 2) {
            const cartIds = new Set(this.getCart().map(i => i.id));
            const candidates = this.getProducts()
                .filter(p => p.active !== false && (p.stock || 0) > 0 && !cartIds.has(p.id));

            // Priorizar accesorios, pelotas, overgrips, protectores o productos de precio accesible
            const preferredCats = new Set(['pelotas', 'overgrips', 'protectores', 'accesorios', 'textil']);
            candidates.sort((a, b) => {
                const aPref = preferredCats.has(a.category) ? 0 : 1;
                const bPref = preferredCats.has(b.category) ? 0 : 1;
                if (aPref !== bPref) return aPref - bPref;
                return (a.promoPrice || 0) - (b.promoPrice || 0);
            });
            return candidates.slice(0, limit);
        }

        createCheckoutOrder(checkoutData = {}) {
            const summary = this.getCartSummary();
            const cart = summary.cart || [];
            if (cart.length === 0) return null;

            const coupon = checkoutData.coupon || null;
            let couponDiscount = 0;
            if (coupon && coupon.rate) {
                couponDiscount = Math.round(summary.subtotal * coupon.rate * 100) / 100;
            }

            const isClubPickup = checkoutData.deliveryMethod === 'club';
            const homeShippingCost = 4.95;
            const shippingCost = isClubPickup ? 0 : homeShippingCost;
            const totalAmount = Math.max(0, Math.round((summary.subtotal - couponDiscount + shippingCost) * 100) / 100);

            // Calcular comisión estimada y descontar stock
            let estimatedCommission = 0;
            const orderProducts = cart.map(item => {
                const prod = this.getProductById(item.id);
                const rate = prod && typeof prod.commissionRate === 'number' ? prod.commissionRate : 0.12;
                const lineTotal = (item.price || 0) * (item.qty || 1);
                estimatedCommission += lineTotal * rate;

                // Descontar stock y registrar conversión
                this.updateProductStock(item.id, -(item.qty || 1), true);
                this.recordConversion(item.id, lineTotal);

                return {
                    id: item.id,
                    name: item.variantName ? `${item.name} (${item.variantName})` : item.name,
                    variantId: item.variantId || null,
                    variantName: item.variantName || null,
                    brand: item.brand || '',
                    qty: item.qty || 1,
                    price: item.price || 0
                };
            });

            const order = this.saveOrder({
                customerName: String(checkoutData.customerName || 'Cliente Tienda').trim(),
                customerPhone: String(checkoutData.customerPhone || '').trim(),
                customerEmail: String(checkoutData.customerEmail || '').trim(),
                products: orderProducts,
                subtotal: summary.subtotal,
                couponCode: coupon ? coupon.code : null,
                couponDiscount: couponDiscount,
                shippingCost: shippingCost,
                totalAmount: totalAmount,
                commission: Math.round(estimatedCommission * 100) / 100,
                paymentMethod: checkoutData.paymentMethod || 'Bizum',
                shippingMethod: isClubPickup
                    ? `Recogida en Club / Americana${checkoutData.deliveryAddress ? ' (' + checkoutData.deliveryAddress.trim() + ')' : ''}`
                    : `Envío a Domicilio${checkoutData.deliveryAddress ? ' (' + checkoutData.deliveryAddress.trim() + ')' : ''}`,
                status: 'Pendiente',
                notes: String(checkoutData.notes || '').trim()
            });

            this.clearCart();
            return order;
        }

        getCartSummary() {
            const cart = this.getCart();
            const count = cart.reduce((acc, item) => acc + (item.qty || 1), 0);
            const subtotal = Math.round(cart.reduce((acc, item) => acc + ((item.price || 0) * (item.qty || 1)), 0) * 100) / 100;
            const settings = this.getSettings();
            const freeThreshold = settings.freeShippingThreshold || 50;
            const shippingCost = subtotal >= freeThreshold || count === 0 ? 0 : (settings.shippingCost || 4.95);
            const total = Math.round((subtotal + shippingCost) * 100) / 100;

            return {
                cart,
                count,
                subtotal,
                shippingCost,
                freeThreshold,
                remainingForFree: Math.max(0, Math.round((freeThreshold - subtotal) * 100) / 100),
                total
            };
        }
    }

    return new TiendaServiceClass();
}));
