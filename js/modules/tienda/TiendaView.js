/**
 * TiendaView.js - Renderizado Visual de la Tienda SomosPadel BCN
 * Interfaz ultra-deportiva, responsive, accesible y conectada
 */
(function (root, factory) {
    if (typeof define === 'function' && define.amd) {
        define(['./TiendaService'], factory);
    } else if (typeof module === 'object' && module.exports) {
        module.exports = factory(require('./TiendaService'));
    } else {
        root.TiendaView = factory(root.TiendaService);
    }
}(typeof self !== 'undefined' ? self : this, function (TiendaService) {

    class TiendaViewClass {
        constructor() {
            this.activeTab = 'catalogo'; // 'catalogo' | 'advisor' | 'partners' | 'promociones' | 'analytics'
            this.selectedCategory = 'todos';
            this.selectedBrand = 'Todas';
            this.selectedTag = 'todos';
            this.searchQuery = '';
            this.sortBy = 'popular';
            this.selectedPeriod = 'monthly';
            this.modalProduct = null;
            this.appliedCoupon = null;
            this.onlyFavorites = false;
            this.onlyMyLevel = false;
            this.checkoutStep = 'cart'; // 'cart' | 'checkout' | 'success'
            this.checkoutDelivery = 'club'; // 'club' | 'home'
            this.lastCreatedOrder = null;
            this.advisorState = {
                level: null,   // 'iniciacion' | 'intermedio' | 'avanzado'
                style: 'polivalente', // 'potencia' | 'control' | 'polivalente'
                budget: 'all'  // 'low' | 'mid' | 'all'
            };
        }

        render(containerId = 'content-area') {
            const container = document.getElementById(containerId);
            if (!container) return;

            container.innerHTML = `
                <div class="sp-tienda-container">
                    ${this.renderHeader()}
                    
                    <div id="sp-tienda-tab-content">
                        ${this.renderActiveTabContent()}
                    </div>

                    ${this.renderTrustFooter()}
                </div>

                <!-- Modal Container for Product Details -->
                <div id="sp-tienda-modal-root"></div>

                <!-- Drawer / Modal for Shopping Cart -->
                <div id="sp-tienda-cart-root"></div>
            `;

            this.bindEvents();
        }

        // =========================================================================
        // 🔒 PANTALLA DE TIENDA TEMPORALMENTE EN PAUSA / MANTENIMIENTO
        // =========================================================================
        renderStoreClosed(containerId = 'content-area', errorMessage = '') {
            const container = document.getElementById(containerId);
            if (!container) return;

            container.innerHTML = `
                <div class="sp-tienda-container" style="min-height: 75vh; display: flex; flex-direction: column; align-items: center; justify-content: flex-start; padding-top: 24px;">

                    <div style="max-width: 480px; width: 100%; background: #ffffff; border: 1.5px solid #cbd5e1; border-radius: 24px; padding: 36px 28px; box-shadow: 0 16px 40px rgba(0,0,0,0.06); text-align: center; color: #0f172a; margin: 10px auto; position: relative; overflow: hidden; box-sizing: border-box;">
                        
                        <!-- Acentos decorativos sutiles de la marca -->
                        <div style="position: absolute; top: -45px; right: -45px; width: 130px; height: 130px; background: rgba(204,255,0,0.28); border-radius: 50%; filter: blur(28px); pointer-events: none;"></div>
                        <div style="position: absolute; bottom: -45px; left: -45px; width: 130px; height: 130px; background: rgba(2,132,199,0.15); border-radius: 50%; filter: blur(28px); pointer-events: none;"></div>

                        <div style="width: 82px; height: 82px; margin: 0 auto 18px; background: #f8fafc; border: 2.5px solid #0f172a; border-radius: 24px; display: flex; align-items: center; justify-content: center; box-shadow: 0 6px 18px rgba(0,0,0,0.06);">
                            <i class="fas fa-store-slash" style="font-size: 2.2rem; color: #0f172a;"></i>
                        </div>

                        <span style="display: inline-block; background: #fee2e2; color: #991b1b; font-size: 0.72rem; font-weight: 950; letter-spacing: 0.8px; padding: 4px 14px; border-radius: 20px; text-transform: uppercase; margin-bottom: 12px; border: 1px solid #fecaca;">
                            ⏸️ Tienda en Pausa Temporal
                        </span>

                        <h2 style="font-family: 'Outfit', sans-serif; font-size: 1.7rem; font-weight: 950; margin: 0 0 10px; color: #0f172a; line-height: 1.2;">
                            TIENDA SOMOSPADEL BCN
                        </h2>

                        <p style="color: #334155; font-size: 0.92rem; line-height: 1.55; margin: 0 0 16px; font-weight: 500;">
                            La tienda online se encuentra en pausa temporal por actualización de catálogo o inventario.
                        </p>

                        <div style="background: #f0fdf4; border: 1.5px solid #bbf7d0; border-radius: 14px; padding: 13px 16px; margin-bottom: 22px; display: flex; align-items: center; gap: 12px; text-align: left;">
                            <i class="fas fa-circle-info" style="font-size: 1.4rem; color: #16a34a; flex-shrink: 0;"></i>
                            <div style="font-size: 0.82rem; color: #166534; font-weight: 750; line-height: 1.45;">
                                <strong>Volveremos a abrir muy pronto</strong> con palas oficiales, equipación técnica y ofertas exclusivas de colaboradores.
                            </div>
                        </div>

                        <!-- Botones de contacto y retorno para el jugador -->
                        <div style="display: flex; flex-direction: column; gap: 10px; margin-bottom: 18px;">
                            <button type="button" onclick="window.TiendaController && window.TiendaController.consultWhatsApp()" 
                                style="width: 100%; background: #25D366; color: #ffffff; border: none; padding: 12px; border-radius: 12px; font-weight: 900; font-size: 0.88rem; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; box-shadow: 0 4px 12px rgba(37,211,102,0.25);">
                                <i class="fab fa-whatsapp" style="font-size: 1.1rem;"></i> Consultar Pedidos por WhatsApp
                            </button>
                            <button type="button" onclick="window.TiendaController && window.TiendaController.goBackToApp()" 
                                style="width: 100%; background: #ffffff; color: #0f172a; border: 1.5px solid #cbd5e1; padding: 11px; border-radius: 12px; font-weight: 850; font-size: 0.82rem; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 7px; transition: background 0.15s;">
                                <i class="fas fa-arrow-left"></i> Volver al Inicio de la App
                            </button>
                        </div>

                        <!-- Acceso Administrador (Opcional) -->
                        <details style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 14px; padding: 12px 14px; text-align: left; font-size: 0.78rem;">
                            <summary style="cursor: pointer; font-weight: 850; color: #475569; display: flex; align-items: center; justify-content: space-between;">
                                <span><i class="fas fa-key"></i> Acceso Administrador</span>
                                <i class="fas fa-chevron-down" style="font-size: 0.7rem;"></i>
                            </summary>

                            <div style="padding-top: 12px;">
                                ${errorMessage ? `
                                    <div style="background: #fef2f2; border: 1.5px solid #fecaca; color: #b91c1c; padding: 8px 10px; border-radius: 8px; font-size: 0.76rem; font-weight: 800; margin-bottom: 10px;">
                                        ${errorMessage}
                                    </div>
                                ` : ''}

                                <form onsubmit="window.TiendaController && window.TiendaController.handleGateLogin(event)" style="display: flex; flex-direction: column; gap: 10px;">
                                    <div style="position: relative;">
                                        <input type="password" id="sp-tienda-gate-pass" required placeholder="Clave admin de tienda..." 
                                            style="width: 100%; box-sizing: border-box; background: #ffffff; border: 1.5px solid #cbd5e1; border-radius: 10px; padding: 10px 40px 10px 12px; color: #0f172a; font-size: 0.88rem; font-weight: 700;">
                                        <button type="button" onclick="window.TiendaController && window.TiendaController.toggleGatePasswordVisibility()" 
                                            style="position: absolute; right: 10px; top: 50%; transform: translateY(-50%); background: none; border: none; color: #64748b; cursor: pointer; padding: 4px;">
                                            <i class="fas fa-eye" id="sp-tienda-gate-eye-icon"></i>
                                        </button>
                                    </div>

                                    <button type="submit" 
                                        style="width: 100%; background: #CCFF00; color: #000; border: 1.5px solid #000; padding: 10px; border-radius: 10px; font-weight: 950; font-size: 0.84rem; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px;">
                                        <i class="fas fa-unlock"></i> Desbloquear y Previsualizar
                                    </button>
                                </form>
                            </div>
                        </details>

                        <div style="margin-top: 18px; padding-top: 12px; border-top: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; font-size: 0.74rem;">
                            <a href="admin.html#tienda_admin" style="color: #0284c7; text-decoration: none; font-weight: 800; display: flex; align-items: center; gap: 5px;">
                                <i class="fas fa-shield"></i> Ir al Backoffice
                            </a>
                            <span style="color: #64748b; font-weight: 600;">SomosPadel Barcelona</span>
                        </div>
                    </div>
                </div>
            `;
        }

        renderUnderConstructionGate(containerId = 'content-area', errorMessage = '') {
            return this.renderStoreClosed(containerId, errorMessage);
        }

        renderPlatformSectionsBar() {
            const isStandAlone = window.location.pathname.includes('tienda.html');
            return `
                <div class="sp-platform-sections-nav" aria-label="Secciones Principales de SomosPadel Barcelona">
                    <a href="index.html" class="sp-platform-nav-btn ${!isStandAlone && window.location.hash !== '#tienda' ? 'active' : ''}">
                        <i class="fas fa-mobile-screen"></i>
                        <span>1. Jugador</span>
                    </a>
                    <a href="admin.html" class="sp-platform-nav-btn">
                        <i class="fas fa-shield-halved"></i>
                        <span>2. Administración</span>
                    </a>
                    <a href="organizacion.html" class="sp-platform-nav-btn">
                        <i class="fas fa-chart-line"></i>
                        <span>3. Organización BCN</span>
                    </a>
                    <a href="${isStandAlone ? '#' : 'tienda.html'}" onclick="${!isStandAlone ? "window.Router && window.Router.navigate('tienda'); return false;" : ''}" class="sp-platform-nav-btn ${isStandAlone || window.location.hash === '#tienda' ? 'active' : ''}">
                        <i class="fas fa-store"></i>
                        <span>4. Tienda BCN</span>
                    </a>
                </div>
            `;
        }

        // =========================================================================
        // 🛍️ TICKER SUPERIOR Y CABECERA E-COMMERCE PROFESIONAL
        // =========================================================================
        renderAnnouncementBar() {
            return `
                <div class="sp-store-ticker" aria-label="Información de envíos y garantías">
                    <div class="sp-store-ticker-item">
                        <i class="fas fa-location-dot"></i>
                        <span><strong>RECOGIDA GRATIS</strong> en club y Americanas</span>
                    </div>
                    <span class="sp-store-ticker-divider">•</span>
                    <div class="sp-store-ticker-item">
                        <i class="fas fa-truck-fast"></i>
                        <span><strong>ENVÍO GRATIS</strong> a partir de 50€</span>
                    </div>
                    <span class="sp-store-ticker-divider">•</span>
                    <div class="sp-store-ticker-item">
                        <i class="fas fa-bolt"></i>
                        <span>Entrega rápida <strong>24/48 horas</strong></span>
                    </div>
                    <span class="sp-store-ticker-divider">•</span>
                    <div class="sp-store-ticker-item">
                        <i class="fas fa-shield-halved"></i>
                        <span>Garantía Oficial <strong>3 Años</strong></span>
                    </div>
                </div>
            `;
        }

        renderHeader() {
            const summary = TiendaService.getCartSummary ? TiendaService.getCartSummary() : { count: 0, total: 0 };
            return `
                <header class="sp-store-v2-header">
                    <div class="sp-store-v2-topbar">
                        <div class="sp-store-v2-brand">
                            <img src="img/logo_somospadel.png" class="sp-store-v2-logo" alt="SomosPadel Barcelona" onerror="this.src='img/badge_somospadel.png'">
                            <div class="sp-store-v2-brand-copy">
                                <h1 class="sp-store-v2-title">SOMOSPADEL <span>STORE</span></h1>
                                <p class="sp-store-v2-sub">Recogida gratis en Club · Envío 24/48h</p>
                            </div>
                        </div>

                        <div class="sp-store-v2-actions">
                            <button type="button" class="sp-store-v2-wa-btn haptic-feedback"
                                onclick="window.TiendaController && window.TiendaController.consultWhatsApp()"
                                title="Asesoramiento directo por WhatsApp"
                                aria-label="Consultar por WhatsApp">
                                <i class="fab fa-whatsapp"></i>
                                <span>Asesor</span>
                            </button>

                            <button type="button" class="sp-store-v2-cart-btn haptic-feedback" id="sp-cart-trigger-btn"
                                onclick="window.TiendaController && window.TiendaController.openCart()"
                                title="Abrir mi cesta"
                                aria-label="Abrir cesta de compra">
                                <i class="fas fa-bag-shopping"></i>
                                <span class="sp-store-v2-cart-count" id="sp-header-cart-count">${summary.count || 0}</span>
                                <span class="sp-store-v2-cart-total" id="sp-header-cart-total">${(summary.total || 0).toFixed(2)}€</span>
                            </button>
                        </div>
                    </div>

                    <!-- Segmented Control Editorial: 3 pilares claros -->
                    <nav class="sp-store-v2-tabs" role="tablist" aria-label="Secciones de SomosPadel Store">
                        <button type="button" role="tab" aria-selected="${this.activeTab === 'catalogo' ? 'true' : 'false'}"
                            class="sp-store-v2-tab ${this.activeTab === 'catalogo' ? 'active' : ''}"
                            onclick="window.TiendaController && window.TiendaController.switchTab('catalogo')">
                            <i class="fas fa-th-large"></i>
                            <span>Catálogo</span>
                        </button>
                        <button type="button" role="tab" aria-selected="${this.activeTab === 'advisor' ? 'true' : 'false'}"
                            class="sp-store-v2-tab ${this.activeTab === 'advisor' ? 'active' : ''}"
                            onclick="window.TiendaController && window.TiendaController.switchTab('advisor')">
                            <i class="fas fa-bullseye"></i>
                            <span>Tu Pala Ideal</span>
                        </button>
                        <button type="button" role="tab" aria-selected="${this.activeTab === 'partners' ? 'true' : 'false'}"
                            class="sp-store-v2-tab ${this.activeTab === 'partners' ? 'active' : ''}"
                            onclick="window.TiendaController && window.TiendaController.switchTab('partners')">
                            <i class="fas fa-handshake"></i>
                            <span>Partners & Club</span>
                        </button>
                    </nav>
                </header>
            `;
        }

        getCurrentUserLevel() {
            try {
                const user = (window.Store && window.Store.getState && window.Store.getState('currentUser')) || window.currentUser || null;
                if (!user) return null;
                const raw = parseFloat(user.level ?? user.eloLevel ?? user.playtomicLevel);
                return Number.isFinite(raw) ? raw : null;
            } catch (_) {
                return null;
            }
        }

        getUserLevelTier(level) {
            if (!Number.isFinite(level)) return 'intermedio';
            if (level < 2.6) return 'iniciacion';
            if (level < 3.8) return 'intermedio';
            return 'avanzado';
        }

        renderBrandsBar() {
            const brands = ['Todas', 'Bullpadel', 'NOX', 'HEAD', 'Wilson', 'Babolat', 'Asics', 'SomosPadel'];
            return `
                <div class="sp-v2-chip-scroll" role="group" aria-label="Filtrar por marca">
                    ${brands.map(b => `
                        <button type="button" class="sp-v2-chip ${this.selectedBrand === b || (b === 'Todas' && (!this.selectedBrand || this.selectedBrand === 'Todas')) ? 'active' : ''}"
                            onclick="window.TiendaController && window.TiendaController.handleBrand('${b}')">
                            ${b === 'Todas' ? 'Todas las marcas' : b}
                        </button>
                    `).join('')}
                </div>
            `;
        }

        renderActiveTabContent() {
            switch (this.activeTab) {
                case 'advisor':
                    return this.renderRacketAdvisorTab();
                case 'partners':
                    return this.renderPartnersTab();
                case 'promociones':
                    return this.renderPromotionsTab();
                case 'analytics':
                    return this.renderAnalyticsTab();
                case 'catalogo':
                default:
                    return this.renderCatalogTab();
            }
        }

        // ==========================================
        // PESTAÑA: CATÁLOGO PRO SHOP 2.0 (LIMPIO Y RÁPIDO)
        // ==========================================
        renderCatalogTab() {
            const products = this.getFilteredProducts();
            const favCount = TiendaService.getFavorites ? TiendaService.getFavorites().length : 0;
            const userLevel = this.getCurrentUserLevel();
            const isStandalone = typeof window !== 'undefined' && window.location && window.location.pathname.includes('tienda.html');
            const hasActiveFilter = this.selectedCategory !== 'todos' || this.selectedBrand !== 'Todas' || this.selectedTag !== 'todos' || this.onlyFavorites || this.onlyMyLevel || (this.searchQuery && this.searchQuery.trim().length > 0);

            return `
                <!-- Barra inteligente compacta: Asesor / Nivel del jugador -->
                <div class="sp-v2-smart-banner">
                    <div class="sp-v2-smart-copy">
                        <span class="sp-v2-smart-dot"></span>
                        <span>
                            ${userLevel !== null
                                ? `<strong>Nivel ${userLevel.toFixed(2)}</strong> · Descubre el material ideal para tu juego`
                                : `<strong>¿Dudando qué pala elegir?</strong> Encuentra tu match en 10 segundos`}
                        </span>
                    </div>
                    <div class="sp-v2-smart-actions">
                        ${userLevel !== null ? `
                            <button type="button" class="sp-v2-smart-pill ${this.onlyMyLevel ? 'active' : ''}"
                                onclick="window.TiendaController && window.TiendaController.toggleMyLevelFilter()">
                                <i class="fas fa-wand-magic-sparkles"></i> Mi nivel
                            </button>
                        ` : ''}
                        <button type="button" class="sp-v2-smart-cta"
                            onclick="window.TiendaController && window.TiendaController.switchTab('advisor')">
                            Asesor <i class="fas fa-arrow-right"></i>
                        </button>
                    </div>
                </div>

                <!-- Control Bar Unificada (Buscador + Orden + Favoritos) -->
                <div class="sp-v2-controls">
                    <div class="sp-v2-search-row">
                        <div class="sp-v2-search-box">
                            <i class="fas fa-magnifying-glass"></i>
                            <input type="text" id="sp-search-input" class="sp-v2-search-input"
                                placeholder="Buscar pala, bolas, zapatillas, marca..."
                                value="${this.escapeHtml(this.searchQuery)}"
                                oninput="window.TiendaController && window.TiendaController.handleSearch(this.value)">
                            <button type="button" id="sp-search-clear-btn" class="sp-v2-search-clear"
                                style="display: ${this.searchQuery ? 'flex' : 'none'};"
                                onclick="window.TiendaController && window.TiendaController.clearSearch()" aria-label="Limpiar búsqueda">
                                <i class="fas fa-xmark"></i>
                            </button>
                        </div>

                        <select id="sp-sort-select" class="sp-v2-sort-select" aria-label="Ordenar productos"
                            onchange="window.TiendaController && window.TiendaController.handleSort(this.value)">
                            <option value="popular" ${this.sortBy === 'popular' ? 'selected' : ''}>Destacados</option>
                            <option value="discount" ${this.sortBy === 'discount' ? 'selected' : ''}>Mayor dto.</option>
                            <option value="price-asc" ${this.sortBy === 'price-asc' ? 'selected' : ''}>Precio ↑</option>
                            <option value="price-desc" ${this.sortBy === 'price-desc' ? 'selected' : ''}>Precio ↓</option>
                        </select>

                        <button type="button" id="sp-filter-favs-btn"
                            class="sp-v2-fav-toggle ${this.onlyFavorites ? 'active' : ''}"
                            onclick="window.TiendaController && window.TiendaController.toggleFavoritesFilter()"
                            title="Filtrar mis favoritos" aria-label="Mis favoritos">
                            <i class="${this.onlyFavorites ? 'fas' : 'far'} fa-heart"></i>
                            <span id="sp-fav-count-pill">${favCount}</span>
                        </button>
                    </div>

                    ${isStandalone ? `
                        <div class="sp-v2-chip-scroll" role="group" aria-label="Categorías">
                            ${TiendaService.getCategories().map(cat => `
                                <button type="button" class="sp-v2-chip ${this.selectedCategory === cat.id ? 'active' : ''}"
                                    onclick="window.TiendaController && window.TiendaController.handleCategory('${cat.id}')">
                                    <i class="fas ${cat.icon}"></i> ${cat.name}
                                </button>
                            `).join('')}
                        </div>
                    ` : ''}

                    <!-- Filtros rápidos en 1 sola línea swipeable -->
                    <div class="sp-v2-chip-scroll" role="group" aria-label="Filtros rápidos">
                        <button type="button" class="sp-v2-chip ${this.selectedTag === 'todos' && this.selectedBrand === 'Todas' && !this.onlyFavorites && !this.onlyMyLevel ? 'active' : ''}"
                            onclick="window.TiendaController && window.TiendaController.resetFilters()">Todo</button>
                        <button type="button" class="sp-v2-chip ${this.selectedTag === 'Oferta' ? 'active' : ''}"
                            onclick="window.TiendaController && window.TiendaController.handleTag('Oferta')">🔥 Ofertas</button>
                        <button type="button" class="sp-v2-chip ${this.selectedTag === 'Top ventas' ? 'active' : ''}"
                            onclick="window.TiendaController && window.TiendaController.handleTag('Top ventas')">⚡ Top Ventas</button>
                        <button type="button" class="sp-v2-chip ${this.selectedTag === 'Producto oficial' ? 'active' : ''}"
                            onclick="window.TiendaController && window.TiendaController.handleTag('Producto oficial')">🏆 Oficial Club</button>
                        ${['Bullpadel', 'NOX', 'HEAD', 'Asics', 'Babolat', 'Wilson', 'SomosPadel'].map(b => `
                            <button type="button" class="sp-v2-chip ${this.selectedBrand === b ? 'active' : ''}"
                                onclick="window.TiendaController && window.TiendaController.handleBrand('${this.selectedBrand === b ? 'Todas' : b}')">${b}</button>
                        `).join('')}
                    </div>

                    <div class="sp-v2-results-meta">
                        <span><strong id="sp-products-count">${products.length}</strong> producto${products.length === 1 ? '' : 's'}</span>
                        ${hasActiveFilter ? `
                            <button type="button" class="sp-v2-clear-all" onclick="window.TiendaController && window.TiendaController.resetFilters()">
                                Limpiar filtros
                            </button>
                        ` : `
                            <span class="sp-v2-perk-inline"><i class="fas fa-check-circle"></i> Recogida gratis en pista</span>
                        `}
                    </div>
                </div>

                <!-- Grid Editorial de Productos (2 columnas en móvil, 3-4 en escritorio) -->
                <div class="sp-v2-products-grid" id="sp-products-grid">
                    ${this.renderProductCards()}
                </div>
            `;
        }

        // ==========================================
        // 🎾 MOTOR DE PALA VIRTUAL INTERACTIVA (FORMA, BALANCE, SPECS Y CONSEJO)
        // ==========================================
        buildVirtualRacketProfile(level, style, budget, userLevel) {
            // Forma, balance y punto dulce según estilo
            const shapeMap = {
                potencia: {
                    shapeKey: 'diamond',
                    shapeName: 'Diamante',
                    balanceLabel: 'Balance Alto',
                    balancePos: 26, // % desde arriba
                    sweetSpotCy: 66,
                    sweetSpotRx: 26,
                    sweetSpotRy: 21,
                    power: 92,
                    control: 74,
                    maneuver: 72,
                    sweetSpot: 74
                },
                polivalente: {
                    shapeKey: 'teardrop',
                    shapeName: 'Lágrima (Gota)',
                    balanceLabel: 'Balance Medio',
                    balancePos: 48,
                    sweetSpotCy: 84,
                    sweetSpotRx: 32,
                    sweetSpotRy: 28,
                    power: 85,
                    control: 86,
                    maneuver: 84,
                    sweetSpot: 86
                },
                control: {
                    shapeKey: 'round',
                    shapeName: 'Redonda',
                    balanceLabel: 'Balance Bajo',
                    balancePos: 68,
                    sweetSpotCy: 96,
                    sweetSpotRx: 36,
                    sweetSpotRy: 33,
                    power: 75,
                    control: 95,
                    maneuver: 93,
                    sweetSpot: 95
                }
            };

            const base = shapeMap[style] || shapeMap.polivalente;

            // Ajustes por nivel y presupuesto
            let material = 'Carbono 3K + Fibra';
            let core = 'EVA Soft (salida fácil)';
            let weight = '355 – 365 g';
            let power = base.power;
            let control = base.control;
            let maneuver = base.maneuver;
            let sweetSpot = base.sweetSpot;
            let finishTag = 'CARBONO 3K';

            if (level === 'iniciacion') {
                material = 'Fibra de Vidrio / Carbono Light';
                core = 'EVA Soft (máximo confort)';
                weight = '350 – 360 g';
                power = Math.max(60, power - 8);
                maneuver = Math.min(98, maneuver + 5);
                sweetSpot = Math.min(98, sweetSpot + 4);
                finishTag = 'SOFT FIBER';
            } else if (level === 'intermedio') {
                material = budget === 'low' ? 'Carbono 3K' : 'Carbono 12K Rugoso';
                core = 'MultiEva Doble Densidad';
                weight = '360 – 368 g';
                finishTag = budget === 'low' ? 'CARBON 3K' : 'CARBON 12K';
            } else {
                material = budget === 'low' ? 'Carbono 12K' : 'Carbono 18K 3D Pro';
                core = style === 'control' ? 'EVA Pro Media-Alta' : 'MultiEva / EVA Pro';
                weight = style === 'potencia' ? '368 – 375 g' : '362 – 370 g';
                power = Math.min(99, power + 5);
                control = Math.min(99, control + 3);
                finishTag = budget === 'low' ? 'CARBON 12K' : 'CARBON 18K PRO';
            }

            // Consejo personalizado del monitor para ayudar a decidir
            const levelLabel = level === 'iniciacion' ? 'Iniciación' : (level === 'avanzado' ? 'Avanzado' : 'Intermedio');
            const styleLabel = style === 'potencia' ? 'Potencia' : (style === 'control' ? 'Control' : 'Polivalente');
            let coachAdvice = '';

            if (style === 'potencia') {
                coachAdvice = level === 'iniciacion'
                    ? 'Si buscas pegada empezando, evita pesos superiores a 365g y elige goma EVA Soft para no sobrecargar el codo.'
                    : `Para un perfil ${levelLabel} ofensivo, una pala ${base.shapeName} con ${material} maximiza el remate por 3 y la volea agresiva.`;
            } else if (style === 'control') {
                coachAdvice = level === 'avanzado'
                    ? `Con nivel ${userLevel ? userLevel.toFixed(2) : 'Avanzado'}, una pala Redonda de ${material} te da precisión quirúrgica en defensa, chiquitas y bandejas sin perder firmeza en la red.`
                    : 'El formato Redondo con balance bajo reduce errores no forzados, facilita el globo profundo y te da mucha velocidad de muñeca.';
            } else {
                coachAdvice = `La forma Lágrima es la opción más segura para nivel ${levelLabel}: tienes punto dulce amplio en defensa y pegada de sobra cuando subes a la red.`;
            }

            const waSummary = `Configuración Pala Ideal: Nivel ${levelLabel}${userLevel ? ' (' + userLevel.toFixed(2) + ')' : ''}, Estilo ${styleLabel}, Forma ${base.shapeName}, Peso ${weight}`;

            return {
                ...base,
                material,
                core,
                weight,
                power,
                control,
                maneuver,
                sweetSpot,
                finishTag,
                coachAdvice,
                waSummary
            };
        }

        renderVirtualRacketSvg(profile) {
            // Contorno SVG realista según forma: diamond, teardrop, round
            let headPath = '';
            if (profile.shapeKey === 'diamond') {
                headPath = 'M 100 18 C 140 18, 166 40, 164 76 C 162 114, 138 148, 114 166 L 86 166 C 62 148, 38 114, 36 76 C 34 40, 60 18, 100 18 Z';
            } else if (profile.shapeKey === 'round') {
                headPath = 'M 100 26 C 142 26, 166 56, 166 94 C 166 132, 140 160, 114 168 L 86 168 C 60 160, 34 132, 34 94 C 34 56, 58 26, 100 26 Z';
            } else {
                // teardrop / lágrima
                headPath = 'M 100 20 C 138 20, 165 48, 165 88 C 165 126, 140 154, 114 167 L 86 167 C 60 154, 35 126, 35 88 C 35 48, 62 20, 100 20 Z';
            }

            // Agujeros realistas de la pala
            const holes = [
                [72, 54], [86, 54], [114, 54], [128, 54],
                [62, 70], [76, 70], [90, 70], [110, 70], [124, 70], [138, 70],
                [58, 86], [72, 86], [86, 86], [114, 86], [128, 86], [142, 86],
                [62, 102], [76, 102], [90, 102], [110, 102], [124, 102], [138, 102],
                [72, 118], [86, 118], [114, 118], [128, 118],
                [84, 134], [116, 134]
            ];

            const balanceY = 26 + (profile.balancePos / 100) * 140;

            return `
                <svg class="sp-v2-racket-svg" viewBox="0 0 220 265" role="img" aria-label="Pala virtual formato ${this.escapeHtml(profile.shapeName)} con ${this.escapeHtml(profile.balanceLabel)}">
                    <defs>
                        <linearGradient id="spRacketFrameGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stop-color="#1e293b"/>
                            <stop offset="50%" stop-color="#0f172a"/>
                            <stop offset="100%" stop-color="#020617"/>
                        </linearGradient>
                        <radialGradient id="spSweetSpotGrad" cx="50%" cy="50%" r="50%">
                            <stop offset="0%" stop-color="#CCFF00" stop-opacity="0.72"/>
                            <stop offset="60%" stop-color="#10B981" stop-opacity="0.34"/>
                            <stop offset="100%" stop-color="#10B981" stop-opacity="0"/>
                        </radialGradient>
                        <pattern id="spCarbonPattern" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                            <rect width="4" height="4" fill="rgba(255,255,255,0.035)"/>
                            <rect x="4" y="4" width="4" height="4" fill="rgba(255,255,255,0.035)"/>
                        </pattern>
                        <clipPath id="spRacketHeadClip">
                            <path d="${headPath}"/>
                        </clipPath>
                    </defs>

                    <!-- Sombra suave -->
                    <ellipse cx="100" cy="252" rx="34" ry="6" fill="rgba(15, 23, 42, 0.14)"/>

                    <!-- Marco y cara principal -->
                    <path d="${headPath}" fill="url(#spRacketFrameGrad)" stroke="#334155" stroke-width="4.5" stroke-linejoin="round"/>
                    <path d="${headPath}" fill="url(#spCarbonPattern)"/>

                    <!-- Acento lima interior del marco -->
                    <path d="${headPath}" fill="none" stroke="#CCFF00" stroke-width="1.4" stroke-opacity="0.65" transform="translate(100,92) scale(0.92) translate(-100,-92)"/>

                    <!-- Mapa de calor del Punto Dulce -->
                    <g clip-path="url(#spRacketHeadClip)">
                        <ellipse class="sp-v2-sweetspot-pulse" cx="100" cy="${profile.sweetSpotCy}" rx="${profile.sweetSpotRx}" ry="${profile.sweetSpotRy}" fill="url(#spSweetSpotGrad)"/>
                        <ellipse cx="100" cy="${profile.sweetSpotCy}" rx="${Math.round(profile.sweetSpotRx * 0.55)}" ry="${Math.round(profile.sweetSpotRy * 0.55)}" fill="none" stroke="#CCFF00" stroke-width="1.2" stroke-dasharray="3 3" opacity="0.9"/>
                    </g>

                    <!-- Taladros de la pala -->
                    <g fill="#020617" stroke="rgba(255,255,255,0.12)" stroke-width="0.6">
                        ${holes.map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="2.7"/>`).join('')}
                    </g>

                    <!-- Logo central sutil -->
                    <text x="100" y="96" text-anchor="middle" fill="#CCFF00" font-family="Outfit, sans-serif" font-weight="900" font-size="11" letter-spacing="1.2" opacity="0.9">SP</text>

                    <!-- Corazón / Puente -->
                    <path d="M 84 162 L 116 162 L 109 190 L 91 190 Z" fill="#0f172a" stroke="#334155" stroke-width="2"/>
                    <polygon points="100,167 107,183 93,183" fill="#f8fafc"/>

                    <!-- Empuñadura / Grip -->
                    <rect x="91" y="190" width="18" height="54" rx="4" fill="#1e293b" stroke="#0f172a" stroke-width="1.5"/>
                    <line x1="91" y1="200" x2="109" y2="196" stroke="rgba(255,255,255,0.22)" stroke-width="1.5"/>
                    <line x1="91" y1="210" x2="109" y2="206" stroke="rgba(255,255,255,0.22)" stroke-width="1.5"/>
                    <line x1="91" y1="220" x2="109" y2="216" stroke="rgba(255,255,255,0.22)" stroke-width="1.5"/>
                    <line x1="91" y1="230" x2="109" y2="226" stroke="rgba(255,255,255,0.22)" stroke-width="1.5"/>
                    <rect x="89" y="241" width="22" height="7" rx="2.5" fill="#0f172a"/>
                    <rect x="92" y="189" width="16" height="4" rx="1" fill="#CCFF00"/>

                    <!-- Indicador lateral de Balance -->
                    <line x1="184" y1="30" x2="184" y2="164" stroke="#cbd5e1" stroke-width="2" stroke-linecap="round"/>
                    <circle cx="184" cy="${balanceY.toFixed(1)}" r="5.5" fill="#0f172a" stroke="#CCFF00" stroke-width="2.2"/>
                    <text x="194" y="${(balanceY + 3).toFixed(1)}" fill="#0f172a" font-family="Outfit, sans-serif" font-weight="800" font-size="8.5">BAL</text>
                </svg>
            `;
        }

        // ==========================================
        // 🏆 BASE DE PALAS REALES DEL MERCADO (REFERENTES POR PERFIL)
        // ==========================================
        getMarketRacketRecommendations(level, style, budget) {
            const MARKET_RACKETS = [
                // AVANZADO - POTENCIA
                { brand: 'Bullpadel', model: 'Hack 03 / Hack 04', image: 'img/palas/bullpadel-hack.webp', shape: 'Diamante', weight: '365-375g', core: 'MultiEva', faces: 'Tricarbon 18K', priceRange: '240€ – 290€', avgPrice: 265, level: 'avanzado', style: 'potencia', highlight: 'Máxima potencia en remate y volea agresiva con Air React Channel.' },
                { brand: 'Babolat', model: 'Technical Viper', image: 'img/palas/babolat-viper.webp', shape: 'Diamante', weight: '365g', core: 'X-EVA', faces: 'Carbono 12K', priceRange: '250€ – 310€', avgPrice: 280, level: 'avanzado', style: 'potencia', highlight: 'Explosividad pura para pegadores técnicos con tacto seco y directo.' },
                { brand: 'Adidas', model: 'Metalbone 3.3 / HRD+', image: 'img/palas/adidas-metalbone.webp', shape: 'Diamante Oversize', weight: '345-360g (+pesos)', core: 'EVA Soft / High Memory', faces: 'Carbon Aluminized 2to1', priceRange: '245€ – 320€', avgPrice: 285, level: 'avanzado', style: 'potencia', highlight: 'Balance personalizable con sistema de pesos y pegada de élite.' },
                { brand: 'HEAD', model: 'Extreme Pro', image: 'img/palas/head-extreme.webp', shape: 'Diamante', weight: '370g', core: 'Power Foam', faces: 'Híbrido Carbono/Fibra', priceRange: '190€ – 240€', avgPrice: 215, level: 'avanzado', style: 'potencia', highlight: 'Gran aceleración de bola con tacto cómodo y tecnología Auxetic.' },

                // AVANZADO - POLIVALENTE
                { brand: 'NOX', model: 'AT10 Genius 18K (Agustín Tapia)', image: 'img/palas/nox-at10.webp', shape: 'Lágrima', weight: '360-375g', core: 'MLD Black EVA', faces: 'Carbono 18K Alum', priceRange: '245€ – 295€', avgPrice: 265, level: 'avanzado', style: 'polivalente', highlight: 'La referencia absoluta en polivalencia: manejabilidad brutal y gran salida.' },
                { brand: 'Bullpadel', model: 'Vertex 04 Hybrid', image: 'img/palas/bullpadel-vertex.webp', shape: 'Lágrima / Híbrida', weight: '365-375g', core: 'MultiEva', faces: 'Xtend Carbon 12K', priceRange: '230€ – 280€', avgPrice: 255, level: 'avanzado', style: 'polivalente', highlight: 'Equilibrio total entre defensa sólida y ataque en red con rugoso Topspin.' },
                { brand: 'Siux', model: 'Electra ST3 Stupa Pro', image: 'img/palas/siux-electra.webp', shape: 'Híbrida / Lágrima', weight: '355-375g', core: 'EVA Hard', faces: 'Carbono 15K', priceRange: '210€ – 260€', avgPrice: 235, level: 'avanzado', style: 'polivalente', highlight: 'Muy rápida en volea y transición defensa-ataque con tacto medio-duro.' },
                { brand: 'HEAD', model: 'Speed Pro / Speed Motion', image: 'img/palas/head-speed.webp', shape: 'Lágrima', weight: '360-370g', core: 'Power Foam', faces: 'Híbrido Carbono', priceRange: '185€ – 235€', avgPrice: 210, level: 'avanzado', style: 'polivalente', highlight: 'Velocidad de mano y versatilidad total en cualquier zona de la pista.' },

                // AVANZADO - CONTROL
                { brand: 'Adidas', model: 'Metalbone CTRL 3.3', image: 'img/palas/adidas-metalbone-ctrl.jpg', shape: 'Redonda', weight: '345-360g (+pesos)', core: 'EVA Soft Performance', faces: 'Carbon Aluminized', priceRange: '230€ – 285€', avgPrice: 255, level: 'avanzado', style: 'control', highlight: 'Precisión quirúrgica en fondo y bandejas sin sacrificar pegada.' },
                { brand: 'Bullpadel', model: 'Neuron / Hack 03 CTR', image: 'img/palas/bullpadel-neuron.webp', shape: 'Redonda / Híbrida', weight: '365g', core: 'MultiEva', faces: 'Xtend Carbon 3K', priceRange: '215€ – 265€', avgPrice: 235, level: 'avanzado', style: 'control', highlight: 'Estabilidad sobresaliente en bloqueos y punto dulce muy generoso.' },
                { brand: 'NOX', model: 'ML10 Quantum / Pro Cup Luxury', image: 'img/palas/nox-ml10.webp', shape: 'Redonda', weight: '360-375g', core: 'HR3 Core', faces: 'Carbono 3K', priceRange: '180€ – 235€', avgPrice: 205, level: 'avanzado', style: 'control', highlight: 'Mítica por su control absoluto, confort y salida de bola limpia.' },
                { brand: 'StarVie', model: 'Metheora Dual', image: 'img/palas/starvie-metheora.webp', shape: 'Redonda', weight: '355-370g', core: 'Dual Density EVA', faces: 'Carbono 3K (Full Plane)', priceRange: '195€ – 245€', avgPrice: 220, level: 'avanzado', style: 'control', highlight: 'Fabricada en España con rugoso de molde directo para efectos brutales.' },

                // INTERMEDIO
                { brand: 'Babolat', model: 'Air Veron', image: 'img/palas/babolat-air-veron.webp', shape: 'Híbrida / Lágrima', weight: '355g', core: 'Black EVA', faces: 'Carbon Flex', priceRange: '155€ – 195€', avgPrice: 175, level: 'intermedio', style: 'potencia', highlight: 'Ligera y muy manejable para subir a la red y rematar sin esfuerzo.' },
                { brand: 'Bullpadel', model: 'Ionic Power / Ionic CTR', image: 'img/palas/bullpadel-ionic.webp', shape: 'Diamante / Redonda', weight: '365g', core: 'MultiEva', faces: 'Glaphite', priceRange: '135€ – 175€', avgPrice: 155, level: 'intermedio', style: 'polivalente', highlight: 'Gama intermedia top de Bullpadel: cómoda, reactiva y fácil de dominar.' },
                { brand: 'NOX', model: 'AT10 Genius Arena / Equation', image: 'img/palas/nox-equation.webp', shape: 'Lágrima / Redonda', weight: '360-370g', core: 'HR3 Core', faces: 'Fibra 3K / Carbono', priceRange: '125€ – 175€', avgPrice: 150, level: 'intermedio', style: 'polivalente', highlight: 'Excelente relación calidad-precio para dar el salto a nivel avanzado.' },
                { brand: 'HEAD', model: 'Gravity Motion / Zephyr', image: 'img/palas/head-gravity.webp', shape: 'Redonda', weight: '355g', core: 'Control Foam', faces: 'Fibra de Vidrio / Grafeno', priceRange: '120€ – 165€', avgPrice: 140, level: 'intermedio', style: 'control', highlight: 'Enorme punto dulce y gran absorción de vibraciones para jugar cómodo.' },

                // INICIACIÓN
                { brand: 'NOX', model: 'X-One Evo / ML10 Pro Cup', image: 'img/palas/nox-xone.webp', shape: 'Redonda', weight: '355-365g', core: 'HR3 Core', faces: 'Fibra de Vidrio 3K', priceRange: '85€ – 130€', avgPrice: 105, level: 'iniciacion', style: 'control', highlight: 'La pala escuela más recomendada del mercado: fácil, noble y duradera.' },
                { brand: 'Bullpadel', model: 'Indiga CTR / Impulse', image: 'img/palas/bullpadel-indiga.webp', shape: 'Redonda / Diamante', weight: '360g', core: 'SoftEva', faces: 'Polyglass', priceRange: '75€ – 105€', avgPrice: 90, level: 'iniciacion', style: 'polivalente', highlight: 'Ultra manejable con zona Grip Zone para aprender la empuñadura correcta.' },
                { brand: 'Babolat', model: 'Contact / Counter Vertuo', image: 'img/palas/babolat-vertuo.webp', shape: 'Redonda', weight: '345-355g', core: 'Black EVA Soft', faces: 'Fibra de Vidrio', priceRange: '85€ – 135€', avgPrice: 110, level: 'iniciacion', style: 'potencia', highlight: 'Potencia fácil desde el primer día gracias a su peso ligero y goma blanda.' },
                { brand: 'Adidas', model: 'Drive 3.3 / Match Light', image: 'img/palas/adidas-drive.webp', shape: 'Redonda / Allround', weight: '350-365g', core: 'EVA Soft Performance', faces: 'Fiber Glass', priceRange: '70€ – 110€', avgPrice: 88, level: 'iniciacion', style: 'control', highlight: 'Gran superficie de golpeo y confort total para coger confianza rápida.' }
            ];

            const storeProducts = (TiendaService.getProducts && TiendaService.getProducts()) || [];

            return MARKET_RACKETS.map(r => {
                let score = 62;
                if (r.level === level) score += 20;
                else if ((level === 'intermedio') || (r.level === 'intermedio')) score += 9;

                if (r.style === style) score += 15;
                else if (r.style === 'polivalente' || style === 'polivalente') score += 7;

                if (budget === 'low') {
                    score += r.avgPrice <= 155 ? 6 : (r.avgPrice <= 200 ? -4 : -14);
                } else if (budget === 'mid') {
                    score += (r.avgPrice >= 140 && r.avgPrice <= 245) ? 6 : -5;
                } else {
                    score += r.avgPrice >= 200 ? 5 : 1;
                }

                // Comprobar si existe un modelo equivalente en el catálogo del club
                const modelFirstWord = r.model.split(/[\s/]+/)[0].toLowerCase();
                const inStoreMatch = storeProducts.find(p =>
                    p && p.active !== false &&
                    String(p.brand || '').toLowerCase() === r.brand.toLowerCase() &&
                    String(p.name || '').toLowerCase().includes(modelFirstWord)
                );

                return {
                    ...r,
                    matchPct: Math.min(99, Math.max(70, score)),
                    inStoreProduct: inStoreMatch || null
                };
            }).sort((a, b) => b.matchPct - a.matchPct).slice(0, 4);
        }

        // ==========================================
        // 🎯 PESTAÑA NUEVA: ASESOR "TU PALA IDEAL EN 10s" + PALA VIRTUAL EN VIVO
        // ==========================================
        renderRacketAdvisorTab() {
            const userLevel = this.getCurrentUserLevel();
            const currentLevel = this.advisorState.level || this.getUserLevelTier(userLevel);
            const currentStyle = this.advisorState.style || 'polivalente';
            const currentBudget = this.advisorState.budget || 'all';
            const virtualProfile = this.buildVirtualRacketProfile(currentLevel, currentStyle, currentBudget, userLevel);
            const marketMatches = this.getMarketRacketRecommendations(currentLevel, currentStyle, currentBudget);

            const allProducts = (TiendaService.getProducts() || []).filter(p => p && p.active !== false && (typeof p.stock !== 'number' || p.stock > 0));
            const palas = allProducts.filter(p => p.category === 'palas');
            const pool = palas.length > 0 ? palas : allProducts;

            const scored = pool.map(p => {
                let score = 70;
                const specs = p.specs || {};
                const forma = String(specs.forma || '').toLowerCase();
                const nivelSpec = String(specs.nivel || '').toLowerCase();
                const desc = String(p.description || '').toLowerCase();
                const price = Number(p.promoPrice || p.originalPrice || 0);
                const reasons = [];

                // Match nivel
                if (currentLevel === 'avanzado' && (nivelSpec.includes('avanz') || nivelSpec.includes('pro') || nivelSpec.includes('competi'))) {
                    score += 14;
                    reasons.push('Construcción de competición para nivel avanzado');
                } else if (currentLevel === 'intermedio' && (nivelSpec.includes('intermed') || nivelSpec.includes('medio') || forma.includes('lágrima') || forma.includes('gota'))) {
                    score += 14;
                    reasons.push('Gran equilibrio y punto dulce amplio para progresar');
                } else if (currentLevel === 'iniciacion' && (nivelSpec.includes('inic') || forma.includes('redond') || price <= 160)) {
                    score += 14;
                    reasons.push('Máxima manejabilidad y control desde el primer partido');
                } else {
                    score += 6;
                }

                // Match estilo
                if (currentStyle === 'potencia' && (forma.includes('diamante') || desc.includes('potencia') || desc.includes('pegada'))) {
                    score += 12;
                    reasons.push('Balance alto ideal para remate y volea agresiva');
                } else if (currentStyle === 'control' && (forma.includes('redond') || desc.includes('control') || desc.includes('manejabilidad'))) {
                    score += 12;
                    reasons.push('Precisión milimétrica en defensa y globos');
                } else if (currentStyle === 'polivalente' && (forma.includes('lágrima') || forma.includes('gota') || desc.includes('polivalent') || desc.includes('equilibr'))) {
                    score += 12;
                    reasons.push('Polivalente: responde igual de bien en ataque y defensa');
                } else {
                    score += 5;
                }

                // Match presupuesto
                if (currentBudget === 'low' && price <= 150) {
                    score += 4;
                } else if (currentBudget === 'mid' && price > 150 && price <= 240) {
                    score += 4;
                } else if (currentBudget === 'all') {
                    score += 3;
                } else {
                    score -= 10;
                }

                return {
                    product: p,
                    matchPct: Math.min(99, Math.max(72, score)),
                    reason: reasons[0] || 'Seleccionada por los monitores de SomosPadel BCN'
                };
            }).sort((a, b) => b.matchPct - a.matchPct).slice(0, 3);

            return `
                <section class="sp-v2-advisor" aria-label="Asesor de pala ideal">
                    <div class="sp-v2-advisor-head">
                        <span class="sp-v2-advisor-tag"><i class="fas fa-wand-magic-sparkles"></i> CONFIGURADOR PRO SOMOSPADEL</span>
                        <h2>Configura tu pala ideal en tiempo real</h2>
                        <p>Ajusta tu nivel, estilo y presupuesto. Visualiza al instante la forma, el punto dulce y las especificaciones exactas que mejor encajan contigo.</p>
                    </div>

                    <div class="sp-v2-advisor-layout">
                        <!-- Columna izquierda: 3 selectores -->
                        <div class="sp-v2-advisor-grid">
                            <div class="sp-v2-advisor-step">
                                <label>1. Tu nivel de juego ${userLevel !== null ? `<span class="sp-v2-level-chip">Detectado: ${userLevel.toFixed(2)}</span>` : ''}</label>
                                <div class="sp-v2-option-row">
                                    <button type="button" class="sp-v2-opt-btn ${currentLevel === 'iniciacion' ? 'active' : ''}"
                                        onclick="window.TiendaController && window.TiendaController.setAdvisorOption('level', 'iniciacion')">
                                        <strong>Iniciación</strong><span>1.0 – 2.5</span>
                                    </button>
                                    <button type="button" class="sp-v2-opt-btn ${currentLevel === 'intermedio' ? 'active' : ''}"
                                        onclick="window.TiendaController && window.TiendaController.setAdvisorOption('level', 'intermedio')">
                                        <strong>Intermedio</strong><span>2.6 – 3.7</span>
                                    </button>
                                    <button type="button" class="sp-v2-opt-btn ${currentLevel === 'avanzado' ? 'active' : ''}"
                                        onclick="window.TiendaController && window.TiendaController.setAdvisorOption('level', 'avanzado')">
                                        <strong>Avanzado</strong><span>3.8+ Pro</span>
                                    </button>
                                </div>
                            </div>

                            <div class="sp-v2-advisor-step">
                                <label>2. ¿Cómo juegas en pista?</label>
                                <div class="sp-v2-option-row">
                                    <button type="button" class="sp-v2-opt-btn ${currentStyle === 'potencia' ? 'active' : ''}"
                                        onclick="window.TiendaController && window.TiendaController.setAdvisorOption('style', 'potencia')">
                                        <strong>💥 Potencia</strong><span>Remate y ataque</span>
                                    </button>
                                    <button type="button" class="sp-v2-opt-btn ${currentStyle === 'polivalente' ? 'active' : ''}"
                                        onclick="window.TiendaController && window.TiendaController.setAdvisorOption('style', 'polivalente')">
                                        <strong>⚖️ Polivalente</strong><span>Equilibrio total</span>
                                    </button>
                                    <button type="button" class="sp-v2-opt-btn ${currentStyle === 'control' ? 'active' : ''}"
                                        onclick="window.TiendaController && window.TiendaController.setAdvisorOption('style', 'control')">
                                        <strong>🎯 Control</strong><span>Precisión y defensa</span>
                                    </button>
                                </div>
                            </div>

                            <div class="sp-v2-advisor-step">
                                <label>3. Presupuesto orientativo</label>
                                <div class="sp-v2-option-row">
                                    <button type="button" class="sp-v2-opt-btn ${currentBudget === 'low' ? 'active' : ''}"
                                        onclick="window.TiendaController && window.TiendaController.setAdvisorOption('budget', 'low')">
                                        <strong>Hasta 150€</strong><span>Calidad/precio</span>
                                    </button>
                                    <button type="button" class="sp-v2-opt-btn ${currentBudget === 'mid' ? 'active' : ''}"
                                        onclick="window.TiendaController && window.TiendaController.setAdvisorOption('budget', 'mid')">
                                        <strong>150€ – 240€</strong><span>Gama media-alta</span>
                                    </button>
                                    <button type="button" class="sp-v2-opt-btn ${currentBudget === 'all' ? 'active' : ''}"
                                        onclick="window.TiendaController && window.TiendaController.setAdvisorOption('budget', 'all')">
                                        <strong>Gama Pro</strong><span>Sin límite</span>
                                    </button>
                                </div>
                            </div>
                        </div>

                        <!-- Columna derecha: Pala Virtual Interactiva + Veredicto del Monitor -->
                        <div class="sp-v2-virtual-panel" aria-live="polite">
                            <div class="sp-v2-virtual-top">
                                <span class="sp-v2-virtual-eyebrow">TU CONFIGURACIÓN VIRTUAL</span>
                                <span class="sp-v2-virtual-finish">${this.escapeHtml(virtualProfile.finishTag)}</span>
                            </div>

                            <div class="sp-v2-virtual-stage">
                                <div class="sp-v2-racket-wrap">
                                    ${this.renderVirtualRacketSvg(virtualProfile)}
                                    <div class="sp-v2-racket-caption">
                                        <strong>${this.escapeHtml(virtualProfile.shapeName)}</strong>
                                        <span>${this.escapeHtml(virtualProfile.balanceLabel)}</span>
                                    </div>
                                </div>

                                <div class="sp-v2-virtual-stats">
                                    <div class="sp-v2-stat-bar-item">
                                        <div class="sp-v2-stat-bar-head"><span>💥 Potencia</span><strong>${virtualProfile.power}%</strong></div>
                                        <div class="sp-v2-stat-track"><div class="sp-v2-stat-fill" style="width: ${virtualProfile.power}%;"></div></div>
                                    </div>
                                    <div class="sp-v2-stat-bar-item">
                                        <div class="sp-v2-stat-bar-head"><span>🎯 Control</span><strong>${virtualProfile.control}%</strong></div>
                                        <div class="sp-v2-stat-track"><div class="sp-v2-stat-fill is-emerald" style="width: ${virtualProfile.control}%;"></div></div>
                                    </div>
                                    <div class="sp-v2-stat-bar-item">
                                        <div class="sp-v2-stat-bar-head"><span>🪶 Manejabilidad</span><strong>${virtualProfile.maneuver}%</strong></div>
                                        <div class="sp-v2-stat-track"><div class="sp-v2-stat-fill is-sky" style="width: ${virtualProfile.maneuver}%;"></div></div>
                                    </div>
                                    <div class="sp-v2-stat-bar-item">
                                        <div class="sp-v2-stat-bar-head"><span>✨ Punto Dulce</span><strong>${virtualProfile.sweetSpot}%</strong></div>
                                        <div class="sp-v2-stat-track"><div class="sp-v2-stat-fill is-lime" style="width: ${virtualProfile.sweetSpot}%;"></div></div>
                                    </div>

                                    <div class="sp-v2-virtual-specs-grid">
                                        <div><span>Peso ideal</span><strong>${this.escapeHtml(virtualProfile.weight)}</strong></div>
                                        <div><span>Núcleo</span><strong>${this.escapeHtml(virtualProfile.core)}</strong></div>
                                        <div style="grid-column: 1 / -1;"><span>Material caras</span><strong>${this.escapeHtml(virtualProfile.material)}</strong></div>
                                    </div>
                                </div>
                            </div>

                            <div class="sp-v2-coach-verdict">
                                <div class="sp-v2-coach-verdict-title">
                                    <i class="fas fa-user-check"></i> Veredicto del Monitor
                                </div>
                                <p>${this.escapeHtml(virtualProfile.coachAdvice)}</p>
                                <button type="button" class="sp-v2-verdict-wa-btn"
                                    onclick="window.TiendaController && window.TiendaController.consultWhatsApp('${this.escapeHtml(virtualProfile.waSummary)}')">
                                    <i class="fab fa-whatsapp"></i> Enviar esta configuración al monitor
                                </button>
                            </div>
                        </div>
                    </div>

                    <div class="sp-v2-advisor-results">
                        <div class="sp-v2-advisor-results-title">
                            <h3><i class="fas fa-globe" style="color:#059669; margin-right:6px;"></i>Palas reales del mercado para tu configuración</h3>
                            <span class="sp-v2-market-sub">Te la conseguimos a precio club</span>
                        </div>

                        <div class="sp-v2-market-grid">
                            ${marketMatches.map((m, idx) => `
                                <article class="sp-v2-market-card ${idx === 0 ? 'is-top' : ''}">
                                    <div class="sp-v2-market-top">
                                        <span class="sp-v2-market-brand">${this.escapeHtml(m.brand)}</span>
                                        <span class="sp-v2-market-match">${m.matchPct}% MATCH</span>
                                    </div>
                                    <div class="sp-v2-market-body">
                                        <div class="sp-v2-market-photo">
                                            <img src="${this.escapeHtml(m.image)}" alt="${this.escapeHtml(m.brand + ' ' + m.model)}" loading="lazy"
                                                onerror="window.TiendaView && window.TiendaView.handleImgError(this, '${this.escapeHtml(m.brand + ' ' + m.model)}')">
                                        </div>
                                        <div class="sp-v2-market-info">
                                            <h4 class="sp-v2-market-model">${this.escapeHtml(m.model)}</h4>
                                            <div class="sp-v2-market-tags">
                                                <span>${this.escapeHtml(m.shape)}</span>
                                                <span>${this.escapeHtml(m.faces)}</span>
                                                <span>${this.escapeHtml(m.weight)}</span>
                                            </div>
                                            <p class="sp-v2-market-desc">${this.escapeHtml(m.highlight)}</p>
                                        </div>
                                    </div>
                                    <div class="sp-v2-market-foot">
                                        <div class="sp-v2-market-price">
                                            <small>Precio mercado</small>
                                            <strong>${this.escapeHtml(m.priceRange)}</strong>
                                        </div>
                                        ${m.inStoreProduct ? `
                                            <button type="button" class="sp-v2-market-btn is-stock"
                                                onclick="window.TiendaController && window.TiendaController.openProductModal('${this.escapeHtml(m.inStoreProduct.id)}')">
                                                <i class="fas fa-check-circle"></i> En Store
                                            </button>
                                        ` : `
                                            <button type="button" class="sp-v2-market-btn"
                                                onclick="window.TiendaController && window.TiendaController.consultWhatsApp('${this.escapeHtml(m.brand + ' ' + m.model + ' (Precio Club)')}')">
                                                <i class="fab fa-whatsapp"></i> Pedir precio club
                                            </button>
                                        `}
                                    </div>
                                </article>
                            `).join('')}
                        </div>
                    </div>

                    <div class="sp-v2-advisor-results">
                        <div class="sp-v2-advisor-results-title">
                            <h3>Disponibles ahora en SomosPadel Store</h3>
                            <button type="button" class="sp-v2-clear-all" onclick="window.TiendaController && window.TiendaController.consultWhatsApp('${this.escapeHtml(virtualProfile.waSummary)}')">
                                <i class="fab fa-whatsapp"></i> Confirmar con monitor
                            </button>
                        </div>

                        <div class="sp-v2-advisor-cards">
                            ${scored.map((item, idx) => {
                                const p = item.product;
                                return `
                                    <article class="sp-v2-match-card ${idx === 0 ? 'is-best' : ''}">
                                        <div class="sp-v2-match-badge">${idx === 0 ? '🏆 MEJOR MATCH · ' : ''}${item.matchPct}% AFINIDAD</div>
                                        <div class="sp-v2-match-main" onclick="window.TiendaController && window.TiendaController.openProductModal('${p.id}')">
                                            <img src="${p.image}" alt="${this.escapeHtml(p.name)}" loading="lazy" onerror="window.TiendaView && window.TiendaView.handleImgError(this, '${this.escapeHtml(p.name)}')">
                                            <div class="sp-v2-match-info">
                                                <span class="sp-v2-card-brand">${this.escapeHtml(p.brand)}</span>
                                                <h4>${this.escapeHtml(p.name)}</h4>
                                                <p>${this.escapeHtml(item.reason)}</p>
                                                <div class="sp-v2-match-price-row">
                                                    <strong>${Number(p.promoPrice || p.originalPrice || 0).toFixed(2)}€</strong>
                                                    ${p.originalPrice > p.promoPrice ? `<span>${Number(p.originalPrice).toFixed(2)}€</span>` : ''}
                                                </div>
                                            </div>
                                        </div>
                                        <div class="sp-v2-match-actions">
                                            <button type="button" class="sp-v2-btn-primary" onclick="window.TiendaController && window.TiendaController.openProductModal('${p.id}')">
                                                Ver ficha técnica
                                            </button>
                                            <button type="button" class="sp-v2-btn-wa" onclick="window.TiendaController && window.TiendaController.orderProductWhatsApp('${p.id}')" aria-label="Consultar por WhatsApp">
                                                <i class="fab fa-whatsapp"></i>
                                            </button>
                                        </div>
                                    </article>
                                `;
                            }).join('')}
                        </div>
                    </div>
                </section>
            `;
        }

        renderHeroBanner() {
            const settings = TiendaService.getSettings ? TiendaService.getSettings() : {};
            const freeThreshold = settings.freeShippingThreshold || 50;
            return `
                <section class="sp-hero-flagship" id="sp-store-hero-banner" aria-label="Escaparate Oficial SomosPadel BCN">
                    <div class="sp-hero-flagship-glow-1"></div>
                    <div class="sp-hero-flagship-glow-2"></div>
                    <div class="sp-hero-flagship-inner">
                        <div class="sp-hero-flagship-copy">
                            <span class="sp-hero-eyebrow">
                                <i class="fas fa-bolt"></i> COLECCIÓN OFICIAL 2026 · SOMOSPADEL BCN
                            </span>
                            <h2 class="sp-hero-headline">
                                Equipación <span>Pro</span> para dominar cada pista
                            </h2>
                            <p class="sp-hero-subcopy">
                                Palas de competición, pelotas oficiales de nuestras Americanas, zapatillas clay y packs ahorro seleccionados por nuestros monitores.
                            </p>
                            <div class="sp-hero-perks">
                                <span class="sp-hero-perk"><i class="fas fa-location-dot"></i> Recogida gratis en Club</span>
                                <span class="sp-hero-perk"><i class="fas fa-truck-fast"></i> Envío gratis +${freeThreshold}€</span>
                                <span class="sp-hero-perk"><i class="fas fa-shield-halved"></i> Garantía 3 años</span>
                            </div>
                        </div>
                        <div class="sp-hero-flagship-actions">
                            <button type="button" class="sp-hero-cta-primary" onclick="window.TiendaController && window.TiendaController.handleTag('Top ventas')">
                                <i class="fas fa-fire"></i> Ver Top Ventas
                            </button>
                            <button type="button" class="sp-hero-cta-secondary" onclick="window.TiendaController && window.TiendaController.consultWhatsApp()">
                                <i class="fab fa-whatsapp"></i> Asesoramiento Monitor
                            </button>
                        </div>
                    </div>
                </section>
            `;
        }

        renderSponsorsStrip() {
            const partners = TiendaService.getPartners();
            return `
                <div class="sp-sponsors-strip">
                    <div class="sp-sponsors-header">
                        <span class="sp-sponsors-title">
                            <i class="fas fa-handshake-simple"></i> Colaboradores y Patrocinadores Oficiales
                        </span>
                        <span style="font-size: 0.72rem; color: #10B981; font-weight: 700;">Acuerdos 2026/2027</span>
                    </div>
                    <div class="sp-sponsors-logos">
                        ${partners.map(p => `
                            <div class="sp-sponsor-chip" onclick="window.TiendaController && window.TiendaController.filterByPartner('${p.id}')">
                                <div class="sp-sponsor-logo-circle">${p.logoText || 'SP'}</div>
                                <span class="sp-sponsor-name">${p.name}</span>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        }

        getFilteredProducts() {
            let products = TiendaService.getProducts().filter(p => p.active !== false);

            // Filtrar solo favoritos
            if (this.onlyFavorites) {
                const favs = TiendaService.getFavorites ? TiendaService.getFavorites() : [];
                products = products.filter(p => favs.includes(p.id));
            }

            // Filtrar por nivel del usuario
            if (this.onlyMyLevel) {
                const tier = this.getUserLevelTier(this.getCurrentUserLevel());
                products = products.filter(p => {
                    if (p.category !== 'palas') return true;
                    const niv = String((p.specs && p.specs.nivel) || '').toLowerCase();
                    if (!niv) return true;
                    if (tier === 'avanzado') return niv.includes('avanz') || niv.includes('pro') || niv.includes('competi') || niv.includes('intermed');
                    if (tier === 'intermedio') return niv.includes('intermed') || niv.includes('medio') || niv.includes('todos') || niv.includes('avanz');
                    return niv.includes('inic') || niv.includes('medio') || niv.includes('intermed') || niv.includes('todos');
                });
            }

            // Filtrar marca
            if (this.selectedBrand && this.selectedBrand !== 'Todas') {
                const b = this.selectedBrand.toLowerCase();
                products = products.filter(p => p.brand.toLowerCase() === b || (b === 'head' && p.brand.toLowerCase().includes('head')));
            }

            // Filtrar categoría
            if (this.selectedCategory !== 'todos') {
                products = products.filter(p => p.category === this.selectedCategory);
            }

            // Filtrar etiqueta
            if (this.selectedTag !== 'todos') {
                products = products.filter(p => p.badges && p.badges.includes(this.selectedTag));
            }

            // Filtrar búsqueda
            if (this.searchQuery && this.searchQuery.trim()) {
                const q = this.searchQuery.toLowerCase();
                products = products.filter(p => 
                    p.name.toLowerCase().includes(q) || 
                    p.brand.toLowerCase().includes(q) || 
                    p.description.toLowerCase().includes(q)
                );
            }

            // Ordenación
            if (this.sortBy === 'price-asc') {
                products.sort((a, b) => (a.promoPrice || a.originalPrice) - (b.promoPrice || b.originalPrice));
            } else if (this.sortBy === 'price-desc') {
                products.sort((a, b) => (b.promoPrice || b.originalPrice) - (a.promoPrice || a.originalPrice));
            } else if (this.sortBy === 'discount') {
                products.sort((a, b) => {
                    const descA = a.originalPrice - a.promoPrice;
                    const descB = b.originalPrice - b.promoPrice;
                    return descB - descA;
                });
            } else {
                // popular por clics/visitas
                products.sort((a, b) => ((b.views || 0) + (b.clicks || 0) * 2) - ((a.views || 0) + (a.clicks || 0) * 2));
            }

            return products;
        }

        renderProductCards() {
            const products = this.getFilteredProducts();

            if (products.length === 0) {
                return `
                    <div style="grid-column: 1 / -1; padding: 60px 20px; text-align: center; background: #ffffff; border-radius: 18px; border: 1.5px dashed #cbd5e1; box-shadow: 0 2px 10px rgba(0,0,0,0.03);">
                        <i class="fas fa-box-open" style="font-size: 2.8rem; color: #94a3b8; margin-bottom: 12px;"></i>
                        <h3 style="font-size: 1.15rem; color: #0f172a; margin: 0 0 6px 0; font-weight: 900;">No se encontraron productos</h3>
                        <p style="font-size: 0.85rem; color: #475569; margin: 0 0 16px 0;">Prueba a cambiar los filtros de marca o el texto de búsqueda.</p>
                        <button type="button" class="sp-btn-view-quick" onclick="window.TiendaController && window.TiendaController.resetFilters()">
                            Mostrar todos los productos
                        </button>
                    </div>
                `;
            }

            return products.map(p => {
                const discount = p.originalPrice > p.promoPrice ? Math.round(((p.originalPrice - p.promoPrice) / p.originalPrice) * 100) : 0;
                const isFav = TiendaService.isFavorite ? TiendaService.isFavorite(p.id) : false;
                const stock = typeof p.stock === 'number' ? p.stock : 12;
                const isOutOfStock = stock <= 0;
                const isLowStock = stock > 0 && stock <= 3;
                const hasVariants = Array.isArray(p.variants) && p.variants.length > 0;

                // Micro-spec útil (ej: "Diamante · Avanzado" o "Recogida en club")
                let quickSpec = '';
                if (p.specs && p.specs.forma) {
                    const formaShort = String(p.specs.forma).split('(')[0].trim();
                    const nivelShort = p.specs.nivel ? String(p.specs.nivel).split('/')[0].trim() : '';
                    quickSpec = nivelShort ? `${formaShort} · ${nivelShort}` : formaShort;
                } else if (isLowStock) {
                    quickSpec = `Últimas ${stock} ud${stock > 1 ? 's' : ''}`;
                } else {
                    quickSpec = 'En stock · 24/48h';
                }

                const topBadge = discount >= 5
                    ? `<span class="sp-v2-badge sp-v2-badge-sale">-${discount}%</span>`
                    : (p.featured ? `<span class="sp-v2-badge sp-v2-badge-top">TOP</span>` : '');

                return `
                    <article class="sp-v2-card ${isOutOfStock ? 'is-out' : ''}" id="card-${p.id}">
                        <div class="sp-v2-card-media" onclick="window.TiendaController && window.TiendaController.openProductModal('${p.id}')">
                            ${topBadge}
                            <button type="button" id="sp-card-fav-${p.id}" class="sp-v2-card-fav ${isFav ? 'is-fav' : ''}"
                                onclick="event.stopPropagation(); window.TiendaController && window.TiendaController.toggleFavorite('${p.id}')"
                                title="${isFav ? 'Quitar de favoritos' : 'Guardar en favoritos'}" aria-label="Guardar en favoritos">
                                <i class="${isFav ? 'fas fa-heart' : 'far fa-heart'}"></i>
                            </button>
                            <img src="${p.image}" alt="${this.escapeHtml(p.name)}" class="sp-v2-card-img" loading="lazy"
                                onerror="window.TiendaView && window.TiendaView.handleImgError(this, '${this.escapeHtml(p.name)}')">
                        </div>

                        <div class="sp-v2-card-body">
                            <span class="sp-v2-card-brand">${this.escapeHtml(p.brand)}</span>
                            <h3 class="sp-v2-card-title" onclick="window.TiendaController && window.TiendaController.openProductModal('${p.id}')" title="${this.escapeHtml(p.name)}">
                                ${this.escapeHtml(p.name)}
                            </h3>
                            <span class="sp-v2-card-spec ${isLowStock ? 'is-low' : ''}">${this.escapeHtml(quickSpec)}</span>

                            <div class="sp-v2-card-price-row">
                                <span class="sp-v2-price-now">${p.promoPrice.toFixed(2)}€</span>
                                ${p.originalPrice > p.promoPrice ? `<span class="sp-v2-price-old">${p.originalPrice.toFixed(2)}€</span>` : ''}
                            </div>

                            <div class="sp-v2-card-actions">
                                ${isOutOfStock ? `
                                    <button type="button" class="sp-v2-btn-primary is-disabled" disabled>Agotado</button>
                                ` : (hasVariants ? `
                                    <button type="button" class="sp-v2-btn-primary" onclick="window.TiendaController && window.TiendaController.openProductModal('${p.id}')">
                                        Elegir opción
                                    </button>
                                ` : `
                                    <button type="button" class="sp-v2-btn-primary" onclick="window.TiendaController && window.TiendaController.addToCart('${p.id}', 1)">
                                        <i class="fas fa-plus"></i> Añadir
                                    </button>
                                `)}
                                <button type="button" class="sp-v2-btn-wa"
                                    onclick="window.TiendaController && window.TiendaController.orderProductWhatsApp('${p.id}')"
                                    title="Consultar por WhatsApp" aria-label="Consultar por WhatsApp">
                                    <i class="fab fa-whatsapp"></i>
                                </button>
                            </div>
                        </div>
                    </article>
                `;
            }).join('');
        }

        // ==========================================
        // GESTOR DE ERRORES DE IMÁGENES (FALLBACK SVG PROFESIONAL)
        // ==========================================
        handleImgError(imgEl, title = 'SomosPadel BCN') {
            if (!imgEl || imgEl._hasErrored) return;
            imgEl._hasErrored = true;
            const safeTitle = (title || 'SomosPadel BCN').substring(0, 26);
            const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">
                <defs>
                    <linearGradient id="spGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stop-color="#0f172a"/>
                        <stop offset="50%" stop-color="#1e293b"/>
                        <stop offset="100%" stop-color="#090d16"/>
                    </linearGradient>
                    <linearGradient id="neonGlow" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stop-color="#CCFF00"/>
                        <stop offset="100%" stop-color="#10B981"/>
                    </linearGradient>
                </defs>
                <rect width="600" height="600" fill="url(#spGrad)"/>
                <circle cx="300" cy="230" r="130" fill="none" stroke="rgba(204,255,0,0.18)" stroke-width="2"/>
                <circle cx="300" cy="230" r="95" fill="rgba(204,255,0,0.06)"/>
                <circle cx="270" cy="210" r="50" fill="none" stroke="url(#neonGlow)" stroke-width="8"/>
                <path d="M 305 245 L 360 300" stroke="url(#neonGlow)" stroke-width="12" stroke-linecap="round"/>
                <circle cx="350" cy="170" r="22" fill="#CCFF00"/>
                <text x="300" y="380" font-family="system-ui, -apple-system, sans-serif" font-size="24" font-weight="900" fill="#ffffff" text-anchor="middle" letter-spacing="1.5">SOMOSPADEL BCN</text>
                <text x="300" y="420" font-family="system-ui, -apple-system, sans-serif" font-size="16" font-weight="700" fill="#94a3b8" text-anchor="middle">${safeTitle}</text>
                <rect x="200" y="450" width="200" height="34" rx="17" fill="rgba(204,255,0,0.12)" stroke="#CCFF00" stroke-width="1.5"/>
                <text x="300" y="472" font-family="system-ui, -apple-system, sans-serif" font-size="12" font-weight="900" fill="#CCFF00" text-anchor="middle" letter-spacing="1">PRODUCTO OFICIAL</text>
            </svg>`.trim().replace(/\n/g, '').replace(/\s+/g, ' ');
            imgEl.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
        }

        // ==========================================
        // MODAL DE FICHA DETALLADA DE PRODUCTO (TOP E-COMMERCE LUXURY APP)
        // ==========================================
        renderProductModal(productId, options = {}) {
            const product = TiendaService.getProductById(productId);
            if (!product) return '';

            // Registrar vista automáticamente
            TiendaService.recordView(productId);

            const partner = TiendaService.getPartnerById(product.partnerId);
            const gallery = product.gallery && product.gallery.length ? product.gallery : [product.image];
            const isFav = TiendaService.isFavorite ? TiendaService.isFavorite(product.id) : false;
            const cartSummary = TiendaService.getCartSummary ? TiendaService.getCartSummary() : { count: 0, total: 0 };
            
            // Variantes y precios activos
            const variants = product.variants && product.variants.length ? product.variants : [];
            const activeVariant = options.currentVariant || (variants.length ? variants[0] : null);
            const activePrice = activeVariant ? activeVariant.price : product.promoPrice;
            const activeOriginalPrice = activeVariant && activeVariant.originalPrice ? activeVariant.originalPrice : product.originalPrice;
            const discount = activeOriginalPrice > activePrice ? Math.round(((activeOriginalPrice - activePrice) / activeOriginalPrice) * 100) : 0;
            const savings = (activeOriginalPrice - activePrice).toFixed(2);
            
            const currentQty = options.currentQty || 1;
            const activeTab = options.activeTab || 'rendimiento';
            const galleryIndex = options.galleryIndex || 0;
            const currentMainImg = gallery[galleryIndex] || gallery[0];

            const categories = TiendaService.getCategories ? TiendaService.getCategories() : [];
            const catObj = categories.find(c => c.id === product.category);
            const categoryName = catObj ? catObj.name : (product.category ? product.category.toUpperCase() : 'MATERIAL');

            // Productos relacionados (Cross-sell para completar equipación)
            const allProducts = TiendaService.getProducts ? TiendaService.getProducts() : [];
            const relatedProducts = allProducts.filter(p => p.id !== product.id).slice(0, 3);

            return `
                <div class="sp-modal-backdrop" id="sp-detail-backdrop" onclick="if(event.target === this) window.TiendaController && window.TiendaController.closeModal()">
                    <div class="sp-product-detail-modal" id="sp-product-detail-sheet" role="dialog" aria-modal="true" aria-label="${this.escapeHtml(product.name)}">
                        
                        <!-- 1. BARRA SUPERIOR FIJA (STICKY TOP APP BAR) -->
                        <div class="sp-detail-top-bar">
                            <button type="button" class="sp-detail-top-back-btn" onclick="window.TiendaController && window.TiendaController.closeModal()" title="Volver al catálogo de la tienda">
                                <i class="fas fa-arrow-left"></i>
                                <span>Volver a la Tienda</span>
                            </button>

                            <div class="sp-detail-top-crumb">
                                <span class="sp-top-crumb-brand">${this.escapeHtml(product.brand)}</span>
                                <i class="fas fa-chevron-right sp-top-crumb-sep"></i>
                                <span class="sp-top-crumb-cat">${this.escapeHtml(categoryName)}</span>
                            </div>

                            <div class="sp-detail-top-actions">
                                <button type="button" class="sp-detail-head-btn sp-btn-fav ${isFav ? 'is-fav' : ''}" 
                                    onclick="window.TiendaController && window.TiendaController.toggleFavorite('${product.id}')" 
                                    title="${isFav ? 'Eliminar de favoritos' : 'Guardar en deseados'}" 
                                    id="sp-fav-btn-${product.id}">
                                    <i class="${isFav ? 'fas fa-heart' : 'far fa-heart'}"></i>
                                </button>
                                <button type="button" class="sp-detail-head-btn" 
                                    onclick="window.TiendaController && window.TiendaController.shareWhatsApp('${product.id}')" 
                                    title="Compartir por WhatsApp">
                                    <i class="fas fa-share-nodes"></i>
                                </button>
                                <button type="button" class="sp-detail-head-btn sp-detail-cart-btn" 
                                    onclick="window.TiendaController && window.TiendaController.openCart()" 
                                    title="Ver mi cesta de compra">
                                    <i class="fas fa-cart-shopping"></i>
                                    <span class="sp-detail-cart-badge" id="sp-detail-cart-badge">${cartSummary.count || 0}</span>
                                </button>
                                <button type="button" class="sp-detail-head-btn sp-detail-close-btn" 
                                    onclick="window.TiendaController && window.TiendaController.closeModal()" 
                                    title="Cerrar ficha">
                                    <i class="fas fa-xmark"></i>
                                </button>
                            </div>
                        </div>

                        <!-- 2. CONTENIDO PRINCIPAL CON SCROLL FLUIDO -->
                        <div class="sp-detail-content-scroll" id="sp-detail-content-scroll">
                            <div class="sp-detail-main-layout">
                                
                                <!-- =================================================== -->
                                <!-- 1. FOTO DEL PRODUCTO CENTRADA (HERO GALLERY) -->
                                <!-- =================================================== -->
                                <div class="sp-detail-gallery-col sp-gallery-centered">
                                    <div class="sp-gallery-stage">
                                        <!-- Badges flotantes en fila horizontal (Glassmorphism) -->
                                        <div class="sp-gallery-badges">
                                            ${discount > 0 ? `<span class="sp-gal-badge sp-gal-badge-discount"><i class="fas fa-tag"></i> -${discount}% DTO</span>` : ''}
                                            <span class="sp-gal-badge sp-gal-badge-official"><i class="fas fa-shield-check"></i> OFICIAL BCN</span>
                                            <span class="sp-gal-badge sp-gal-badge-bestseller"><i class="fas fa-fire"></i> TOP VENTAS</span>
                                        </div>

                                        <!-- Indicador numérico de imagen -->
                                        <div class="sp-gallery-counter" id="sp-gal-counter">
                                            <span id="sp-gal-curr-idx">${galleryIndex + 1}</span> / ${gallery.length}
                                        </div>

                                        <!-- Flechas de navegación en el Hero -->
                                        ${gallery.length > 1 ? `
                                            <button type="button" class="sp-gal-nav-arrow sp-gal-prev" onclick="window.TiendaController && window.TiendaController.prevGalleryImage()" title="Foto anterior">
                                                <i class="fas fa-chevron-left"></i>
                                            </button>
                                            <button type="button" class="sp-gal-nav-arrow sp-gal-next" onclick="window.TiendaController && window.TiendaController.nextGalleryImage()" title="Foto siguiente">
                                                <i class="fas fa-chevron-right"></i>
                                            </button>
                                        ` : ''}

                                        <!-- Contenedor de la Imagen Principal con Zoom -->
                                        <div class="sp-gal-main-wrap" onclick="window.TiendaController && window.TiendaController.openLightbox()" title="Pulsa para ver en pantalla completa">
                                            <img src="${currentMainImg}" id="sp-detail-main-img" class="sp-gal-main-img" alt="${this.escapeHtml(product.name)}"
                                                onerror="window.TiendaView && window.TiendaView.handleImgError(this, '${this.escapeHtml(product.name)}')">
                                            <div class="sp-gal-zoom-hint">
                                                <i class="fas fa-magnifying-glass-plus"></i>
                                                <span>Ver en alta resolución</span>
                                            </div>
                                        </div>
                                    </div>

                                    <!-- Puntos indicadores táctiles de galería (Mobile Dots) -->
                                    ${gallery.length > 1 ? `
                                        <div class="sp-gallery-dots">
                                            ${gallery.map((_, idx) => `
                                                <button type="button" class="sp-gallery-dot ${idx === galleryIndex ? 'active' : ''}" 
                                                    onclick="window.TiendaController && window.TiendaController.setGalleryImage(${idx})"
                                                    aria-label="Ver imagen ${idx + 1}"></button>
                                            `).join('')}
                                        </div>
                                    ` : ''}

                                    <!-- Carrusel de Miniaturas Interactivo -->
                                    ${gallery.length > 1 ? `
                                        <div class="sp-gallery-thumbnails sp-thumbs-centered" id="sp-gal-thumbs">
                                            ${gallery.map((img, idx) => `
                                                <button type="button" class="sp-gal-thumb-btn ${idx === galleryIndex ? 'active' : ''}" 
                                                    onclick="window.TiendaController && window.TiendaController.setGalleryImage(${idx})"
                                                    data-idx="${idx}"
                                                    title="Ver ángulo ${idx + 1}">
                                                    <img src="${img}" alt="Miniatura ${idx + 1}"
                                                        onerror="window.TiendaView && window.TiendaView.handleImgError(this, '${this.escapeHtml(product.name)}')">
                                                </button>
                                            `).join('')}
                                        </div>
                                    ` : ''}
                                </div>

                                <!-- =================================================== -->
                                <!-- 2. CABECERA DE PRODUCTO: MARCA, TÍTULO, RATING, PRECIO Y FORMATO -->
                                <!-- (DEBAJO DE LA FOTO DEL PRODUCTO) -->
                                <!-- =================================================== -->
                                <div class="sp-detail-header-block">
                                    <!-- Identificador de Marca & Sello Oficial -->
                                    <div class="sp-detail-brand-strip">
                                        <span class="sp-brand-capsule">
                                            <i class="fas fa-certificate"></i> ${this.escapeHtml(product.brand)}
                                        </span>
                                        <span class="sp-club-verified">
                                            <i class="fas fa-circle-check"></i> Producto Oficial SomosPadel BCN
                                        </span>
                                    </div>

                                    <h1 class="sp-detail-title">${this.escapeHtml(product.name)}</h1>

                                    <!-- Valoraciones y Prueba Social -->
                                    <div class="sp-detail-rating-strip">
                                        <div class="sp-stars-box">
                                            <span class="sp-stars-filled">★★★★★</span>
                                            <span class="sp-rating-score-num">4.9</span>
                                        </div>
                                        <span class="sp-rating-divider">·</span>
                                        <span class="sp-rating-reviews-txt">128 opiniones de jugadores</span>
                                        <span class="sp-rating-divider">·</span>
                                        <span class="sp-recommended-tag"><i class="fas fa-thumbs-up"></i> 98% lo recomiendan</span>
                                    </div>

                                    <!-- Bloque de Precio y Ahorro -->
                                    <div class="sp-detail-price-box">
                                        <div class="sp-price-primary-row">
                                            <span class="sp-price-current" id="sp-modal-price-display">${activePrice.toFixed(2)}€</span>
                                            ${activeOriginalPrice > activePrice ? `
                                                <span class="sp-price-strikethrough" id="sp-modal-original-price">${activeOriginalPrice.toFixed(2)}€</span>
                                                <span class="sp-discount-pill" id="sp-modal-savings-pill">Ahorras ${savings}€ (-${discount}%)</span>
                                            ` : ''}
                                        </div>
                                        <div class="sp-price-sub-info">
                                            <span><i class="fas fa-receipt"></i> IVA incluido</span>
                                            <span>•</span>
                                            <span style="color: #16a34a; font-weight: 700;"><i class="fas fa-box-open"></i> Envío gratis a partir de 50€</span>
                                            <span>•</span>
                                            <span style="color: #0284c7; font-weight: 700;">Cupón -15%: SOMOSPADEL15</span>
                                        </div>
                                    </div>

                                    <!-- Ticker de Disponibilidad Inmediata -->
                                    <div class="sp-stock-ticker-box">
                                        <div class="sp-stock-live-indicator">
                                            <span class="sp-stock-pulse-dot"></span>
                                            <span class="sp-stock-live-txt"><strong>EN STOCK INMEDIATO</strong> · Almacén central de Barcelona</span>
                                        </div>
                                        <span class="sp-stock-countdown"><i class="fas fa-bolt"></i> Listo para entrega en tu próxima americana o envío 24h</span>
                                    </div>

                                    <!-- Selector de Opciones / Formato (si aplica) -->
                                    ${variants.length ? `
                                        <div class="sp-variants-section">
                                            <div class="sp-variant-label">
                                                <span>Selecciona opción / formato:</span>
                                                <span class="sp-variant-selected-txt" id="sp-modal-variant-name">${this.escapeHtml(activeVariant.name)}</span>
                                            </div>
                                            <div class="sp-variant-chips">
                                                ${variants.map(v => `
                                                    <button type="button" class="sp-variant-chip ${activeVariant && activeVariant.id === v.id ? 'active' : ''}"
                                                        onclick="window.TiendaController && window.TiendaController.selectModalVariant('${v.id}')"
                                                        data-vid="${v.id}">
                                                        <span class="sp-v-name">${this.escapeHtml(v.name)}</span>
                                                        <span class="sp-v-price">${v.price.toFixed(2)}€</span>
                                                        ${v.badge ? `<span class="sp-v-badge">${v.badge}</span>` : ''}
                                                    </button>
                                                `).join('')}
                                            </div>
                                        </div>
                                    ` : ''}
                                </div>

                                <!-- =================================================== -->
                                <!-- 3. BLOQUE DE CANTIDAD, BENEFICIOS, PESTAÑAS Y ACCIONES -->
                                <!-- =================================================== -->
                                <div class="sp-detail-info-col">
                                    <!-- Selector de Cantidad con Cálculo Dinámico -->
                                    <div class="sp-quantity-card">
                                        <div class="sp-qty-label-group">
                                            <span class="sp-qty-label">Cantidad a pedir:</span>
                                            <span class="sp-qty-stock-hint">Disponible para entrega inmediata</span>
                                        </div>
                                        <div class="sp-qty-stepper-wrap">
                                            <button type="button" class="sp-qty-btn" onclick="window.TiendaController && window.TiendaController.changeModalQty(-1)" aria-label="Reducir">
                                                <i class="fas fa-minus"></i>
                                            </button>
                                            <span class="sp-qty-number" id="sp-modal-qty-val">${currentQty}</span>
                                            <button type="button" class="sp-qty-btn" onclick="window.TiendaController && window.TiendaController.changeModalQty(1)" aria-label="Aumentar">
                                                <i class="fas fa-plus"></i>
                                            </button>
                                        </div>
                                    </div>

                                    <!-- Tarjetas de Garantía Oficial SomosPadel (Trust Strip) -->
                                    <div class="sp-detail-trust-pills">
                                        <div class="sp-trust-pill">
                                            <i class="fas fa-truck-fast"></i>
                                            <div>
                                                <strong>Entrega 24/48h</strong>
                                                <span>O recogida gratis en pista</span>
                                            </div>
                                        </div>
                                        <div class="sp-trust-pill">
                                            <i class="fas fa-shield-halved"></i>
                                            <div>
                                                <strong>Garantía 3 Años</strong>
                                                <span>Distribución oficial directa</span>
                                            </div>
                                        </div>
                                        <div class="sp-trust-pill">
                                            <i class="fas fa-rotate-left"></i>
                                            <div>
                                                <strong>14 Días Cambio</strong>
                                                <span>Directo con el club</span>
                                            </div>
                                        </div>
                                    </div>

                                    <!-- Pestañas Interactivas de Contenido Técnico -->
                                    <div class="sp-detail-tabs-bar" role="tablist">
                                        <button type="button" class="sp-tab-nav-btn ${activeTab === 'rendimiento' ? 'active' : ''}" 
                                            onclick="window.TiendaController && window.TiendaController.switchDetailTab('rendimiento')" 
                                            data-tab="rendimiento" role="tab">
                                            <i class="fas fa-bolt"></i> Rendimiento
                                        </button>
                                        <button type="button" class="sp-tab-nav-btn ${activeTab === 'specs' ? 'active' : ''}" 
                                            onclick="window.TiendaController && window.TiendaController.switchDetailTab('specs')" 
                                            data-tab="specs" role="tab">
                                            <i class="fas fa-sliders"></i> Ficha Técnica
                                        </button>
                                        <button type="button" class="sp-tab-nav-btn ${activeTab === 'club' ? 'active' : ''}" 
                                            onclick="window.TiendaController && window.TiendaController.switchDetailTab('club')" 
                                            data-tab="club" role="tab">
                                            <i class="fas fa-award"></i> Ventajas Club
                                        </button>
                                        <button type="button" class="sp-tab-nav-btn ${activeTab === 'reviews' ? 'active' : ''}" 
                                            onclick="window.TiendaController && window.TiendaController.switchDetailTab('reviews')" 
                                            data-tab="reviews" role="tab">
                                            <i class="fas fa-comments"></i> Opiniones (3)
                                        </button>
                                    </div>

                                    <!-- Paneles de las Pestañas -->
                                    <div class="sp-tab-panels-wrap">
                                        <!-- Pestaña 1: Rendimiento -->
                                        <div class="sp-tab-panel ${activeTab === 'rendimiento' ? 'active' : ''}" id="sp-panel-rendimiento">
                                            <p class="sp-panel-desc">${this.escapeHtml(product.description)}</p>
                                            
                                            <div class="sp-highlights-grid">
                                                ${(product.highlights || [
                                                    'Material de competición testado en pistas de Barcelona',
                                                    'Máxima durabilidad y resistencia contrastada en partidos',
                                                    'Distribución oficial directa con garantía de SomosPadel BCN'
                                                ]).map(h => `
                                                    <div class="sp-highlight-item">
                                                        <i class="fas fa-circle-check"></i>
                                                        <span>${this.escapeHtml(h)}</span>
                                                    </div>
                                                `).join('')}
                                            </div>
                                        </div>

                                        <!-- Pestaña 2: Ficha Técnica -->
                                        <div class="sp-tab-panel ${activeTab === 'specs' ? 'active' : ''}" id="sp-panel-specs">
                                            <div class="sp-specs-table">
                                                <div class="sp-spec-row">
                                                    <span class="sp-spec-key">Marca:</span>
                                                    <span class="sp-spec-val">${this.escapeHtml(product.brand)}</span>
                                                </div>
                                                <div class="sp-spec-row">
                                                    <span class="sp-spec-key">Categoría:</span>
                                                    <span class="sp-spec-val">${this.escapeHtml(categoryName)}</span>
                                                </div>
                                                ${product.specs ? Object.entries(product.specs).map(([k, v]) => `
                                                    <div class="sp-spec-row">
                                                        <span class="sp-spec-key">${this.escapeHtml(k.charAt(0).toUpperCase() + k.slice(1))}:</span>
                                                        <span class="sp-spec-val">${this.escapeHtml(v)}</span>
                                                    </div>
                                                `).join('') : `
                                                    <div class="sp-spec-row">
                                                        <span class="sp-spec-key">Garantía:</span>
                                                        <span class="sp-spec-val">3 Años Oficial SomosPadel</span>
                                                    </div>
                                                `}
                                                <div class="sp-spec-row">
                                                    <span class="sp-spec-key">Proveedor:</span>
                                                    <span class="sp-spec-val">${partner ? this.escapeHtml(partner.name) : 'SomosPadel Barcelona'}</span>
                                                </div>
                                            </div>
                                        </div>

                                        <!-- Pestaña 3: Ventajas Club -->
                                        <div class="sp-tab-panel ${activeTab === 'club' ? 'active' : ''}" id="sp-panel-club">
                                            <div class="sp-club-perks-box">
                                                <div class="sp-perk-card">
                                                    <div class="sp-perk-icon"><i class="fas fa-ticket"></i></div>
                                                    <div>
                                                        <strong>15% de Descuento Especial:</strong>
                                                        <p>Usa el código <code>SOMOSPADEL15</code> al finalizar tu pedido para rebajar el total.</p>
                                                    </div>
                                                </div>
                                                <div class="sp-perk-card">
                                                    <div class="sp-perk-icon"><i class="fas fa-hand-holding-hand"></i></div>
                                                    <div>
                                                        <strong>Entrega en Pista Directa:</strong>
                                                        <p>Puedes pedir que el organizador o monitor te lo entregue en mano en tu próxima americana.</p>
                                                    </div>
                                                </div>
                                                <div class="sp-perk-card">
                                                    <div class="sp-perk-icon"><i class="fab fa-whatsapp"></i></div>
                                                    <div>
                                                        <strong>Asesoramiento Personalizado:</strong>
                                                        <p>¿No estás seguro de tu elección? Escríbenos y un monitor te aconsejará según tu nivel de juego.</p>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <!-- Pestaña 4: Opiniones de Jugadores -->
                                        <div class="sp-tab-panel ${activeTab === 'reviews' ? 'active' : ''}" id="sp-panel-reviews">
                                            <div class="sp-reviews-list">
                                                ${(product.playerReviews || [
                                                    { name: 'Marc Ramos', level: 'Nivel 4.5 · Prat Padel', stars: 5, date: 'Ayer', comment: 'Calidad excelente. El bote y la respuesta son brutales en pista.' },
                                                    { name: 'Laura Gómez', level: 'Nivel 3.5 · Hospitalet', stars: 5, date: 'Hace 4 días', comment: 'Llegó en 24h directamente al club. Trato insuperable.' },
                                                    { name: 'David Ferrer', level: 'Nivel 4.1 · Delfos', stars: 5, date: 'Hace 1 semana', comment: 'Mucho mejor precio que en otras webs con el descuento de socios.' }
                                                ]).map(rev => `
                                                    <div class="sp-review-card">
                                                        <div class="sp-review-top">
                                                            <div class="sp-reviewer-info">
                                                                <span class="sp-reviewer-avatar">${rev.name.charAt(0)}</span>
                                                                <div>
                                                                    <div class="sp-reviewer-name">${this.escapeHtml(rev.name)}</div>
                                                                    <div class="sp-reviewer-level">${this.escapeHtml(rev.level)}</div>
                                                                </div>
                                                            </div>
                                                            <div class="sp-review-stars">
                                                                <span>${'★'.repeat(rev.stars || 5)}</span>
                                                                <span class="sp-review-date">${rev.date}</span>
                                                            </div>
                                                        </div>
                                                        <p class="sp-review-body">"${this.escapeHtml(rev.comment)}"</p>
                                                    </div>
                                                `).join('')}
                                            </div>
                                        </div>
                                    </div>

                                    <!-- Franja de Compartir en Redes Sociales -->
                                    <div class="sp-share-strip">
                                        <span class="sp-share-label"><i class="fas fa-share-nodes"></i> Compartir este producto con amigos:</span>
                                        <div class="sp-share-buttons">
                                            <button type="button" class="sp-share-btn sp-share-wa" onclick="window.TiendaController && window.TiendaController.shareWhatsApp('${product.id}')">
                                                <i class="fab fa-whatsapp"></i> WhatsApp
                                            </button>
                                            <button type="button" class="sp-share-btn sp-share-ig" onclick="window.TiendaController && window.TiendaController.shareInstagram('${product.id}')">
                                                <i class="fab fa-instagram"></i> Instagram
                                            </button>
                                            <button type="button" class="sp-share-btn sp-share-fb" onclick="window.TiendaController && window.TiendaController.shareFacebook('${product.id}')">
                                                <i class="fab fa-facebook"></i> Facebook
                                            </button>
                                            <button type="button" class="sp-share-btn sp-share-copy" onclick="window.TiendaController && window.TiendaController.copyProductLink('${product.id}')">
                                                <i class="fas fa-link"></i> Copiar Enlace
                                            </button>
                                        </div>
                                    </div>

                                    <!-- Productos Relacionados ("Completa tu bolsa") -->
                                    ${relatedProducts.length ? `
                                        <div class="sp-related-section">
                                            <h4 class="sp-related-title">
                                                <i class="fas fa-layer-group"></i> Completa tu equipación para la americana
                                            </h4>
                                            <div class="sp-related-grid">
                                                ${relatedProducts.map(rel => `
                                                    <div class="sp-related-card" onclick="window.TiendaController && window.TiendaController.openProductModal('${rel.id}')">
                                                        <img src="${rel.image}" alt="${this.escapeHtml(rel.name)}" class="sp-related-img"
                                                            onerror="window.TiendaView && window.TiendaView.handleImgError(this, '${this.escapeHtml(rel.name)}')">
                                                        <div class="sp-related-details">
                                                            <span class="sp-related-brand">${this.escapeHtml(rel.brand)}</span>
                                                            <div class="sp-related-name" title="${this.escapeHtml(rel.name)}">${this.escapeHtml(rel.name)}</div>
                                                            <div class="sp-related-price">${rel.promoPrice.toFixed(2)}€</div>
                                                        </div>
                                                        <button type="button" class="sp-related-add-btn" 
                                                            onclick="event.stopPropagation(); window.TiendaController && window.TiendaController.addToCart('${rel.id}', 1)"
                                                            title="Añadir rápido a la cesta">
                                                            <i class="fas fa-plus"></i>
                                                        </button>
                                                    </div>
                                                `).join('')}
                                            </div>
                                        </div>
                                    ` : ''}

                                </div>
                            </div>
                        </div>

                        <!-- 3. BARRA INFERIOR FIJA DE COMPRA (STICKY BOTTOM BUY BAR) -->
                        <div class="sp-detail-bottom-bar">
                            <div class="sp-bottom-bar-price">
                                <span class="sp-bottom-subtxt">Total a pagar:</span>
                                <div class="sp-bottom-total-row">
                                    <span class="sp-bottom-total-num" id="sp-bottom-total-val">${(activePrice * currentQty).toFixed(2)}€</span>
                                    <span class="sp-bottom-total-unit" id="sp-bottom-qty-subtxt">(${currentQty} ud${currentQty > 1 ? 's' : ''})</span>
                                </div>
                            </div>

                            <div class="sp-bottom-bar-actions">
                                <button type="button" class="sp-btn-buy-primary" id="sp-btn-add-modal" 
                                    onclick="window.TiendaController && window.TiendaController.addModalToCart()">
                                    <i class="fas fa-cart-shopping"></i>
                                    <span>Añadir a la Cesta</span>
                                </button>
                                <button type="button" class="sp-btn-buy-whatsapp" 
                                    onclick="window.TiendaController && window.TiendaController.orderModalWhatsApp()" 
                                    title="Pedir directamente con un monitor por WhatsApp">
                                    <i class="fab fa-whatsapp"></i>
                                    <span class="sp-wa-btn-text">Pedir por WhatsApp</span>
                                </button>
                            </div>
                        </div>

                        <!-- 4. LIGHTBOX MODAL PARA VER FOTO EN ALTA RESOLUCIÓN -->
                        <div id="sp-lightbox-root" style="display: none;"></div>

                    </div>
                </div>
            `;
        }

        // ==========================================
        // 🛒 MODAL / DRAWER DEL CARRITO + CHECKOUT EN 1 PASO
        // ==========================================
        renderCartModal() {
            const summary = TiendaService.getCartSummary ? TiendaService.getCartSummary() : { cart: [], count: 0, subtotal: 0, total: 0, freeThreshold: 50, remainingForFree: 50, shippingCost: 0 };
            const cart = summary.cart || [];
            const appliedCoupon = this.appliedCoupon || null;
            
            let couponDiscount = 0;
            if (appliedCoupon && appliedCoupon.rate) {
                couponDiscount = Math.round(summary.subtotal * appliedCoupon.rate * 100) / 100;
            }
            const homeShippingCost = 4.95;
            const effectiveShipping = this.checkoutStep === 'checkout'
                ? (this.checkoutDelivery === 'home' ? homeShippingCost : 0)
                : summary.shippingCost;
            const finalTotal = Math.max(0, Math.round((summary.subtotal - couponDiscount + effectiveShipping) * 100) / 100);
            const progressPercent = Math.min(100, Math.round((summary.subtotal / (summary.freeThreshold || 50)) * 100));

            // Paso 3: Confirmación de pedido registrado
            if (this.checkoutStep === 'success' && this.lastCreatedOrder) {
                const ord = this.lastCreatedOrder;
                return `
                    <div class="sp-cart-modal-backdrop" onclick="if(event.target === this) window.TiendaController && window.TiendaController.closeCart()">
                        <div class="sp-cart-drawer">
                            <div class="sp-cart-drawer-header">
                                <h2 class="sp-cart-drawer-title">
                                    <i class="fas fa-circle-check" style="color: #16a34a;"></i>
                                    <span>¡Pedido Registrado!</span>
                                </h2>
                                <button type="button" class="sp-cart-drawer-close" onclick="window.TiendaController && window.TiendaController.closeCart()">
                                    <i class="fas fa-xmark"></i>
                                </button>
                            </div>
                            <div style="text-align: center; padding: 24px 10px;">
                                <div style="width: 68px; height: 68px; margin: 0 auto 14px; border-radius: 50%; background: #dcfce7; color: #16a34a; display: flex; align-items: center; justify-content: center; font-size: 2rem;">
                                    <i class="fas fa-check"></i>
                                </div>
                                <div style="display: inline-block; background: #0f172a; color: #CCFF00; padding: 4px 12px; border-radius: 8px; font-family: monospace; font-weight: 900; font-size: 0.9rem; margin-bottom: 10px;">
                                    ${this.escapeHtml(ord.id)}
                                </div>
                                <h3 style="margin: 0 0 8px; font-size: 1.2rem; color: #0f172a; font-weight: 900;">¡Gracias, ${this.escapeHtml(ord.customerName)}!</h3>
                                <p style="font-size: 0.84rem; color: #475569; margin: 0 0 18px; line-height: 1.45;">
                                    Tu pedido por <strong>${Number(ord.totalAmount || 0).toFixed(2)}€</strong> ha quedado guardado en el sistema de SomosPadel BCN. Pulsa abajo si necesitas reabrir el mensaje de confirmación por WhatsApp.
                                </p>
                                <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 12px; text-align: left; font-size: 0.78rem; color: #334155; margin-bottom: 18px;">
                                    <div><strong>Entrega:</strong> ${this.escapeHtml(ord.shippingMethod)}</div>
                                    <div style="margin-top: 4px;"><strong>Pago:</strong> ${this.escapeHtml(ord.paymentMethod)}</div>
                                </div>
                                <button type="button" class="sp-btn-checkout-wa" onclick="window.TiendaController && window.TiendaController.openWhatsAppForOrder()">
                                    <i class="fab fa-whatsapp" style="font-size: 1.2rem;"></i>
                                    <span>ENVIAR CONFIRMACIÓN POR WHATSAPP</span>
                                </button>
                                <button type="button" class="sp-btn-details" onclick="window.TiendaController && window.TiendaController.closeCart()" style="width: 100%; margin-top: 10px;">
                                    Seguir explorando la tienda
                                </button>
                            </div>
                        </div>
                    </div>
                `;
            }

            // Paso 2: Formulario Checkout Intuitivo por Bloques
            if (this.checkoutStep === 'checkout' && cart.length > 0) {
                const currentUser = (typeof window !== 'undefined' && window.Store?.getState?.('currentUser')) || {};
                const preName = currentUser.name || currentUser.displayName || '';
                const prePhone = currentUser.phone || currentUser.telefono || '';
                const preEmail = currentUser.email || '';
                const selectedPayment = this.checkoutPayment || 'Bizum';
                const paymentOptions = [
                    { value: 'Bizum', icon: 'fa-mobile-screen-button', title: 'Bizum', sub: 'Al instante' },
                    { value: 'Pago en Pista (Efectivo/Tarjeta)', icon: 'fa-hand-holding-dollar', title: 'En Pista', sub: 'Al recoger' },
                    { value: 'Tarjeta de Crédito', icon: 'fa-credit-card', title: 'Tarjeta', sub: 'Débito / Crédito' },
                    { value: 'Transferencia Bancaria', icon: 'fa-building-columns', title: 'Transferencia', sub: 'Bancaria' }
                ];

                return `
                    <div class="sp-cart-modal-backdrop" onclick="if(event.target === this) window.TiendaController && window.TiendaController.closeCart()">
                        <div class="sp-cart-drawer sp-checkout-drawer">
                            <div class="sp-cart-drawer-header">
                                <button type="button" class="sp-checkout-back-btn" onclick="window.TiendaController && window.TiendaController.goToCheckoutStep('cart')" title="Volver a la cesta">
                                    <i class="fas fa-arrow-left"></i>
                                </button>
                                <div style="flex: 1; margin-left: 10px;">
                                    <h2 class="sp-cart-drawer-title" style="margin: 0; font-size: 1.05rem;">
                                        <i class="fas fa-bag-shopping" style="color: #15803d;"></i>
                                        <span>Finalizar Pedido</span>
                                    </h2>
                                    <div style="font-size: 0.7rem; color: #64748b; font-weight: 600; margin-top: 1px;">
                                        Completa estos 3 pasos rápidos
                                    </div>
                                </div>
                                <button type="button" class="sp-cart-drawer-close" onclick="window.TiendaController && window.TiendaController.closeCart()">
                                    <i class="fas fa-xmark"></i>
                                </button>
                            </div>

                            <!-- Mini Resumen de la Cesta -->
                            <div class="sp-checkout-mini-cart">
                                <div class="sp-checkout-mini-cart-head">
                                    <span><i class="fas fa-box-open" style="color: #15803d;"></i> Tu pedido (${summary.count} ${summary.count === 1 ? 'artículo' : 'artículos'})</span>
                                    <strong>${summary.subtotal.toFixed(2).replace('.', ',')}€</strong>
                                </div>
                                <div class="sp-checkout-mini-cart-items">
                                    ${cart.map(item => `
                                        <span class="sp-checkout-mini-pill">
                                            ${item.qty || 1}x ${this.escapeHtml(item.name)}${item.variantName ? ` (${this.escapeHtml(item.variantName)})` : ''}
                                        </span>
                                    `).join('')}
                                </div>
                            </div>

                            <form id="sp-checkout-form" class="sp-checkout-form" onsubmit="window.TiendaController && window.TiendaController.submitCheckoutForm(event)">

                                <!-- PASO 1: MODALIDAD DE ENTREGA -->
                                <div class="sp-checkout-card">
                                    <div class="sp-checkout-step-head">
                                        <span class="sp-checkout-step-num">1</span>
                                        <div>
                                            <div class="sp-checkout-step-title">Modalidad de Entrega</div>
                                            <div class="sp-checkout-step-sub">Elige dónde quieres recibir tu pedido</div>
                                        </div>
                                    </div>

                                    <div class="sp-checkout-delivery-grid">
                                        <label class="sp-delivery-card ${this.checkoutDelivery === 'club' ? 'active' : ''}">
                                            <input type="radio" name="deliveryMethod" value="club" ${this.checkoutDelivery === 'club' ? 'checked' : ''} onchange="window.TiendaController && window.TiendaController.handleDeliveryMethodChange('club')">
                                            <div class="sp-delivery-icon"><i class="fas fa-location-dot"></i></div>
                                            <div class="sp-delivery-info">
                                                <div class="sp-delivery-name">Recogida Club</div>
                                                <div class="sp-delivery-desc">Entrega en pistas o tu próxima americana</div>
                                            </div>
                                            <span class="sp-delivery-badge free">GRATIS</span>
                                        </label>

                                        <label class="sp-delivery-card ${this.checkoutDelivery === 'home' ? 'active' : ''}">
                                            <input type="radio" name="deliveryMethod" value="home" ${this.checkoutDelivery === 'home' ? 'checked' : ''} onchange="window.TiendaController && window.TiendaController.handleDeliveryMethodChange('home')">
                                            <div class="sp-delivery-icon home"><i class="fas fa-truck-fast"></i></div>
                                            <div class="sp-delivery-info">
                                                <div class="sp-delivery-name">Envío a domicilio</div>
                                                <div class="sp-delivery-desc">Entrega directa en tu dirección (24/48h)</div>
                                            </div>
                                            <span class="sp-delivery-badge paid">4,95€</span>
                                        </label>
                                    </div>

                                    <div class="sp-checkout-field" style="margin-top: 10px;">
                                        <label for="sp-co-address">${this.checkoutDelivery === 'club' ? 'Club o Americana de recogida *' : 'Dirección completa de envío *'}</label>
                                        <input type="text" id="sp-co-address" name="deliveryAddress" required placeholder="${this.checkoutDelivery === 'club' ? 'Ej: Club Delfos / Americana viernes 21h' : 'Calle, número, piso, código postal y ciudad'}">
                                    </div>
                                </div>

                                <!-- PASO 2: TUS DATOS -->
                                <div class="sp-checkout-card">
                                    <div class="sp-checkout-step-head">
                                        <span class="sp-checkout-step-num">2</span>
                                        <div>
                                            <div class="sp-checkout-step-title">Tus Datos de Contacto</div>
                                            <div class="sp-checkout-step-sub">Para avisarte cuando esté listo</div>
                                        </div>
                                    </div>

                                    <div class="sp-checkout-field">
                                        <label for="sp-co-name">Nombre y Apellidos *</label>
                                        <input type="text" id="sp-co-name" name="customerName" required placeholder="Ej: Marc Soler" value="${this.escapeHtml(preName)}">
                                    </div>
                                    <div class="sp-checkout-row-2" style="margin-top: 8px;">
                                        <div class="sp-checkout-field">
                                            <label for="sp-co-phone">Teléfono WhatsApp *</label>
                                            <input type="tel" id="sp-co-phone" name="customerPhone" required placeholder="+34 600 000 000" value="${this.escapeHtml(prePhone)}">
                                        </div>
                                        <div class="sp-checkout-field">
                                            <label for="sp-co-email">Email (opcional)</label>
                                            <input type="email" id="sp-co-email" name="customerEmail" placeholder="tu@email.com" value="${this.escapeHtml(preEmail)}">
                                        </div>
                                    </div>
                                </div>

                                <!-- PASO 3: MÉTODO DE PAGO Y NOTAS -->
                                <div class="sp-checkout-card">
                                    <div class="sp-checkout-step-head">
                                        <span class="sp-checkout-step-num">3</span>
                                        <div>
                                            <div class="sp-checkout-step-title">Método de Pago</div>
                                            <div class="sp-checkout-step-sub">Selecciona cómo prefieres abonar el pedido</div>
                                        </div>
                                    </div>

                                    <input type="hidden" id="sp-co-payment" name="paymentMethod" value="${this.escapeHtml(selectedPayment)}">
                                    <div class="sp-payment-grid">
                                        ${paymentOptions.map(opt => `
                                            <button type="button"
                                                class="sp-payment-tile ${selectedPayment === opt.value ? 'active' : ''}"
                                                onclick="window.TiendaController && window.TiendaController.handlePaymentMethodChange('${this.escapeHtml(opt.value)}', this)">
                                                <i class="fas ${opt.icon}"></i>
                                                <span class="sp-payment-tile-title">${opt.title}</span>
                                                <span class="sp-payment-tile-sub">${opt.sub}</span>
                                            </button>
                                        `).join('')}
                                    </div>

                                    <div class="sp-checkout-field" style="margin-top: 10px;">
                                        <label for="sp-co-notes">Notas adicionales (opcional)</label>
                                        <textarea id="sp-co-notes" name="notes" rows="2" placeholder="Ej: Talla, horario preferido, color..."></textarea>
                                    </div>
                                </div>

                                <!-- RESUMEN Y BOTÓN DE CONFIRMACIÓN -->
                                <div class="sp-cart-summary-box" style="margin-top: 4px;">
                                    <div class="sp-cart-summary-line">
                                        <span>Productos (${summary.count})</span>
                                        <span style="font-weight: 700;">${summary.subtotal.toFixed(2).replace('.', ',')}€</span>
                                    </div>
                                    ${couponDiscount > 0 ? `
                                        <div class="sp-cart-summary-line" style="color: #166534;">
                                            <span>Cupón (${appliedCoupon.code})</span>
                                            <span>-${couponDiscount.toFixed(2).replace('.', ',')}€</span>
                                        </div>
                                    ` : ''}
                                    <div class="sp-cart-summary-line">
                                        <span>${this.checkoutDelivery === 'club' ? 'Recogida Club' : 'Envío a domicilio'}</span>
                                        <span style="color: ${effectiveShipping === 0 ? '#15803d' : '#0f172a'}; font-weight: 900;">
                                            ${effectiveShipping === 0 ? 'GRATIS' : '4,95€'}
                                        </span>
                                    </div>
                                    <div class="sp-cart-summary-total">
                                        <span>TOTAL A PAGAR</span>
                                        <span>${finalTotal.toFixed(2).replace('.', ',')}€</span>
                                    </div>

                                    <button type="submit" class="sp-btn-checkout-wa">
                                        <i class="fab fa-whatsapp" style="font-size: 1.25rem;"></i>
                                        <span>CONFIRMAR PEDIDO · ${finalTotal.toFixed(2).replace('.', ',')}€</span>
                                    </button>
                                    <div style="text-align: center; font-size: 0.68rem; color: #64748b; margin-top: 7px; font-weight: 600;">
                                        <i class="fas fa-shield-halved" style="color: #16a34a;"></i> Se abrirá WhatsApp con tu resumen listo para enviar
                                    </div>
                                </div>
                            </form>
                        </div>
                    </div>
                `;
            }

            // Paso 1: Vista de Cesta con variantes y Upselling
            const upsellItems = (cart.length > 0 && summary.remainingForFree > 0 && TiendaService.getUpsellProducts)
                ? TiendaService.getUpsellProducts(summary.remainingForFree, 2)
                : [];

            return `
                <div class="sp-cart-modal-backdrop" onclick="if(event.target === this) window.TiendaController && window.TiendaController.closeCart()">
                    <div class="sp-cart-drawer">
                        <div>
                            <div class="sp-cart-drawer-header">
                                <h2 class="sp-cart-drawer-title">
                                    <i class="fas fa-cart-shopping" style="color: #15803d;"></i>
                                    <span>Mi Cesta (${summary.count})</span>
                                </h2>
                                <button type="button" class="sp-cart-drawer-close" onclick="window.TiendaController && window.TiendaController.closeCart()">
                                    <i class="fas fa-xmark"></i>
                                </button>
                            </div>

                            <!-- Barra de progreso para Envío Gratis -->
                            <div class="sp-shipping-progress-box">
                                <div class="sp-shipping-progress-text">
                                    ${summary.remainingForFree > 0 ? `
                                        <span><i class="fas fa-truck-fast"></i> Te faltan <strong style="color: #15803d;">${summary.remainingForFree.toFixed(2)}€</strong> para <strong>ENVÍO GRATIS</strong></span>
                                    ` : `
                                        <span style="color: #166534;"><i class="fas fa-circle-check"></i> <strong>¡Enhorabuena! Tienes ENVÍO GRATIS 🎉</strong></span>
                                    `}
                                    <span>${progressPercent}%</span>
                                </div>
                                <div class="sp-shipping-progress-track">
                                    <div class="sp-shipping-progress-fill" style="width: ${progressPercent}%;"></div>
                                </div>
                            </div>

                            <!-- Lista de Productos en la Cesta -->
                            <div class="sp-cart-items-container">
                                ${cart.length === 0 ? `
                                    <div style="text-align: center; padding: 40px 10px; color: #64748b;">
                                        <i class="fas fa-cart-arrow-down" style="font-size: 2.8rem; color: #cbd5e1; margin-bottom: 12px;"></i>
                                        <h3 style="font-size: 1.05rem; color: #0f172a; margin: 0 0 6px 0;">Tu cesta está vacía</h3>
                                        <p style="font-size: 0.8rem; margin: 0 0 16px 0;">Añade palas, zapatillas o accesorios oficiales para comenzar.</p>
                                        <button type="button" class="sp-btn-add-cart" onclick="window.TiendaController && window.TiendaController.closeCart()" style="max-width: 200px; margin: 0 auto;">
                                            Explorar Catálogo
                                        </button>
                                    </div>
                                ` : cart.map(item => {
                                    const itemKey = this.escapeHtml(item.cartKey || item.id);
                                    return `
                                    <div class="sp-cart-item-row">
                                        <img src="${item.image}" alt="${this.escapeHtml(item.name)}" class="sp-cart-item-img" onerror="window.TiendaView && window.TiendaView.handleImgError(this, '${this.escapeHtml(item.name)}')">
                                        <div class="sp-cart-item-details">
                                            <span class="sp-cart-item-brand">${this.escapeHtml(item.brand)}</span>
                                            <h4 class="sp-cart-item-title" title="${this.escapeHtml(item.name)}">${this.escapeHtml(item.name)}</h4>
                                            ${item.variantName ? `<div class="sp-cart-item-variant"><i class="fas fa-sliders"></i> ${this.escapeHtml(item.variantName)}</div>` : ''}
                                            <div class="sp-cart-item-price">${(item.price * (item.qty || 1)).toFixed(2)}€</div>
                                        </div>
                                        <div class="sp-cart-qty-ctrl">
                                            <button type="button" class="sp-cart-qty-btn" onclick="window.TiendaController && window.TiendaController.updateCartQty('${itemKey}', ${(item.qty || 1) - 1})">-</button>
                                            <span class="sp-cart-qty-val">${item.qty || 1}</span>
                                            <button type="button" class="sp-cart-qty-btn" onclick="window.TiendaController && window.TiendaController.updateCartQty('${itemKey}', ${(item.qty || 1) + 1})">+</button>
                                        </div>
                                        <button type="button" class="sp-cart-item-remove" onclick="window.TiendaController && window.TiendaController.removeFromCart('${itemKey}')" title="Eliminar">
                                            <i class="fas fa-trash-can"></i>
                                        </button>
                                    </div>
                                `;}).join('')}
                            </div>

                            <!-- Upselling inteligente para alcanzar Envío Gratis -->
                            ${upsellItems.length > 0 ? `
                                <div class="sp-cart-upsell-box">
                                    <div class="sp-cart-upsell-title">
                                        <i class="fas fa-sparkles"></i> Completa tu pedido para ENVÍO GRATIS
                                    </div>
                                    <div class="sp-cart-upsell-list">
                                        ${upsellItems.map(u => `
                                            <div class="sp-cart-upsell-item">
                                                <img src="${u.image}" alt="${this.escapeHtml(u.name)}" class="sp-cart-upsell-img" onerror="window.TiendaView && window.TiendaView.handleImgError(this, '${this.escapeHtml(u.name)}')">
                                                <div class="sp-cart-upsell-info">
                                                    <div class="sp-cart-upsell-name">${this.escapeHtml(u.name)}</div>
                                                    <div class="sp-cart-upsell-price">${u.promoPrice.toFixed(2)}€</div>
                                                </div>
                                                <button type="button" class="sp-cart-upsell-add" onclick="window.TiendaController && window.TiendaController.addToCart('${u.id}', 1, null, true)">
                                                    <i class="fas fa-plus"></i> Añadir
                                                </button>
                                            </div>
                                        `).join('')}
                                    </div>
                                </div>
                            ` : ''}
                        </div>

                        <!-- Parte Inferior: Resumen y Checkout (Cupones deshabilitados) -->
                        ${cart.length > 0 ? `
                            <div class="sp-cart-summary-box">
                                <!-- Desglose Económico -->
                                <div class="sp-cart-summary-line">
                                    <span>Subtotal (${summary.count} productos)</span>
                                    <span style="font-weight: 800; color: #0f172a;">${summary.subtotal.toFixed(2)}€</span>
                                </div>
                                <div class="sp-cart-summary-line">
                                    <span>Gastos de envío</span>
                                    <span style="font-weight: 800; color: ${summary.shippingCost === 0 ? '#166534' : '#0f172a'};">
                                        ${summary.shippingCost === 0 ? 'GRATIS' : `${summary.shippingCost.toFixed(2)}€`}
                                    </span>
                                </div>
                                <div class="sp-cart-summary-total">
                                    <span>TOTAL A PAGAR</span>
                                    <span style="color: #0f172a;">${summary.total.toFixed(2)}€</span>
                                </div>

                                <!-- Botón Principal Checkout en 1 paso -->
                                <button type="button" class="sp-btn-checkout-primary" onclick="window.TiendaController && window.TiendaController.goToCheckoutStep('checkout')">
                                    <span>CONTINUAR AL PEDIDO</span>
                                    <i class="fas fa-arrow-right"></i>
                                </button>
                                <button type="button" class="sp-btn-checkout-wa-secondary" onclick="window.TiendaController && window.TiendaController.checkoutWhatsApp()">
                                    <i class="fab fa-whatsapp"></i>
                                    <span>Pedido rápido directo por WhatsApp</span>
                                </button>
                                <div style="text-align: center; margin-top: 8px; font-size: 0.68rem; color: #64748b;">
                                    <i class="fas fa-lock"></i> Recogida gratis en pistas o envío 24/48h · Confirmación directa
                                </div>
                            </div>
                        ` : ''}
                    </div>
                </div>
            `;
        }

        // ==========================================
        // 🛡️ FOOTER DE CONFIANZA Y GARANTÍAS
        // ==========================================
        renderTrustFooter() {
            return `
                <footer class="sp-v2-trust-strip" aria-label="Garantías SomosPadel Store">
                    <div class="sp-v2-trust-item">
                        <i class="fas fa-location-dot"></i>
                        <span><strong>Recogida gratis</strong> en pistas</span>
                    </div>
                    <div class="sp-v2-trust-item">
                        <i class="fas fa-truck-fast"></i>
                        <span><strong>Envío 24/48h</strong> (+50€ gratis)</span>
                    </div>
                    <div class="sp-v2-trust-item">
                        <i class="fas fa-shield-halved"></i>
                        <span><strong>Garantía oficial</strong> 3 años</span>
                    </div>
                    <div class="sp-v2-trust-item">
                        <i class="fab fa-whatsapp"></i>
                        <span><strong>Asesoramiento</strong> directo</span>
                    </div>
                </footer>
            `;
        }


        // ==========================================
        // PESTAÑA: PARTNERS & VENTAJAS DEL CLUB (PÚBLICA + DOSSIER)
        // ==========================================
        renderPartnersTab() {
            const partners = TiendaService.getPartners() || [];
            const clubs = typeof TiendaService.getCollaboratorClubs === 'function' ? (TiendaService.getCollaboratorClubs() || []) : [];
            const promos = TiendaService.getPromotions ? (TiendaService.getPromotions() || []) : [];

            return `
                <section class="sp-v2-partners-view" aria-label="Clubes colaboradores, partners oficiales y ventajas del club">
                    <div class="sp-v2-partners-hero">
                        <div>
                            <span class="sp-v2-advisor-tag"><i class="fas fa-handshake"></i> ALIANZAS OFICIALES 2026/2027</span>
                            <h2>Clubes, Partners & Ventajas del Club</h2>
                            <p>Sedes oficiales donde disputamos nuestras Americanas y entrenamientos, junto a marcas colaboradoras con condiciones exclusivas para jugadores de SomosPadel BCN.</p>
                        </div>
                        <a href="dossier_patrocinadores.html" target="_blank" rel="noopener noreferrer" class="sp-v2-dossier-btn">
                            <i class="fas fa-star"></i>
                            <span>Patrocinar SomosPadel</span>
                            <i class="fas fa-arrow-up-right-from-square"></i>
                        </a>
                    </div>

                    ${clubs.length > 0 ? `
                        <div class="sp-v2-clubs-block">
                            <h3 class="sp-v2-section-heading"><i class="fas fa-location-dot" style="color: #0284c7;"></i> Clubes Colaboradores · Sedes Oficiales</h3>
                            <div class="sp-v2-clubs-grid">
                                ${clubs.map(c => {
                                    const safeWeb = (c.web && /^https?:\/\//i.test(c.web)) ? c.web : '';
                                    return `
                                        <article class="sp-v2-club-card">
                                            <div class="sp-v2-club-logo-box">
                                                ${c.logoUrl
                                                    ? `<img src="${this.escapeHtml(c.logoUrl)}" alt="${this.escapeHtml(c.name)}" loading="lazy">`
                                                    : `<span>${this.escapeHtml(c.name)}</span>`}
                                            </div>
                                            <div class="sp-v2-club-meta">
                                                <h4>${this.escapeHtml(c.name)}</h4>
                                                <p>${this.escapeHtml(c.location || 'Sede Oficial SomosPadel BCN')}</p>
                                            </div>
                                            ${safeWeb ? `
                                                <a href="${this.escapeHtml(safeWeb)}" target="_blank" rel="noopener noreferrer" class="sp-v2-btn-ghost" style="width: 100%; justify-content: center; box-sizing: border-box;">
                                                    Visitar club <i class="fas fa-arrow-up-right-from-square"></i>
                                                </a>
                                            ` : ''}
                                        </article>
                                    `;
                                }).join('')}
                            </div>
                        </div>
                    ` : ''}

                    ${partners.length > 0 ? `
                        <div class="sp-v2-partners-grid">
                            ${partners.map(p => {
                                const safeWeb = (p.web && /^https?:\/\//i.test(p.web)) ? p.web : '';
                                const benefit = p.publicBenefit || `Colaborador oficial en ${p.agreementType || 'material y eventos SomosPadel BCN'}. Accede a su selección oficial en el catálogo del club.`;
                                return `
                                    <article class="sp-v2-partner-card">
                                        <div class="sp-v2-partner-top">
                                            <div class="sp-v2-partner-badge" style="overflow:hidden;">${p.logoUrl ? `<img src="${this.escapeHtml(p.logoUrl)}" alt="${this.escapeHtml(p.name)}" style="width:100%;height:100%;object-fit:contain;background:#fff;padding:4px;">` : this.escapeHtml(p.logoText || (p.name || 'SP').slice(0, 2).toUpperCase())}</div>
                                            <div class="sp-v2-partner-meta">
                                                <h3>${this.escapeHtml(p.name)}</h3>
                                                <span>${this.escapeHtml(p.agreementType || 'Partner Oficial')}</span>
                                            </div>
                                        </div>
                                        <p class="sp-v2-partner-desc">${this.escapeHtml(benefit)}</p>
                                        <div class="sp-v2-partner-actions">
                                            <button type="button" class="sp-v2-btn-primary" onclick="window.TiendaController && window.TiendaController.filterByPartner('${p.id}')">
                                                Ver productos
                                            </button>
                                            ${safeWeb ? `
                                                <a href="${this.escapeHtml(safeWeb)}" target="_blank" rel="noopener noreferrer" class="sp-v2-btn-ghost">
                                                    Web <i class="fas fa-arrow-up-right-from-square"></i>
                                                </a>
                                            ` : ''}
                                        </div>
                                    </article>
                                `;
                            }).join('')}
                        </div>
                    ` : `
                        <div style="background: #ffffff; border: 1.5px dashed #cbd5e1; border-radius: 18px; padding: 28px 20px; text-align: center; color: #475569;">
                            <i class="fas fa-handshake" style="font-size: 2rem; color: #94a3b8; margin-bottom: 10px;"></i>
                            <h3 style="margin: 0 0 6px; font-family: 'Outfit', sans-serif; color: #0f172a; font-size: 1.05rem;">Espacio abierto para nuevos Partners Oficiales</h3>
                            <p style="margin: 0; font-size: 0.84rem;">Próximamente anunciaremos las marcas colaboradoras de la temporada 2026/2027.</p>
                        </div>
                    `}

                    ${promos.length > 0 ? `
                        <div class="sp-v2-promos-block">
                            <h3 class="sp-v2-section-heading"><i class="fas fa-ticket"></i> Ventajas y Cupones Activos</h3>
                            <div class="sp-v2-promos-grid">
                                ${promos.map(pr => `
                                    <div class="sp-v2-promo-card">
                                        <div class="sp-v2-promo-top">
                                            <span class="sp-v2-promo-pill">${this.escapeHtml(pr.discountText || pr.badge)}</span>
                                            <span class="sp-v2-promo-date">Hasta ${this.escapeHtml(pr.validUntil || 'Fin de temporada')}</span>
                                        </div>
                                        <h4>${this.escapeHtml(pr.title)}</h4>
                                        <p>${this.escapeHtml(pr.description)}</p>
                                        <div class="sp-v2-coupon-row">
                                            <code>${this.escapeHtml(pr.code)}</code>
                                            <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                                                <button type="button" class="sp-v2-copy-btn" onclick="window.TiendaController && window.TiendaController.copyCoupon('${this.escapeHtml(pr.code)}')">
                                                    <i class="fas fa-copy"></i> Copiar
                                                </button>
                                                ${(pr.externalUrl && /^https?:\/\//i.test(pr.externalUrl)) ? `
                                                    <button type="button" class="sp-v2-copy-btn" style="background: #0f172a; color: #ccff00; border-color: #0f172a;"
                                                        onclick="if(window.ProShopPartnersWidget){window.ProShopPartnersWidget.copyCouponAndOpen('${this.escapeHtml(pr.code)}','${this.escapeHtml(pr.externalUrl)}',this);}else{if(window.TiendaController)window.TiendaController.copyCoupon('${this.escapeHtml(pr.code)}');window.open('${this.escapeHtml(pr.externalUrl)}','_blank','noopener,noreferrer');}">
                                                        <i class="fas fa-arrow-up-right-from-square"></i> Copiar e ir a la tienda
                                                    </button>
                                                ` : ''}
                                            </div>
                                        </div>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    ` : ''}
                </section>
            `;
        }

        // ==========================================
        // PESTAÑA: CAMPAÑAS Y PROMOCIONES
        // ==========================================
        renderPromotionsTab() {
            const promos = TiendaService.getPromotions();
            return `
                <div style="margin-bottom: 20px;">
                    <h2 style="font-size: 1.4rem; font-family: var(--sp-shop-font-title); color: #0f172a; margin: 0 0 4px 0;">Campañas y Promociones Activas</h2>
                    <p style="font-size: 0.85rem; color: #475569; margin: 0;">Estrategias de fidelización, ofertas semanales y colaboraciones comerciales de la temporada.</p>
                </div>

                <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 20px;">
                    ${promos.map(pr => `
                        <div style="background: #ffffff; border: 1px solid var(--sp-shop-border); border-radius: var(--sp-shop-radius); padding: 20px; position: relative; overflow: hidden; box-shadow: 0 4px 18px rgba(0,0,0,0.05);">
                            <span style="background: #CCFF00; color: #000; font-size: 0.68rem; font-weight: 900; padding: 3px 10px; border-radius: 20px; display: inline-block; margin-bottom: 10px;">
                                ${pr.badge}
                            </span>
                            <h3 style="font-size: 1.2rem; font-family: var(--sp-shop-font-title); color: #0f172a; margin: 0 0 8px 0;">${this.escapeHtml(pr.title)}</h3>
                            <p style="font-size: 0.82rem; color: #475569; margin: 0 0 14px 0; line-height: 1.45;">${this.escapeHtml(pr.description)}</p>

                            <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; background: #f8fafc; border: 1px solid #e2e8f0; padding: 10px 14px; border-radius: 12px; margin-bottom: 12px;">
                                <div>
                                    <div style="font-size: 0.68rem; color: #64748b; font-weight: 700;">CUPÓN ACTIVO</div>
                                    <div style="font-family: monospace; font-size: 1rem; font-weight: 900; color: #0284c7;">${pr.code}</div>
                                </div>
                                <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                                    <button class="sp-btn-details" onclick="window.TiendaController && window.TiendaController.copyCoupon('${pr.code}')">
                                        <i class="fas fa-copy"></i> Copiar
                                    </button>
                                    ${(pr.externalUrl && /^https?:\/\//i.test(pr.externalUrl)) ? `
                                        <button class="sp-btn-details" style="background: #0f172a; color: #ccff00; border-color: #0f172a;"
                                            onclick="if(window.ProShopPartnersWidget){window.ProShopPartnersWidget.copyCouponAndOpen('${this.escapeHtml(pr.code)}','${this.escapeHtml(pr.externalUrl)}',this);}else{if(window.TiendaController)window.TiendaController.copyCoupon('${this.escapeHtml(pr.code)}');window.open('${this.escapeHtml(pr.externalUrl)}','_blank','noopener,noreferrer');}">
                                            <i class="fas fa-arrow-up-right-from-square"></i> Copiar e ir a la tienda
                                        </button>
                                    ` : ''}
                                </div>
                            </div>

                            <div style="display: flex; justify-content: space-between; font-size: 0.75rem; color: #64748b;">
                                <span><i class="fas fa-clock"></i> Válido hasta: <strong style="color: #0f172a;">${pr.validUntil}</strong></span>
                                <span style="color: #15803d; font-weight: 800;">${pr.discountText}</span>
                            </div>
                        </div>
                    `).join('')}
                </div>
            `;
        }

        // ==========================================
        // PESTAÑA: DASHBOARD COMERCIAL & PANEL ECONÓMICO
        // ==========================================
        renderAnalyticsTab() {
            const analytics = TiendaService.getAnalytics(this.selectedPeriod);
            const canManage = TiendaService.hasPermission('manage_products');

            return `
                <div class="sp-analytics-header">
                    <div>
                        <h2 style="font-size: 1.4rem; font-family: var(--sp-shop-font-title); color: #0f172a; margin: 0 0 4px 0;">Dashboard Comercial & Panel Económico</h2>
                        <p style="font-size: 0.85rem; color: #475569; margin: 0;">Análisis de tráfico comercial, clics externos generados, conversiones estimadas y comisiones obtenidas.</p>
                    </div>

                    <!-- Selector de Periodo -->
                    <div class="sp-period-selector">
                        <button class="sp-period-btn ${this.selectedPeriod === 'monthly' ? 'active' : ''}" onclick="window.TiendaController && window.TiendaController.switchPeriod('monthly')">Mensual</button>
                        <button class="sp-period-btn ${this.selectedPeriod === 'quarterly' ? 'active' : ''}" onclick="window.TiendaController && window.TiendaController.switchPeriod('quarterly')">Trimestral</button>
                        <button class="sp-period-btn ${this.selectedPeriod === 'annual' ? 'active' : ''}" onclick="window.TiendaController && window.TiendaController.switchPeriod('annual')">Anual</button>
                        <button class="sp-period-btn ${this.selectedPeriod === 'total' ? 'active' : ''}" onclick="window.TiendaController && window.TiendaController.switchPeriod('total')">Histórico Total</button>
                    </div>
                </div>

                <!-- KPI Grid -->
                <div class="sp-kpi-grid">
                    <div class="sp-kpi-card">
                        <div class="sp-kpi-label">Productos Publicados</div>
                        <div class="sp-kpi-value">${analytics.totalProducts}</div>
                        <div class="sp-kpi-subtitle">${analytics.featuredCount} destacados en portada</div>
                    </div>
                    <div class="sp-kpi-card">
                        <div class="sp-kpi-label">Visitas por Producto</div>
                        <div class="sp-kpi-value">${analytics.totalViews}</div>
                        <div class="sp-kpi-subtitle">+18% vs periodo anterior</div>
                    </div>
                    <div class="sp-kpi-card">
                        <div class="sp-kpi-label">Clicks Generados (CTR)</div>
                        <div class="sp-kpi-value">${analytics.totalClicks} <span style="font-size: 0.9rem; color: #0284c7;">(${analytics.ctr}%)</span></div>
                        <div class="sp-kpi-subtitle">Hacia tiendas externas</div>
                    </div>
                    <div class="sp-kpi-card">
                        <div class="sp-kpi-label">Conversiones Registradas</div>
                        <div class="sp-kpi-value">${analytics.totalConversions}</div>
                        <div class="sp-kpi-subtitle">Ventas efectivas validadas</div>
                    </div>
                    <div class="sp-kpi-card">
                        <div class="sp-kpi-label">Facturación Generada</div>
                        <div class="sp-kpi-value">${analytics.totalSalesAmount}€</div>
                        <div class="sp-kpi-subtitle">Volumen de negocio colaboradores</div>
                    </div>
                    <div class="sp-kpi-card" style="border-color: #84cc16;">
                        <div class="sp-kpi-label" style="color: #15803d;">Comisiones Obtenidas</div>
                        <div class="sp-kpi-value" style="color: #15803d;">${analytics.totalCommissions.toFixed(2)}€</div>
                        <div class="sp-kpi-subtitle" style="color: #15803d;">Beneficio neto para SomosPadel</div>
                    </div>
                </div>

                <!-- Top Insights -->
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 16px; margin-bottom: 24px;">
                    <div style="background: #ffffff; border: 1px solid var(--sp-shop-border); border-radius: 16px; padding: 16px; box-shadow: 0 2px 10px rgba(0,0,0,0.03);">
                        <span style="font-size: 0.72rem; color: #64748b; font-weight: 800; text-transform: uppercase;">🔥 Producto Más Visitado</span>
                        <div style="font-size: 1.1rem; font-weight: 900; color: #0f172a; margin-top: 4px;">
                            ${analytics.topProduct ? analytics.topProduct.name : 'N/A'}
                        </div>
                        <div style="font-size: 0.78rem; color: #15803d; font-weight: 700; margin-top: 2px;">
                            ${analytics.topProduct ? `${analytics.topProduct.views} visitas • ${analytics.topProduct.clicks} clics` : ''}
                        </div>
                    </div>
                    <div style="background: #ffffff; border: 1px solid var(--sp-shop-border); border-radius: 16px; padding: 16px; box-shadow: 0 2px 10px rgba(0,0,0,0.03);">
                        <span style="font-size: 0.72rem; color: #64748b; font-weight: 800; text-transform: uppercase;">🤝 Proveedor Más Rentable</span>
                        <div style="font-size: 1.1rem; font-weight: 900; color: #0f172a; margin-top: 4px;">
                            ${analytics.topPartner ? analytics.topPartner.name : 'N/A'}
                        </div>
                        <div style="font-size: 0.78rem; color: #0284c7; font-weight: 700; margin-top: 2px;">
                            ${analytics.topPartner ? `Comisión acumulada: ${analytics.topPartner.accumulatedCommission}€` : ''}
                        </div>
                    </div>
                </div>

                <!-- Tabla Detallada por Producto -->
                <div class="sp-table-container">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                        <h3 style="font-size: 1rem; color: #0f172a; margin: 0; font-family: var(--sp-shop-font-title);">Rendimiento por Producto</h3>
                        ${canManage ? `
                            <button class="sp-btn-details" onclick="window.TiendaController && window.TiendaController.simulateConversionPrompt()" style="font-size: 0.72rem; padding: 6px 10px;">
                                <i class="fas fa-plus"></i> Registrar Venta de Prueba
                            </button>
                        ` : ''}
                    </div>
                    <table class="sp-table">
                        <thead>
                            <tr>
                                <th>Producto</th>
                                <th>Marca</th>
                                <th>Proveedor</th>
                                <th>Visitas</th>
                                <th>Clicks Generados</th>
                                <th>Ventas</th>
                                <th>Comisión SomosPadel</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${analytics.productsTable.map(row => `
                                <tr>
                                    <td style="font-weight: 700; color: #fff;">${this.escapeHtml(row.name)}</td>
                                    <td><span style="color: #00F0FF; font-weight: 700;">${row.brand}</span></td>
                                    <td>${this.escapeHtml(row.partnerName)}</td>
                                    <td>${row.views}</td>
                                    <td><span style="color: #CCFF00; font-weight: 800;">${row.clicks}</span></td>
                                    <td>${row.conversions}</td>
                                    <td style="font-weight: 900; color: #10B981;">+${row.commission}€</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>

                <!-- Tabla Detallada por Proveedor -->
                <div class="sp-table-container">
                    <h3 style="font-size: 1rem; color: #fff; margin: 0 0 12px 0; font-family: var(--sp-shop-font-title);">Rendimiento por Colaborador & Proveedor</h3>
                    <table class="sp-table">
                        <thead>
                            <tr>
                                <th>Proveedor</th>
                                <th>Tipo de Acuerdo</th>
                                <th>Comisión Pactada</th>
                                <th>Facturación Generada</th>
                                <th>Comisión para SomosPadel</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${analytics.partnersTable.map(row => `
                                <tr>
                                    <td style="font-weight: 700; color: #fff;">${this.escapeHtml(row.name)}</td>
                                    <td>${this.escapeHtml(row.agreementType)}</td>
                                    <td><span style="color: #CCFF00; font-weight: 800;">${row.commissionRate}</span></td>
                                    <td>${row.totalSales}€</td>
                                    <td style="font-weight: 900; color: #10B981;">${row.commission}€</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            `;
        }

        // ==========================================
        // MODALES DE GESTIÓN (NUEVO PRODUCTO / PROVEEDOR)
        // ==========================================
        renderProductFormModal(productId = null) {
            const product = productId ? TiendaService.getProductById(productId) : {
                id: '',
                name: '',
                brand: '',
                category: 'palas',
                description: '',
                originalPrice: 100,
                promoPrice: 85,
                externalLink: 'https://',
                partnerId: 'partner-bullpadel',
                featured: true,
                badges: ['Recomendado por SomosPadel'],
                image: 'https://images.unsplash.com/photo-1554068865-24cecd4e34b8?auto=format&fit=crop&w=700&q=80',
                gallery: []
            };

            const partners = TiendaService.getPartners();
            const categories = TiendaService.getCategories().filter(c => c.id !== 'todos');

            return `
                <div class="sp-modal-backdrop" onclick="if(event.target === this) window.TiendaController && window.TiendaController.closeModal()">
                    <div class="sp-product-detail-modal" style="max-width: 600px;">
                        <button class="sp-modal-close-btn" onclick="window.TiendaController && window.TiendaController.closeModal()">
                            <i class="fas fa-xmark"></i>
                        </button>
                        <h2 style="font-size: 1.4rem; color: #0f172a; margin: 0 0 16px 0; font-family: var(--sp-shop-font-title);">
                            ${productId ? 'Editar Producto' : 'Crear Nuevo Producto en Catálogo'}
                        </h2>

                        <form id="sp-product-form" onsubmit="window.TiendaController && window.TiendaController.saveProductForm(event, '${productId || ''}'); return false;" style="display: flex; flex-direction: column; gap: 12px;">
                            <div>
                                <label style="font-size: 0.75rem; color: #475569; font-weight: 700;">Nombre del Producto</label>
                                <input type="text" name="name" required value="${this.escapeHtml(product.name)}" class="sp-shop-search-input" style="padding: 10px 14px;">
                            </div>
                            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                                <div>
                                    <label style="font-size: 0.75rem; color: #94a3b8; font-weight: 700;">Marca</label>
                                    <input type="text" name="brand" required value="${this.escapeHtml(product.brand)}" class="sp-shop-search-input" style="padding: 10px 14px;">
                                </div>
                                <div>
                                    <label style="font-size: 0.75rem; color: #94a3b8; font-weight: 700;">Categoría</label>
                                    <select name="category" class="sp-shop-sort-select" style="width: 100%; height: 42px;">
                                        ${categories.map(c => `<option value="${c.id}" ${product.category === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}
                                    </select>
                                </div>
                            </div>
                            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                                <div>
                                    <label style="font-size: 0.75rem; color: #94a3b8; font-weight: 700;">Precio Original (€)</label>
                                    <input type="number" step="0.01" name="originalPrice" required value="${product.originalPrice}" class="sp-shop-search-input" style="padding: 10px 14px;">
                                </div>
                                <div>
                                    <label style="font-size: 0.75rem; color: #94a3b8; font-weight: 700;">Precio Promocional (€)</label>
                                    <input type="number" step="0.01" name="promoPrice" required value="${product.promoPrice}" class="sp-shop-search-input" style="padding: 10px 14px;">
                                </div>
                            </div>
                            <div>
                                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 5px;">
                                    <label style="font-size: 0.75rem; color: #94a3b8; font-weight: 700;">Proveedor Asociado</label>
                                    <button type="button" onclick="window.TiendaController && window.TiendaController.toggleCustomPartner(true)" 
                                        style="background: #334155; border: 1px solid #475569; color: #e2e8f0; font-size: 0.72rem; font-weight: 700; padding: 2px 7px; border-radius: 6px; cursor: pointer;">
                                        + Nuevo
                                    </button>
                                </div>
                                <select id="sp-view-partner-select" name="partnerId" class="sp-shop-sort-select" style="width: 100%; height: 42px;" onchange="window.TiendaController && window.TiendaController.handlePartnerSelectChange(this)">
                                    ${partners.map(p => `<option value="${p.id}" ${product.partnerId === p.id ? 'selected' : ''}>${p.name}</option>`).join('')}
                                    ${product.partnerId && !partners.some(p => p.id === product.partnerId) ? `
                                        <option value="${product.partnerId}" selected>${product.partnerName || product.partnerId}</option>
                                    ` : ''}
                                    <option value="__custom__" style="color: #60a5fa; font-weight: bold;">✍️ + Escribir otro proveedor...</option>
                                </select>
                                <div id="sp-view-custom-partner-wrap" style="display: none; margin-top: 8px; background: #1e293b; border: 1.5px solid #3b82f6; border-radius: 8px; padding: 10px 12px;">
                                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 5px;">
                                        <span style="font-size: 0.72rem; font-weight: 700; color: #93c5fd; text-transform: uppercase;">
                                            Nombre del nuevo proveedor:
                                        </span>
                                        <button type="button" onclick="window.TiendaController && window.TiendaController.toggleCustomPartner(false)" style="background: none; border: none; color: #94a3b8; cursor: pointer; font-size: 0.8rem; font-weight: bold; padding: 0;">
                                            <i class="fas fa-times"></i>
                                        </button>
                                    </div>
                                    <input type="text" id="sp-view-custom-partner-input" name="customPartnerName" placeholder="Ej: Babolat, Adidas, Siux..." class="sp-shop-search-input" style="padding: 8px 12px; font-size: 0.85rem;">
                                </div>
                            </div>
                            <div>
                                <label style="font-size: 0.75rem; color: #94a3b8; font-weight: 700;">Enlace a Compra Externa</label>
                                <input type="url" name="externalLink" required value="${this.escapeHtml(product.externalLink)}" class="sp-shop-search-input" style="padding: 10px 14px;">
                            </div>
                            <div>
                                <label style="font-size: 0.75rem; color: #94a3b8; font-weight: 700;">Foto Principal del Producto</label>
                                <input type="file" id="sp-view-file-input" accept="image/*" style="display: none;" onchange="window.TiendaController && window.TiendaController.handleProductImageUpload(this)">
                                <div style="display: flex; gap: 8px; margin-top: 4px;">
                                    <input type="text" name="image" id="sp-view-product-img-input" required value="${this.escapeHtml(product.image)}" class="sp-shop-search-input" style="padding: 10px 14px; flex: 1;" placeholder="https://... o sube una foto" oninput="document.getElementById('sp-view-product-img-preview').src = this.value">
                                    <button type="button" onclick="document.getElementById('sp-view-file-input').click()" style="background: #3b82f6; color: #ffffff; border: none; border-radius: 8px; padding: 0 14px; font-weight: 700; font-size: 0.8rem; cursor: pointer; display: flex; align-items: center; gap: 5px; white-space: nowrap;">
                                        <i class="fas fa-folder-open"></i> Subir Foto
                                    </button>
                                </div>
                                <div style="margin-top: 8px;">
                                    <img id="sp-view-product-img-preview" src="${this.escapeHtml(product.image)}" style="width: 70px; height: 70px; object-fit: contain; border-radius: 8px; border: 1.5px solid #334155; background: #0f172a; display: ${product.image ? 'block' : 'none'};">
                                </div>
                            </div>
                            <div>
                                <label style="font-size: 0.75rem; color: #94a3b8; font-weight: 700;">Descripción</label>
                                <textarea name="description" rows="3" class="sp-shop-search-input" style="padding: 10px 14px; font-family: inherit;">${this.escapeHtml(product.description)}</textarea>
                            </div>
                            <button type="submit" class="sp-btn-buy-ext" style="padding: 14px; margin-top: 10px;">
                                <i class="fas fa-check"></i> Guardar Producto
                            </button>
                        </form>
                    </div>
                </div>
            `;
        }

        renderPartnerFormModal(partnerId = null) {
            const partner = partnerId ? TiendaService.getPartnerById(partnerId) : {
                id: '',
                name: '',
                logoText: 'SP',
                contactPerson: '',
                email: '',
                phone: '',
                web: 'https://',
                agreementType: 'Colaborador Oficial',
                agreedCommission: '12%',
                renewalDate: '2027-12-31',
                internalNotes: ''
            };

            return `
                <div class="sp-modal-backdrop" onclick="if(event.target === this) window.TiendaController && window.TiendaController.closeModal()">
                    <div class="sp-product-detail-modal" style="max-width: 550px;">
                        <button class="sp-modal-close-btn" onclick="window.TiendaController && window.TiendaController.closeModal()">
                            <i class="fas fa-xmark"></i>
                        </button>
                        <h2 style="font-size: 1.4rem; color: #0f172a; margin: 0 0 16px 0; font-family: var(--sp-shop-font-title);">
                            ${partnerId ? 'Editar Proveedor / Colaborador' : 'Añadir Nuevo Proveedor / Colaborador'}
                        </h2>

                        <form id="sp-partner-form" onsubmit="window.TiendaController && window.TiendaController.savePartnerForm(event, '${partnerId || ''}'); return false;" style="display: flex; flex-direction: column; gap: 12px;">
                            <div style="display: grid; grid-template-columns: 3fr 1fr; gap: 10px;">
                                <div>
                                    <label style="font-size: 0.75rem; color: #475569; font-weight: 700;">Nombre de la Empresa</label>
                                    <input type="text" name="name" required value="${this.escapeHtml(partner.name)}" class="sp-shop-search-input" style="padding: 10px 14px;">
                                </div>
                                <div>
                                    <label style="font-size: 0.75rem; color: #94a3b8; font-weight: 700;">Logo (2 letras)</label>
                                    <input type="text" maxlength="4" name="logoText" value="${this.escapeHtml(partner.logoText)}" class="sp-shop-search-input" style="padding: 10px 14px; text-transform: uppercase;">
                                </div>
                            </div>
                            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                                <div>
                                    <label style="font-size: 0.75rem; color: #94a3b8; font-weight: 700;">Persona de Contacto</label>
                                    <input type="text" name="contactPerson" required value="${this.escapeHtml(partner.contactPerson)}" class="sp-shop-search-input" style="padding: 10px 14px;">
                                </div>
                                <div>
                                    <label style="font-size: 0.75rem; color: #94a3b8; font-weight: 700;">Teléfono</label>
                                    <input type="tel" name="phone" value="${this.escapeHtml(partner.phone)}" class="sp-shop-search-input" style="padding: 10px 14px;">
                                </div>
                            </div>
                            <div>
                                <label style="font-size: 0.75rem; color: #94a3b8; font-weight: 700;">Email de Contacto</label>
                                <input type="email" name="email" required value="${this.escapeHtml(partner.email)}" class="sp-shop-search-input" style="padding: 10px 14px;">
                            </div>
                            <div>
                                <label style="font-size: 0.75rem; color: #94a3b8; font-weight: 700;">Página Web</label>
                                <input type="url" name="web" value="${this.escapeHtml(partner.web)}" class="sp-shop-search-input" style="padding: 10px 14px;">
                            </div>
                            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                                <div>
                                    <label style="font-size: 0.75rem; color: #94a3b8; font-weight: 700;">Tipo de Acuerdo</label>
                                    <input type="text" name="agreementType" value="${this.escapeHtml(partner.agreementType)}" class="sp-shop-search-input" style="padding: 10px 14px;">
                                </div>
                                <div>
                                    <label style="font-size: 0.75rem; color: #94a3b8; font-weight: 700;">Comisión Acordada</label>
                                    <input type="text" name="agreedCommission" value="${this.escapeHtml(partner.agreedCommission)}" class="sp-shop-search-input" style="padding: 10px 14px;">
                                </div>
                            </div>
                            <div>
                                <label style="font-size: 0.75rem; color: #94a3b8; font-weight: 700;">Fecha de Renovación</label>
                                <input type="date" name="renewalDate" value="${partner.renewalDate}" class="sp-shop-search-input" style="padding: 10px 14px;">
                            </div>
                            <div>
                                <label style="font-size: 0.75rem; color: #94a3b8; font-weight: 700;">Observaciones Internas</label>
                                <textarea name="internalNotes" rows="2" class="sp-shop-search-input" style="padding: 10px 14px; font-family: inherit;">${this.escapeHtml(partner.internalNotes)}</textarea>
                            </div>
                            <button type="submit" class="sp-btn-buy-ext" style="padding: 14px; margin-top: 10px;">
                                <i class="fas fa-check"></i> Guardar Colaborador
                            </button>
                        </form>
                    </div>
                </div>
            `;
        }

        bindEvents() {
            // Eventos adicionales si son necesarios
        }

        escapeHtml(str) {
            if (!str) return '';
            return String(str)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#039;');
        }
    }

    return new TiendaViewClass();
}));
