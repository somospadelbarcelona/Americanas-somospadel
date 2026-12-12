/**
 * TiendaController.js - Controlador Principal de Tienda SomosPadel BCN
 */
(function (root, factory) {
    if (typeof define === 'function' && define.amd) {
        define(['./TiendaService', './TiendaView'], factory);
    } else if (typeof module === 'object' && module.exports) {
        module.exports = factory(require('./TiendaService'), require('./TiendaView'));
    } else {
        root.TiendaController = factory(root.TiendaService, root.TiendaView);
    }
}(typeof self !== 'undefined' ? self : this, function (TiendaService, TiendaView) {

    class TiendaControllerClass {
        constructor() {
            this.containerId = 'content-area';
            this.isModalOpen = false;
            this.isLightboxOpen = false;
            this.currentModalProduct = null;
            this.currentGalleryIndex = 0;
            this.currentModalQty = 1;
            this.currentModalVariant = null;
            this.activeDetailTab = 'rendimiento';

            if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
                window.addEventListener('popstate', (e) => {
                    if (this.isModalOpen) {
                        this.closeModal(false);
                    }
                });
                window.addEventListener('keydown', (e) => {
                    if (e.key === 'Escape') {
                        if (this.isLightboxOpen) {
                            this.closeLightbox();
                        } else if (this.isModalOpen) {
                            this.closeModal();
                        }
                    }
                });
                window.addEventListener('sp-tienda-synced', () => {
                    // Refrescar catálogo si estamos en la tienda y no hay modal ni input activo
                    const container = document.getElementById(this.containerId);
                    const activeEl = document.activeElement;
                    const isTyping = activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA');
                    if (container && container.querySelector('.sp-tienda-container') && !this.isModalOpen && !isTyping) {
                        const cartRoot = document.getElementById('sp-tienda-cart-root');
                        const cartOpen = cartRoot && cartRoot.innerHTML.trim().length > 0;
                        if (!cartOpen) {
                            TiendaView.render(this.containerId);
                        }
                    }
                });
            }
        }

        getWhatsAppPhone() {
            const raw = (TiendaService.getSettings && TiendaService.getSettings().whatsappPhone) || '34649219350';
            const clean = String(raw).replace(/[^\d]/g, '');
            if (!clean || clean === '34623456789' || clean === '623456789' || clean === '34600000000' || clean === '600000000') {
                return '34649219350';
            }
            return clean.length === 9 ? '34' + clean : clean;
        }

        init(containerId = 'content-area') {
            this.containerId = containerId;

            // Comprobar si la tienda está abierta/activa públicamente
            const isStoreActive = TiendaService && typeof TiendaService.isStoreActive === 'function'
                ? TiendaService.isStoreActive()
                : true;

            // Si la tienda está pausada y no hay sesión de administrador, mostrar pantalla de mantenimiento/pausa
            if (!isStoreActive && !TiendaService.isStoreAdminAuthenticated()) {
                TiendaView.renderStoreClosed(this.containerId);
                return;
            }

            TiendaView.render(this.containerId);

            if (typeof window !== 'undefined' && window.SubnavManager && typeof window.SubnavManager.renderTienda === 'function') {
                window.SubnavManager.renderTienda(TiendaView.selectedCategory || 'todos');
            }

            // Revisar si viene parámetro deep-link de producto en URL (query string ?producto=... o hash #tienda?producto=...)
            let deepLinkedProductId = null;
            try {
                if (typeof window !== 'undefined' && window.location) {
                    const urlParams = new URLSearchParams(window.location.search);
                    deepLinkedProductId = urlParams.get('producto');
                }
            } catch (e) {}

            if (!deepLinkedProductId) {
                const hash = (typeof window !== 'undefined' && window.location && window.location.hash) || '';
                if (hash.includes('producto=')) {
                    const match = hash.match(/producto=([^&]+)/);
                    if (match && match[1]) {
                        deepLinkedProductId = match[1];
                    }
                }
            }

            if (deepLinkedProductId) {
                setTimeout(() => {
                    this.openProductModal(deepLinkedProductId);
                }, 150);
            }
        }

        handleGateLogin(e) {
            if (e && e.preventDefault) e.preventDefault();
            const input = document.getElementById('sp-tienda-gate-pass');
            const password = input ? input.value : '';

            if (TiendaService.loginStoreAdmin(password)) {
                this.showToast('¡Acceso concedido a la Tienda! 🎾');
                this.init(this.containerId);
            } else {
                TiendaView.renderStoreClosed(this.containerId, 'Contraseña incorrecta. Por favor, compruébala.');
            }
        }

        toggleGatePasswordVisibility() {
            const input = document.getElementById('sp-tienda-gate-pass');
            const icon = document.getElementById('sp-tienda-gate-eye-icon');
            if (input && icon) {
                if (input.type === 'password') {
                    input.type = 'text';
                    icon.classList.remove('fa-eye');
                    icon.classList.add('fa-eye-slash');
                } else {
                    input.type = 'password';
                    icon.classList.remove('fa-eye-slash');
                    icon.classList.add('fa-eye');
                }
            }
        }

        lockStore() {
            TiendaService.logoutStoreAdmin();
            this.showToast('Sesión de tienda cerrada 🔒');
            TiendaView.renderStoreClosed(this.containerId);
        }

        goBackToApp() {
            if (window.Router && typeof window.Router.navigate === 'function') {
                window.Router.navigate('dashboard');
            } else {
                window.location.href = 'index.html';
            }
        }

        switchTab(tab) {
            TiendaView.activeTab = tab;
            TiendaView.render(this.containerId);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }

        switchPeriod(period) {
            TiendaView.selectedPeriod = period;
            TiendaView.render(this.containerId);
        }

        handleCategory(categoryId) {
            TiendaView.activeTab = 'catalogo';
            TiendaView.selectedCategory = categoryId;
            TiendaView.render(this.containerId);
            if (typeof window !== 'undefined' && window.SubnavManager && typeof window.SubnavManager.renderTienda === 'function') {
                window.SubnavManager.renderTienda(categoryId);
            }
        }

        handleTag(tag) {
            TiendaView.activeTab = 'catalogo';
            TiendaView.selectedTag = (TiendaView.selectedTag === tag && tag !== 'todos') ? 'todos' : tag;
            if (tag === 'todos') TiendaView.onlyFavorites = false;
            TiendaView.render(this.containerId);
            if (typeof window !== 'undefined' && window.SubnavManager && typeof window.SubnavManager.renderTienda === 'function') {
                window.SubnavManager.renderTienda(TiendaView.selectedTag === 'Oferta' ? 'ofertas' : (TiendaView.selectedCategory || 'todos'));
            }
        }

        toggleFavoritesFilter() {
            TiendaView.activeTab = 'catalogo';
            TiendaView.onlyFavorites = !TiendaView.onlyFavorites;
            TiendaView.render(this.containerId);
        }

        toggleMyLevelFilter() {
            TiendaView.activeTab = 'catalogo';
            TiendaView.onlyMyLevel = !TiendaView.onlyMyLevel;
            TiendaView.render(this.containerId);
        }

        setAdvisorOption(key, value) {
            if (!TiendaView.advisorState) {
                TiendaView.advisorState = { level: null, style: 'polivalente', budget: 'all' };
            }
            TiendaView.advisorState[key] = value;
            TiendaView.activeTab = 'advisor';
            TiendaView.render(this.containerId);
        }

        handleSearch(query) {
            TiendaView.searchQuery = query;
            const grid = document.getElementById('sp-products-grid');
            if (grid) {
                grid.innerHTML = TiendaView.renderProductCards();
            }
            const countEl = document.getElementById('sp-products-count');
            if (countEl) {
                countEl.textContent = TiendaView.getFilteredProducts().length;
            }
            const clearBtn = document.getElementById('sp-search-clear-btn');
            if (clearBtn) {
                clearBtn.style.display = query && query.length > 0 ? 'flex' : 'none';
            }
        }

        clearSearch() {
            TiendaView.searchQuery = '';
            const input = document.getElementById('sp-search-input');
            if (input) {
                input.value = '';
                input.focus();
            }
            this.handleSearch('');
        }

        handleSort(sortBy) {
            TiendaView.sortBy = sortBy;
            const grid = document.getElementById('sp-products-grid');
            if (grid) {
                grid.innerHTML = TiendaView.renderProductCards();
            }
        }

        filterByPartner(partnerId) {
            TiendaView.activeTab = 'catalogo';
            TiendaView.selectedCategory = 'todos';
            TiendaView.selectedTag = 'todos';
            TiendaView.onlyFavorites = false;
            const partner = TiendaService.getPartnerById(partnerId);
            if (partner) {
                TiendaView.searchQuery = partner.name.split(' ')[0];
            }
            TiendaView.render(this.containerId);
        }

        handleBrand(brand) {
            TiendaView.activeTab = 'catalogo';
            TiendaView.selectedBrand = brand;
            TiendaView.render(this.containerId);
        }

        resetFilters() {
            TiendaView.activeTab = 'catalogo';
            TiendaView.selectedCategory = 'todos';
            TiendaView.selectedBrand = 'Todas';
            TiendaView.selectedTag = 'todos';
            TiendaView.onlyFavorites = false;
            TiendaView.onlyMyLevel = false;
            TiendaView.searchQuery = '';
            TiendaView.sortBy = 'popular';
            TiendaView.render(this.containerId);
        }

        // ==========================================
        // 🛒 GESTIÓN DEL CARRITO DE COMPRA ONLINE
        // ==========================================
        openCart() {
            if (typeof window !== 'undefined' && window.SubnavManager && typeof window.SubnavManager.renderTienda === 'function') {
                window.SubnavManager.renderTienda('cesta');
            }
            TiendaView.checkoutStep = 'cart';
            let cartRoot = document.getElementById('sp-tienda-cart-root');
            if (!cartRoot && typeof document !== 'undefined' && document.body) {
                cartRoot = document.createElement('div');
                cartRoot.id = 'sp-tienda-cart-root';
                document.body.appendChild(cartRoot);
            }
            if (cartRoot) {
                cartRoot.innerHTML = TiendaView.renderCartModal();
            }
        }

        closeCart() {
            TiendaView.checkoutStep = 'cart';
            const cartRoot = document.getElementById('sp-tienda-cart-root');
            if (cartRoot) {
                cartRoot.innerHTML = '';
            }
        }

        goToCheckoutStep(step = 'checkout') {
            TiendaView.checkoutStep = step;
            const cartRoot = document.getElementById('sp-tienda-cart-root');
            if (cartRoot) {
                cartRoot.innerHTML = TiendaView.renderCartModal();
            }
        }

        handleDeliveryMethodChange(method) {
            TiendaView.checkoutDelivery = method === 'home' ? 'home' : 'club';
            const cartRoot = document.getElementById('sp-tienda-cart-root');
            if (cartRoot) {
                // Conservar valores ya escritos antes de re-renderizar
                const prevName = document.getElementById('sp-co-name')?.value || '';
                const prevPhone = document.getElementById('sp-co-phone')?.value || '';
                const prevEmail = document.getElementById('sp-co-email')?.value || '';
                const prevAddr = document.getElementById('sp-co-address')?.value || '';
                const prevPay = document.getElementById('sp-co-payment')?.value || TiendaView.checkoutPayment || 'Bizum';
                const prevNotes = document.getElementById('sp-co-notes')?.value || '';
                TiendaView.checkoutPayment = prevPay;

                cartRoot.innerHTML = TiendaView.renderCartModal();

                if (document.getElementById('sp-co-name')) document.getElementById('sp-co-name').value = prevName;
                if (document.getElementById('sp-co-phone')) document.getElementById('sp-co-phone').value = prevPhone;
                if (document.getElementById('sp-co-email')) document.getElementById('sp-co-email').value = prevEmail;
                if (document.getElementById('sp-co-address')) document.getElementById('sp-co-address').value = prevAddr;
                if (document.getElementById('sp-co-payment')) document.getElementById('sp-co-payment').value = prevPay;
                if (document.getElementById('sp-co-notes')) document.getElementById('sp-co-notes').value = prevNotes;
            }
        }

        handlePaymentMethodChange(method, btnEl = null) {
            TiendaView.checkoutPayment = method || 'Bizum';
            const hiddenInput = document.getElementById('sp-co-payment');
            if (hiddenInput) hiddenInput.value = TiendaView.checkoutPayment;
            document.querySelectorAll('.sp-payment-tile').forEach(tile => tile.classList.remove('active'));
            if (btnEl) btnEl.classList.add('active');
        }

        addToCart(productId, qty = 1, variant = null, keepCartOpen = false) {
            const ok = TiendaService.addToCart(productId, qty, variant);
            if (ok) {
                const product = TiendaService.getProductById(productId);
                const pName = product ? product.name : 'Producto';
                const varTxt = variant && variant.name ? ` (${variant.name})` : '';
                this.showToast(`¡${pName}${varTxt} añadido a tu cesta! 🛒`);
                this.updateHeaderCartBadge();
                if (keepCartOpen) {
                    const cartRoot = document.getElementById('sp-tienda-cart-root');
                    if (cartRoot) cartRoot.innerHTML = TiendaView.renderCartModal();
                } else {
                    this.openCart();
                }
            } else {
                this.showToast('Este producto está agotado o no disponible actualmente');
            }
        }

        updateCartQty(cartKey, qty) {
            TiendaService.updateCartQty(cartKey, qty);
            this.updateHeaderCartBadge();
            const cartRoot = document.getElementById('sp-tienda-cart-root');
            if (cartRoot && cartRoot.innerHTML.trim()) {
                cartRoot.innerHTML = TiendaView.renderCartModal();
            }
        }

        removeFromCart(cartKey) {
            TiendaService.removeFromCart(cartKey);
            this.updateHeaderCartBadge();
            this.showToast('Producto eliminado de la cesta');
            const cartRoot = document.getElementById('sp-tienda-cart-root');
            if (cartRoot && cartRoot.innerHTML.trim()) {
                cartRoot.innerHTML = TiendaView.renderCartModal();
            }
        }

        updateHeaderCartBadge() {
            const summary = TiendaService.getCartSummary();
            const countEl = document.getElementById('sp-header-cart-count');
            const totalEl = document.getElementById('sp-header-cart-total');
            if (countEl) countEl.textContent = summary.count || 0;
            if (totalEl) totalEl.textContent = `${(summary.total || 0).toFixed(2)}€`;
        }

        applyCoupon(code) {
            // Cupones deshabilitados temporalmente por dirección
            TiendaView.appliedCoupon = null;
            this.showToast('Los cupones promocionales no están activos en este momento.');
        }

        removeCoupon() {
            TiendaView.appliedCoupon = null;
        }

        submitCheckoutForm(e) {
            if (e && e.preventDefault) e.preventDefault();
            const form = e.target;
            const customerName = form.customerName ? form.customerName.value.trim() : '';
            const customerPhone = form.customerPhone ? form.customerPhone.value.trim() : '';
            const customerEmail = form.customerEmail ? form.customerEmail.value.trim() : '';
            const deliveryMethod = form.deliveryMethod ? form.deliveryMethod.value : 'club';
            const deliveryAddress = form.deliveryAddress ? form.deliveryAddress.value.trim() : '';
            const paymentMethod = form.paymentMethod ? form.paymentMethod.value : 'Bizum';
            const notes = form.notes ? form.notes.value.trim() : '';

            if (!customerName || !customerPhone) {
                this.showToast('Por favor, completa tu nombre y teléfono');
                return;
            }

            const order = TiendaService.createCheckoutOrder({
                customerName,
                customerPhone,
                customerEmail,
                deliveryMethod,
                deliveryAddress,
                paymentMethod,
                notes,
                coupon: TiendaView.appliedCoupon || null
            });

            if (!order) {
                this.showToast('Tu cesta está vacía');
                return;
            }

            TiendaView.appliedCoupon = null;
            TiendaView.lastCreatedOrder = order;
            TiendaView.checkoutStep = 'success';
            this.updateHeaderCartBadge();

            // Refrescar grid por si cambió el stock de algún producto
            const grid = document.getElementById('sp-products-grid');
            if (grid) grid.innerHTML = TiendaView.renderProductCards();

            const cartRoot = document.getElementById('sp-tienda-cart-root');
            if (cartRoot) cartRoot.innerHTML = TiendaView.renderCartModal();

            this.openWhatsAppForOrder(order);
        }

        openWhatsAppForOrder(orderObj = null) {
            const ord = orderObj || TiendaView.lastCreatedOrder;
            if (!ord) return;

            const lines = [];
            lines.push(`🎾 *PEDIDO CONFIRMADO ${ord.id} - TIENDA SOMOSPADEL BCN* 🎾\n`);
            lines.push(`👤 *Cliente:* ${ord.customerName}`);
            lines.push(`📱 *Teléfono:* ${ord.customerPhone}`);
            if (ord.customerEmail) lines.push(`📧 *Email:* ${ord.customerEmail}`);
            lines.push(`🚚 *Entrega:* ${ord.shippingMethod}`);
            lines.push(`💳 *Pago:* ${ord.paymentMethod}`);
            if (ord.notes) lines.push(`📝 *Notas:* ${ord.notes}`);
            lines.push(`\n*Artículos:*`);
            (ord.products || []).forEach((item, idx) => {
                lines.push(`${idx + 1}. *${item.name}*`);
                lines.push(`   Cantidad: ${item.qty} ud(s) · ${(item.price * item.qty).toFixed(2)}€`);
            });
            lines.push(`\n---------------------------------`);
            if (ord.couponCode && ord.couponDiscount > 0) {
                lines.push(`🎟️ Cupón (${ord.couponCode}): *-${Number(ord.couponDiscount).toFixed(2)}€*`);
            }
            lines.push(`🚚 Envío: *${ord.shippingCost === 0 ? 'GRATIS' : `${Number(ord.shippingCost).toFixed(2)}€`}*`);
            lines.push(`💰 *TOTAL A PAGAR: ${Number(ord.totalAmount).toFixed(2)}€*`);
            lines.push(`---------------------------------`);

            const phone = this.getWhatsAppPhone();
            const url = `https://api.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(lines.join('\n'))}`;
            window.open(url, '_blank');
            this.showToast(`¡Pedido ${ord.id} registrado! Abriendo WhatsApp 🎾`);
        }

        checkoutWhatsApp() {
            const summary = TiendaService.getCartSummary();
            const cart = summary.cart || [];
            if (cart.length === 0) {
                this.showToast('Tu cesta de compra está vacía');
                return;
            }

            const appliedCoupon = TiendaView.appliedCoupon || null;
            let couponDiscount = 0;
            if (appliedCoupon && appliedCoupon.rate) {
                couponDiscount = Math.round(summary.subtotal * appliedCoupon.rate * 100) / 100;
            }
            const finalTotal = Math.max(0, Math.round((summary.subtotal - couponDiscount + summary.shippingCost) * 100) / 100);

            const lines = [];
            lines.push(`🎾 *NUEVO PEDIDO - TIENDA SOMOSPADEL BCN* 🎾\n`);
            lines.push(`¡Hola equipo de SomosPadel Barcelona! Deseo tramitar el siguiente pedido:\n`);

            cart.forEach((item, idx) => {
                const varSuffix = item.variantName ? ` [${item.variantName}]` : '';
                lines.push(`${idx + 1}. *${item.name}${varSuffix}* (${item.brand})`);
                lines.push(`   Cantidad: ${item.qty} ud(s) · ${(item.price * item.qty).toFixed(2)}€`);
            });

            lines.push(`\n---------------------------------`);
            lines.push(`📦 Subtotal: *${summary.subtotal.toFixed(2)}€*`);
            if (appliedCoupon && couponDiscount > 0) {
                lines.push(`🎟️ Cupón aplicado (${appliedCoupon.code}): *- ${couponDiscount.toFixed(2)}€*`);
            }
            lines.push(`🚚 Gastos de envío: *${summary.shippingCost === 0 ? 'GRATIS' : `${summary.shippingCost.toFixed(2)}€`}*`);
            lines.push(`💰 *TOTAL A PAGAR: ${finalTotal.toFixed(2)}€*`);
            lines.push(`---------------------------------\n`);
            lines.push(`👤 *Mis Datos de Entrega:*`);
            lines.push(`- Nombre y Apellidos: `);
            lines.push(`- Teléfono de contacto: `);
            lines.push(`- Recogida en pistas o dirección: `);

            const msgText = lines.join('\n');
            const phone = this.getWhatsAppPhone();
            const url = `https://api.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(msgText)}`;

            window.open(url, '_blank');
            this.showToast('Abriendo WhatsApp para tramitar tu pedido 🎾');
        }

        consultWhatsApp(productName = '') {
            let text = `¡Hola equipo de SomosPadel Barcelona! 🎾 Deseo resolver una duda y consultar sobre material de la tienda.`;
            if (productName) {
                text = `¡Hola! 🎾 Tengo dudas sobre el producto: *${productName}*. ¿Me podéis asesorar?`;
            }
            const phone = this.getWhatsAppPhone();
            const url = `https://api.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(text)}`;
            window.open(url, '_blank');
            this.showToast('Conectando por WhatsApp 💬');
        }

        orderProductWhatsApp(productId) {
            const p = TiendaService.getProductById(productId);
            if (!p) {
                this.consultWhatsApp();
                return;
            }
            TiendaService.recordClick(productId);
            const phone = this.getWhatsAppPhone();
            const origin = (typeof window !== 'undefined' && window.location && window.location.origin && !window.location.origin.startsWith('file'))
                ? window.location.origin
                : 'https://somospadel.eu';
            const productDeepLink = `${origin}/tienda.html?producto=${p.id}`;

            let msg = `🎾 *CONSULTA / PEDIDO - TIENDA SOMOSPADEL BCN* 🎾\n\n`;
            msg += `¡Hola! Me interesa este producto de la tienda:\n\n`;
            msg += `📦 *Producto:* ${p.name}\n`;
            msg += `🏷️ *Marca:* ${p.brand}\n`;
            msg += `💰 *Precio:* ${Number(p.promoPrice || 0).toFixed(2)}€\n`;
            msg += `🔗 *Ver producto:* ${productDeepLink}\n\n`;
            msg += `¿Está disponible? ¡Gracias!`;

            const url = `https://api.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(msg)}`;
            window.open(url, '_blank');
            this.showToast('Abriendo WhatsApp de la tienda 💬');
        }

        handleRoleChange(role) {
            TiendaService.setCurrentRole(role);
            this.showToast(`Rol comercial cambiado a: ${role}`);
            TiendaView.render(this.containerId);
        }

        // ==========================================
        // MODALES DE PRODUCTOS Y DETALLES (EXPERIENCIA LUXURY APP)
        // ==========================================
        openProductModal(productId) {
            const product = TiendaService.getProductById(productId);
            if (!product) return;

            this.currentModalProduct = product;
            this.currentGalleryIndex = 0;
            this.currentModalQty = 1;
            this.currentModalVariant = product.variants && product.variants.length ? product.variants[0] : null;
            this.activeDetailTab = 'rendimiento';
            this.isModalOpen = true;

            // Bloquear scroll del fondo
            if (typeof document !== 'undefined' && document.body) {
                document.body.classList.add('sp-modal-open');
                document.body.style.overflow = 'hidden';
            }

            // Integración con historial del navegador (para botón retroceder de Android/móvil)
            try {
                if (window.history && window.history.pushState) {
                    window.history.pushState({ spModal: 'product', productId }, '', '#tienda?producto=' + encodeURIComponent(productId));
                }
            } catch (e) {}

            const root = document.getElementById('sp-tienda-modal-root');
            if (root) {
                root.innerHTML = TiendaView.renderProductModal(productId, {
                    currentQty: this.currentModalQty,
                    currentVariant: this.currentModalVariant,
                    activeTab: this.activeDetailTab,
                    galleryIndex: this.currentGalleryIndex
                });
            }
        }

        closeModal(triggerHistory = true) {
            this.isModalOpen = false;
            this.isLightboxOpen = false;
            this.currentModalProduct = null;

            if (typeof document !== 'undefined' && document.body) {
                document.body.classList.remove('sp-modal-open');
                document.body.style.overflow = '';
            }

            const root = document.getElementById('sp-tienda-modal-root');
            if (root) {
                root.innerHTML = '';
            }

            if (triggerHistory) {
                try {
                    if (window.location.hash.includes('producto=')) {
                        window.history.replaceState(null, '', window.location.pathname + '#tienda');
                    }
                } catch (e) {}
            }
        }

        setGalleryImage(index) {
            if (!this.currentModalProduct) return;
            const gallery = this.currentModalProduct.gallery && this.currentModalProduct.gallery.length ? this.currentModalProduct.gallery : [this.currentModalProduct.image];
            if (index < 0 || index >= gallery.length) return;
            
            this.currentGalleryIndex = index;
            const mainImg = document.getElementById('sp-detail-main-img');
            if (mainImg) {
                mainImg.src = gallery[index];
            }
            const counterEl = document.getElementById('sp-gal-curr-idx');
            if (counterEl) {
                counterEl.textContent = index + 1;
            }
            // Actualizar botones de miniaturas
            const thumbBtns = document.querySelectorAll('.sp-gal-thumb-btn');
            thumbBtns.forEach((btn, i) => {
                if (i === index) btn.classList.add('active');
                else btn.classList.remove('active');
            });

            // Actualizar puntos táctiles de galería (Mobile Dots)
            const dotBtns = document.querySelectorAll('.sp-gallery-dot');
            dotBtns.forEach((dot, i) => {
                if (i === index) dot.classList.add('active');
                else dot.classList.remove('active');
            });
        }

        prevGalleryImage() {
            if (!this.currentModalProduct) return;
            const gallery = this.currentModalProduct.gallery && this.currentModalProduct.gallery.length ? this.currentModalProduct.gallery : [this.currentModalProduct.image];
            const nextIdx = (this.currentGalleryIndex - 1 + gallery.length) % gallery.length;
            this.setGalleryImage(nextIdx);
        }

        nextGalleryImage() {
            if (!this.currentModalProduct) return;
            const gallery = this.currentModalProduct.gallery && this.currentModalProduct.gallery.length ? this.currentModalProduct.gallery : [this.currentModalProduct.image];
            const nextIdx = (this.currentGalleryIndex + 1) % gallery.length;
            this.setGalleryImage(nextIdx);
        }

        openLightbox() {
            if (!this.currentModalProduct) return;
            const gallery = this.currentModalProduct.gallery && this.currentModalProduct.gallery.length ? this.currentModalProduct.gallery : [this.currentModalProduct.image];
            const currentImg = gallery[this.currentGalleryIndex] || gallery[0];
            const lightbox = document.getElementById('sp-lightbox-root');
            if (lightbox) {
                this.isLightboxOpen = true;
                lightbox.style.display = 'flex';
                lightbox.className = 'sp-lightbox-overlay';
                lightbox.innerHTML = `
                    <div class="sp-lightbox-content" onclick="event.stopPropagation()">
                        <button type="button" class="sp-lightbox-close" onclick="window.TiendaController && window.TiendaController.closeLightbox()" title="Cerrar ampliación">
                            <i class="fas fa-xmark"></i>
                        </button>
                        <img src="${currentImg}" class="sp-lightbox-img" alt="${this.escapeHtml(this.currentModalProduct.name)}">
                        <div class="sp-lightbox-caption">
                            <span>${this.escapeHtml(this.currentModalProduct.name)}</span>
                            <span>Foto ${this.currentGalleryIndex + 1} de ${gallery.length}</span>
                        </div>
                    </div>
                `;
                lightbox.onclick = () => this.closeLightbox();
            }
        }

        closeLightbox() {
            this.isLightboxOpen = false;
            const lightbox = document.getElementById('sp-lightbox-root');
            if (lightbox) {
                lightbox.style.display = 'none';
                lightbox.innerHTML = '';
            }
        }

        changeModalQty(delta) {
            const newQty = Math.max(1, Math.min(20, (this.currentModalQty || 1) + delta));
            this.currentModalQty = newQty;
            
            const qtyVal = document.getElementById('sp-modal-qty-val');
            if (qtyVal) qtyVal.textContent = newQty;
            
            this._updateModalPricing();
        }

        selectModalVariant(variantId) {
            if (!this.currentModalProduct || !this.currentModalProduct.variants) return;
            const variant = this.currentModalProduct.variants.find(v => v.id === variantId);
            if (!variant) return;

            this.currentModalVariant = variant;
            
            // Actualizar nombre de variante seleccionada
            const nameEl = document.getElementById('sp-modal-variant-name');
            if (nameEl) nameEl.textContent = variant.name;

            // Actualizar clases activas en chips
            document.querySelectorAll('.sp-variant-chip').forEach(btn => {
                if (btn.getAttribute('data-vid') === variantId) btn.classList.add('active');
                else btn.classList.remove('active');
            });

            this._updateModalPricing();
        }

        _updateModalPricing() {
            if (!this.currentModalProduct) return;
            const activePrice = this.currentModalVariant ? this.currentModalVariant.price : this.currentModalProduct.promoPrice;
            const activeOriginal = (this.currentModalVariant && this.currentModalVariant.originalPrice) ? this.currentModalVariant.originalPrice : this.currentModalProduct.originalPrice;
            const discount = activeOriginal > activePrice ? Math.round(((activeOriginal - activePrice) / activeOriginal) * 100) : 0;
            const savings = (activeOriginal - activePrice).toFixed(2);
            const total = (activePrice * (this.currentModalQty || 1)).toFixed(2);

            const priceDisplay = document.getElementById('sp-modal-price-display');
            if (priceDisplay) priceDisplay.textContent = activePrice.toFixed(2) + '€';

            const origDisplay = document.getElementById('sp-modal-original-price');
            if (origDisplay) origDisplay.textContent = activeOriginal.toFixed(2) + '€';

            const savingsDisplay = document.getElementById('sp-modal-savings-pill');
            if (savingsDisplay) {
                if (activeOriginal > activePrice) {
                    savingsDisplay.style.display = 'inline-flex';
                    savingsDisplay.textContent = `Ahorras ${savings}€ (-${discount}%)`;
                } else {
                    savingsDisplay.style.display = 'none';
                }
            }

            const bottomVal = document.getElementById('sp-bottom-total-val');
            if (bottomVal) bottomVal.textContent = total + '€';

            const bottomQtyTxt = document.getElementById('sp-bottom-qty-subtxt');
            if (bottomQtyTxt) {
                const q = this.currentModalQty || 1;
                bottomQtyTxt.textContent = `(${q} ud${q > 1 ? 's' : ''})`;
            }
        }

        switchDetailTab(tabId) {
            this.activeDetailTab = tabId;
            // Actualizar botones de pestañas
            document.querySelectorAll('.sp-tab-nav-btn').forEach(btn => {
                if (btn.getAttribute('data-tab') === tabId) btn.classList.add('active');
                else btn.classList.remove('active');
            });
            // Actualizar paneles
            document.querySelectorAll('.sp-tab-panel').forEach(panel => {
                if (panel.id === `sp-panel-${tabId}`) panel.classList.add('active');
                else panel.classList.remove('active');
            });
        }

        toggleFavorite(productId) {
            const isFav = TiendaService.toggleFavorite(productId);
            const favBtn = document.getElementById(`sp-fav-btn-${productId}`);
            if (favBtn) {
                if (isFav) {
                    favBtn.classList.add('is-fav');
                    favBtn.innerHTML = '<i class="fas fa-heart text-danger"></i>';
                    favBtn.classList.add('heart-bounce');
                    setTimeout(() => favBtn.classList.remove('heart-bounce'), 600);
                } else {
                    favBtn.classList.remove('is-fav');
                    favBtn.innerHTML = '<i class="far fa-heart"></i>';
                }
            }
            const cardBtn = document.getElementById(`sp-card-fav-${productId}`);
            if (cardBtn) {
                cardBtn.classList.toggle('is-fav', isFav);
                cardBtn.innerHTML = isFav ? '<i class="fas fa-heart"></i>' : '<i class="far fa-heart"></i>';
            }
            const countPill = document.getElementById('sp-fav-count-pill');
            if (countPill && TiendaService.getFavorites) {
                countPill.textContent = TiendaService.getFavorites().length;
            }
            if (TiendaView.onlyFavorites) {
                const grid = document.getElementById('sp-products-grid');
                if (grid) grid.innerHTML = TiendaView.renderProductCards();
                const countEl = document.getElementById('sp-products-count');
                if (countEl) countEl.textContent = TiendaView.getFilteredProducts().length;
            }
            this.showToast(isFav ? '¡Guardado en tus favoritos de SomosPadel! ❤️' : 'Eliminado de tus favoritos');
        }

        addModalToCart() {
            if (!this.currentModalProduct) return;
            const qty = this.currentModalQty || 1;
            const variant = this.currentModalVariant || null;
            const ok = TiendaService.addToCart(this.currentModalProduct.id, qty, variant);
            if (ok) {
                const btn = document.getElementById('sp-btn-add-modal');
                if (btn) {
                    btn.classList.add('sp-btn-added-success');
                    btn.innerHTML = '<i class="fas fa-check"></i> <span>¡Añadido a la Cesta!</span>';
                    setTimeout(() => {
                        if (btn) {
                            btn.classList.remove('sp-btn-added-success');
                            btn.innerHTML = '<i class="fas fa-cart-shopping"></i> <span>Añadir a la Cesta</span>';
                        }
                    }, 1600);
                }
                this.updateHeaderCartBadge();
                const detailBadge = document.getElementById('sp-detail-cart-badge');
                if (detailBadge) {
                    const s = TiendaService.getCartSummary();
                    detailBadge.textContent = s.count || 0;
                }
                const varTxt = variant && variant.name ? ` (${variant.name})` : '';
                this.showToast(`¡${this.currentModalProduct.name}${varTxt} añadido a tu cesta! 🛒`);
            } else {
                this.showToast('Este producto está agotado temporalmente');
            }
        }

        orderModalWhatsApp() {
            if (!this.currentModalProduct) return;
            const p = this.currentModalProduct;
            const qty = this.currentModalQty || 1;
            const variant = this.currentModalVariant;
            const unitPrice = variant ? variant.price : p.promoPrice;
            const total = (unitPrice * qty).toFixed(2);

            const phone = this.getWhatsAppPhone();
            const productImageUrl = typeof TiendaService.getShareableImageUrl === 'function'
                ? TiendaService.getShareableImageUrl(p.image)
                : null;
            const origin = (typeof window !== 'undefined' && window.location && window.location.origin && !window.location.origin.startsWith('file'))
                ? window.location.origin
                : 'https://somospadel.eu';
            const productDeepLink = `${origin}/tienda.html?producto=${p.id}`;

            let msg = `🎾 *CONSULTA / PEDIDO - SOMOSPADEL BCN* 🎾\n\n`;
            msg += `¡Hola equipo de SomosPadel Barcelona! Deseo pedir el siguiente producto:\n\n`;
            msg += `📦 *Producto:* ${p.name}\n`;
            msg += `🏷️ *Marca:* ${p.brand}\n`;
            if (variant) {
                msg += `⚙️ *Opción/Formato:* ${variant.name}\n`;
            }
            msg += `🔢 *Cantidad:* ${qty} ud(s)\n`;
            msg += `💰 *Precio Unitario:* ${Number(unitPrice || 0).toFixed(2)}€\n`;
            msg += `💎 *TOTAL A PAGAR:* ${total}€\n\n`;
            if (productImageUrl) {
                msg += `📸 *Foto del producto:*\n${productImageUrl}\n\n`;
            }
            msg += `🔗 *Ver producto en Tienda:*\n${productDeepLink}\n\n`;
            msg += `¿Está disponible para recogida en mi próxima americana o para envío? ¡Gracias!`;

            // De manera asíncrona (sin bloquear), intentar copiar la imagen al portapapeles
            if (typeof navigator !== 'undefined' && navigator.clipboard && window.ClipboardItem && typeof TiendaService.getProductImageFile === 'function') {
                TiendaService.getProductImageFile(p).then(file => {
                    if (file && navigator.clipboard.write) {
                        navigator.clipboard.write([
                            new ClipboardItem({ [file.type]: file })
                        ]).catch(() => {});
                    }
                }).catch(() => {});
            }

            const url = `https://api.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(msg)}`;
            window.open(url, '_blank');
            this.showToast('Abriendo WhatsApp con tu pedido y la foto del producto 🎾');
        }

        escapeHtml(str) {
            if (!str) return '';
            return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
        }

        handleExternalClick(productId) {
            TiendaService.recordClick(productId);
            this.showToast('Redirigiendo a tienda oficial colaboradora...');
        }

        // ==========================================
        // COMPARTIR EN REDES SOCIALES
        // ==========================================
        async shareWhatsApp(productId) {
            const payload = TiendaService.getSharePayload(productId);
            if (!payload) return;

            TiendaService.recordClick(productId);

            // Intentar compartir con archivo físico nativo en navegadores compatibles (móviles / Web Share API Level 2)
            if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
                try {
                    let imageFile = null;
                    if (typeof TiendaService.getProductImageFile === 'function') {
                        imageFile = await TiendaService.getProductImageFile(payload.product);
                    }

                    if (imageFile && navigator.canShare && navigator.canShare({ files: [imageFile] })) {
                        await navigator.share({
                            title: `${payload.product.brand} - ${payload.product.name}`,
                            text: payload.textWhatsApp,
                            files: [imageFile]
                        });
                        this.showToast('¡Compartido con foto exitosamente! 🎾');
                        return;
                    }
                } catch (err) {
                    if (err && err.name === 'AbortError') {
                        // El usuario canceló la hoja de compartir nativa
                        return;
                    }
                    console.warn('[TiendaController] navigator.share con archivo no completado, recurriendo a enlace directo:', err);
                }
            }

            // Fallback (Desktop, navegadores sin canShare de archivos o error):
            // Intenta copiar la imagen al portapapeles y abre WhatsApp Web / App
            if (typeof navigator !== 'undefined' && navigator.clipboard && window.ClipboardItem && typeof TiendaService.getProductImageFile === 'function') {
                TiendaService.getProductImageFile(payload.product).then(file => {
                    if (file && navigator.clipboard.write) {
                        navigator.clipboard.write([
                            new ClipboardItem({ [file.type]: file })
                        ]).catch(() => {});
                    }
                }).catch(() => {});
            }

            const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(payload.textWhatsApp)}`;
            window.open(url, '_blank');
            this.showToast('Abriendo WhatsApp para compartir oferta con foto 🎾');
        }

        shareInstagram(productId) {
            const payload = TiendaService.getSharePayload(productId);
            if (!payload) return;

            TiendaService.recordClick(productId);
            // Copiar texto formateado listo para stories / bio
            if (navigator.clipboard) {
                navigator.clipboard.writeText(payload.textInstagram).then(() => {
                    this.showToast('¡Texto y enlace copiados para tu Instagram Story / Post! 📸');
                }).catch(() => {
                    this.showToast('Enlace listo para Instagram 📸');
                });
            } else {
                this.showToast('Enlace listo para Instagram 📸');
            }
            window.open('https://www.instagram.com', '_blank');
        }

        shareFacebook(productId) {
            const payload = TiendaService.getSharePayload(productId);
            if (!payload) return;

            TiendaService.recordClick(productId);
            window.open(payload.facebookUrl, '_blank', 'width=600,height=500');
            this.showToast('Abriendo Facebook para compartir producto 🎾');
        }

        copyProductLink(productId) {
            const payload = TiendaService.getSharePayload(productId);
            if (!payload) return;

            if (navigator.clipboard) {
                navigator.clipboard.writeText(payload.productDeepLink).then(() => {
                    this.showToast('¡Enlace de producto copiado al portapapeles!');
                });
            } else {
                this.showToast(`Enlace: ${payload.productDeepLink}`);
            }
        }

        copyCoupon(code) {
            if (navigator.clipboard) {
                navigator.clipboard.writeText(code).then(() => {
                    this.showToast(`¡Cupón "${code}" copiado al portapapeles! 🎟️`);
                });
            } else {
                this.showToast(`Cupón: ${code}`);
            }
        }

        // ==========================================
        // GESTIÓN DE PRODUCTOS Y PROVEEDORES
        // ==========================================
        openCreateProductModal() {
            const root = document.getElementById('sp-tienda-modal-root');
            if (root) {
                root.innerHTML = TiendaView.renderProductFormModal(null);
            }
        }

        openCreatePartnerModal() {
            const root = document.getElementById('sp-tienda-modal-root');
            if (root) {
                root.innerHTML = TiendaView.renderPartnerFormModal(null);
            }
        }

        openEditPartnerModal(partnerId) {
            const root = document.getElementById('sp-tienda-modal-root');
            if (root) {
                root.innerHTML = TiendaView.renderPartnerFormModal(partnerId);
            }
        }

        saveProductForm(e, productId) {
            e.preventDefault();
            const form = e.target;

            let partnerId = form.partnerId ? form.partnerId.value : '';
            const customPartnerName = form.customPartnerName ? form.customPartnerName.value.trim() : '';

            if (partnerId === '__custom__' || (customPartnerName && partnerId === '__custom__')) {
                if (!customPartnerName) {
                    alert('Por favor, introduce el nombre del nuevo proveedor.');
                    const inp = document.getElementById('sp-view-custom-partner-input');
                    if (inp) inp.focus();
                    return;
                }
                const pt = TiendaService.getOrCreatePartner(customPartnerName);
                partnerId = pt ? pt.id : partnerId;
            } else if (customPartnerName && !partnerId) {
                const pt = TiendaService.getOrCreatePartner(customPartnerName);
                partnerId = pt ? pt.id : partnerId;
            }

            const productData = {
                id: productId || null,
                name: form.name.value,
                brand: form.brand.value,
                category: form.category.value,
                originalPrice: parseFloat(form.originalPrice.value) || 0,
                promoPrice: parseFloat(form.promoPrice.value) || 0,
                partnerId: partnerId,
                externalLink: form.externalLink.value,
                image: form.image.value,
                description: form.description.value,
                badges: ['Recomendado por SomosPadel'],
                featured: true
            };

            TiendaService.saveProduct(productData);
            this.closeModal();
            this.showToast('Producto guardado correctamente en la Tienda 🎾');
            TiendaView.render(this.containerId);
        }

        async handleProductImageUpload(inputEl, inputTargetId = 'sp-view-product-img-input', previewImgId = 'sp-view-product-img-preview') {
            if (!inputEl.files || !inputEl.files[0]) return;
            const file = inputEl.files[0];
            if (!file.type.startsWith('image/')) {
                alert('Por favor selecciona un archivo de imagen válido (JPG, PNG, WEBP).');
                return;
            }
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    const MAX_DIM = 1000;
                    let width = img.width;
                    let height = img.height;
                    if (width > height) {
                        if (width > MAX_DIM) {
                            height = Math.round(height * (MAX_DIM / width));
                            width = MAX_DIM;
                        }
                    } else {
                        if (height > MAX_DIM) {
                            width = Math.round(width * (MAX_DIM / height));
                            height = MAX_DIM;
                        }
                    }
                    canvas.width = width;
                    canvas.height = height;
                    const ctx = canvas.getContext('2d');
                    ctx.fillStyle = '#ffffff';
                    ctx.fillRect(0, 0, width, height);
                    ctx.drawImage(img, 0, 0, width, height);
                    const dataUrl = canvas.toDataURL('image/jpeg', 0.84);
                    const target = document.getElementById(inputTargetId);
                    if (target) target.value = dataUrl;
                    const preview = document.getElementById(previewImgId);
                    if (preview) {
                        preview.src = dataUrl;
                        preview.style.display = 'block';
                    }
                    if (window.TiendaController) {
                        window.TiendaController.showToast('📸 Foto optimizada y cargada');
                    }
                };
                img.src = e.target.result;
            };
            reader.readAsDataURL(file);
        }

        savePartnerForm(e, partnerId) {
            e.preventDefault();
            const form = e.target;
            const partnerData = {
                id: partnerId || null,
                name: form.name.value,
                logoText: form.logoText.value.toUpperCase() || 'SP',
                contactPerson: form.contactPerson.value,
                phone: form.phone.value,
                email: form.email.value,
                web: form.web.value,
                agreementType: form.agreementType.value,
                agreedCommission: form.agreedCommission.value,
                renewalDate: form.renewalDate.value,
                internalNotes: form.internalNotes.value
            };

            TiendaService.savePartner(partnerData);
            this.closeModal();
            this.showToast('Proveedor guardado correctamente');
            TiendaView.render(this.containerId);
        }

        handlePartnerSelectChange(selectEl) {
            if (selectEl.value === '__custom__') {
                this.toggleCustomPartner(true);
            } else {
                const wrap = document.getElementById('sp-view-custom-partner-wrap');
                if (wrap) wrap.style.display = 'none';
                const input = document.getElementById('sp-view-custom-partner-input');
                if (input) input.value = '';
            }
        }

        toggleCustomPartner(show) {
            const wrap = document.getElementById('sp-view-custom-partner-wrap');
            const input = document.getElementById('sp-view-custom-partner-input');
            const select = document.getElementById('sp-view-partner-select');
            if (wrap) {
                wrap.style.display = show ? 'block' : 'none';
                if (show) {
                    if (select) select.value = '__custom__';
                    if (input) setTimeout(() => input.focus(), 60);
                } else {
                    if (select && select.value === '__custom__') select.selectedIndex = 0;
                    if (input) input.value = '';
                }
            }
        }

        simulateConversionPrompt() {
            const products = TiendaService.getProducts();
            if (!products.length) return;
            const p = products[0];
            TiendaService.recordConversion(p.id, p.promoPrice);
            this.showToast(`¡Venta de prueba registrada para ${p.name}! Comisión calculada y sumada.`);
            TiendaView.render(this.containerId);
        }

        showToast(message) {
            if (window.NotificationService && typeof window.NotificationService.showToast === 'function') {
                window.NotificationService.showToast(message, 'success');
            } else if (window.PlayerView?.haptic) {
                window.PlayerView.haptic(20);
                this.renderInlineToast(message);
            } else {
                this.renderInlineToast(message);
            }
        }

        renderInlineToast(msg) {
            const existing = document.getElementById('sp-tienda-toast');
            if (existing) existing.remove();

            const toast = document.createElement('div');
            toast.id = 'sp-tienda-toast';
            toast.style.cssText = `
                position: fixed;
                bottom: 90px;
                left: 50%;
                transform: translateX(-50%);
                background: #111827;
                border: 1.5px solid #CCFF00;
                color: #fff;
                padding: 12px 20px;
                border-radius: 14px;
                font-size: 0.85rem;
                font-weight: 800;
                box-shadow: 0 10px 25px rgba(0,0,0,0.6);
                z-index: 100000;
                display: flex;
                align-items: center;
                gap: 10px;
                animation: fadeIn 0.2s ease;
            `;
            toast.innerHTML = `<i class="fas fa-circle-check" style="color: #CCFF00;"></i> <span>${msg}</span>`;
            document.body.appendChild(toast);
            setTimeout(() => toast.remove(), 3200);
        }

        destroy() {
            this.closeModal();
        }
    }

    return new TiendaControllerClass();
}));
