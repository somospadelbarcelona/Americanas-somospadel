/**
 * HomeAnalytics.js
 * Lightweight, zero-blocking funnel & interaction telemetry for the SomosPadel Home Screen.
 * Tracks clicks, scroll depth milestones, and conversion intents for data-driven optimization.
 */
(function () {
    const STORAGE_KEY = 'sp_home_analytics_v1';
    const MAX_EVENTS = 200;

    class HomeAnalytics {
        constructor() {
            this.sessionId = `sp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
        }

        _loadBuffer() {
            try {
                const raw = localStorage.getItem(STORAGE_KEY);
                const parsed = raw ? JSON.parse(raw) : [];
                return Array.isArray(parsed) ? parsed : [];
            } catch (_) {
                return [];
            }
        }

        _saveBuffer(list) {
            try {
                const trimmed = list.length > MAX_EVENTS ? list.slice(list.length - MAX_EVENTS) : list;
                localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
            } catch (_) {
                // Storage full or restricted — fail silently
            }
        }

        track(eventName, payload = {}) {
            try {
                const user = window.Store ? window.Store.getState('currentUser') : null;
                const entry = {
                    ev: String(eventName || 'unknown'),
                    ts: Date.now(),
                    sid: this.sessionId,
                    lvl: user && user.level ? Number(user.level) : null,
                    ...payload
                };

                const buf = this._loadBuffer();
                buf.push(entry);
                this._saveBuffer(buf);

                if (typeof window.gtag === 'function') {
                    window.gtag('event', entry.ev, {
                        event_category: 'home_screen',
                        ...payload
                    });
                }
            } catch (_) {}
        }

        getSummary() {
            const buf = this._loadBuffer();
            const counts = {};
            buf.forEach(item => {
                const key = item.ev || 'unknown';
                counts[key] = (counts[key] || 0) + 1;
            });
            return {
                totalEvents: buf.length,
                counts,
                lastEvent: buf.length ? buf[buf.length - 1] : null
            };
        }

        clear() {
            try {
                localStorage.removeItem(STORAGE_KEY);
            } catch (_) {}
        }
    }

    window.HomeAnalytics = new HomeAnalytics();
})();
