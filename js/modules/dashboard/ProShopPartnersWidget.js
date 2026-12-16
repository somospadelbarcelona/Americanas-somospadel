/**
 * ProShopPartnersWidget.js
 * Escaparate editorial limpio para la Home (Dashboard):
 *  1) Mini-carrusel "Pro Shop SomosPadel" conectado a TiendaService
 *  2) Banda "Partners & Patrocinadores Oficiales" con modal de ventajas y enlace a dossier_patrocinadores.html
 *
 * Diseñado para maximizar visibilidad y conversión con 0 botones extra en barras de navegación.
 */
(function () {
    const PARTNER_PALETTES = [
        { bg: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)', accent: '#CCFF00', text: '#FFFFFF' },
        { bg: 'linear-gradient(135deg, #064E3B 0%, #059669 100%)', accent: '#A7F3D0', text: '#FFFFFF' },
        { bg: 'linear-gradient(135deg, #1E3A8A 0%, #2563EB 100%)', accent: '#BAE6FD', text: '#FFFFFF' },
        { bg: 'linear-gradient(135deg, #312E81 0%, #4F46E5 100%)', accent: '#E0E7FF', text: '#FFFFFF' },
        { bg: 'linear-gradient(135deg, #7C2D12 0%, #EA580C 100%)', accent: '#FED7AA', text: '#FFFFFF' }
    ];

    function escapeHtml(str) {
        if (str === null || str === undefined) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function formatPrice(val) {
        const num = Number(val);
        if (!Number.isFinite(num)) return '--';
        return num.toFixed(2).replace('.', ',') + ' €';
    }

    class ProShopPartnersWidgetClass {
        constructor() {
            this.containerId = 'proshop-partners-widget-root';
            this._stylesInjected = false;
            this._keyHandler = null;

            if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
                window.addEventListener('sp-tienda-synced', () => {
                    const el = document.getElementById(this.containerId);
                    if (el && (!window.Router || !window.Router.currentRoute || window.Router.currentRoute === 'dashboard')) {
                        this.render(this.containerId);
                    }
                });
            }
        }

        injectStyles() {
            if (this._stylesInjected || document.getElementById('sp-proshop-partners-styles')) {
                this._stylesInjected = true;
                return;
            }
            const style = document.createElement('style');
            style.id = 'sp-proshop-partners-styles';
            style.textContent = `
                .sp-ps-section {
                    display: flex;
                    flex-direction: column;
                    gap: 18px;
                    font-family: 'Inter', 'Outfit', -apple-system, BlinkMacSystemFont, sans-serif;
                }
                .sp-ps-card-wrap {
                    background: #ffffff;
                    border: 1px solid #e5e7eb;
                    border-radius: 22px;
                    padding: 18px 16px 16px;
                    box-shadow: 0 4px 16px rgba(15, 23, 42, 0.035);
                }
                .sp-ps-header {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 10px;
                    margin-bottom: 14px;
                }
                .sp-ps-title-group {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    min-width: 0;
                }
                .sp-ps-icon-box {
                    width: 34px;
                    height: 34px;
                    border-radius: 11px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    flex-shrink: 0;
                    font-size: 0.9rem;
                }
                .sp-ps-icon-shop {
                    background: rgba(16, 185, 129, 0.12);
                    color: #059669;
                    border: 1px solid rgba(16, 185, 129, 0.2);
                }
                .sp-ps-icon-partner {
                    background: rgba(15, 23, 42, 0.07);
                    color: #0f172a;
                    border: 1px solid rgba(15, 23, 42, 0.12);
                }
                .sp-ps-title {
                    margin: 0;
                    font-family: 'Outfit', sans-serif;
                    font-size: 0.92rem;
                    font-weight: 900;
                    color: #0f172a;
                    letter-spacing: -0.2px;
                    line-height: 1.15;
                }
                .sp-ps-subtitle {
                    margin: 2px 0 0;
                    font-size: 0.72rem;
                    font-weight: 600;
                    color: #64748b;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }
                .sp-ps-cta-pill {
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    background: #f8fafc;
                    color: #0f172a;
                    border: 1.5px solid #e2e8f0;
                    border-radius: 999px;
                    padding: 6px 11px;
                    font-size: 0.7rem;
                    font-weight: 800;
                    cursor: pointer;
                    flex-shrink: 0;
                    text-decoration: none;
                    transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
                }
                .sp-ps-cta-pill:hover,
                .sp-ps-cta-pill:focus-visible {
                    background: #0f172a;
                    color: #ccff00;
                    border-color: #0f172a;
                    outline: none;
                }
                .sp-ps-track {
                    display: flex;
                    gap: 12px;
                    overflow-x: auto;
                    scroll-snap-type: x mandatory;
                    padding: 2px 2px 6px;
                    margin: 0 -2px;
                    -webkit-overflow-scrolling: touch;
                    scrollbar-width: none;
                }
                .sp-ps-track::-webkit-scrollbar { display: none; }

                /* Tarjeta compacta de producto */
                .sp-ps-prod-card {
                    width: 162px;
                    min-width: 162px;
                    scroll-snap-align: start;
                    background: #ffffff;
                    border: 1px solid #e2e8f0;
                    border-radius: 16px;
                    overflow: hidden;
                    display: flex;
                    flex-direction: column;
                    cursor: pointer;
                    text-align: left;
                    padding: 0;
                    transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
                }
                .sp-ps-prod-card:hover,
                .sp-ps-prod-card:focus-visible {
                    transform: translateY(-2px);
                    box-shadow: 0 10px 22px -8px rgba(15, 23, 42, 0.14);
                    border-color: #cbd5e1;
                    outline: 2px solid #10b981;
                    outline-offset: 1px;
                }
                .sp-ps-prod-media {
                    position: relative;
                    width: 100%;
                    height: 112px;
                    background: #f8fafc;
                    overflow: hidden;
                }
                .sp-ps-prod-media img {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                    display: block;
                }
                .sp-ps-prod-badge {
                    position: absolute;
                    top: 8px;
                    left: 8px;
                    font-size: 0.62rem;
                    font-weight: 900;
                    padding: 3px 7px;
                    border-radius: 7px;
                    letter-spacing: 0.3px;
                    line-height: 1;
                }
                .sp-ps-badge-discount {
                    background: #0f172a;
                    color: #ccff00;
                }
                .sp-ps-badge-top {
                    background: rgba(16, 185, 129, 0.94);
                    color: #ffffff;
                }
                .sp-ps-prod-body {
                    padding: 10px 10px 11px;
                    display: flex;
                    flex-direction: column;
                    flex: 1;
                    gap: 4px;
                }
                .sp-ps-prod-brand {
                    font-size: 0.62rem;
                    font-weight: 800;
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                    color: #059669;
                }
                .sp-ps-prod-name {
                    font-size: 0.78rem;
                    font-weight: 800;
                    color: #0f172a;
                    line-height: 1.25;
                    display: -webkit-box;
                    -webkit-line-clamp: 2;
                    -webkit-box-orient: vertical;
                    overflow: hidden;
                    min-height: 2.5em;
                }
                .sp-ps-prod-price-row {
                    margin-top: auto;
                    padding-top: 4px;
                    display: flex;
                    align-items: baseline;
                    gap: 6px;
                }
                .sp-ps-prod-price {
                    font-family: 'Outfit', sans-serif;
                    font-size: 0.92rem;
                    font-weight: 900;
                    color: #0f172a;
                }
                .sp-ps-prod-old {
                    font-size: 0.68rem;
                    font-weight: 600;
                    color: #94a3b8;
                    text-decoration: line-through;
                }

                /* Banda Partners Oficiales */
                .sp-ps-partner-chip {
                    min-width: 176px;
                    max-width: 210px;
                    scroll-snap-align: start;
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    padding: 10px 12px;
                    background: #f8fafc;
                    border: 1px solid #e2e8f0;
                    border-radius: 15px;
                    cursor: pointer;
                    text-align: left;
                    transition: all 0.2s ease;
                    flex-shrink: 0;
                }
                .sp-ps-partner-chip:hover,
                .sp-ps-partner-chip:focus-visible {
                    background: #ffffff;
                    border-color: #0f172a;
                    transform: translateY(-1px);
                    box-shadow: 0 8px 18px -8px rgba(15, 23, 42, 0.14);
                    outline: none;
                }
                .sp-ps-partner-avatar {
                    width: 40px;
                    height: 40px;
                    border-radius: 12px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-family: 'Outfit', sans-serif;
                    font-weight: 900;
                    font-size: 0.85rem;
                    letter-spacing: 0.5px;
                    flex-shrink: 0;
                    overflow: hidden;
                }
                .sp-ps-partner-avatar img {
                    width: 100%;
                    height: 100%;
                    object-fit: contain;
                    background: #ffffff;
                    padding: 3px;
                }
                .sp-ps-partner-info {
                    min-width: 0;
                    display: flex;
                    flex-direction: column;
                    gap: 2px;
                }
                .sp-ps-partner-name {
                    font-size: 0.78rem;
                    font-weight: 800;
                    color: #0f172a;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }
                .sp-ps-partner-role {
                    font-size: 0.65rem;
                    font-weight: 600;
                    color: #64748b;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }
                .sp-ps-dossier-bar {
                    margin-top: 12px;
                    padding-top: 12px;
                    border-top: 1px dashed #e2e8f0;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 10px;
                    flex-wrap: wrap;
                }
                .sp-ps-dossier-copy {
                    font-size: 0.73rem;
                    color: #475569;
                    font-weight: 600;
                    line-height: 1.35;
                }
                .sp-ps-dossier-link {
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    font-size: 0.72rem;
                    font-weight: 800;
                    color: #0f172a;
                    background: #ccff00;
                    border: 1px solid #a3e600;
                    padding: 6px 12px;
                    border-radius: 10px;
                    text-decoration: none;
                    transition: transform 0.15s ease, box-shadow 0.15s ease;
                    flex-shrink: 0;
                }
                .sp-ps-dossier-link:hover,
                .sp-ps-dossier-link:focus-visible {
                    transform: translateY(-1px);
                    box-shadow: 0 4px 12px rgba(163, 230, 0, 0.35);
                    outline: none;
                }

                /* Modal accesible de Partner */
                .sp-partner-modal-overlay {
                    position: fixed;
                    inset: 0;
                    z-index: 100050;
                    display: flex;
                    align-items: flex-end;
                    justify-content: center;
                    background: rgba(15, 23, 42, 0.55);
                    backdrop-filter: blur(6px);
                    -webkit-backdrop-filter: blur(6px);
                    padding: 16px;
                    animation: spPartnerFadeIn 0.2s ease-out;
                }
                @media (min-width: 640px) {
                    .sp-partner-modal-overlay { align-items: center; }
                }
                @keyframes spPartnerFadeIn {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }
                .sp-partner-modal-card {
                    width: 100%;
                    max-width: 440px;
                    background: #ffffff;
                    border-radius: 24px;
                    padding: 22px 20px 20px;
                    box-shadow: 0 24px 60px rgba(15, 23, 42, 0.28);
                    border: 1px solid #e2e8f0;
                    position: relative;
                }
                .sp-partner-modal-close {
                    position: absolute;
                    top: 16px;
                    right: 16px;
                    width: 34px;
                    height: 34px;
                    border-radius: 50%;
                    border: 1px solid #e2e8f0;
                    background: #f8fafc;
                    color: #334155;
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }
                .sp-partner-modal-close:hover { background: #e2e8f0; }
                .sp-partner-modal-head {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    padding-right: 36px;
                    margin-bottom: 14px;
                }
                .sp-partner-modal-benefit {
                    background: #f8fafc;
                    border: 1px solid #e2e8f0;
                    border-radius: 14px;
                    padding: 12px 14px;
                    margin-bottom: 16px;
                    font-size: 0.82rem;
                    color: #334155;
                    line-height: 1.45;
                }
                .sp-partner-modal-actions {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 10px;
                }
                .sp-partner-btn-primary {
                    background: #0f172a;
                    color: #ccff00;
                    border: none;
                    border-radius: 13px;
                    padding: 11px 12px;
                    font-weight: 850;
                    font-size: 0.78rem;
                    cursor: pointer;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    gap: 7px;
                    text-decoration: none;
                }
                .sp-partner-btn-secondary {
                    background: #f1f5f9;
                    color: #0f172a;
                    border: 1px solid #cbd5e1;
                    border-radius: 13px;
                    padding: 11px 12px;
                    font-weight: 800;
                    font-size: 0.78rem;
                    cursor: pointer;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    gap: 7px;
                    text-decoration: none;
                }
                .sp-ps-promos-wrap {
                    margin-top: 14px;
                    padding-top: 14px;
                    border-top: 1px dashed #e2e8f0;
                    display: flex;
                    flex-direction: column;
                    gap: 10px;
                }
                .sp-ps-promos-label {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    font-size: 0.72rem;
                    font-weight: 900;
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                    color: #0f172a;
                }
                .sp-ps-promo-card {
                    background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
                    color: #ffffff;
                    border-radius: 16px;
                    padding: 14px;
                    border: 1px solid rgba(204, 255, 0, 0.28);
                    display: flex;
                    flex-direction: column;
                    gap: 8px;
                    min-width: 268px;
                    max-width: 310px;
                    scroll-snap-align: start;
                    flex-shrink: 0;
                    box-sizing: border-box;
                }
                .sp-ps-promo-top {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 8px;
                }
                .sp-ps-promo-badge {
                    background: #ccff00;
                    color: #0f172a;
                    font-size: 0.62rem;
                    font-weight: 950;
                    padding: 3px 8px;
                    border-radius: 999px;
                    letter-spacing: 0.4px;
                    white-space: nowrap;
                }
                .sp-ps-promo-discount {
                    color: #4ade80;
                    font-size: 0.74rem;
                    font-weight: 900;
                    white-space: nowrap;
                }
                .sp-ps-promo-title {
                    margin: 0;
                    font-family: 'Outfit', sans-serif;
                    font-size: 0.94rem;
                    font-weight: 900;
                    color: #ffffff;
                    line-height: 1.2;
                }
                .sp-ps-promo-desc {
                    margin: 0;
                    font-size: 0.72rem;
                    color: #cbd5e1;
                    line-height: 1.38;
                    display: -webkit-box;
                    -webkit-line-clamp: 3;
                    -webkit-box-orient: vertical;
                    overflow: hidden;
                }
                .sp-ps-promo-footer {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 8px;
                    margin-top: 2px;
                    background: rgba(255, 255, 255, 0.08);
                    border: 1px dashed rgba(204, 255, 0, 0.4);
                    border-radius: 11px;
                    padding: 6px 8px;
                }
                .sp-ps-promo-code {
                    font-family: monospace;
                    font-size: 0.78rem;
                    font-weight: 900;
                    color: #ccff00;
                    overflow: hidden;
                    text-overflow: ellipsis;
                    white-space: nowrap;
                }
                .sp-ps-promo-cta {
                    background: #ccff00;
                    color: #0f172a;
                    border: none;
                    border-radius: 8px;
                    padding: 6px 10px;
                    font-size: 0.68rem;
                    font-weight: 900;
                    cursor: pointer;
                    display: inline-flex;
                    align-items: center;
                    gap: 5px;
                    white-space: nowrap;
                    flex-shrink: 0;
                }
                .sp-partner-coupon-box {
                    background: #0f172a;
                    color: #ffffff;
                    border-radius: 14px;
                    padding: 12px 14px;
                    margin-bottom: 16px;
                    border: 1px solid rgba(204, 255, 0, 0.35);
                    display: flex;
                    flex-direction: column;
                    gap: 8px;
                }
            `;
            document.head.appendChild(style);
            this._stylesInjected = true;
        }

        getFeaturedProducts(limit = 6) {
            if (!window.TiendaService || typeof window.TiendaService.getProducts !== 'function') {
                return [];
            }
            const isStoreOpen = typeof window.TiendaService.isStoreActive === 'function'
                ? window.TiendaService.isStoreActive()
                : true;
            if (!isStoreOpen) return [];

            const products = window.TiendaService.getProducts() || [];
            const available = products.filter(p => p && p.active !== false && (typeof p.stock !== 'number' || p.stock > 0));

            // Priorizar destacados y con mayor descuento real
            available.sort((a, b) => {
                const aFeat = a.featured ? 1 : 0;
                const bFeat = b.featured ? 1 : 0;
                if (aFeat !== bFeat) return bFeat - aFeat;
                const aDisc = (a.originalPrice && a.promoPrice && a.originalPrice > a.promoPrice)
                    ? (a.originalPrice - a.promoPrice) / a.originalPrice : 0;
                const bDisc = (b.originalPrice && b.promoPrice && b.originalPrice > b.promoPrice)
                    ? (b.originalPrice - b.promoPrice) / b.originalPrice : 0;
                return bDisc - aDisc;
            });

            return available.slice(0, limit);
        }

        getCollaboratorClubsList() {
            if (window.TiendaService && typeof window.TiendaService.getCollaboratorClubs === 'function') {
                const clubs = window.TiendaService.getCollaboratorClubs();
                return Array.isArray(clubs) ? clubs : [];
            }
            return [];
        }

        getPartnersList() {
            if (window.TiendaService && typeof window.TiendaService.getPartners === 'function') {
                const partners = window.TiendaService.getPartners();
                return Array.isArray(partners) ? partners : [];
            }
            return [];
        }

        getPromotionsList() {
            if (window.TiendaService && typeof window.TiendaService.getPromotions === 'function') {
                const promos = window.TiendaService.getPromotions();
                return Array.isArray(promos) ? promos : [];
            }
            return [];
        }

        copyCouponAndOpen(code, externalUrl = '', btnEl = null) {
            const cleanCode = String(code || '').trim();
            if (!cleanCode) return;

            try { window.PlayerView?.haptic?.(15); } catch (_) {}

            const onCopied = () => {
                if (btnEl) {
                    const orig = btnEl.dataset.origHtml || btnEl.innerHTML;
                    btnEl.dataset.origHtml = orig;
                    btnEl.innerHTML = '<i class="fas fa-check"></i> ¡Copiado!';
                    setTimeout(() => {
                        if (btnEl && btnEl.dataset.origHtml) btnEl.innerHTML = btnEl.dataset.origHtml;
                    }, 2200);
                }
                if (window.NotificationService && typeof window.NotificationService.show === 'function') {
                    window.NotificationService.show(`🎟️ Cupón ${cleanCode} copiado al portapapeles`, 'success');
                }
            };

            if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                navigator.clipboard.writeText(cleanCode).then(onCopied).catch(() => {
                    this._fallbackCopyText(cleanCode);
                    onCopied();
                });
            } else {
                this._fallbackCopyText(cleanCode);
                onCopied();
            }

            if (externalUrl && /^https?:\/\//i.test(externalUrl)) {
                window.open(externalUrl, '_blank', 'noopener,noreferrer');
            }
        }

        _fallbackCopyText(text) {
            try {
                const ta = document.createElement('textarea');
                ta.value = text;
                ta.setAttribute('readonly', '');
                ta.style.position = 'fixed';
                ta.style.opacity = '0';
                document.body.appendChild(ta);
                ta.select();
                document.execCommand('copy');
                document.body.removeChild(ta);
            } catch (_) {}
        }

        async openStore(productId = null) {
            try { window.PlayerView?.haptic?.(15); } catch (_) {}
            if (window.Router && typeof window.Router.navigate === 'function') {
                window.Router.navigate('tienda');
            }
            if (productId) {
                if (!window.TiendaController && window.LazyLoader) {
                    try {
                        await window.LazyLoader.load('tienda');
                    } catch (_) {}
                }
                setTimeout(() => {
                    if (window.TiendaController && typeof window.TiendaController.openProductModal === 'function') {
                        window.TiendaController.openProductModal(productId);
                    }
                }, 220);
            }
        }

        openPartnerModal(partnerId) {
            try { window.PlayerView?.haptic?.(12); } catch (_) {}
            const partners = this.getPartnersList();
            const partner = partners.find(p => p.id === partnerId) || partners[0];
            if (!partner) return;

            this.closePartnerModal();

            const idx = Math.max(0, partners.findIndex(p => p.id === partner.id));
            const palette = PARTNER_PALETTES[idx % PARTNER_PALETTES.length];
            const logoHtml = partner.logoUrl
                ? `<img src="${escapeHtml(partner.logoUrl)}" alt="${escapeHtml(partner.name)}">`
                : `<span>${escapeHtml(partner.logoText || partner.name.slice(0, 2).toUpperCase())}</span>`;

            const publicBenefit = partner.publicBenefit
                || `Partner colaborador de SomosPadel BCN (${partner.agreementType || 'Alianza Oficial'}). Consulta en la Tienda del Club los productos oficiales y ventajas vigentes para jugadores acreditados.`;

            const safeWeb = (partner.web && /^https?:\/\//i.test(partner.web)) ? partner.web : '';
            const promos = this.getPromotionsList();
            const partnerPromo = promos.find(pr =>
                pr && (pr.partnerId === partner.id || (partner.promoCode && pr.code === partner.promoCode))
            ) || null;
            const promoTargetUrl = (partnerPromo?.externalUrl && /^https?:\/\//i.test(partnerPromo.externalUrl))
                ? partnerPromo.externalUrl
                : safeWeb;

            const overlay = document.createElement('div');
            overlay.id = 'sp-partner-detail-modal';
            overlay.className = 'sp-partner-modal-overlay';
            overlay.setAttribute('role', 'dialog');
            overlay.setAttribute('aria-modal', 'true');
            overlay.setAttribute('aria-labelledby', 'sp-partner-modal-title');

            overlay.innerHTML = `
                <div class="sp-partner-modal-card">
                    <button type="button" class="sp-partner-modal-close" aria-label="Cerrar detalle de patrocinador" id="sp-partner-close-btn">
                        <i class="fas fa-times"></i>
                    </button>
                    <div class="sp-partner-modal-head">
                        <div class="sp-ps-partner-avatar" style="width: 48px; height: 48px; background: ${palette.bg}; color: ${palette.accent};">
                            ${logoHtml}
                        </div>
                        <div style="min-width: 0;">
                            <div style="font-size: 0.65rem; font-weight: 900; text-transform: uppercase; letter-spacing: 0.7px; color: #059669;">
                                PARTNER OFICIAL SOMOSPADEL
                            </div>
                            <h3 id="sp-partner-modal-title" style="margin: 2px 0 0; font-family: 'Outfit', sans-serif; font-size: 1.08rem; font-weight: 900; color: #0f172a;">
                                ${escapeHtml(partner.name)}
                            </h3>
                            <div style="font-size: 0.74rem; font-weight: 600; color: #64748b;">
                                ${escapeHtml(partner.agreementType || 'Colaborador Oficial')}
                            </div>
                        </div>
                    </div>

                    <div class="sp-partner-modal-benefit">
                        <div style="font-weight: 800; color: #0f172a; margin-bottom: 4px; display: flex; align-items: center; gap: 6px;">
                            <i class="fas fa-award" style="color: #059669;"></i> Ventaja para Jugadores
                        </div>
                        <div>${escapeHtml(publicBenefit)}</div>
                    </div>

                    ${partnerPromo ? `
                        <div class="sp-partner-coupon-box">
                            <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
                                <span style="font-size: 0.65rem; font-weight: 900; text-transform: uppercase; letter-spacing: 0.6px; color: #ccff00;">
                                    <i class="fas fa-ticket"></i> Cupón Exclusivo Comunidad
                                </span>
                                <span style="font-size: 0.7rem; font-weight: 900; color: #4ade80;">
                                    ${escapeHtml(partnerPromo.discountText || partnerPromo.badge || 'ACTIVO')}
                                </span>
                            </div>
                            <div class="sp-ps-promo-footer" style="margin-top: 0;">
                                <code class="sp-ps-promo-code">${escapeHtml(partnerPromo.code)}</code>
                                <button type="button" class="sp-ps-promo-cta"
                                    onclick="window.ProShopPartnersWidget && window.ProShopPartnersWidget.copyCouponAndOpen('${escapeHtml(partnerPromo.code)}', '${escapeHtml(promoTargetUrl)}', this)">
                                    <i class="fas fa-copy"></i> ${promoTargetUrl ? 'Copiar e ir a la tienda' : 'Copiar código'}
                                </button>
                            </div>
                        </div>
                    ` : ''}

                    <div class="sp-partner-modal-actions" style="${safeWeb ? '' : 'grid-template-columns: 1fr;'}">
                        <button type="button" class="sp-partner-btn-primary" id="sp-partner-go-shop">
                            <i class="fas fa-store"></i> Ver en Tienda
                        </button>
                        ${safeWeb ? `
                            <a href="${escapeHtml(safeWeb)}" target="_blank" rel="noopener noreferrer" class="sp-partner-btn-secondary">
                                <i class="fas fa-arrow-up-right-from-square"></i> Web Oficial
                            </a>
                        ` : ''}
                    </div>
                </div>
            `;

            overlay.addEventListener('click', (e) => {
                if (e.target === overlay) this.closePartnerModal();
            });
            document.body.appendChild(overlay);

            document.getElementById('sp-partner-close-btn')?.addEventListener('click', () => this.closePartnerModal());
            document.getElementById('sp-partner-go-shop')?.addEventListener('click', () => {
                this.closePartnerModal();
                this.openStore();
            });

            this._keyHandler = (e) => {
                if (e.key === 'Escape') this.closePartnerModal();
            };
            document.addEventListener('keydown', this._keyHandler);
        }

        closePartnerModal() {
            const existing = document.getElementById('sp-partner-detail-modal');
            if (existing) existing.remove();
            if (this._keyHandler) {
                document.removeEventListener('keydown', this._keyHandler);
                this._keyHandler = null;
            }
        }

        render(containerId = 'proshop-partners-widget-root') {
            this.containerId = containerId;
            const root = document.getElementById(containerId);
            if (!root) return;

            this.injectStyles();

            const products = this.getFeaturedProducts(6);
            const clubs = this.getCollaboratorClubsList();
            const partners = this.getPartnersList();
            const promos = this.getPromotionsList();

            const productsSectionHtml = products.length > 0 ? `
                <section class="sp-ps-card-wrap" aria-label="Pro Shop SomosPadel destacados">
                    <div class="sp-ps-header">
                        <div class="sp-ps-title-group">
                            <div class="sp-ps-icon-box sp-ps-icon-shop" aria-hidden="true">
                                <i class="fas fa-store"></i>
                            </div>
                            <div style="min-width: 0;">
                                <h3 class="sp-ps-title">PRO SHOP SOMOSPADEL</h3>
                                <p class="sp-ps-subtitle">Material oficial · Recogida gratis en club</p>
                            </div>
                        </div>
                        <button type="button" class="sp-ps-cta-pill haptic-feedback"
                            onclick="window.ProShopPartnersWidget && window.ProShopPartnersWidget.openStore()"
                            aria-label="Abrir Tienda Oficial SomosPadel">
                            <span>Ver tienda</span>
                            <i class="fas fa-arrow-right" aria-hidden="true"></i>
                        </button>
                    </div>

                    <div class="sp-ps-track" role="list">
                        ${products.map(prod => {
                            const price = prod.promoPrice ?? prod.price ?? 0;
                            const oldPrice = prod.originalPrice && prod.originalPrice > price ? prod.originalPrice : null;
                            const discountPct = oldPrice ? Math.round(((oldPrice - price) / oldPrice) * 100) : 0;
                            const badgeHtml = discountPct >= 5
                                ? `<span class="sp-ps-prod-badge sp-ps-badge-discount">-${discountPct}%</span>`
                                : (prod.featured ? `<span class="sp-ps-prod-badge sp-ps-badge-top">TOP CLUB</span>` : '');
                            const safeImg = prod.image || 'img/logo_somospadel.png';

                            return `
                                <button type="button" class="sp-ps-prod-card haptic-feedback" role="listitem"
                                    onclick="window.ProShopPartnersWidget && window.ProShopPartnersWidget.openStore('${escapeHtml(prod.id)}')"
                                    aria-label="${escapeHtml(prod.name)} por ${escapeHtml(formatPrice(price))}">
                                    <div class="sp-ps-prod-media">
                                        <img src="${escapeHtml(safeImg)}" alt="${escapeHtml(prod.name)}" loading="lazy"
                                            onerror="this.onerror=null; this.src='img/logo_somospadel.png';">
                                        ${badgeHtml}
                                    </div>
                                    <div class="sp-ps-prod-body">
                                        <span class="sp-ps-prod-brand">${escapeHtml(prod.brand || 'SomosPadel')}</span>
                                        <span class="sp-ps-prod-name">${escapeHtml(prod.name)}</span>
                                        <div class="sp-ps-prod-price-row">
                                            <span class="sp-ps-prod-price">${escapeHtml(formatPrice(price))}</span>
                                            ${oldPrice ? `<span class="sp-ps-prod-old">${escapeHtml(formatPrice(oldPrice))}</span>` : ''}
                                        </div>
                                    </div>
                                </button>
                            `;
                        }).join('')}
                    </div>
                </section>
            ` : '';

            const partnersSectionHtml = `
                <section class="sp-ps-card-wrap" aria-label="Partners y Patrocinadores Oficiales">
                    <div class="sp-ps-header">
                        <div class="sp-ps-title-group">
                            <div class="sp-ps-icon-box sp-ps-icon-partner" aria-hidden="true">
                                <i class="fas fa-handshake"></i>
                            </div>
                            <div style="min-width: 0;">
                                <h3 class="sp-ps-title">PARTNERS OFICIALES</h3>
                                <p class="sp-ps-subtitle">Marcas y ventajas exclusivas para socios</p>
                            </div>
                        </div>
                        <a href="dossier_patrocinadores.html" target="_blank" rel="noopener noreferrer"
                            class="sp-ps-cta-pill haptic-feedback"
                            aria-label="Ver dossier de patrocinio SomosPadel">
                            <span>Dossier</span>
                            <i class="fas fa-arrow-up-right-from-square" aria-hidden="true"></i>
                        </a>
                    </div>

                    ${partners.length > 0 ? `
                        <div class="sp-ps-track" role="list">
                            ${partners.map((partner, idx) => {
                                const palette = PARTNER_PALETTES[idx % PARTNER_PALETTES.length];
                                const avatarContent = partner.logoUrl
                                    ? `<img src="${escapeHtml(partner.logoUrl)}" alt="${escapeHtml(partner.name)}" loading="lazy">`
                                    : `<span>${escapeHtml(partner.logoText || (partner.name || 'SP').slice(0, 2).toUpperCase())}</span>`;

                                return `
                                    <button type="button" class="sp-ps-partner-chip haptic-feedback" role="listitem"
                                        onclick="window.ProShopPartnersWidget && window.ProShopPartnersWidget.openPartnerModal('${escapeHtml(partner.id)}')"
                                        aria-label="Ver ventajas de ${escapeHtml(partner.name)}">
                                        <div class="sp-ps-partner-avatar" style="background: ${palette.bg}; color: ${palette.accent};">
                                            ${avatarContent}
                                        </div>
                                        <div class="sp-ps-partner-info">
                                            <span class="sp-ps-partner-name">${escapeHtml(partner.name)}</span>
                                            <span class="sp-ps-partner-role">${escapeHtml(partner.agreementType || 'Partner Oficial')}</span>
                                        </div>
                                    </button>
                                `;
                            }).join('')}
                        </div>
                    ` : ''}

                    ${promos.length > 0 ? `
                        <div class="sp-ps-promos-wrap">
                            <div class="sp-ps-promos-label">
                                <i class="fas fa-ticket" style="color: #059669;"></i>
                                <span>Cupones Exclusivos</span>
                            </div>
                            <div class="sp-ps-track" role="list">
                                ${promos.map(pr => {
                                    const extUrl = (pr.externalUrl && /^https?:\/\//i.test(pr.externalUrl)) ? pr.externalUrl : '';
                                    return `
                                        <article class="sp-ps-promo-card" role="listitem">
                                            <div class="sp-ps-promo-top">
                                                <span class="sp-ps-promo-badge">${escapeHtml(pr.badge || 'CUPÓN')}</span>
                                                <span class="sp-ps-promo-discount">${escapeHtml(pr.discountText || '')}</span>
                                            </div>
                                            <h4 class="sp-ps-promo-title">${escapeHtml(pr.title || 'Ventaja SomosPadel')}</h4>
                                            <p class="sp-ps-promo-desc">${escapeHtml(pr.description || '')}</p>
                                            <div class="sp-ps-promo-footer">
                                                <code class="sp-ps-promo-code">${escapeHtml(pr.code)}</code>
                                                <button type="button" class="sp-ps-promo-cta haptic-feedback"
                                                    onclick="window.ProShopPartnersWidget && window.ProShopPartnersWidget.copyCouponAndOpen('${escapeHtml(pr.code)}', '${escapeHtml(extUrl)}', this)">
                                                    <i class="fas fa-copy"></i> ${extUrl ? 'Copiar e ir a la tienda' : 'Copiar código'}
                                                </button>
                                            </div>
                                        </article>
                                    `;
                                }).join('')}
                            </div>
                        </div>
                    ` : ''}

                    <div class="sp-ps-dossier-bar" style="${partners.length === 0 && promos.length === 0 ? 'margin-top: 0; padding-top: 4px; border-top: none;' : ''}">
                        <span class="sp-ps-dossier-copy">
                            ¿Quieres que tu marca aparezca ante toda la comunidad SomosPadel BCN?
                        </span>
                        <a href="dossier_patrocinadores.html" target="_blank" rel="noopener noreferrer" class="sp-ps-dossier-link haptic-feedback">
                            <i class="fas fa-star" aria-hidden="true"></i>
                            <span>Patrocinar el Club</span>
                        </a>
                    </div>
                </section>
            `;

            const clubsSectionHtml = clubs.length > 0 ? `
                <section class="sp-ps-card-wrap" aria-label="Clubes Colaboradores Oficiales">
                    <div class="sp-ps-header">
                        <div class="sp-ps-title-group">
                            <div class="sp-ps-icon-box" style="background: rgba(2, 132, 199, 0.1); color: #0284c7; border: 1px solid rgba(2, 132, 199, 0.2);" aria-hidden="true">
                                <i class="fas fa-location-dot"></i>
                            </div>
                            <div style="min-width: 0;">
                                <h3 class="sp-ps-title">CLUBES COLABORADORES</h3>
                                <p class="sp-ps-subtitle">Sedes oficiales donde jugamos cada semana</p>
                            </div>
                        </div>
                    </div>

                    <div class="sp-ps-track" role="list">
                        ${clubs.map(club => {
                            const safeWeb = (club.web && /^https?:\/\//i.test(club.web)) ? club.web : '';
                            const innerHtml = `
                                <div style="width: 100%; height: 54px; display: flex; align-items: center; justify-content: center; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 6px 10px; box-sizing: border-box; overflow: hidden;">
                                    ${club.logoUrl
                                        ? `<img src="${escapeHtml(club.logoUrl)}" alt="${escapeHtml(club.name)}" loading="lazy" style="max-width: 100%; max-height: 100%; object-fit: contain; display: block;">`
                                        : `<span style="font-family: 'Outfit', sans-serif; font-weight: 900; font-size: 0.85rem; color: #0f172a;">${escapeHtml(club.name)}</span>`}
                                </div>
                                <div style="text-align: center; width: 100%;">
                                    <div style="font-size: 0.76rem; font-weight: 850; color: #0f172a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${escapeHtml(club.name)}</div>
                                    <div style="font-size: 0.63rem; font-weight: 600; color: #64748b; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${escapeHtml(club.location || 'Sede Oficial')}</div>
                                </div>
                            `;
                            return safeWeb
                                ? `<a href="${escapeHtml(safeWeb)}" target="_blank" rel="noopener noreferrer" role="listitem" class="haptic-feedback" style="min-width: 152px; max-width: 170px; scroll-snap-align: start; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 15px; padding: 10px; display: flex; flex-direction: column; align-items: center; gap: 8px; text-decoration: none; flex-shrink: 0;">${innerHtml}</a>`
                                : `<div role="listitem" style="min-width: 152px; max-width: 170px; scroll-snap-align: start; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 15px; padding: 10px; display: flex; flex-direction: column; align-items: center; gap: 8px; flex-shrink: 0;">${innerHtml}</div>`;
                        }).join('')}
                    </div>
                </section>
            ` : '';

            root.innerHTML = `
                <div class="sp-ps-section">
                    ${productsSectionHtml}
                    ${clubsSectionHtml}
                    ${partnersSectionHtml}
                </div>
            `;
        }
    }

    window.ProShopPartnersWidget = new ProShopPartnersWidgetClass();
})();
