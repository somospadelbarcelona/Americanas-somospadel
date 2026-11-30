/**
 * PowerLevelCard.js
 * Visualización Premium del nivel competitivo del jugador.
 * Muestra el progreso, el último cambio y el rango actual.
 */
(function () {
    class PowerLevelCard {
        static render(user) {
            if (!user) return '';

            const levelNum = parseFloat(user.level || 3.5);
            const level = Number.isFinite(levelNum) ? levelNum.toFixed(2) : '3.50';
            const lastUpdate = user.lastLevelUpdate ? new Date(user.lastLevelUpdate).toLocaleDateString('es-ES') : 'Al día';

            let accent = '#84cc16';
            let rankName = 'JUGADOR PRO';

            if (levelNum >= 5.0) {
                rankName = 'ELITE MUNDIAL';
                accent = '#eab308';
            } else if (levelNum >= 4.0) {
                rankName = 'COMPETICIÓN';
                accent = '#10b981';
            } else if (levelNum >= 3.0) {
                rankName = 'AVANZADO';
                accent = '#0ea5e9';
            }

            const progressPct = Math.max(0, Math.min(100, Math.round((levelNum % 1) * 100)));
            const nextTier = (Math.floor(levelNum) + 1).toFixed(1);
            const rawDelta = typeof user.lastLevelDelta === 'number' ? user.lastLevelDelta : null;
            const deltaHtml = rawDelta !== null
                ? `<span style="color: ${rawDelta >= 0 ? '#16a34a' : '#dc2626'}; font-weight: 900;">${rawDelta >= 0 ? '+' : ''}${rawDelta.toFixed(3)} <i class="fas fa-caret-${rawDelta >= 0 ? 'up' : 'down'}"></i></span>`
                : `<span style="color: #0f172a; font-weight: 850;">Nivel verificado</span>`;

            return `
                <div class="sp-power-card fade-in" style="border-top-color: ${accent};">
                    <div class="sp-power-card-header">
                        <div>
                            <div class="sp-power-eyebrow">
                                <span style="width: 8px; height: 8px; border-radius: 50%; background: ${accent}; display: inline-block;"></span>
                                POWER LEVEL · ELO OFICIAL
                            </div>
                            <h3 class="sp-power-rank-title">${rankName}</h3>
                        </div>
                        <div class="sp-power-elo-box">
                            <div class="sp-power-elo-num">${level}</div>
                            <div class="sp-power-elo-label">NIVEL</div>
                        </div>
                    </div>

                    <div class="sp-power-progress-box">
                        <div style="flex: 1; min-width: 0;">
                            <div style="display: flex; justify-content: space-between; margin-bottom: 7px; align-items: baseline;">
                                <span style="font-size: 0.66rem; color: #64748b; font-weight: 800; text-transform: uppercase; letter-spacing: 0.4px;">Camino a ${nextTier}</span>
                                <span style="font-size: 0.84rem; color: #0f172a; font-weight: 950;">${progressPct}%</span>
                            </div>
                            <div class="sp-power-progress-track">
                                <div class="sp-power-progress-fill" style="width: ${progressPct}%; background: linear-gradient(90deg, #0f172a 0%, ${accent} 100%);"></div>
                            </div>
                        </div>
                        <button type="button"
                            onclick="window.HomeAnalytics?.track('power_level_ranking_click'); window.Router && window.Router.navigate('ranking')"
                            aria-label="Ver Ranking Oficial"
                            style="background: #ffffff; border: 1.5px solid #cbd5e1; color: #0f172a; width: 40px; height: 40px; border-radius: 12px; display: flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0; box-shadow: 0 2px 6px rgba(15,23,42,0.05);">
                            <i class="fas fa-chevron-right" style="font-size: 0.82rem;"></i>
                        </button>
                    </div>

                    <div class="sp-power-footer">
                        <div style="display: flex; gap: 18px; align-items: center;">
                            <div>
                                <div style="font-size: 0.56rem; color: #64748b; font-weight: 850; text-transform: uppercase; letter-spacing: 0.6px;">Estado</div>
                                <div style="font-size: 0.80rem;">${deltaHtml}</div>
                            </div>
                            <div>
                                <div style="font-size: 0.56rem; color: #64748b; font-weight: 850; text-transform: uppercase; letter-spacing: 0.6px;">Actualizado</div>
                                <div style="font-size: 0.80rem; color: #334155; font-weight: 800;">${lastUpdate}</div>
                            </div>
                        </div>
                        <span style="font-size: 0.60rem; color: #0f172a; font-weight: 900; background: #f1f5f9; border: 1px solid #cbd5e1; padding: 4px 10px; border-radius: 99px; letter-spacing: 0.5px;">
                            COMPETITIVE READY
                        </span>
                    </div>
                </div>
            `;
        }
    }

    window.PowerLevelCard = PowerLevelCard;
    console.log('⚡ PowerLevelCard Component Loaded');
})();
