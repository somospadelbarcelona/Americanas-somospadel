/**
 * ReferralService.js
 * Sistema "Trae a un amigo" con enlace personal de invitación,
 * captura de ?ref=UID, compartición por WhatsApp, contador de invitados
 * y recompensa automática (+25 pts ranking) al 1er partido.
 */
(function () {
    const BASE_INVITE_URL = 'https://somospadel.eu';
    const STORAGE_KEY = 'sp_pending_referral_uid';
    const REWARD_POINTS = 25;
    const STATS_CACHE_TTL_MS = 15000;

    function escapeHtml(str) {
        return String(str == null ? '' : str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function showFeedbackToast(titleOrMsg, bodyMsg = '') {
        try {
            if (window.NotificationService) {
                if (typeof window.NotificationService.showInAppToast === 'function') {
                    window.NotificationService.showInAppToast(
                        bodyMsg ? titleOrMsg : '🎁 SOMOSPÁDEL',
                        bodyMsg || titleOrMsg
                    );
                    return;
                }
                if (typeof window.NotificationService.showToast === 'function') {
                    window.NotificationService.showToast(bodyMsg ? `${titleOrMsg}: ${bodyMsg}` : titleOrMsg, 'success');
                    return;
                }
            }
        } catch (_) {}
    }

    function copyTextToClipboard(text) {
        if (!text) return Promise.resolve(false);
        if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            return navigator.clipboard.writeText(text).then(() => true).catch(() => fallbackCopy(text));
        }
        return Promise.resolve(fallbackCopy(text));
    }

    function fallbackCopy(text) {
        try {
            if (typeof document === 'undefined' || !document.body) return false;
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.setAttribute('readonly', '');
            ta.style.position = 'fixed';
            ta.style.top = '-9999px';
            ta.style.left = '-9999px';
            document.body.appendChild(ta);
            ta.select();
            const ok = document.execCommand ? document.execCommand('copy') : false;
            document.body.removeChild(ta);
            return !!ok;
        } catch (_) {
            return false;
        }
    }

    class ReferralService {
        constructor() {
            this.BASE_INVITE_URL = BASE_INVITE_URL;
            this.STORAGE_KEY = STORAGE_KEY;
            this.REWARD_POINTS = REWARD_POINTS;
            this._statsCache = {};
            this.captureFromUrl();
        }

        sanitizeRefId(raw) {
            if (raw === null || raw === undefined) return null;
            const cleaned = String(raw).trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
            return cleaned.length > 0 ? cleaned : null;
        }

        captureFromUrl() {
            try {
                if (typeof window === 'undefined' || !window.location) return null;
                let rawRef = null;

                if (window.location.search) {
                    const params = new URLSearchParams(window.location.search);
                    rawRef = params.get('ref');
                }
                if (!rawRef && window.location.hash) {
                    const match = window.location.hash.match(/[?&#]ref=([^&/#]+)/);
                    if (match && match[1]) {
                        try {
                            rawRef = decodeURIComponent(match[1]);
                        } catch (_) {
                            rawRef = match[1];
                        }
                    }
                }

                const cleanRef = this.sanitizeRefId(rawRef);
                if (cleanRef) {
                    try { localStorage.setItem(STORAGE_KEY, cleanRef); } catch (_) {}
                    try { sessionStorage.setItem(STORAGE_KEY, cleanRef); } catch (_) {}
                    return cleanRef;
                }
            } catch (e) {
                console.warn('⚠️ [ReferralService] Error capturando ?ref de URL:', e?.message);
            }
            return null;
        }

        getPendingReferral() {
            const fromUrl = this.captureFromUrl();
            if (fromUrl) return fromUrl;

            try {
                const fromLocal = this.sanitizeRefId(localStorage.getItem(STORAGE_KEY));
                if (fromLocal) return fromLocal;
            } catch (_) {}

            try {
                const fromSession = this.sanitizeRefId(sessionStorage.getItem(STORAGE_KEY));
                if (fromSession) return fromSession;
            } catch (_) {}

            return null;
        }

        clearPendingReferral() {
            try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
            try { sessionStorage.removeItem(STORAGE_KEY); } catch (_) {}
        }

        _resolveUser(user) {
            if (user && (user.id || user.uid)) return user;
            try {
                return (window.Store && window.Store.getState && window.Store.getState('currentUser')) || user || null;
            } catch (_) {
                return user || null;
            }
        }

        getUserPrimaryId(user) {
            const u = this._resolveUser(user);
            const raw = u ? (u.id || u.uid || '') : '';
            return String(raw).trim();
        }

        getInviteUrl(user) {
            const uid = this.getUserPrimaryId(user);
            if (!uid) return `${BASE_INVITE_URL}/`;
            return `${BASE_INVITE_URL}/?ref=${encodeURIComponent(uid)}`;
        }

        buildWhatsAppMessage(user) {
            const u = this._resolveUser(user);
            const fullName = (u && (u.name || u.displayName)) ? String(u.name || u.displayName).trim() : '';
            const firstName = fullName ? fullName.split(/\s+/)[0] : 'Tu compi';
            const inviteUrl = this.getInviteUrl(u);

            return [
                `🎾 ¡Ey! Soy ${firstName}, te invito a jugar conmigo en SomosPádel Barcelona.`,
                ``,
                `Apúntate desde mi enlace personal y entra al circuito oficial de Americanas, Entrenos y Ranking:`,
                `👉 ${inviteUrl}`,
                ``,
                `🎁 Al completar tu 1er partido activo mis +${REWARD_POINTS} pts en el Ranking oficial de SomosPádel. ¡Nos vemos en pista!`
            ].join('\n');
        }

        shareViaWhatsApp(user) {
            const u = this._resolveUser(user);
            const uid = this.getUserPrimaryId(u);
            try { window.PlayerView?.haptic?.(25); } catch (_) {}
            try { window.HomeAnalytics?.track?.('referral_whatsapp_share', { uid }); } catch (_) {}

            const msg = this.buildWhatsAppMessage(u);
            const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`;
            if (typeof window !== 'undefined' && typeof window.open === 'function') {
                window.open(waUrl, '_blank', 'noopener,noreferrer');
            }
            return waUrl;
        }

        async copyInviteLink(user, btnEl = null) {
            const u = this._resolveUser(user);
            const url = this.getInviteUrl(u);
            try { window.PlayerView?.haptic?.(15); } catch (_) {}

            const ok = await copyTextToClipboard(url);
            if (ok) {
                showFeedbackToast('🔗 Enlace copiado', 'Compártelo en tus grupos de WhatsApp para sumar +25 pts.');
            } else {
                showFeedbackToast('🔗 Tu enlace personal', url);
            }

            if (btnEl && btnEl.dataset) {
                const origHtml = btnEl.dataset.origHtml || btnEl.innerHTML;
                btnEl.dataset.origHtml = origHtml;
                btnEl.innerHTML = btnEl.dataset.iconOnly === '1'
                    ? '<i class="fas fa-check"></i>'
                    : '<i class="fas fa-check"></i> ¡Copiado!';
                clearTimeout(btnEl._copyTimer);
                btnEl._copyTimer = setTimeout(() => {
                    btnEl.innerHTML = origHtml;
                }, 2000);
            }
            return ok;
        }

        async getReferralStats(user, { forceRefresh = false } = {}) {
            const u = this._resolveUser(user);
            const primaryId = this.getUserPrimaryId(u);
            const rewards = Array.isArray(u?.referral_rewards) ? u.referral_rewards : [];
            const userBonusPts = parseInt(u?.referral_bonus_points || 0, 10) || 0;

            const emptyStats = {
                totalInvited: 0,
                completedFirstMatch: 0,
                pendingFirstMatch: 0,
                bonusPoints: userBonusPts,
                rewards,
                invitedPlayers: []
            };

            if (!primaryId) return emptyStats;

            const cached = this._statsCache[primaryId];
            if (!forceRefresh && cached && (Date.now() - cached.ts < STATS_CACHE_TTL_MS)) {
                return cached.data;
            }

            const rawIds = [
                u?.id,
                u?.uid,
                ...(Array.isArray(u?.mergedIds) ? u.mergedIds : [])
            ].map(x => String(x || '').trim()).filter(Boolean);
            const uniqueIds = Array.from(new Set(rawIds));
            if (uniqueIds.length === 0) return emptyStats;

            const db = window.db || (window.firebase && typeof window.firebase.firestore === 'function' ? window.firebase.firestore() : null);
            if (!db) return emptyStats;

            let docs = [];
            try {
                if (uniqueIds.length === 1) {
                    const snap = await db.collection('players').where('referredBy', '==', uniqueIds[0]).get();
                    docs = snap.docs || [];
                } else {
                    const snap = await db.collection('players').where('referredBy', 'in', uniqueIds.slice(0, 10)).get();
                    docs = snap.docs || [];
                }
            } catch (e) {
                try {
                    const snap = await db.collection('players').where('referredBy', '==', primaryId).get();
                    docs = snap.docs || [];
                } catch (fallbackErr) {
                    console.warn('⚠️ [ReferralService] Error consultando referidos:', fallbackErr?.message || e?.message);
                    return emptyStats;
                }
            }

            const seenIds = new Set();
            const invitedPlayers = [];
            docs.forEach(doc => {
                const d = typeof doc.data === 'function' ? doc.data() : (doc.data || doc);
                const docId = doc.id || d.id || d.uid;
                if (!docId || seenIds.has(docId) || uniqueIds.includes(docId)) return;
                seenIds.add(docId);

                const matchesCount = parseInt(d.total_matches || d.matches_played || 0, 10) || ((d.wins || 0) + (d.losses || 0));
                const rewardGranted = d.referralRewardGranted === true || matchesCount > 0;
                const createdRaw = d.referredAt || d.createdAt || d.created_at || null;
                let createdIso = '';
                if (createdRaw && typeof createdRaw.toDate === 'function') {
                    createdIso = createdRaw.toDate().toISOString();
                } else if (typeof createdRaw === 'string') {
                    createdIso = createdRaw;
                }

                invitedPlayers.push({
                    id: docId,
                    name: d.name || d.displayName || 'Jugador invitado',
                    status: d.status || 'active',
                    rewardGranted,
                    createdAt: createdIso
                });
            });

            invitedPlayers.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

            const completedFirstMatch = invitedPlayers.filter(p => p.rewardGranted).length;
            const totalInvited = invitedPlayers.length;
            const pendingFirstMatch = Math.max(0, totalInvited - completedFirstMatch);
            const bonusPoints = Math.max(userBonusPts, completedFirstMatch * REWARD_POINTS);

            const stats = {
                totalInvited,
                completedFirstMatch,
                pendingFirstMatch,
                bonusPoints,
                rewards,
                invitedPlayers: invitedPlayers.slice(0, 20)
            };

            this._statsCache[primaryId] = { ts: Date.now(), data: stats };
            return stats;
        }

        renderProfileCard(user, stats = null) {
            const u = this._resolveUser(user);
            const inviteUrl = this.getInviteUrl(u);
            const s = stats || {
                totalInvited: 0,
                completedFirstMatch: 0,
                pendingFirstMatch: 0,
                bonusPoints: parseInt(u?.referral_bonus_points || 0, 10) || 0,
                rewards: Array.isArray(u?.referral_rewards) ? u.referral_rewards : [],
                invitedPlayers: []
            };
            const isLoading = stats === null;

            const friendsListHtml = s.invitedPlayers.length > 0
                ? s.invitedPlayers.slice(0, 5).map(fr => `
                    <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:7px 10px; background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.08); border-radius:10px;">
                        <div style="display:flex; align-items:center; gap:8px; min-width:0;">
                            <div style="width:24px; height:24px; border-radius:8px; background:rgba(204,255,0,0.16); color:#CCFF00; display:flex; align-items:center; justify-content:center; font-size:0.7rem; font-weight:900; flex-shrink:0;">
                                ${escapeHtml((fr.name || 'J').charAt(0).toUpperCase())}
                            </div>
                            <span style="font-size:0.74rem; font-weight:700; color:#f8fafc; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                                ${escapeHtml(fr.name)}
                            </span>
                        </div>
                        <span style="font-size:0.62rem; font-weight:900; padding:3px 7px; border-radius:99px; white-space:nowrap; ${fr.rewardGranted ? 'background:rgba(16,185,129,0.2); color:#34d399; border:1px solid rgba(16,185,129,0.4);' : 'background:rgba(245,158,11,0.18); color:#fbbf24; border:1px solid rgba(245,158,11,0.35);'}">
                            ${fr.rewardGranted ? '✅ +25 pts' : '⏳ 1er partido'}
                        </span>
                    </div>
                `).join('')
                : `<div style="font-size:0.7rem; color:#94a3b8; font-weight:600; text-align:center; padding:6px 4px;">
                    ${isLoading ? 'Sincronizando tus amigos invitados...' : 'Aún no has invitado amigos. ¡Comparte tu enlace en tus grupos de WhatsApp!'}
                   </div>`;

            return `
                <div class="sp-referral-profile-card" style="background:linear-gradient(145deg, #0F172A 0%, #16223d 100%); border:1.5px solid rgba(204,255,0,0.4); border-radius:22px; padding:16px; color:#ffffff; box-shadow:0 12px 28px rgba(15,23,42,0.18); text-align:left; font-family:'Outfit', sans-serif;">
                    <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
                        <span style="background:rgba(204,255,0,0.16); color:#CCFF00; border:1px solid rgba(204,255,0,0.4); font-size:0.58rem; font-weight:950; padding:3px 9px; border-radius:99px; letter-spacing:0.7px; text-transform:uppercase;">
                            🎁 TRAE A UN AMIGO · +${REWARD_POINTS} PTS RANKING
                        </span>
                        <span style="font-size:0.64rem; font-weight:800; color:#34d399;">
                            👥 ${s.totalInvited} ${s.totalInvited === 1 ? 'invitado' : 'invitados'}
                        </span>
                    </div>

                    <div style="font-size:1.02rem; font-weight:950; color:#ffffff; line-height:1.2; margin-bottom:4px;">
                        Invita a tu compi de pádel por WhatsApp
                    </div>
                    <p style="margin:0 0 11px; font-size:0.72rem; color:#cbd5e1; line-height:1.38; font-weight:500;">
                        Cuando se registre con tu enlace personal y complete su 1er partido, sumas <strong style="color:#CCFF00;">+${REWARD_POINTS} pts</strong> en el Ranking oficial.
                    </p>

                    <div style="background:rgba(2,6,23,0.55); border:1px solid rgba(148,163,184,0.25); border-radius:11px; padding:7px 10px; font-family:monospace; font-size:0.70rem; color:#e2e8f0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-bottom:10px;">
                        ${escapeHtml(inviteUrl)}
                    </div>

                    <div style="display:grid; grid-template-columns:1.5fr 1fr; gap:8px; margin-bottom:12px;">
                        <button type="button" onclick="window.ReferralService.shareViaWhatsApp()" class="haptic-feedback" style="background:#25D366; color:#052e16; border:none; border-radius:12px; padding:10px 12px; font-weight:950; font-size:0.74rem; cursor:pointer; display:flex; align-items:center; justify-content:center; gap:7px; box-shadow:0 4px 14px rgba(37,211,102,0.35);">
                            <i class="fab fa-whatsapp" style="font-size:1rem;"></i> Invitar amigo por WhatsApp
                        </button>
                        <button type="button" onclick="window.ReferralService.copyInviteLink(null, this)" class="haptic-feedback" style="background:rgba(255,255,255,0.1); color:#ffffff; border:1px solid rgba(255,255,255,0.22); border-radius:12px; padding:10px 10px; font-weight:850; font-size:0.74rem; cursor:pointer; display:flex; align-items:center; justify-content:center; gap:6px;">
                            <i class="fas fa-copy"></i> Copiar enlace
                        </button>
                    </div>

                    <div style="display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:7px; margin-bottom:10px;">
                        <div style="background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.09); border-radius:12px; padding:8px 6px; text-align:center;">
                            <div style="font-size:1.15rem; font-weight:950; color:#ffffff; line-height:1;">${s.totalInvited}</div>
                            <div style="font-size:0.54rem; font-weight:850; color:#94a3b8; text-transform:uppercase; margin-top:3px;">Invitados</div>
                        </div>
                        <div style="background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.09); border-radius:12px; padding:8px 6px; text-align:center;">
                            <div style="font-size:1.15rem; font-weight:950; color:#34d399; line-height:1;">${s.completedFirstMatch}</div>
                            <div style="font-size:0.54rem; font-weight:850; color:#94a3b8; text-transform:uppercase; margin-top:3px;">1er Partido</div>
                        </div>
                        <div style="background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.09); border-radius:12px; padding:8px 6px; text-align:center;">
                            <div style="font-size:1.15rem; font-weight:950; color:#CCFF00; line-height:1;">+${s.bonusPoints}</div>
                            <div style="font-size:0.54rem; font-weight:850; color:#94a3b8; text-transform:uppercase; margin-top:3px;">Pts Ranking</div>
                        </div>
                    </div>

                    <div style="display:flex; flex-direction:column; gap:5px;">
                        ${friendsListHtml}
                    </div>
                </div>
            `;
        }

        async hydrateProfileCard(user) {
            const root = typeof document !== 'undefined' ? document.getElementById('player-referral-card-root') : null;
            if (!root) return;
            const u = this._resolveUser(user);
            if (!u) return;
            try {
                const stats = await this.getReferralStats(u);
                const latestRoot = document.getElementById('player-referral-card-root');
                if (latestRoot) {
                    latestRoot.innerHTML = this.renderProfileCard(u, stats);
                }
            } catch (e) {
                console.warn('⚠️ [ReferralService] Error hidratando tarjeta de perfil:', e?.message);
            }
        }

        renderSectionBanner(section = 'americanas', user = null, stats = null) {
            const u = this._resolveUser(user);
            if (!u) return '';
            const invitedCount = stats ? stats.totalInvited : 0;

            const themeMap = {
                americanas: {
                    accent: '#CCFF00',
                    accentSoft: 'rgba(204, 255, 0, 0.16)',
                    border: 'rgba(204, 255, 0, 0.45)',
                    title: '¿Traes un compi a jugar?',
                    sub: `Invita por WhatsApp y suma +${REWARD_POINTS} pts al completar su 1er partido`,
                    rootId: 'section-referral-banner-root'
                },
                entrenos: {
                    accent: '#38bdf8',
                    accentSoft: 'rgba(56, 189, 248, 0.18)',
                    border: 'rgba(56, 189, 248, 0.48)',
                    title: '¿Traes un compi a entrenar?',
                    sub: `Invita por WhatsApp y suma +${REWARD_POINTS} pts al completar su 1er partido`,
                    rootId: 'section-referral-banner-root'
                },
                ranking: {
                    accent: '#fbbf24',
                    accentSoft: 'rgba(251, 191, 36, 0.18)',
                    border: 'rgba(251, 191, 36, 0.48)',
                    title: `Escala +${REWARD_POINTS} pts en el Ranking`,
                    sub: `Invita un amigo por WhatsApp · +${REWARD_POINTS} pts al jugar su 1er partido`,
                    rootId: 'ranking-referral-banner-root'
                }
            };
            const cfg = themeMap[section] || themeMap.americanas;
            const countId = `${cfg.rootId}-count`;

            return `
                <div class="sp-referral-section-banner" style="border-color: ${cfg.border};">
                    <div class="sp-rsb-left">
                        <div class="sp-rsb-top">
                            <span class="sp-rsb-badge" style="background: ${cfg.accentSoft}; color: ${cfg.accent}; border-color: ${cfg.border};">
                                🎁 TRAE A UN AMIGO · +${REWARD_POINTS} PTS
                            </span>
                            <button type="button"
                                    id="${countId}"
                                    class="sp-rsb-count"
                                    onclick="window.Router && window.Router.navigate('profile')"
                                    title="${invitedCount} ${invitedCount === 1 ? 'amigo invitado' : 'amigos invitados'}">
                                👥 ${invitedCount}
                            </button>
                        </div>
                        <div class="sp-rsb-title" onclick="window.Router && window.Router.navigate('profile')">
                            ${escapeHtml(cfg.title)}
                        </div>
                        <div class="sp-rsb-sub">${escapeHtml(cfg.sub)}</div>
                    </div>

                    <div class="sp-rsb-actions">
                        <button type="button" onclick="window.ReferralService.shareViaWhatsApp()" class="sp-rsb-wa haptic-feedback">
                            <i class="fab fa-whatsapp"></i>
                            <span>Invitar</span>
                        </button>
                        <button type="button" data-icon-only="1" onclick="window.ReferralService.copyInviteLink(null, this)" class="sp-rsb-copy haptic-feedback" title="Copiar enlace personal">
                            <i class="fas fa-copy"></i>
                        </button>
                    </div>
                </div>
            `;
        }

        async hydrateSectionBanner(rootId = 'section-referral-banner-root', section = 'americanas', user = null) {
            const countId = `${rootId}-count`;
            const pill = typeof document !== 'undefined' ? document.getElementById(countId) : null;
            if (!pill) return;
            const u = this._resolveUser(user);
            if (!u) return;
            try {
                const stats = await this.getReferralStats(u);
                const latestPill = document.getElementById(countId);
                if (latestPill) {
                    latestPill.textContent = `👥 ${stats.totalInvited}`;
                    latestPill.title = `${stats.totalInvited} ${stats.totalInvited === 1 ? 'amigo invitado' : 'amigos invitados'}`;
                }
            } catch (_) {}
        }

        renderDashboardCard(user, stats = null) {
            return this.renderSectionBanner('americanas', user, stats);
        }

        async hydrateDashboardCard(user) {
            return this.hydrateSectionBanner('section-referral-banner-root', 'americanas', user);
        }

        _extractPlayerIdsFromMatch(match) {
            if (!match || typeof match !== 'object') return [];
            const raw = [];
            if (Array.isArray(match.team_a_ids)) raw.push(...match.team_a_ids);
            if (Array.isArray(match.team_b_ids)) raw.push(...match.team_b_ids);
            if (Array.isArray(match.players)) raw.push(...match.players);
            ['player1', 'player2', 'player3', 'player4'].forEach(k => {
                if (match[k]) raw.push(match[k].id || match[k].uid || match[k]);
            });
            const cleaned = raw
                .map(x => (typeof x === 'object' && x ? (x.id || x.uid || '') : String(x || '')).trim())
                .filter(id => id && id !== 'vacante_id' && !id.toLowerCase().includes('guest'));
            return Array.from(new Set(cleaned));
        }

        async processFirstMatchReferralRewards(match, sourceCollection = 'matches') {
            const db = window.db || (window.firebase && typeof window.firebase.firestore === 'function' ? window.firebase.firestore() : null);
            if (!db || !match) return [];

            const playerIds = this._extractPlayerIdsFromMatch(match);
            if (playerIds.length === 0) return [];

            const grantedResults = [];
            const FieldValue = window.firebase && window.firebase.firestore && window.firebase.firestore.FieldValue;

            for (const pid of playerIds) {
                try {
                    const playerRef = db.collection('players').doc(pid);
                    const playerSnap = await playerRef.get();
                    if (!playerSnap || !playerSnap.exists) continue;

                    const pData = playerSnap.data() || {};
                    const referredBy = this.sanitizeRefId(pData.referredBy);
                    if (!referredBy) continue;
                    if (pData.referralRewardGranted === true) continue;
                    if (referredBy === pid || (pData.uid && referredBy === String(pData.uid))) continue;

                    // Resolve referrer doc
                    let referrerRef = db.collection('players').doc(referredBy);
                    let referrerSnap = await referrerRef.get();
                    if (!referrerSnap || !referrerSnap.exists) {
                        const qSnap = await db.collection('players').where('uid', '==', referredBy).limit(1).get();
                        if (qSnap && !qSnap.empty) {
                            referrerRef = qSnap.docs[0].ref;
                            referrerSnap = qSnap.docs[0];
                        } else {
                            continue;
                        }
                    }

                    const isoNow = new Date().toISOString();
                    const friendName = pData.name || pData.displayName || 'Tu amigo';
                    const serverTs = FieldValue ? FieldValue.serverTimestamp() : isoNow;

                    const txRes = await db.runTransaction(async (tx) => {
                        const freshPlayer = await tx.get(playerRef);
                        if (!freshPlayer.exists) return null;
                        const fp = freshPlayer.data() || {};
                        if (fp.referralRewardGranted === true || !fp.referredBy) return null;

                        const freshReferrer = await tx.get(referrerRef);
                        if (!freshReferrer.exists) return null;

                        tx.update(playerRef, {
                            referralRewardGranted: true,
                            referralRewardMatchId: match.id || null,
                            referralRewardSource: sourceCollection,
                            referralRewardGrantedAt: serverTs
                        });

                        const rewardEntry = {
                            friendId: pid,
                            friendName,
                            matchId: match.id || null,
                            source: sourceCollection,
                            points: REWARD_POINTS,
                            grantedAt: isoNow
                        };

                        const refData = freshReferrer.data() || {};
                        const refUpdate = {
                            referral_bonus_points: FieldValue
                                ? FieldValue.increment(REWARD_POINTS)
                                : ((parseInt(refData.referral_bonus_points || 0, 10) || 0) + REWARD_POINTS),
                            ranking_points: FieldValue
                                ? FieldValue.increment(REWARD_POINTS)
                                : ((parseInt(refData.ranking_points || 0, 10) || 0) + REWARD_POINTS),
                            referrals_rewarded_count: FieldValue
                                ? FieldValue.increment(1)
                                : ((parseInt(refData.referrals_rewarded_count || 0, 10) || 0) + 1),
                            referral_rewards: FieldValue
                                ? FieldValue.arrayUnion(rewardEntry)
                                : [...(Array.isArray(refData.referral_rewards) ? refData.referral_rewards : []), rewardEntry]
                        };
                        tx.update(referrerRef, refUpdate);
                        return { referrerId: referrerRef.id, friendName };
                    });

                    if (txRes) {
                        grantedResults.push(txRes);
                        delete this._statsCache[txRes.referrerId];
                        try {
                            await db.collection('players').doc(txRes.referrerId).collection('notifications').add({
                                title: '🎁 ¡Tu amigo completó su 1er partido!',
                                body: `${txRes.friendName} ha jugado su primer partido. Has ganado +${REWARD_POINTS} pts en el Ranking oficial.`,
                                type: 'referral_reward',
                                points: REWARD_POINTS,
                                read: false,
                                created_at: serverTs
                            });
                        } catch (_) {}
                    }
                } catch (err) {
                    const msg = String(err?.code || err?.message || '').toLowerCase();
                    if (msg.includes('permission')) {
                        console.log('ℹ️ [ReferralService] Recompensa diferida al backend seguro (Cloud Function).');
                    } else {
                        console.warn('⚠️ [ReferralService] Error procesando recompensa referido:', err?.message || err);
                    }
                }
            }

            return grantedResults;
        }
    }

    window.ReferralService = new ReferralService();
    console.log('🎁 ReferralService Global Loaded (Trae a un amigo)');
})();
