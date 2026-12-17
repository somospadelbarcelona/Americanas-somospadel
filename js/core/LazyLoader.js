/**
 * LazyLoader.js - Ultra-Fast On-Demand Script & Style Loader + Skeleton Engine
 * Loads route-isolated modules and heavy third-party libraries only when needed,
 * preserves sequential script dependency order within groups, and supports smart idle prefetching.
 */
(function () {
    'use strict';

    const scriptPromises = new Map();
    const stylePromises = new Map();
    const groupPromises = new Map();
    const loadedGroups = new Set();
    const groupRegistry = Object.create(null);

    function normalizeUrl(url) {
        return String(url || '').trim();
    }

    function appendRetryParam(url) {
        return url + (url.includes('?') ? '&' : '?') + 'retry=1';
    }

    function injectScriptTag(url) {
        return new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = url;
            script.async = false;
            script.defer = true;
            script.onload = () => resolve(url);
            script.onerror = () => {
                script.remove();
                reject(new Error(`Failed to load script: ${url}`));
            };
            document.head.appendChild(script);
        });
    }

    function loadScript(rawUrl) {
        const url = normalizeUrl(rawUrl);
        if (!url) return Promise.resolve();

        if (scriptPromises.has(url)) {
            return scriptPromises.get(url);
        }

        // Check if already present in DOM (e.g. loaded statically)
        const basePath = url.split('?')[0];
        const existing = Array.from(document.scripts).find((s) => {
            const src = s.getAttribute('src') || '';
            return src && src.split('?')[0] === basePath;
        });
        if (existing) {
            const p = Promise.resolve(url);
            scriptPromises.set(url, p);
            return p;
        }

        const promise = injectScriptTag(url).catch((firstErr) => {
            console.warn(`⚠️ [LazyLoader] Reintentando script tras fallo: ${url}`);
            return injectScriptTag(appendRetryParam(url)).catch((retryErr) => {
                scriptPromises.delete(url);
                throw retryErr || firstErr;
            });
        });

        scriptPromises.set(url, promise);
        return promise;
    }

    function loadStyle(rawUrl) {
        const url = normalizeUrl(rawUrl);
        if (!url) return Promise.resolve();

        if (stylePromises.has(url)) {
            return stylePromises.get(url);
        }

        const basePath = url.split('?')[0];
        const existing = Array.from(document.querySelectorAll('link[rel="stylesheet"]')).find((l) => {
            const href = l.getAttribute('href') || '';
            return href && href.split('?')[0] === basePath;
        });
        if (existing) {
            const p = Promise.resolve(url);
            stylePromises.set(url, p);
            return p;
        }

        const promise = new Promise((resolve) => {
            let settled = false;
            const finish = () => {
                if (!settled) {
                    settled = true;
                    resolve(url);
                }
            };

            const link = document.createElement('link');
            link.rel = 'stylesheet';
            link.href = url;
            link.onload = finish;
            link.onerror = () => {
                console.warn(`⚠️ [LazyLoader] CSS fallback en: ${url}`);
                finish();
            };
            document.head.appendChild(link);
            setTimeout(finish, 2500);
        });

        stylePromises.set(url, promise);
        return promise;
    }

    function registerGroups(groupMap) {
        if (!groupMap || typeof groupMap !== 'object') return;
        Object.keys(groupMap).forEach((name) => {
            const def = groupMap[name] || {};
            groupRegistry[name] = {
                styles: Array.isArray(def.styles) ? def.styles.slice() : [],
                scripts: Array.isArray(def.scripts) ? def.scripts.slice() : []
            };
        });
    }

    const preloadSet = new Set();

    function preloadScriptHint(rawUrl) {
        const url = normalizeUrl(rawUrl);
        if (!url || preloadSet.has(url)) return;
        preloadSet.add(url);
        try {
            const basePath = url.split('?')[0];
            const alreadyScript = Array.from(document.scripts || []).some(s => {
                const src = s.getAttribute ? (s.getAttribute('src') || '') : (s.src || '');
                return src && src.split('?')[0] === basePath;
            });
            if (alreadyScript) return;
            const link = document.createElement('link');
            link.rel = 'preload';
            link.as = 'script';
            link.href = url;
            if (document.head && typeof document.head.appendChild === 'function') {
                document.head.appendChild(link);
            }
        } catch (_) { /* ignore non-DOM */ }
    }

    async function loadSingleGroup(groupName) {
        if (!groupName) return;
        if (loadedGroups.has(groupName)) return;
        if (groupPromises.has(groupName)) {
            return groupPromises.get(groupName);
        }

        const def = groupRegistry[groupName];
        if (!def) {
            console.warn(`⚠️ [LazyLoader] Grupo no registrado: "${groupName}"`);
            return;
        }

        const promise = (async () => {
            // Preload en paralelo de los scripts del grupo respetando orden de ejecución
            (def.scripts || []).forEach(src => preloadScriptHint(src));

            const styleTasks = (def.styles || []).map((href) => loadStyle(href));
            await Promise.all(styleTasks);

            for (const src of (def.scripts || [])) {
                await loadScript(src);
            }

            loadedGroups.add(groupName);
        })().catch((err) => {
            groupPromises.delete(groupName);
            throw err;
        });

        groupPromises.set(groupName, promise);
        return promise;
    }

    async function load(groupOrList) {
        const list = Array.isArray(groupOrList) ? groupOrList : [groupOrList];
        const unique = [...new Set(list.filter(Boolean))];
        for (const groupName of unique) {
            await loadSingleGroup(groupName);
        }
    }

    function isLoaded(groupName) {
        return loadedGroups.has(groupName);
    }

    function isSlowOrSaveData() {
        try {
            const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
            if (!conn) return false;
            if (conn.saveData) return true;
            if (conn.effectiveType === 'slow-2g' || conn.effectiveType === '2g') return true;
        } catch (_) {}
        return false;
    }

    function prefetch(groupNames, delayMs = 2000) {
        if (!Array.isArray(groupNames) || groupNames.length === 0) return;
        if (isSlowOrSaveData()) {
            console.log('📡 [LazyLoader] Prefetch omitido (Modo ahorro de datos / 2G).');
            return;
        }

        const scheduleIdle = (fn) => {
            if (typeof window.requestIdleCallback === 'function') {
                window.requestIdleCallback(fn, { timeout: 5000 });
            } else {
                setTimeout(fn, 250);
            }
        };

        setTimeout(() => {
            const queue = groupNames.filter((g) => !loadedGroups.has(g) && groupRegistry[g]);
            const step = () => {
                if (!queue.length || isSlowOrSaveData()) return;
                const next = queue.shift();
                loadSingleGroup(next)
                    .catch(() => {})
                    .finally(() => {
                        if (queue.length) scheduleIdle(step);
                    });
            };
            if (queue.length) scheduleIdle(step);
        }, Math.max(0, delayMs));
    }

    function getSkeletonMarkup(variant = 'cards') {
        if (variant === 'live') {
            return `
                <div class="sp-skel-wrap" aria-busy="true" aria-label="Cargando en vivo">
                    <div class="sp-skel-header sp-skel-shimmer"></div>
                    <div class="sp-skel-pill-row">
                        <div class="sp-skel-pill sp-skel-shimmer"></div>
                        <div class="sp-skel-pill sp-skel-shimmer"></div>
                        <div class="sp-skel-pill sp-skel-shimmer"></div>
                    </div>
                    <div class="sp-skel-grid">
                        <div class="sp-skel-card sp-skel-card-tall sp-skel-shimmer"></div>
                        <div class="sp-skel-card sp-skel-card-tall sp-skel-shimmer"></div>
                    </div>
                </div>`;
        }

        if (variant === 'tienda') {
            return `
                <div class="sp-skel-wrap" aria-busy="true" aria-label="Cargando tienda">
                    <div class="sp-skel-header sp-skel-shimmer"></div>
                    <div class="sp-skel-grid">
                        <div class="sp-skel-card sp-skel-card-tall sp-skel-shimmer"></div>
                        <div class="sp-skel-card sp-skel-card-tall sp-skel-shimmer"></div>
                        <div class="sp-skel-card sp-skel-card-tall sp-skel-shimmer"></div>
                        <div class="sp-skel-card sp-skel-card-tall sp-skel-shimmer"></div>
                    </div>
                </div>`;
        }

        if (variant === 'admin' || variant === 'table') {
            return `
                <div class="sp-skel-wrap sp-skel-admin" aria-busy="true" aria-label="Cargando módulo">
                    <div class="sp-skel-header sp-skel-shimmer"></div>
                    <div class="sp-skel-line sp-skel-line-w60 sp-skel-shimmer"></div>
                    <div class="sp-skel-card sp-skel-shimmer"></div>
                    <div class="sp-skel-card sp-skel-shimmer"></div>
                    <div class="sp-skel-card sp-skel-shimmer"></div>
                </div>`;
        }

        return `
            <div class="sp-skel-wrap" aria-busy="true" aria-label="Cargando contenido">
                <div class="sp-skel-header sp-skel-shimmer"></div>
                <div class="sp-skel-card sp-skel-shimmer"></div>
                <div class="sp-skel-card sp-skel-shimmer"></div>
                <div class="sp-skel-card sp-skel-shimmer"></div>
            </div>`;
    }

    function renderSkeleton(target = 'content-area', variant = 'cards') {
        const el = typeof target === 'string' ? document.getElementById(target) : target;
        if (!el) return;
        el.innerHTML = getSkeletonMarkup(variant);
    }

    const intentPrefetchedViews = new Set();
    let intentBound = false;

    function bindIntentPrefetch(getGroupsFn) {
        if (intentBound || typeof getGroupsFn !== 'function') return;
        if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return;
        intentBound = true;

        const handleIntent = (e) => {
            if (isSlowOrSaveData()) return;
            const target = e && e.target && typeof e.target.closest === 'function'
                ? e.target.closest('[data-view]')
                : null;
            if (!target) return;
            const viewName = target.getAttribute('data-view');
            if (!viewName || intentPrefetchedViews.has(viewName)) return;
            const groups = getGroupsFn(viewName);
            if (!Array.isArray(groups) || groups.length === 0) return;
            intentPrefetchedViews.add(viewName);
            const pending = groups.filter(g => !loadedGroups.has(g) && !groupPromises.has(g) && groupRegistry[g]);
            if (pending.length) {
                prefetch(pending, 0);
            }
        };

        document.addEventListener('pointerenter', handleIntent, { capture: true, passive: true });
        document.addEventListener('touchstart', handleIntent, { capture: true, passive: true });
    }

    window.LazyLoader = {
        loadScript,
        loadStyle,
        registerGroups,
        load,
        isLoaded,
        prefetch,
        bindIntentPrefetch,
        renderSkeleton
    };
})();
