
window.AdminViews = window.AdminViews || {};

function _escHtml(v) {
    if (v === null || v === undefined) return '';
    return String(v).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
}

window.openEditUserModalById = function (uid) {
    const list = window.allUsersCache || window.filteredUsers || [];
    const user = list.find(u => String(u.id) === String(uid) || String(u.uid) === String(uid));
    if (user && typeof window.openEditUserModal === 'function') {
        window.openEditUserModal(user);
    }
};

window.showPlayerLevelChartById = function (uid) {
    const list = window.allUsersCache || window.filteredUsers || [];
    const user = list.find(u => String(u.id) === String(uid) || String(u.uid) === String(uid));
    if (typeof window.showPlayerLevelChart === 'function') {
        window.showPlayerLevelChart(uid, user ? user.name : 'Jugador');
    }
};

window.runSecurityPrivacyMigration = async function (btnEl) {
    const curUser = window.AdminAuth ? window.AdminAuth.user : null;
    const role = String(curUser?.role || '').toLowerCase().trim();
    if (!['super_admin', 'superadmin'].includes(role)) {
        if (window.PremiumModal) {
            window.PremiumModal.alert({ title: '🔒 SOLO SUPERADMIN', message: 'Esta operación de seguridad solo puede ejecutarla un SuperAdmin.', type: 'warning' });
        }
        return;
    }

    if (window.PremiumModal && typeof window.PremiumModal.confirm === 'function') {
        const ok = await window.PremiumModal.confirm({
            title: '🛡️ MIGRACIÓN DE SEGURIDAD Y PRIVACIDAD',
            message: 'Se moverán todas las contraseñas heredadas fuera de los documentos públicos de jugadores hacia la colección protegida del servidor (auth_credentials) y se sincronizarán teléfonos/emails en players_private. ¿Continuar?',
            confirmText: 'EJECUTAR MIGRACIÓN',
            cancelText: 'CANCELAR'
        });
        if (!ok) return;
    }

    const origHtml = btnEl ? btnEl.innerHTML : '';
    if (btnEl) {
        btnEl.disabled = true;
        btnEl.innerHTML = '<i class="fas fa-spinner fa-spin"></i> <span>MIGRANDO...</span>';
    }

    try {
        if (!window.firebase || typeof window.firebase.functions !== 'function') {
            throw new Error('Firebase Functions SDK no disponible.');
        }
        const fn = window.firebase.functions().httpsCallable('migratePlayerPrivacyAndCredentials');
        const res = await fn();
        const d = (res && res.data) || {};
        if (window.PremiumModal) {
            window.PremiumModal.alert({
                title: '✅ MIGRACIÓN COMPLETADA',
                message: `Jugadores revisados: <strong>${d.total || 0}</strong><br>Contraseñas migradas y purgadas: <strong>${d.migratedPasswords || 0}</strong><br>Perfiles privados sincronizados: <strong>${d.syncedPrivateProfiles || 0}</strong>`,
                type: 'success'
            });
        }
    } catch (err) {
        console.error('❌ Error en migración de seguridad:', err);
        if (window.PremiumModal) {
            window.PremiumModal.alert({
                title: '❌ ERROR DE MIGRACIÓN',
                message: _escHtml(err?.message || 'No se pudo completar la migración.'),
                type: 'error'
            });
        }
    } finally {
        if (btnEl) {
            btnEl.disabled = false;
            btnEl.innerHTML = origHtml;
        }
    }
};

function _parseAdminSideToken(rawVal) {
    if (rawVal === null || rawVal === undefined) return null;
    const norm = String(rawVal)
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
    if (!norm) return null;
    if (norm.includes('rev') || norm.includes('izq') || norm.includes('left') || norm.includes('backhand')) return 'REVES';
    if (norm.includes('drive') || norm.includes('drv') || norm.includes('der') || norm.includes('right') || norm.includes('forehand')) return 'DRIVE';
    if (norm.includes('indiff') || norm.includes('indiferent') || norm.includes('ambos') || norm.includes('poli') || norm.includes('both') || norm.includes('cualquiera')) return 'INDIFF';
    return null;
}

function resolveAdminSidePref(u) {
    if (!u || typeof u !== 'object') return 'INDIFF';
    if (window.PadelFutCard && typeof window.PadelFutCard.resolvePlayerSide === 'function') {
        const res = window.PadelFutCard.resolvePlayerSide(u);
        if (res && res.adminValue) return res.adminValue;
    }
    const sidePref = _parseAdminSideToken(u.side_preference);
    if (sidePref === 'DRIVE' || sidePref === 'REVES') return sidePref;

    let firstIndiff = sidePref === 'INDIFF' ? 'INDIFF' : null;
    const candidates = [u.play_preference, u.preferred_side, u.position, u.posicion, u.play_side, u.lado, u.side];
    for (const raw of candidates) {
        const parsed = _parseAdminSideToken(raw);
        if (!parsed) continue;
        if (parsed === 'DRIVE' || parsed === 'REVES') return parsed;
        if (parsed === 'INDIFF' && !firstIndiff) firstIndiff = 'INDIFF';
    }
    return firstIndiff || 'INDIFF';
}

function sidePrefToAppPref(adminSide) {
    if (adminSide === 'DRIVE') return 'drive';
    if (adminSide === 'REVES') return 'reves';
    return 'ambos';
}

window.allUsersCache = Array.isArray(window.allUsersCache) ? window.allUsersCache : [];

window._playerHasMatchHistory = window._playerHasMatchHistory || function (user) {
    if (!user) return false;
    const n = parseInt(user.total_matches || user.matches_played || ((user.wins || 0) + (user.losses || 0)) || 0, 10);
    return n > 0 || !!user.lastLevelUpdate || !!user.last_recalc;
};

window._calculateLevelFromTeams = window._calculateLevelFromTeams || function (user, teams) {
    const teamLevels = (window.AppConstants && window.AppConstants.TEAM_LEVELS) ? window.AppConstants.TEAM_LEVELS : {};
    if (!teams || teams.length === 0) return null;

    let maxLevel = 0;
    let hasTeamLevel = false;

    teams.forEach(t => {
        const lvl = teamLevels[t];
        if (lvl) {
            hasTeamLevel = true;
            if (lvl > maxLevel) {
                maxLevel = lvl;
            }
        }
    });

    return hasTeamLevel ? maxLevel : null;
};

function _normalizeAdminPlayerPhone(rawVal) {
    const trimmed = String(rawVal || '').trim();
    if (trimmed.toUpperCase() === 'NOA') return 'NOA';
    let digits = trimmed.replace(/\D/g, '');
    if (digits.startsWith('0034') && digits.length > 11) {
        digits = digits.slice(4);
    } else if (digits.startsWith('34') && digits.length === 11) {
        digits = digits.slice(2);
    }
    return digits;
}

// Modal Global Triggers & Accessibility Helpers (Immediate Availability)
window._lastFocusedBeforeUserModal = null;

function _getModalFocusableElements(modalEl) {
    if (!modalEl) return [];
    const selector = [
        'a[href]',
        'button:not([disabled])',
        'input:not([type="hidden"]):not([disabled])',
        'select:not([disabled])',
        'textarea:not([disabled])',
        '[tabindex]:not([tabindex="-1"])'
    ].join(', ');
    return Array.from(modalEl.querySelectorAll(selector)).filter((el) => {
        if (!el || el.offsetParent === null) return false;
        return !el.closest('.hidden');
    });
}

function _activateModalAccessibility(modalEl, closeFn) {
    if (!modalEl || typeof document === 'undefined') return;
    if (!window._lastFocusedBeforeUserModal && document.activeElement && !modalEl.contains(document.activeElement)) {
        window._lastFocusedBeforeUserModal = document.activeElement;
    }
    if (modalEl._a11yKeyHandler) {
        document.removeEventListener('keydown', modalEl._a11yKeyHandler);
    }
    const handler = (e) => {
        const isHidden = modalEl.classList.contains('hidden') || modalEl.style.display === 'none';
        if (isHidden) return;
        // No interceptar si hay un PremiumModal encima
        if (document.querySelector('.pm-overlay')) return;

        if (e.key === 'Escape') {
            e.preventDefault();
            if (typeof closeFn === 'function') closeFn();
            return;
        }
        if (e.key === 'Tab') {
            const focusables = _getModalFocusableElements(modalEl);
            if (!focusables.length) return;
            const first = focusables[0];
            const last = focusables[focusables.length - 1];
            if (e.shiftKey) {
                if (document.activeElement === first || !modalEl.contains(document.activeElement)) {
                    e.preventDefault();
                    last.focus();
                }
            } else if (document.activeElement === last || !modalEl.contains(document.activeElement)) {
                e.preventDefault();
                first.focus();
            }
        }
    };
    modalEl._a11yKeyHandler = handler;
    document.addEventListener('keydown', handler);
}

function _deactivateModalAccessibility(modalEl) {
    if (modalEl && modalEl._a11yKeyHandler && typeof document !== 'undefined') {
        document.removeEventListener('keydown', modalEl._a11yKeyHandler);
        modalEl._a11yKeyHandler = null;
    }
    const prev = window._lastFocusedBeforeUserModal;
    window._lastFocusedBeforeUserModal = null;
    if (prev && typeof prev.focus === 'function' && document.body && document.body.contains(prev)) {
        setTimeout(() => {
            try { prev.focus(); } catch (_) {}
        }, 20);
    }
}

function _clearAdminFormError(formEl, bannerId) {
    const banner = document.getElementById(bannerId);
    if (banner) {
        banner.classList.remove('is-visible');
        banner.innerHTML = '';
    }
    if (formEl) {
        formEl.querySelectorAll('[aria-invalid="true"]').forEach((el) => el.removeAttribute('aria-invalid'));
    }
}

function _showAdminFormError(formEl, bannerId, message, fieldEl = null) {
    const banner = document.getElementById(bannerId);
    if (banner) {
        banner.innerHTML = `<i class="fas fa-circle-exclamation" aria-hidden="true" style="margin-top:2px;flex-shrink:0;"></i><span>${_escHtml(message)}</span>`;
        banner.classList.add('is-visible');
    }
    if (formEl) {
        formEl.querySelectorAll('[aria-invalid="true"]').forEach((el) => el.removeAttribute('aria-invalid'));
    }
    if (fieldEl) {
        fieldEl.setAttribute('aria-invalid', 'true');
        setTimeout(() => {
            try {
                fieldEl.focus();
                if (typeof fieldEl.scrollIntoView === 'function') {
                    fieldEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
            } catch (_) {}
        }, 30);
    } else if (banner && typeof banner.scrollIntoView === 'function') {
        banner.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
}

window.closeAdminModal = function () {
    const modal = document.getElementById('admin-user-modal');
    const form = document.getElementById('admin-user-form');
    _clearAdminFormError(form, 'admin-user-form-error');
    if (modal) {
        modal.classList.add('hidden');
        modal.style.display = 'none';
        _deactivateModalAccessibility(modal);
    }
};

window.openCreateUserModal = function () {
    const modal = document.getElementById('admin-user-modal');
    if (!modal) {
        console.error("Modal admin-user-modal no encontrado en el DOM");
        return;
    }
    if (typeof window.bindAdminUserFormHandler === 'function') {
        window.bindAdminUserFormHandler();
    }
    const form = document.getElementById('admin-user-form');
    if (form) {
        form.reset();
        _clearAdminFormError(form, 'admin-user-form-error');
        if (form.elements['id']) form.elements['id'].value = '';
        if (form.elements['level']) form.elements['level'].value = '3.5';
        if (form.elements['gender']) form.elements['gender'].value = 'chico';
        if (form.elements['membership']) form.elements['membership'].value = 'somospadel_bcn';
        if (form.elements['role']) form.elements['role'].value = 'player';
        if (form.elements['status']) form.elements['status'].value = 'active';
        if (form.elements['matches_played']) form.elements['matches_played'].value = '0';
        if (form.elements['side_preference']) form.elements['side_preference'].value = 'INDIFF';
        if (form.elements['play_style']) form.elements['play_style'].value = 'ESTRATEGIA';

        const pwdInput = document.getElementById('admin-user-pwd-input');
        const pwdHint = document.getElementById('admin-user-pwd-hint');
        if (pwdInput) {
            delete pwdInput.dataset.editingUid;
            pwdInput.value = '';
            pwdInput.placeholder = "Opcional para jugadores sin app (mín. 5 caracteres)";
            pwdInput.type = 'password';
        }
        if (pwdHint) {
            pwdHint.innerHTML = 'Déjalo vacío si el jugador aún no necesita acceso a la app (mín. 5 caracteres).';
        }
        const toggle = document.getElementById('toggle-admin-user-pwd');
        if (toggle) {
            toggle.setAttribute('aria-pressed', 'false');
            toggle.setAttribute('aria-label', 'Mostrar contraseña');
            const ic = toggle.querySelector('i') || toggle;
            ic.classList.remove('fa-eye-slash');
            ic.classList.add('fa-eye');
        }

        const checkboxes = form.querySelectorAll('input[name="teams_somospadel_check"]');
        checkboxes.forEach(cb => cb.checked = false);

        const submitBtn = form.querySelector('button[type="submit"]');
        if (submitBtn) {
            submitBtn.textContent = 'REGISTRAR JUGADOR 🎾';
            submitBtn.disabled = false;
        }
    }

    const title = document.getElementById('modal-title');
    if (title) title.textContent = "Registrar Nuevo Jugador";

    _activateModalAccessibility(modal, window.closeAdminModal);
    modal.classList.remove('hidden');
    modal.style.display = 'flex';
    modal.style.zIndex = '999999';

    const nameInput = form ? form.elements['name'] : null;
    if (nameInput) setTimeout(() => nameInput.focus(), 80);
};

window.openEditUserModal = function (user) {
    if (!user) return;
    const modal = document.getElementById('admin-user-modal');
    if (!modal) return;
    if (typeof window.bindAdminUserFormHandler === 'function') {
        window.bindAdminUserFormHandler();
    }
    const form = document.getElementById('admin-user-form');
    if (!form) return;
    form.reset();
    _clearAdminFormError(form, 'admin-user-form-error');

    // Populate fields
    form.elements['id'].value = user.id;
    form.elements['name'].value = user.name || '';
    form.elements['phone'].value = user.phone || '';
    form.elements['level'].value = user.level || user.self_rate_level || 3.5;
    form.elements['gender'].value = user.gender || 'chico';
    form.elements['membership'].value = 'somospadel_bcn';
    const rawRole = user.role || 'player';
    const cleanRole = (rawRole === 'player_americanas') ? 'player' : (rawRole === 'admin_player' ? 'admin' : rawRole);
    form.elements['role'].value = cleanRole;
    form.elements['status'].value = user.status || 'active';
    form.elements['matches_played'].value = user.matches_played || 0;

    // Populate Smart Attributes
    if (form.elements['side_preference']) form.elements['side_preference'].value = resolveAdminSidePref(user);
    if (form.elements['play_style']) form.elements['play_style'].value = user.play_style || 'ESTRATEGIA';

    const pwdInput = document.getElementById('admin-user-pwd-input');
    const pwdHint = document.getElementById('admin-user-pwd-hint');
    if (pwdInput) {
        const currentUid = String(user.id || '').trim();
        pwdInput.dataset.editingUid = currentUid;
        const isHashed64 = Boolean(user.password && /^[a-f0-9]{64}$/i.test(String(user.password).trim()));
        const isScrypt = Boolean(user.password && String(user.password).startsWith('scrypt$'));

        if (isHashed64 || isScrypt) {
            pwdInput.value = '';
            pwdInput.placeholder = "Contraseña cifrada (escribe una nueva para cambiarla y poder verla)";
            if (pwdHint) {
                pwdHint.innerHTML = '🔒 La clave actual está cifrada de versiones anteriores. Escribe una nueva clave y guarda para actualizarla y poder verla siempre.';
            }
        } else {
            pwdInput.value = user.password || '';
            pwdInput.placeholder = "Introduce nueva contraseña (mín. 5 caracteres)";
            if (pwdHint) {
                pwdHint.innerHTML = user.password
                    ? '👁️ Pulsa el icono del ojo para ver la contraseña actual o escribe una nueva para cambiarla.'
                    : 'Este jugador aún no tiene contraseña asignada. Escribe una (mín. 5 caracteres) para darle acceso.';
            }
        }
        pwdInput.type = 'password';
        const toggle = document.getElementById('toggle-admin-user-pwd');
        if (toggle) {
            toggle.setAttribute('aria-pressed', 'false');
            toggle.setAttribute('aria-label', 'Mostrar contraseña');
            const ic = toggle.querySelector('i') || toggle;
            ic.classList.remove('fa-eye-slash');
            ic.classList.add('fa-eye');
        }

        // Cargar contraseña legible desde la ficha privada (players_private) si está guardada allí
        const activeDb = window.db || (window.firebase && typeof window.firebase.firestore === 'function' ? window.firebase.firestore() : null);
        if (activeDb && currentUid) {
            activeDb.collection('players_private').doc(currentUid).get()
                .then((privSnap) => {
                    if (!pwdInput || pwdInput.dataset.editingUid !== currentUid) return;
                    if (privSnap && privSnap.exists) {
                        const privData = privSnap.data() || {};
                        const savedPlain = privData.plain_password ? String(privData.plain_password).trim() : '';
                        if (savedPlain) {
                            if (!pwdInput.value) {
                                pwdInput.value = savedPlain;
                            }
                            pwdInput.placeholder = "Contraseña actual cargada";
                            if (pwdHint) {
                                pwdHint.innerHTML = '👁️ Pulsa el icono del ojo para ver la contraseña actual, o cámbiala y pulsa Guardar.';
                            }
                        }
                    }
                })
                .catch((e) => {
                    console.warn("⚠️ [admin-users] No se pudo consultar players_private:", e?.message || e);
                });
        }
    }

    // Populate Team Checkboxes
    const checkboxes = form.querySelectorAll('input[name="teams_somospadel_check"]');
    checkboxes.forEach(cb => cb.checked = false);

    if (user.team_somospadel) {
        if (Array.isArray(user.team_somospadel)) {
            user.team_somospadel.forEach(team => {
                const cb = Array.from(checkboxes).find(c => c.value === team);
                if (cb) cb.checked = true;
            });
        } else {
            const cb = Array.from(checkboxes).find(c => c.value === user.team_somospadel);
            if (cb) cb.checked = true;
        }
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) {
        submitBtn.textContent = 'GUARDAR CAMBIOS 💾';
        submitBtn.disabled = false;
    }

    const title = document.getElementById('modal-title');
    if (title) title.textContent = `Editar: ${user.name}`;

    _activateModalAccessibility(modal, window.closeAdminModal);
    modal.classList.remove('hidden');
    modal.style.display = 'flex';
    modal.style.zIndex = '999999';

    const nameInput = form.elements['name'];
    if (nameInput) setTimeout(() => nameInput.focus(), 80);
};

window.bindAdminUserFormHandler = function () {
    const userForm = document.getElementById('admin-user-form');
    if (!userForm) return false;
    if (userForm.dataset.handlerBound === '1') return true;
    userForm.dataset.handlerBound = '1';

    const clearOnInput = (ev) => {
        if (ev && ev.target && ev.target.getAttribute('aria-invalid') === 'true') {
            ev.target.removeAttribute('aria-invalid');
        }
        const banner = document.getElementById('admin-user-form-error');
        if (banner && banner.classList.contains('is-visible')) {
            banner.classList.remove('is-visible');
            banner.innerHTML = '';
        }
    };
    userForm.addEventListener('input', clearOnInput);
    userForm.addEventListener('change', clearOnInput);

    userForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        _clearAdminFormError(userForm, 'admin-user-form-error');
        const btn = userForm.querySelector('button[type="submit"]');
        const originalText = btn ? btn.textContent : 'REGISTRAR JUGADOR 🎾';
        if (btn) {
            btn.textContent = "Guardando...";
            btn.disabled = true;
        }

        let inlineHandled = false;
        try {
            const formData = new FormData(userForm);
            const id = String(formData.get('id') || '').trim();

            // Get Checked Teams
            const selectedTeams = [];
            userForm.querySelectorAll('input[name="teams_somospadel_check"]:checked').forEach(cb => {
                selectedTeams.push(cb.value);
            });

            // Calculate auto-level based on teams
            const gender = formData.get('gender') || 'chico';
            const dummyUser = { gender: gender };
            const autoLevel = typeof window._calculateLevelFromTeams === 'function'
                ? window._calculateLevelFromTeams(dummyUser, selectedTeams)
                : null;

            let rawLevel = formData.get('level') || '3.5';
            if (typeof rawLevel === 'string') rawLevel = rawLevel.replace(',', '.');
            let submittedLevel = parseFloat(rawLevel);
            if (isNaN(submittedLevel)) submittedLevel = 3.5;

            const usersList = Array.isArray(window.allUsersCache) ? window.allUsersCache : [];
            const originalUser = id ? usersList.find(u => u.id === id) : null;
            const originalLevel = originalUser ? parseFloat(originalUser.level || originalUser.self_rate_level || 3.5) : 3.5;
            const hasManualChange = Math.abs(submittedLevel - originalLevel) > 0.001;
            const playerHasHistory = !!(id && originalUser && window._playerHasMatchHistory && window._playerHasMatchHistory(originalUser));

            if (autoLevel !== null && !hasManualChange && !playerHasHistory) {
                submittedLevel = autoLevel;
            }
            const keepEloLevel = playerHasHistory && !hasManualChange;

            const rawName = (formData.get('name') || '').trim();
            const rawPhone = _normalizeAdminPlayerPhone(formData.get('phone'));

            if (!rawName) {
                inlineHandled = true;
                _showAdminFormError(userForm, 'admin-user-form-error', "Por favor introduce el nombre del jugador.", userForm.elements['name']);
                throw new Error("Por favor introduce el nombre del jugador.");
            }
            if (!rawPhone || (rawPhone.length !== 9 && rawPhone !== 'NOA')) {
                inlineHandled = true;
                _showAdminFormError(userForm, 'admin-user-form-error', "El teléfono debe contener exactamente 9 dígitos numéricos (o NOA).", userForm.elements['phone']);
                throw new Error("El teléfono debe contener exactamente 9 dígitos numéricos.");
            }

            const pwd = formData.get('password');
            const newPasswordPlain = (pwd && pwd.trim() !== '') ? pwd.trim() : '';
            if (newPasswordPlain && newPasswordPlain.length < 5) {
                inlineHandled = true;
                _showAdminFormError(userForm, 'admin-user-form-error', "La contraseña debe tener al menos 5 caracteres (o déjala vacía para jugador sin app).", userForm.elements['password']);
                throw new Error("La contraseña debe tener al menos 5 caracteres (o déjala vacía para jugador sin app).");
            }

            // Comprobación de teléfono duplicado al CREAR
            if (!id && usersList.length > 0) {
                const existing = usersList.find(u => {
                    const p = _normalizeAdminPlayerPhone(u.phone);
                    return p && p !== 'NOA' && p === rawPhone;
                });
                if (existing) {
                    const proceed = await window.PremiumModal.confirm({
                        title: "⚠️ TELÉFONO YA EXISTENTE",
                        message: `El número ${_escHtml(rawPhone)} ya está asignado al jugador "${_escHtml(existing.name)}". ¿Deseas registrar este jugador con el mismo número de todos modos?`,
                        confirmText: "SÍ, REGISTRAR",
                        cancelText: "MODIFICAR TELÉFONO"
                    });
                    if (!proceed) {
                        return;
                    }
                }
            }

            // Verificar que existe sesión Firebase real (no anónima) antes de escribir en Firestore
            if (window.AdminAuth && typeof window.AdminAuth.ensureStaffWriteSession === 'function') {
                const hasWriteSession = await window.AdminAuth.ensureStaffWriteSession();
                if (!hasWriteSession) {
                    throw new Error("Se requiere verificar tu sesión de Staff en Firebase para guardar jugadores en la base de datos.");
                }
            }

            const parsedMatches = parseInt(formData.get('matches_played'), 10);
            const safeMatchesPlayed = Number.isFinite(parsedMatches) && parsedMatches >= 0 ? parsedMatches : 0;

            const savedSidePref = _parseAdminSideToken(formData.get('side_preference')) || 'INDIFF';
            const userData = {
                name: rawName,
                phone: rawPhone,
                level: submittedLevel,
                self_rate_level: submittedLevel,
                gender: gender,
                membership: formData.get('membership') || 'somospadel_bcn',
                role: formData.get('role') || 'player',
                status: formData.get('status') || 'active',
                matches_played: safeMatchesPlayed,
                team_somospadel: selectedTeams.length > 0 ? selectedTeams : null,
                side_preference: savedSidePref,
                play_preference: sidePrefToAppPref(savedSidePref),
                play_style: formData.get('play_style') || 'ESTRATEGIA'
            };

            if (keepEloLevel) {
                delete userData.level;
                delete userData.self_rate_level;
                delete userData.matches_played;
            } else if (id && originalUser && hasManualChange && originalUser.initial_level !== undefined && originalUser.initial_level !== null) {
                const baseLvl = parseFloat(originalUser.initial_level);
                if (!isNaN(baseLvl)) {
                    userData.initial_level = Math.round((baseLvl + (submittedLevel - originalLevel)) * 100) / 100;
                }
            } else if (!id) {
                userData.initial_level = submittedLevel;
            }

            let passwordWarning = null;

            const persistPlayerCredentials = async (targetId, plainPwd, phoneVal, nameVal) => {
                if (!plainPwd || !targetId) return;
                const cleanPwd = String(plainPwd).trim();
                let savedAnywhere = false;
                let lastErr = null;

                // 1. Calcular hash SHA-256 compatible con AuthService y guardarlo en players/{id}
                let hashedPwd = '';
                try {
                    if (window.FirebaseDB?.security?.hashPassword) {
                        hashedPwd = await window.FirebaseDB.security.hashPassword(cleanPwd);
                    } else if (window.AuthService && typeof window.AuthService.hashPassword === 'function') {
                        hashedPwd = await window.AuthService.hashPassword(cleanPwd);
                    }
                } catch (_) {}

                try {
                    await FirebaseDB.players.update(targetId, {
                        password: hashedPwd || cleanPwd
                    });
                    savedAnywhere = true;
                } catch (dbPwdErr) {
                    lastErr = dbPwdErr;
                    console.warn("⚠️ [admin-users] No se pudo escribir hash en players:", dbPwdErr?.message || dbPwdErr);
                }

                // 2. Guardar copia consultable para administración en players_private/{id}
                try {
                    const activeDb = window.db || (window.firebase && typeof window.firebase.firestore === 'function' ? window.firebase.firestore() : null);
                    if (activeDb) {
                        const serverTs = (window.firebase?.firestore?.FieldValue?.serverTimestamp)
                            ? window.firebase.firestore.FieldValue.serverTimestamp()
                            : new Date().toISOString();
                        await activeDb.collection('players_private').doc(targetId).set({
                            plain_password: cleanPwd,
                            phone: phoneVal || '',
                            name: nameVal || '',
                            updated_at: serverTs
                        }, { merge: true });
                        savedAnywhere = true;
                    }
                } catch (privErr) {
                    console.warn("⚠️ [admin-users] No se pudo guardar en players_private:", privErr?.message || privErr);
                }

                // 3. Intentar sincronizar en segundo plano con Cloud Function setPlayerPassword (si está desplegada)
                if (window.firebase && typeof window.firebase.functions === 'function') {
                    try {
                        await window.firebase.functions().httpsCallable('setPlayerPassword')({
                            targetUid: targetId,
                            newPassword: cleanPwd
                        });
                        savedAnywhere = true;
                    } catch (fnErr) {
                        lastErr = fnErr;
                        const fnCode = String(fnErr?.code || '').toLowerCase();
                        const fnMsg = String(fnErr?.message || '').toLowerCase();
                        if (!savedAnywhere) {
                            passwordWarning = fnErr?.message || 'No se pudo actualizar la contraseña.';
                        } else {
                            console.info("ℹ️ [admin-users] Contraseña guardada en Firestore (Cloud Function setPlayerPassword no activa o sin sesión Cloud):", fnCode || fnMsg);
                        }
                    }
                }

                // 4. Si es un jugador nuevo (o sin cuenta en Firebase Auth), registrar también en Auth secundario sin cerrar la sesión del Admin
                if (phoneVal && phoneVal !== 'NOA' && cleanPwd.length >= 6 && window.firebase && window.FIREBASE_CONFIG) {
                    try {
                        const cleanDigits = String(phoneVal).replace(/\D/g, '');
                        if (cleanDigits.length === 9) {
                            const canonicalEmail = `${cleanDigits}@somospadel.com`;
                            const secAppName = 'sp_admin_provision_auth';
                            let secApp = (window.firebase.apps || []).find(a => a.name === secAppName);
                            if (!secApp) {
                                secApp = window.firebase.initializeApp(window.FIREBASE_CONFIG, secAppName);
                            }
                            const secAuth = secApp.auth();
                            await secAuth.createUserWithEmailAndPassword(canonicalEmail, cleanPwd)
                                .then(async (cred) => {
                                    if (cred && cred.user && nameVal) {
                                        await cred.user.updateProfile({ displayName: nameVal }).catch(() => {});
                                    }
                                    await secAuth.signOut().catch(() => {});
                                })
                                .catch(async (authCreateErr) => {
                                    // Si ya existe en Firebase Auth, el login por fallback / Firestore actualizará o validará su acceso
                                    await secAuth.signOut().catch(() => {});
                                    if (authCreateErr?.code !== 'auth/email-already-in-use') {
                                        console.debug("ℹ️ [admin-users] Auth secundario:", authCreateErr?.code || authCreateErr?.message);
                                    }
                                });
                        }
                    } catch (_) {}
                }

                if (!savedAnywhere && !passwordWarning) {
                    passwordWarning = lastErr?.message || 'No se pudo guardar la contraseña.';
                }
            };

            const saveOperation = async () => {
                if (id) {
                    await FirebaseDB.players.update(id, userData);
                    if (newPasswordPlain) {
                        await persistPlayerCredentials(id, newPasswordPlain, rawPhone, rawName);
                    }
                    window.closeAdminModal();
                    if (passwordWarning) {
                        window.PremiumModal.alert({
                            title: "⚠️ ACTUALIZADO CON AVISO",
                            message: `Los datos de "${_escHtml(rawName)}" se guardaron, pero no se pudo actualizar la contraseña: ${_escHtml(passwordWarning)}`,
                            type: 'warning'
                        });
                    } else {
                        window.PremiumModal.alert({ title: "✅ ACTUALIZADO", message: "Jugador actualizado correctamente.", type: 'success' });
                    }
                } else {
                    const created = await FirebaseDB.players.create(userData);
                    if (created && created.id) {
                        if (userForm.elements['id']) userForm.elements['id'].value = created.id;
                        if (!Array.isArray(window.allUsersCache)) window.allUsersCache = [];
                        if (!window.allUsersCache.some(u => u.id === created.id)) {
                            window.allUsersCache.unshift(created);
                        }
                    }
                    if (newPasswordPlain && created && created.id) {
                        await persistPlayerCredentials(created.id, newPasswordPlain, rawPhone, rawName);
                    }
                    window.closeAdminModal();
                    if (passwordWarning) {
                        window.PremiumModal.alert({
                            title: "⚠️ JUGADOR CREADO CON AVISO",
                            message: `"${_escHtml(rawName)}" se registró en la base de datos, pero no se pudo fijar su contraseña (${_escHtml(passwordWarning)}). Puedes editarlo para reintentar la contraseña.`,
                            type: 'warning'
                        });
                    } else {
                        window.PremiumModal.alert({ title: "🎉 REGISTRADO", message: `¡"${_escHtml(rawName)}" se ha registrado correctamente en la base de datos!`, type: 'success' });
                    }
                }
            };

            try {
                await saveOperation();
            } catch (saveErr) {
                const sMsg = (saveErr?.message || String(saveErr)).toLowerCase();
                if (sMsg.includes('client has already been terminated') || sMsg.includes('failed-precondition')) {
                    console.warn("⚠️ [admin-users] Fallo de cliente terminado al guardar. Re-inicializando Firestore y reintentando...");
                    if (window.reinitializeFirestore) {
                        await window.reinitializeFirestore();
                        await saveOperation();
                    } else {
                        throw saveErr;
                    }
                } else if (saveErr?.code === 'permission-denied' || sMsg.includes('permission-denied') || sMsg.includes('insufficient permissions')) {
                    throw new Error("Permisos insuficientes en Firestore. Verifica que tu cuenta tiene rol de Staff y vuelve a iniciar sesión desde admin-login.html.");
                } else {
                    throw saveErr;
                }
            }

            // Refresh en segundo plano sin bloquear la UI
            try {
                const users = await FirebaseDB.players.getAll(true);
                if (Array.isArray(users) && users.length > 0) {
                    window.allUsersCache = users;
                    window.filteredUsers = [...users];
                    window._allPlayersCache = users;
                }
                if (typeof window.multiFilterUsers === 'function' && document.getElementById('users-tbody')) {
                    window.multiFilterUsers();
                } else if (typeof window.renderUserRows === 'function' && document.getElementById('users-tbody')) {
                    window.renderUserRows(window.filteredUsers || window.allUsersCache);
                }
            } catch (refreshErr) {
                console.warn("⚠️ [admin-users] Error refrescando tabla tras guardar:", refreshErr);
            }

        } catch (err) {
            console.error("❌ [admin-users] Error guardando jugador:", err);
            const msg = err?.message || String(err);
            if (!inlineHandled) {
                _showAdminFormError(userForm, 'admin-user-form-error', "No se pudo guardar: " + msg);
                window.PremiumModal.alert({
                    title: "❌ ERROR",
                    message: "No se pudo guardar: " + _escHtml(msg),
                    type: 'error'
                });
            }
        } finally {
            if (btn) {
                btn.textContent = originalText;
                btn.disabled = false;
            }
        }
    });

    return true;
};

// Registrar handler inmediatamente al cargar el módulo (para + Crear -> Nuevo Jugador desde cualquier vista)
if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => window.bindAdminUserFormHandler());
    } else {
        window.bindAdminUserFormHandler();
    }
}

window.AdminViews.users = async function () {
    const navId = window._currentAdminNavId;
    const content = document.getElementById('content-area');
    const titleEl = document.getElementById('page-title');

    if (titleEl) titleEl.textContent = 'BBDD JUGADORES';

    // Setup Render Function
    // ========================================================
    // 📊 BIG DATA & INTELIGENCIA DE BASE DE DATOS
    // ========================================================
    window.calculateDatabaseIntelligence = (players) => {
        if (!players || !players.length) return {
            total: 0, active: 0, pending: 0, blocked: 0,
            chico: 0, chica: 0, avgLevel: '3.50', totalMatches: 0,
            reliable: 0, questionable: 0, rusty: 0, unverified: 0
        };
        const total = players.length;
        let active = 0, pending = 0, blocked = 0;
        let chico = 0, chica = 0;
        let totalLevel = 0, countLevel = 0;
        let totalMatches = 0;
        let reliable = 0, questionable = 0, rusty = 0, unverified = 0;

        for (let i = 0; i < total; i++) {
            const u = players[i];
            if (u.status === 'pending') pending++;
            else if (u.status === 'blocked') blocked++;
            else active++;

            if (u.gender === 'chica') chica++;
            else if (u.gender === 'chico') chico++;

            const lvl = parseFloat(u.level || u.self_rate_level || 3.5);
            if (!isNaN(lvl) && lvl > 0) {
                totalLevel += lvl;
                countLevel++;
            }

            totalMatches += (parseInt(u.matches_played) || 0);

            if (window.LevelReliabilityService) {
                const rel = window.LevelReliabilityService.getReliability(u);
                if (rel.color === '#00ff64') reliable++;
                else if (rel.color === '#FFD700') questionable++;
                else if (rel.color === '#FF5555') rusty++;
                else unverified++;
            }
        }

        return {
            total,
            active,
            pending,
            blocked,
            chico,
            chica,
            avgLevel: countLevel > 0 ? (totalLevel / countLevel).toFixed(2) : '3.50',
            totalMatches,
            reliable,
            questionable,
            rusty,
            unverified
        };
    };

    // ========================================================
    // 📄 ESTADO Y CONTROLADOR DE PAGINACIÓN FLUIDA
    // ========================================================
    window.userPaginationState = window.userPaginationState || {
        page: 1,
        pageSize: 25
    };

    window.changeUserPage = (newPage) => {
        window.userPaginationState.page = parseInt(newPage) || 1;
        window.renderUserRows(window.filteredUsers || window.allUsersCache || []);
        const scrollContainer = document.querySelector('.players-table-scroll-container');
        if (scrollContainer) scrollContainer.scrollTop = 0;
    };

    window.changeUserPageSize = (newSize) => {
        window.userPaginationState.pageSize = parseInt(newSize);
        window.userPaginationState.page = 1;
        window.renderUserRows(window.filteredUsers || window.allUsersCache || []);
        const scrollContainer = document.querySelector('.players-table-scroll-container');
        if (scrollContainer) scrollContainer.scrollTop = 0;
    };

    window.applyQuickFilterChip = (type, val) => {
        const all = window.allUsersCache || [];
        // Deseleccionar o marcar chip
        document.querySelectorAll('.filter-quick-chip').forEach(c => c.style.background = 'white');
        document.querySelectorAll('.filter-quick-chip').forEach(c => c.style.borderColor = '#cbd5e1');

        if (type === 'all') {
            window.resetFilters();
            return;
        }

        window.resetFilters();
        if (type === 'pending') {
            const sel = document.getElementById('filter-status');
            if (sel) sel.value = 'pending';
        } else if (type === 'gender') {
            const sel = document.getElementById('filter-gender');
            if (sel) sel.value = val;
        } else if (type === 'reliability') {
            const sel = document.getElementById('filter-reliability');
            if (sel) sel.value = val;
        }

        window.multiFilterUsers();
    };

    // Setup Render Function
    window.renderUserRows = (data) => {
        const tbody = document.getElementById('users-tbody');
        if (!tbody) return;

        const allUsers = window.allUsersCache || data || [];
        const kpi = window.calculateDatabaseIntelligence(allUsers);

        // Actualizar métricas KPI en pantalla
        const kpiTotalEl = document.getElementById('kpi-val-total');
        if (kpiTotalEl) kpiTotalEl.textContent = kpi.total;
        const kpiGenderEl = document.getElementById('kpi-sub-gender');
        if (kpiGenderEl) kpiGenderEl.textContent = `👨 ${kpi.chico} chicos · 👩 ${kpi.chica} chicas`;

        const kpiActiveEl = document.getElementById('kpi-val-active');
        if (kpiActiveEl) kpiActiveEl.textContent = `${kpi.active} Activos`;
        const kpiPendingSubEl = document.getElementById('kpi-sub-pending');
        if (kpiPendingSubEl) {
            kpiPendingSubEl.innerHTML = kpi.pending > 0 
                ? `<span style="color:#d97706; font-weight:800; animation: blink 1.5s infinite;">⏳ ${kpi.pending} Pendientes</span>`
                : `<span style="color:#10b981; font-weight:700;">✅ Todo validado</span>`;
        }

        const kpiLevelEl = document.getElementById('kpi-val-level');
        if (kpiLevelEl) kpiLevelEl.textContent = `${kpi.avgLevel} ELO`;
        const kpiRelSubEl = document.getElementById('kpi-sub-level');
        if (kpiRelSubEl) kpiRelSubEl.textContent = `🟢 ${kpi.reliable} fiables · 🟡 ${kpi.questionable} dudosos`;

        const kpiMatchesEl = document.getElementById('kpi-val-matches');
        if (kpiMatchesEl) kpiMatchesEl.textContent = `${kpi.totalMatches} Partidos`;

        // Actualizar contador del botón de pendientes y badges globales
        const pendingBadge = document.getElementById('pending-counter-badge');
        const pendingBtn = document.getElementById('btn-pending-players');
        if (pendingBadge) {
            pendingBadge.textContent = kpi.pending;
            if (kpi.pending > 0) {
                pendingBadge.style.background = '#f59e0b';
                if (pendingBtn) {
                    pendingBtn.style.borderColor = '#f59e0b';
                    pendingBtn.style.background = 'rgba(245, 158, 11, 0.15)';
                    pendingBtn.style.boxShadow = '0 0 12px rgba(245, 158, 11, 0.3)';
                }
            } else {
                pendingBadge.style.background = '#64748b';
                if (pendingBtn) {
                    pendingBtn.style.boxShadow = 'none';
                    pendingBtn.style.background = 'rgba(245, 158, 11, 0.08)';
                }
            }
        }
        if (window.AdminNotifications && typeof window.AdminNotifications.updatePendingCount === 'function') {
            window.AdminNotifications.updatePendingCount(kpi.pending);
        }

        const totalFiltered = data.length;
        const countHeaderEl = document.getElementById('players-total-count');
        if (countHeaderEl) countHeaderEl.textContent = `TOTAL: ${totalFiltered}`;

        if (totalFiltered === 0) {
            tbody.innerHTML = '<tr><td colspan="8" style="text-align:center; padding: 2.5rem; color:#64748b; font-weight:700;"><i class="fas fa-search" style="font-size:1.8rem; margin-bottom:8px; display:block; color:#94a3b8;"></i>No se encontraron jugadores con los filtros seleccionados.</td></tr>';
            const pagBar = document.getElementById('users-pagination-bar');
            if (pagBar) pagBar.innerHTML = '';
            return;
        }

        // Paginación
        const pageSize = window.userPaginationState.pageSize;
        const totalPages = pageSize === -1 ? 1 : Math.max(1, Math.ceil(totalFiltered / pageSize));
        if (window.userPaginationState.page > totalPages) window.userPaginationState.page = totalPages;
        if (window.userPaginationState.page < 1) window.userPaginationState.page = 1;
        const curPage = window.userPaginationState.page;

        const startIdx = (curPage - 1) * (pageSize === -1 ? totalFiltered : pageSize);
        const endIdx = pageSize === -1 ? totalFiltered : Math.min(startIdx + pageSize, totalFiltered);
        const pageData = pageSize === -1 ? data : data.slice(startIdx, endIdx);

        // EXPERT DEBUG: check if AdminAuth is ready
        const adminUser = window.AdminAuth ? window.AdminAuth.user : null;
        const canManageUsers = adminUser && window.AdminAuth.hasAdminRole(adminUser.role);
        const availableTeams = Object.keys(AppConstants.TEAM_LEVELS || {});

        tbody.innerHTML = pageData.map(u => {
            const isPending = u.status === 'pending';
            let roleBadge = window.RoleService ? window.RoleService.getBadgeHtml(u.role) : _escHtml(String(u.role || 'player').toUpperCase());
            const isSuper = u.role === 'super_admin';
            const safePhone = String(u.phone || '').replace(/\D/g, '');
            const safeId = _escHtml(u.id);
            const safeName = _escHtml(u.name || 'Sin Nombre');
            const safeInitial = _escHtml(String(u.name || '?').charAt(0).toUpperCase());
            const safeDisplayPhone = _escHtml(u.phone || '-');
            const teams = Array.isArray(u.team_somospadel) ? u.team_somospadel : (u.team_somospadel ? [u.team_somospadel] : []);

            return `
                <tr class="pro-table-row" style="background: ${isPending ? 'rgba(255,165,0,0.12)' : 'transparent'}; border-left: ${isPending ? '4px solid #ff9800' : 'none'};">
                <td data-col="identidad">
                    <div style="display: flex; align-items: center; gap: 12px; min-width: 0; padding: 6px 0;">
                        <div class="pro-avatar" style="flex-shrink: 0; background: ${isSuper ? 'linear-gradient(135deg, #FFD700, #FFA500)' : (u.role === 'admin_player' ? 'var(--primary-glow)' : (isPending ? '#ff9800' : '#f1f5f9'))}; color: ${isSuper ? 'black' : '#0f172a'}; border: 1px solid #cbd5e1; box-shadow: ${isSuper ? '0 0 10px #FFD700' : 'none'}; font-weight: 800; width: 38px; height: 38px; border-radius: 50%; display: flex; align-items: center; justify-content: center;">
                            ${isPending ? '⏳' : safeInitial}
                        </div>
                        <div style="display: flex; flex-direction: column; gap: 4px; min-width: 0; text-align: left;">
                            <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                                <div style="font-weight: 800; color: ${isSuper ? '#d97706' : '#0f172a'}; font-size: 0.95rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 140px;" title="${safeName}">${safeName}</div>
                                ${isPending ? '<span style="font-size:0.5rem; background: #ff9800; color:black; padding: 2px 5px; border-radius:4px; font-weight:800; letter-spacing:1px; animation: blink 1.5s infinite; white-space: nowrap; display: inline-block;">SOLICITUD</span>' : ''}
                            </div>
                            <div style="display: flex; align-items: center;">
                                ${roleBadge}
                            </div>
                        </div>
                    </div>
                </td>
                
                <td data-col="equipos">
                    <div style="display:flex; flex-direction:column; gap:4px; max-width: 150px;">
                        <div style="display:flex; flex-wrap:wrap; gap:4px;">
                            ${teams.map(t => {
                                const safeTeam = _escHtml(t);
                                const safeTeamUpper = _escHtml(String(t).toUpperCase());
                                return `
                                <span style="font-size:0.58rem; background: #6366f1; color:white; padding: 2px 6px; border-radius:4px; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:4px; white-space: nowrap;" 
                                      title="Clic para quitar" onclick="quickRemoveTeam('${safeId}', '${safeTeam}')">
                                    ${safeTeamUpper} <span style="opacity:0.6; font-size: 0.5rem;">✕</span>
                                </span>`;
                            }).join('')}
                        </div>
                        ${canManageUsers ? `
                        <select class="pro-input-micro" style="width: 100%; max-width: 120px; font-size:0.65rem; color: var(--text-muted); padding: 2px; border-radius: 6px; border: 1px solid #cbd5e1;" onchange="quickAddTeam('${safeId}', this.value); this.value='';">
                            <option value="" style="color:black;">+ Añadir...</option>
                            ${availableTeams.map(at => `<option value="${_escHtml(at)}" style="color:black;">${_escHtml(at)}</option>`).join('')}
                        </select>` : ''}
                    </div>
                </td>

                <td data-col="contacto">
                    <div style="display:flex; align-items:center; gap:6px; flex-wrap: nowrap; white-space: nowrap;">
                         <span style="color: #0f172a; font-family: 'Outfit'; font-weight: 700; font-size: 0.85rem; letter-spacing: 0.5px;">${safeDisplayPhone}</span>
                         <button onclick="window.openWhatsAppActions('${safePhone}', '')" title="Abrir Chat de WhatsApp" style="cursor:pointer; background: rgba(37, 211, 102, 0.1); color: #16a34a; border: 1px solid rgba(37, 211, 102, 0.4); width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 0.85rem; transition: all 0.2s; flex-shrink: 0;" onmouseover="this.style.background='rgba(37,211,102,0.2)'; this.style.borderColor='#25d366';" onmouseout="this.style.background='rgba(37,211,102,0.1)'; this.style.borderColor='rgba(37,211,102,0.4)';">
                            <i class="fab fa-whatsapp"></i>
                         </button>
                    </div>
                </td>
                <td data-col="nivel">
                    <div style="display: flex; align-items: center; gap: 6px; white-space: nowrap;">
                        <span style="background: #e2e8f0; color: #0f172a; font-family: 'Outfit'; font-weight: 800; font-size: 0.82rem; padding: 3px 7px; border-radius: 6px; border: 1px solid #cbd5e1; display: inline-block;">
                            ${(() => {
                                const l = parseFloat(u.level || u.self_rate_level || 3.5);
                                return isNaN(l) ? '3.50' : l.toFixed(2);
                            })()}
                        </span>
                        ${(() => {
                            if (window.LevelReliabilityService) {
                                const rel = window.LevelReliabilityService.getReliability(u);
                                return `<i class="fas ${rel.icon}" style="color: ${rel.color} !important; font-size: 0.75rem; cursor: help;" title="${rel.label}"></i>`;
                            }
                            return '';
                        })()}
                        
                        ${(() => {
                            const resolvedSide = resolveAdminSidePref(u);
                            const hasAnySideField = Boolean(
                                (u.side_preference && String(u.side_preference).trim() !== '') ||
                                _parseAdminSideToken(u.play_preference) ||
                                _parseAdminSideToken(u.preferred_side) ||
                                _parseAdminSideToken(u.position || u.posicion)
                            );
                            if (resolvedSide === 'DRIVE') {
                                return '<i class="fas fa-arrow-right" style="color: #60a5fa !important; font-size: 0.7rem;" title="Lado: Drive"></i>';
                            }
                            if (resolvedSide === 'REVES') {
                                return '<i class="fas fa-arrow-left" style="color: #f87171 !important; font-size: 0.7rem;" title="Lado: Revés"></i>';
                            }
                            if (resolvedSide === 'INDIFF' && hasAnySideField) {
                                return '<i class="fas fa-arrows-alt-h" style="color: #94a3b8 !important; font-size: 0.68rem;" title="Lado: Polivalente / Indiferente"></i>';
                            }
                            return '';
                        })()}
                        ${u.play_style === 'POTENCIA' ? '<i class="fas fa-bolt" style="color: #fbbf24 !important; font-size: 0.7rem;" title="Estilo: Potencia"></i>' : ''}
                        ${u.play_style === 'CONTROL' ? '<i class="fas fa-shield-halved" style="color: #34d399 !important; font-size: 0.7rem;" title="Estilo: Control"></i>' : ''}
                    </div>
                </td>
                <td data-col="genero">
                    <span style="display: inline-flex; align-items: center; white-space: nowrap; background: ${u.gender === 'chica' ? 'rgba(236, 72, 153, 0.08)' : (u.gender === 'chico' ? 'rgba(59, 130, 246, 0.08)' : 'rgba(245, 158, 11, 0.08)')}; color: ${u.gender === 'chica' ? '#ec4899' : (u.gender === 'chico' ? '#3b82f6' : '#d97706')}; border: 1px solid ${u.gender === 'chica' ? 'rgba(236, 72, 153, 0.25)' : (u.gender === 'chico' ? 'rgba(59, 130, 246, 0.25)' : 'rgba(245, 158, 11, 0.25)')}; font-weight: 800; padding: 4px 10px; border-radius: 8px; font-size: 0.65rem; letter-spacing: 0.5px;">
                        ${u.gender === 'chica' ? '👩 CHICA' : (u.gender === 'chico' ? '👨 CHICO' : '⚠️ SIN GÉNERO')}
                    </span>
                </td>

                <td data-col="partidos" style="text-align: center;">
                     <input type="number" 
                            class="pro-input-micro" 
                            style="width: 52px; text-align:center; font-family: 'Outfit'; font-weight:800; font-size:0.8rem; padding: 3px; border-radius: 8px; border: 1px solid #cbd5e1; background: white; ${canManageUsers ? '' : 'pointer-events:none; border:none; background:transparent;'}"
                            value="${u.matches_played || 0}"
                            min="0"
                            onchange="quickUpdateMatches('${u.id}', this.value)"
                     >
                </td>

                <td data-col="estado">
                     <span style="display: inline-flex; align-items: center; white-space: nowrap; background: ${isPending ? 'rgba(245, 158, 11, 0.08)' : (u.status === 'active' ? 'rgba(16, 185, 129, 0.08)' : 'rgba(239, 68, 68, 0.08)')}; color: ${isPending ? '#d97706' : (u.status === 'active' ? '#059669' : '#dc2626')}; border: 1px solid ${isPending ? 'rgba(245, 158, 11, 0.25)' : (u.status === 'active' ? 'rgba(16, 185, 129, 0.25)' : 'rgba(239, 68, 68, 0.25)')}; font-weight: 800; padding: 4px 10px; border-radius: 8px; font-size: 0.65rem; letter-spacing: 0.5px;">
                        ${isPending ? '⏳ PENDIENTE' : (u.status === 'active' ? '🟢 ACTIVO' : '🚫 BLOQUEADO')}
                     </span>
                </td>
                <td data-col="acciones" style="text-align: right; width: 165px;">
                    <div style="display: flex; gap: 5px; justify-content: flex-end; align-items: center; white-space: nowrap; flex-wrap: nowrap;">
                        ${canManageUsers ? `
                            ${isPending ? `
                                <button class="btn-primary-pro" style="padding: 5px 9px; font-size: 0.68rem; font-weight: 850; background: #10b981; color: white; border: none; border-radius: 8px; box-shadow: 0 2px 6px rgba(16,185,129,0.25); display: inline-flex; align-items: center; gap: 4px; height: 28px; cursor: pointer;" onclick="approveUser('${u.id}')" title="Validar Jugador">
                                    <i class="fas fa-check"></i> <span class="hide-mobile">VALIDAR</span>
                                </button>
                            ` : ''}
                            <button class="btn-outline-pro" style="padding: 0; width: 28px; height: 28px; border-radius: 8px; border: 1px solid #cbd5e1; background: white; color: #475569; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.2s; box-shadow: 0 1px 3px rgba(0,0,0,0.05);" onclick="window.showPlayerLevelChartById('${safeId}')" title="Ver Gráfico de Evolución" aria-label="Ver gráfico de evolución de ${safeName}">
                                <i class="fas fa-chart-line" style="font-size: 0.75rem;" aria-hidden="true"></i>
                            </button>
                            <button class="btn-outline-pro" style="padding: 0; width: 28px; height: 28px; border-radius: 8px; border: 1px solid #cbd5e1; background: white; color: #475569; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.2s; box-shadow: 0 1px 3px rgba(0,0,0,0.05);" onclick="window.openEditUserModalById('${safeId}')" title="Editar Jugador" aria-label="Editar jugador ${safeName}">
                                <i class="fas fa-edit" style="font-size: 0.75rem;" aria-hidden="true"></i>
                            </button>
                            ${window.AdminPermissions && window.AdminPermissions.isRealSuperAdmin() && !window.AdminPermissions.isSimulating() ? `
                                <button class="btn-outline-pro" style="padding: 0; width: 28px; height: 28px; border-radius: 8px; border: 1px solid ${(u.admin_permissions && (u.admin_permissions.mode === 'custom' || (u.admin_permissions.grant && u.admin_permissions.grant.length) || (u.admin_permissions.revoke && u.admin_permissions.revoke.length))) ? '#65a30d' : '#cbd5e1'}; background: ${(u.admin_permissions && (u.admin_permissions.mode === 'custom' || (u.admin_permissions.grant && u.admin_permissions.grant.length) || (u.admin_permissions.revoke && u.admin_permissions.revoke.length))) ? '#ecfccb' : '#f8fafc'}; color: #0f172a; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.2s;" onclick="window.openUserPermissionsEditor && window.openUserPermissionsEditor('${safeId}')" title="Elegir módulos exactos de acceso (Solo Super Admin)" aria-label="Permisos de ${safeName}">
                                    <i class="fas fa-user-shield" style="font-size: 0.75rem; color: #4d7c0f;" aria-hidden="true"></i>
                                </button>
                            ` : ''}
                            <button class="btn-outline-pro btn-duplicate-user" style="padding: 0; width: 28px; height: 28px; border-radius: 8px; border: 1px solid #bae6fd; background: #f0f9ff; color: #0284c7; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.2s; box-shadow: 0 1px 3px rgba(2,132,199,0.12);" onclick="window.openDuplicateUserModal('${safeId}')" title="Duplicar Jugador" aria-label="Duplicar jugador ${safeName}">
                                <i class="fas fa-clone" style="font-size: 0.75rem;" aria-hidden="true"></i>
                            </button>
                            <button class="btn-outline-pro" style="padding: 0; width: 28px; height: 28px; border-radius: 8px; border: 1px solid rgba(239, 68, 68, 0.2); background: rgba(239, 68, 68, 0.05); color: #ef4444; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.2s; box-shadow: 0 1px 3px rgba(239,68,68,0.05);" onclick="deleteUser('${safeId}', event)" title="Eliminar Jugador" aria-label="Eliminar jugador ${safeName}">
                                <i class="fas fa-trash-alt" style="font-size: 0.75rem;" aria-hidden="true"></i>
                            </button>
                        ` : `
                            <button class="btn-outline-pro" style="padding: 5px 10px; font-size: 0.68rem; border-radius: 8px; border: 1px solid #cbd5e1; background: white; color: #475569; display: inline-flex; align-items: center; gap: 4px; height: 28px; cursor: pointer;" onclick="window.showPlayerLevelChartById('${safeId}')">
                                <i class="fas fa-chart-line"></i> <span class="hide-mobile">GRÁFICO</span>
                            </button>
                            <span style="color:#64748b; font-size:0.62rem; font-weight:700; margin-left: 4px;">👁️ LECTURA</span>
                        `}
                    </div>
                </td>
            </tr > `;
        }).join('');

        // Actualizar barra de paginación interactiva
        const pagBar = document.getElementById('users-pagination-bar');
        if (pagBar) {
            let pageBtnsHtml = '';
            if (totalPages > 1) {
                const maxButtons = 5;
                let startPage = Math.max(1, curPage - Math.floor(maxButtons / 2));
                let endPage = Math.min(totalPages, startPage + maxButtons - 1);
                if (endPage - startPage + 1 < maxButtons) {
                    startPage = Math.max(1, endPage - maxButtons + 1);
                }

                if (startPage > 1) {
                    pageBtnsHtml += `<button class="page-num-btn" onclick="window.changeUserPage(1)">1</button>`;
                    if (startPage > 2) pageBtnsHtml += `<span style="padding:0 4px; color:#94a3b8; font-size:0.8rem;">…</span>`;
                }

                for (let p = startPage; p <= endPage; p++) {
                    pageBtnsHtml += `<button class="page-num-btn ${p === curPage ? 'active' : ''}" onclick="window.changeUserPage(${p})">${p}</button>`;
                }

                if (endPage < totalPages) {
                    if (endPage < totalPages - 1) pageBtnsHtml += `<span style="padding:0 4px; color:#94a3b8; font-size:0.8rem;">…</span>`;
                    pageBtnsHtml += `<button class="page-num-btn" onclick="window.changeUserPage(${totalPages})">${totalPages}</button>`;
                }
            }

            pagBar.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; padding:12px 18px; background:#f8fafc; border-top:1px solid #e2e8f0; border-radius:0 0 16px 16px;">
                    <div style="font-size:0.82rem; color:#475569; font-weight:700; display:flex; align-items:center; gap:8px;">
                        <span>Mostrando <strong>${startIdx + 1}</strong> - <strong>${endIdx}</strong> de <strong>${totalFiltered}</strong> jugadores</span>
                        ${totalFiltered !== allUsers.length ? `<span style="font-size:0.75rem; color:#0284c7; background:#e0f2fe; padding:2px 8px; border-radius:10px;">(filtrados de ${allUsers.length})</span>` : ''}
                    </div>

                    <div style="display:flex; align-items:center; gap:6px;">
                        <button class="pag-nav-btn" onclick="window.changeUserPage(1)" ${curPage === 1 ? 'disabled style="opacity:0.4; cursor:not-allowed;"' : ''} title="Primera Página">
                            <i class="fas fa-angle-double-left"></i>
                        </button>
                        <button class="pag-nav-btn" onclick="window.changeUserPage(${curPage - 1})" ${curPage === 1 ? 'disabled style="opacity:0.4; cursor:not-allowed;"' : ''} title="Página Anterior">
                            <i class="fas fa-chevron-left"></i> Anterior
                        </button>
                        
                        <div style="display:flex; align-items:center; gap:4px; margin: 0 4px;">
                            ${pageBtnsHtml}
                        </div>

                        <button class="pag-nav-btn" onclick="window.changeUserPage(${curPage + 1})" ${curPage === totalPages ? 'disabled style="opacity:0.4; cursor:not-allowed;"' : ''} title="Página Siguiente">
                            Siguiente <i class="fas fa-chevron-right"></i>
                        </button>
                        <button class="pag-nav-btn" onclick="window.changeUserPage(${totalPages})" ${curPage === totalPages ? 'disabled style="opacity:0.4; cursor:not-allowed;"' : ''} title="Última Página">
                            <i class="fas fa-angle-double-right"></i>
                        </button>
                    </div>

                    <div style="display:flex; align-items:center; gap:8px;">
                        <span style="font-size:0.8rem; color:#64748b; font-weight:700;">Filas:</span>
                        <select class="pro-input-micro" style="width:auto; padding:4px 8px; border-radius:8px; font-weight:800; cursor:pointer;" onchange="window.changeUserPageSize(this.value)">
                            <option value="25" ${pageSize === 25 ? 'selected' : ''}>25</option>
                            <option value="50" ${pageSize === 50 ? 'selected' : ''}>50</option>
                            <option value="100" ${pageSize === 100 ? 'selected' : ''}>100</option>
                            <option value="-1" ${pageSize === -1 ? 'selected' : ''}>Todos (${totalFiltered})</option>
                        </select>
                    </div>
                </div>
            `;
        }
    };

    window.renderUsersTableStructure = function (usersCount, syncStatusHtml = '') {
        const content = document.getElementById('content-area');
        if (!content) return;

        const allUsers = window.allUsersCache || [];
        const kpi = window.calculateDatabaseIntelligence(allUsers);
        const curAdminRole = String(window.AdminAuth?.user?.role || '').toLowerCase().trim();
        const isSuperAdminViewer = ['super_admin', 'superadmin'].includes(curAdminRole);

        content.innerHTML = `
        <!-- 📊 KPI CARDS: BIG DATA & INTELIGENCIA DE BASE DE DATOS -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 1rem; margin-bottom: 1.25rem;">
            <div class="glass-card-enterprise" style="padding: 1.1rem 1.4rem; background: white; border-radius: 16px; border: 1px solid #e2e8f0; display: flex; align-items: center; gap: 14px; box-shadow: 0 4px 15px rgba(0,0,0,0.02);">
                <div style="width: 44px; height: 44px; border-radius: 12px; background: rgba(59, 130, 246, 0.1); color: #2563eb; display: flex; align-items: center; justify-content: center; font-size: 1.25rem;">
                    <i class="fas fa-users"></i>
                </div>
                <div>
                    <div style="font-size: 0.72rem; font-weight: 800; text-transform: uppercase; color: #64748b; letter-spacing: 0.5px;">Total Jugadores</div>
                    <div id="kpi-val-total" style="font-size: 1.45rem; font-weight: 900; color: #0f172a; line-height: 1.2;">${kpi.total || usersCount}</div>
                    <div id="kpi-sub-gender" style="font-size: 0.72rem; color: #64748b; font-weight: 600;">👨 ${kpi.chico} chicos · 👩 ${kpi.chica} chicas</div>
                </div>
            </div>

            <div class="glass-card-enterprise" style="padding: 1.1rem 1.4rem; background: white; border-radius: 16px; border: 1px solid #e2e8f0; display: flex; align-items: center; gap: 14px; box-shadow: 0 4px 15px rgba(0,0,0,0.02);">
                <div style="width: 44px; height: 44px; border-radius: 12px; background: rgba(16, 185, 129, 0.1); color: #059669; display: flex; align-items: center; justify-content: center; font-size: 1.25rem;">
                    <i class="fas fa-user-check"></i>
                </div>
                <div>
                    <div style="font-size: 0.72rem; font-weight: 800; text-transform: uppercase; color: #64748b; letter-spacing: 0.5px;">Estado Operativo</div>
                    <div id="kpi-val-active" style="font-size: 1.45rem; font-weight: 900; color: #059669; line-height: 1.2;">${kpi.active} Activos</div>
                    <div id="kpi-sub-pending" style="font-size: 0.72rem; color: #64748b; font-weight: 600;">
                        ${kpi.pending > 0 ? `<span style="color:#d97706; font-weight:800; animation: blink 1.5s infinite;">⏳ ${kpi.pending} Pendientes</span>` : '✅ Todo validado'}
                    </div>
                </div>
            </div>

            <div class="glass-card-enterprise" style="padding: 1.1rem 1.4rem; background: white; border-radius: 16px; border: 1px solid #e2e8f0; display: flex; align-items: center; gap: 14px; box-shadow: 0 4px 15px rgba(0,0,0,0.02);">
                <div style="width: 44px; height: 44px; border-radius: 12px; background: rgba(245, 158, 11, 0.1); color: #d97706; display: flex; align-items: center; justify-content: center; font-size: 1.25rem;">
                    <i class="fas fa-chart-line"></i>
                </div>
                <div>
                    <div style="font-size: 0.72rem; font-weight: 800; text-transform: uppercase; color: #64748b; letter-spacing: 0.5px;">Nivel Medio ELO</div>
                    <div id="kpi-val-level" style="font-size: 1.45rem; font-weight: 900; color: #0f172a; line-height: 1.2;">${kpi.avgLevel} ELO</div>
                    <div id="kpi-sub-level" style="font-size: 0.72rem; color: #64748b; font-weight: 600;">🟢 ${kpi.reliable} fiables · 🟡 ${kpi.questionable} dudosos</div>
                </div>
            </div>

            <div class="glass-card-enterprise" style="padding: 1.1rem 1.4rem; background: white; border-radius: 16px; border: 1px solid #e2e8f0; display: flex; align-items: center; gap: 14px; box-shadow: 0 4px 15px rgba(0,0,0,0.02);">
                <div style="width: 44px; height: 44px; border-radius: 12px; background: rgba(139, 92, 246, 0.1); color: #7c3aed; display: flex; align-items: center; justify-content: center; font-size: 1.25rem;">
                    <i class="fas fa-trophy"></i>
                </div>
                <div>
                    <div style="font-size: 0.72rem; font-weight: 800; text-transform: uppercase; color: #64748b; letter-spacing: 0.5px;">Partidos Totales</div>
                    <div id="kpi-val-matches" style="font-size: 1.45rem; font-weight: 900; color: #0f172a; line-height: 1.2;">${kpi.totalMatches} Partidos</div>
                    <div style="font-size: 0.72rem; color: #64748b; font-weight: 600;">Historial verificado BBDD</div>
                </div>
            </div>
        </div>

        <div class="glass-card-enterprise" style="padding: 0; background: white; border: 1px solid #e2e8f0; border-radius: 18px; box-shadow: 0 10px 30px rgba(0,0,0,0.03);">
            <!-- 🏷️ HEADER CON GOBERNANZA Y ACCIONES -->
            <div style="padding: 1.2rem 1.5rem; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #e2e8f0; flex-wrap: wrap; gap: 0.9rem;">
                <h3 style="margin:0; font-weight: 900; color: #0f172a; display: flex; align-items: center; flex-wrap: wrap; font-size: 1.15rem;">
                    <i class="fas fa-database" style="color:#2563eb; margin-right:8px;"></i>
                    GOBERNANZA DE JUGADORES 
                    <span id="players-total-count" style="color:var(--text-muted); font-size: 0.8rem; margin-left: 10px;">TOTAL: ${usersCount}</span>
                    <span id="players-sync-indicator">${syncStatusHtml}</span>
                </h3>
                
                <div style="display:flex; gap: 0.6rem; align-items: center; flex-wrap: wrap;">
                    <button id="btn-pending-players" class="btn-outline-pro" style="padding: 0.45rem 0.85rem; border-color: #f59e0b; color: #d97706; background: rgba(245, 158, 11, 0.08); font-weight: 800; display: inline-flex; align-items: center; gap: 6px; cursor: pointer; border-radius: 8px; font-size: 0.78rem;" onclick="window.togglePendingUsersFilter()" title="Filtrar solicitudes pendientes">
                        <i class="fas fa-user-clock"></i>
                        <span>PENDIENTES</span>
                        <span id="pending-counter-badge" style="background: #f59e0b; color: white; font-size: 0.68rem; font-weight: 900; padding: 2px 7px; border-radius: 10px; min-width: 18px; text-align: center;">0</span>
                    </button>
                    <button class="btn-outline-pro" style="padding: 0.45rem 0.85rem; border-color: #84cc16; color: #4d7c0f; background: rgba(132, 204, 22, 0.08); font-weight: 800; display: inline-flex; align-items: center; gap: 6px; font-size: 0.78rem;" onclick="window.showRolesLegendModal()" title="Leyenda oficial de roles">
                        <i class="fas fa-crown"></i> <span>ROLES</span>
                    </button>
                    <button class="btn-outline-pro" style="padding: 0.45rem 0.85rem; border-color: #16a34a; color: #16a34a; background: rgba(22, 163, 74, 0.06); font-weight: 800; display: inline-flex; align-items: center; gap: 6px; font-size: 0.78rem;" onclick="exportToExcel()" title="Descargar como hoja Excel">
                        <i class="fas fa-file-excel"></i> <span>EXCEL</span>
                    </button>
                    <button class="btn-outline-pro" style="padding: 0.45rem 0.85rem; border-color: #f59e0b; color: #d97706; background: rgba(245,158,11,0.06); font-weight: 800; display: inline-flex; align-items: center; gap: 6px; font-size: 0.78rem;" onclick="batchUpdateTeamLevels()" title="Establecer nivel base inicial desde equipos">
                        <i class="fas fa-bullseye"></i> <span>NIVEL EQUIPOS</span>
                    </button>
                    <button class="btn-outline-pro" style="padding: 0.45rem 0.85rem; border-color: #0284c7; color: #0284c7; background: rgba(2, 132, 199, 0.06); font-weight: 800; display: inline-flex; align-items: center; gap: 6px; font-size: 0.78rem;" onclick="runUnifiedRecalculation(this)" title="Recálculo maestro con motor ELO Pro">
                        <i class="fas fa-bolt"></i> <span>RECÁLCULO ELO</span>
                    </button>
                    ${isSuperAdminViewer ? `
                    <button class="btn-outline-pro" style="padding: 0.45rem 0.85rem; border-color: #dc2626; color: #dc2626; background: rgba(220, 38, 38, 0.06); font-weight: 800; display: inline-flex; align-items: center; gap: 6px; font-size: 0.78rem;" onclick="window.runSecurityPrivacyMigration(this)" title="Migrar contraseñas fuera de players y sincronizar players_private (Solo SuperAdmin)">
                        <i class="fas fa-shield-halved"></i> <span>MIGRAR SEGURIDAD</span>
                    </button>` : ''}

                    <div style="position: relative; display: inline-block;">
                        <button class="btn-outline-pro" style="padding: 0.45rem 0.85rem; border-color: #cbd5e1; color: #475569; background: white; font-weight: 800; display: inline-flex; align-items: center; gap: 6px; height: 34px; cursor: pointer; border-radius: 8px; font-size: 0.78rem;" onclick="window.toggleColumnSelector(event)">
                            <i class="fas fa-columns"></i> <span>COLUMNAS</span>
                        </button>
                        <div id="column-selector-dropdown" class="glass-card-enterprise hidden" style="position: absolute; right: 0; top: 115%; z-index: 1000; width: 230px; padding: 16px; display: flex; flex-direction: column; gap: 8px; box-shadow: 0 10px 25px rgba(0,0,0,0.15); background: white !important; border: 1px solid #cbd5e1 !important; border-radius: 12px;">
                             <div style="font-weight: 900; font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px; display: flex; justify-content: space-between; align-items: center; color: #0f172a;">
                                 <span>Mostrar Columnas</span>
                                 <i class="fas fa-times" style="cursor:pointer; color: #64748b;" onclick="window.toggleColumnSelector(event)"></i>
                             </div>
                             <input type="text" id="column-search-input" placeholder="Buscar columna..." class="pro-input-micro" style="margin: 6px 0 8px 0; height: 32px !important; padding: 4px 8px !important; font-size: 0.75rem !important;" onkeyup="window.filterColumnsInSelector()">
                             <div id="column-checkboxes-list" style="display: flex; flex-direction: column; gap: 8px; max-height: 220px; overflow-y: auto; text-align: left; padding-right: 4px;">
                                 <!-- Se llena dinámicamente -->
                             </div>
                        </div>
                    </div>

                    <button class="btn-primary-pro" style="padding: 0.45rem 1.1rem; background: #ccff00; color: black; font-weight: 900; border-radius: 8px; font-size: 0.8rem; box-shadow: 0 2px 8px rgba(204,255,0,0.3); display: inline-flex; align-items: center; gap: 6px;" onclick="window.openCreateUserModal ? window.openCreateUserModal() : openCreateUserModal()">
                        <i class="fas fa-user-plus"></i> + REGISTRAR
                    </button>
                </div>
            </div>

            <!-- 🔍 BARRA DE BÚSQUEDA GLOBAL & CHIPS RÁPIDOS -->
            <div style="padding: 0.8rem 1.5rem; background: #fafafa; border-bottom: 1px solid #f1f5f9; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px;">
                <div style="display: flex; align-items: center; gap: 8px; flex: 1; min-width: 260px; max-width: 460px; position: relative;">
                    <i class="fas fa-search" style="position: absolute; left: 12px; color: #94a3b8; font-size: 0.85rem;"></i>
                    <input type="text" id="global-search" placeholder="Buscar por nombre, teléfono o ID..." class="pro-input" style="width: 100%; padding: 0.45rem 0.85rem 0.45rem 2.2rem; font-weight: 600; color: #0f172a; background: white; border-radius: 10px; font-size: 0.85rem; border: 1px solid #cbd5e1;" onkeyup="multiFilterUsers()">
                </div>

                <!-- CHIPS RÁPIDOS -->
                <div style="display: flex; gap: 6px; align-items: center; flex-wrap: wrap;">
                    <span style="font-size: 0.72rem; font-weight: 800; color: #64748b; text-transform: uppercase; margin-right: 2px;">Filtros:</span>
                    <button class="filter-quick-chip" onclick="window.applyQuickFilterChip('all')" style="padding: 4px 10px; font-size: 0.72rem; font-weight: 800; border-radius: 20px; border: 1px solid #cbd5e1; background: white; color: #0f172a; cursor: pointer;">Todos</button>
                    <button class="filter-quick-chip" onclick="window.applyQuickFilterChip('pending')" style="padding: 4px 10px; font-size: 0.72rem; font-weight: 800; border-radius: 20px; border: 1px solid #f59e0b; background: rgba(245,158,11,0.08); color: #d97706; cursor: pointer;">⏳ Pendientes</button>
                    <button class="filter-quick-chip" onclick="window.applyQuickFilterChip('gender', 'chico')" style="padding: 4px 10px; font-size: 0.72rem; font-weight: 800; border-radius: 20px; border: 1px solid #93c5fd; background: rgba(59,130,246,0.06); color: #1d4ed8; cursor: pointer;">👨 Chicos</button>
                    <button class="filter-quick-chip" onclick="window.applyQuickFilterChip('gender', 'chica')" style="padding: 4px 10px; font-size: 0.72rem; font-weight: 800; border-radius: 20px; border: 1px solid #f9a8d4; background: rgba(236,72,153,0.06); color: #be185d; cursor: pointer;">👩 Chicas</button>
                    <button class="filter-quick-chip" onclick="window.applyQuickFilterChip('reliability', 'green')" style="padding: 4px 10px; font-size: 0.72rem; font-weight: 800; border-radius: 20px; border: 1px solid #86efac; background: rgba(16,185,129,0.06); color: #047857; cursor: pointer;">🟢 Nivel Fiable</button>
                </div>
            </div>

            <!-- ⚙️ GRID DE FILTROS AVANZADOS (8 ELEMENTOS ALINEADOS) -->
            <div class="filters-row" style="padding: 0.8rem 1.5rem; background: #ffffff; display: grid; grid-template-columns: repeat(7, 1fr) auto; gap: 0.6rem; border-bottom: 1px solid #e2e8f0; align-items: center;">
                <input type="text" id="filter-name" placeholder="Nombre..." class="pro-input-micro" onkeyup="multiFilterUsers()">
                <input type="text" id="filter-phone" placeholder="Teléfono..." class="pro-input-micro" onkeyup="multiFilterUsers()">
                <input type="text" id="filter-level" placeholder="Nivel (ej: 3.5)..." class="pro-input-micro" onkeyup="multiFilterUsers()">
                <select id="filter-gender" class="pro-input-micro" onchange="multiFilterUsers()">
                    <option value="">Género (Todos)</option>
                    <option value="chico">CHICO</option>
                    <option value="chica">CHICA</option>
                </select>
                <select id="filter-status" class="pro-input-micro" onchange="multiFilterUsers()">
                    <option value="">Estado (Todos)</option>
                    <option value="active">ACTIVO</option>
                    <option value="pending">PENDIENTE</option>
                    <option value="blocked">BLOQUEADO</option>
                </select>
                <select id="filter-team" class="pro-input-micro" onchange="multiFilterUsers()">
                    <option value="">Equipo (Todos)</option>
                    <option value="3º Masculino A">3º Masculino A</option>
                    <option value="3º Masculino B">3º Masculino B</option>
                    <option value="4º Masculino">4º Masculino</option>
                    <option value="4º Femenino">4º Femenino</option>
                    <option value="4º Mixto A">4º Mixto A</option>
                    <option value="4º Mixto B">4º Mixto B</option>
                    <option value="3º Mixto">3º Mixto</option>
                    <option value="2º Femenino">2º Femenino</option>
                </select>
                <select id="filter-reliability" class="pro-input-micro" onchange="multiFilterUsers()">
                    <option value="">Semáforo (Todos)</option>
                    <option value="green">🟢 Fiable (Verde)</option>
                    <option value="yellow">🟡 Dudoso (Amarillo)</option>
                    <option value="red">🔴 Oxidado (Rojo)</option>
                    <option value="gray">⚪ Sin datos (Gris)</option>
                </select>
                <button class="btn-micro" onclick="resetFilters()" style="background: #e2e8f0; color: #0f172a; font-weight: 800; border: 1px solid #cbd5e1; height: 32px; padding: 0 12px; border-radius: 6px; cursor: pointer;" title="Limpiar todos los filtros">LIMPIAR</button>
            </div>
            
            <style>
                .sortable-header {
                    cursor: pointer;
                    position: relative;
                    transition: background-color 0.2s ease, color 0.2s ease;
                }
                .sortable-header:hover {
                    background-color: rgba(15, 23, 42, 0.04) !important;
                    color: #2563eb !important;
                }
                .sort-icon i {
                    transition: all 0.2s ease;
                }
                .players-table-scroll-container thead th {
                    position: sticky;
                    top: 0;
                    z-index: 10;
                    background: #f8fafc !important;
                    backdrop-filter: blur(8px);
                    box-shadow: 0 1px 2px rgba(0,0,0,0.05);
                }
                .page-num-btn {
                    width: 30px;
                    height: 30px;
                    border-radius: 8px;
                    border: 1px solid #cbd5e1;
                    background: white;
                    color: #0f172a;
                    font-weight: 800;
                    font-size: 0.78rem;
                    cursor: pointer;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    transition: all 0.15s;
                }
                .page-num-btn:hover {
                    background: #f1f5f9;
                    border-color: #94a3b8;
                }
                .page-num-btn.active {
                    background: #0f172a !important;
                    color: #ccff00 !important;
                    border-color: #0f172a !important;
                }
                .pag-nav-btn {
                    padding: 4px 10px;
                    height: 30px;
                    border-radius: 8px;
                    border: 1px solid #cbd5e1;
                    background: white;
                    color: #334155;
                    font-weight: 800;
                    font-size: 0.75rem;
                    cursor: pointer;
                    display: inline-flex;
                    align-items: center;
                    gap: 4px;
                    transition: all 0.15s;
                }
                .pag-nav-btn:hover:not(:disabled) {
                    background: #f1f5f9;
                    border-color: #94a3b8;
                }
            </style>

            <!-- 📋 TABLA CON SCROLL FLUIDO Y CABECERA FIJA (STICKY HEADER) -->
            <div class="players-table-scroll-container" style="max-height: 560px; overflow-y: auto; overflow-x: auto; position: relative;">
                <table class="pro-table" style="width: 100%; table-layout: auto; border-collapse: collapse;">
                    <thead>
                        <tr>
                            <th data-col="identidad" onclick="window.sortUsersByColumn('name')" style="width: 25%; min-width: 210px; text-align: left; user-select: none;" class="sortable-header">IDENTIDAD</th>
                            <th data-col="equipos" onclick="window.sortUsersByColumn('teams')" style="width: 18%; min-width: 140px; text-align: left; user-select: none;" class="sortable-header">EQUIPOS</th>
                            <th data-col="contacto" onclick="window.sortUsersByColumn('phone')" style="width: 15%; min-width: 130px; text-align: left; user-select: none;" class="sortable-header">CONTACTO</th>
                            <th data-col="nivel" onclick="window.sortUsersByColumn('level')" style="width: 10%; min-width: 90px; text-align: left; user-select: none;" class="sortable-header">NIVEL</th>
                            <th data-col="genero" onclick="window.sortUsersByColumn('gender')" style="width: 10%; min-width: 90px; text-align: left; user-select: none;" class="sortable-header">GÉNERO</th>
                            <th data-col="partidos" onclick="window.sortUsersByColumn('matches')" style="width: 7%; min-width: 70px; text-align: center; user-select: none;" class="sortable-header">PARTIDOS</th>
                            <th data-col="estado" onclick="window.sortUsersByColumn('status')" style="width: 10%; min-width: 100px; text-align: left; user-select: none;" class="sortable-header">ESTADO</th>
                            <th data-col="acciones" style="width: 15%; min-width: 165px; text-align: right; user-select: none;">ACCIONES</th>
                        </tr>
                    </thead>
                    <tbody id="users-tbody"></tbody>
                </table>
            </div>

            <!-- 📄 BARRA DE PAGINACIÓN INTERACTIVA -->
            <div id="users-pagination-bar"></div>
        </div>`;
    };

    // ==========================================
    // 1. ESTRATEGIA STALE-WHILE-REVALIDATE: Carga instantánea desde caché local (0 ms)
    // ==========================================
    let initialUsers = (window.allUsersCache && window.allUsersCache.length > 0) ? window.allUsersCache : [];
    
    if (!initialUsers.length && window.CacheService) {
        try {
            const cached = await window.CacheService.get('players', 'all');
            if (Array.isArray(cached) && cached.length > 0) initialUsers = cached;
        } catch (e) {}
    }
    if (!initialUsers.length) {
        try {
            const raw = localStorage.getItem('cached_players_fallback');
            if (raw) initialUsers = JSON.parse(raw);
        } catch (e) {}
    }

    if (initialUsers && initialUsers.length > 0) {
        console.log("⚡ [AdminUsers] Carga instantánea desde caché local:", initialUsers.length, "jugadores");
        window.allUsersCache = initialUsers;
        window.filteredUsers = [...initialUsers];
        window._allPlayersCache = initialUsers;
        
        window.renderUsersTableStructure(initialUsers.length, '<span id="players-sync-indicator" style="font-size:0.75rem; color:#10b981; font-weight:800; margin-left:10px;"><i class="fas fa-check-circle"></i> En línea</span>');
        window.renderUserRows(window.filteredUsers);
        if (typeof window.checkAndApplyPendingFocus === 'function') window.checkAndApplyPendingFocus();
    } else {
        content.innerHTML = `
            <div class="loading-container">
                <div class="loader"></div>
                <p>Conectando con la base de datos de jugadores...</p>
            </div>`;
    }

    // ==========================================
    // 2. SINCRONIZACIÓN EN SEGUNDO PLANO (Background Fetch Resiliente con Timeout de 6s)
    // ==========================================
    (async () => {
        try {
            const fresh = await Promise.race([
                FirebaseDB.players.getAll(false),
                new Promise((_, reject) => setTimeout(() => reject(new Error("Timeout sincronización de red")), 6000))
            ]);

            if (navId !== window._currentAdminNavId) {
                console.log(`⚠️ [users] El usuario navegó a otra sección (#${navId} -> #${window._currentAdminNavId}), omitiendo refresco de pantalla.`);
                return;
            }

            console.log("👥 Usuarios actualizados en Admin:", fresh.length);
            window.allUsersCache = fresh;
            window.filteredUsers = [...fresh];
            window._allPlayersCache = fresh;

            try {
                localStorage.setItem('cached_players_fallback', JSON.stringify(fresh.slice(0, 500)));
            } catch (e) {}

            const tbody = document.getElementById('users-tbody');
            if (tbody && document.getElementById('global-search')) {
                if (window.multiFilterUsers) window.multiFilterUsers();
                else if (window.renderUserRows) window.renderUserRows(window.filteredUsers);
                
                const countEl = document.getElementById('players-total-count');
                if (countEl) countEl.textContent = `TOTAL: ${fresh.length}`;
                const syncInd = document.getElementById('players-sync-indicator');
                if (syncInd) syncInd.innerHTML = '<span style="font-size:0.75rem; color:#10b981; font-weight:800; margin-left:10px;"><i class="fas fa-check-circle"></i> Sincronizado</span>';
            } else {
                window.renderUsersTableStructure(fresh.length, '<span id="players-sync-indicator" style="font-size:0.75rem; color:#10b981; font-weight:800; margin-left:10px;"><i class="fas fa-check-circle"></i> Sincronizado</span>');
                window.renderUserRows(window.filteredUsers);
            }
            if (typeof window.checkAndApplyPendingFocus === 'function') window.checkAndApplyPendingFocus();
        } catch (err) {
            if (navId !== window._currentAdminNavId) return;

            console.warn("⚠️ [users] Aviso en sincronización de fondo:", err.message);

            // Si ya hay datos en pantalla, asegurar estado en línea local sin romper nunca
            if (window.allUsersCache && window.allUsersCache.length > 0) {
                const syncInd = document.getElementById('players-sync-indicator');
                if (syncInd) syncInd.innerHTML = `<span style="font-size:0.75rem; color:#10b981; font-weight:800; margin-left:10px;" title="Datos locales cargados de forma óptima"><i class="fas fa-check-circle"></i> En línea (Local)</span>`;
                return;
            }

            content.innerHTML = `
                <div class="loading-container" style="color:var(--danger);">
                    <i class="fas fa-exclamation-triangle" style="font-size: 3rem;"></i>
                    <p>Error al cargar jugadores: ${err.message}</p>
                    <div style="display:flex; gap: 10px;">
                        <button class="btn-primary-pro" onclick="window.loadAdminView('users')">REINTENTAR</button>
                        <button class="btn-outline-pro" onclick="localStorage.clear(); sessionStorage.clear(); location.reload();">LIMPIAR CACHÉ Y RECARGAR</button>
                    </div>
                </div>`;
        }
    })();

    // ==========================================
    // MODULE INTERNAL HELPERS
    // ==========================================

    /**
     * Helper: Calculate level based on teams
     * Returns the highest level found in teams, prioritizing gender-specific teams.
     * Returns null if no team level found (so we don't overwrite if not applicable).
     */
    /**
     * Helper: Calculate level based on teams
     * Returns the highest level found in teams, prioritizing gender-specific teams.
     * Returns null if no team level found (so we don't overwrite if not applicable).
     */
    // Helpers de nivel ya definidos globalmente al cargar el módulo (_playerHasMatchHistory, _calculateLevelFromTeams)

    // NEW: Quick Update Helpers
    window.quickUpdateMatches = async (id, val) => {
        try {
            const matches = parseInt(val) || 0;
            await FirebaseDB.players.update(id, { matches_played: matches });
            // Update cache locally to avoid full reload flicker
            const user = window.allUsersCache.find(u => u.id === id);
            if (user) user.matches_played = matches;
            // Feedback visual?
        } catch (e) {
            console.error(e);
            window.PremiumModal.alert({
                title: "❌ ERROR",
                message: "No se pudo actualizar el contador de partidos.",
                type: 'error'
            });
        }
    };

    window.quickAddTeam = async (id, teamToAdd) => {
        if (!teamToAdd) return;
        try {
            const user = window.allUsersCache.find(u => u.id === id);
            if (!user) return;

            let currentTeams = Array.isArray(user.team_somospadel) ? [...user.team_somospadel] : (user.team_somospadel ? [user.team_somospadel] : []);

            if (!currentTeams.includes(teamToAdd)) {
                currentTeams.push(teamToAdd);

                // AUTO-CALC LEVEL (solo jugadores sin partidos: el ELO real no se pisa)
                const newLevel = window._playerHasMatchHistory(user) ? null : window._calculateLevelFromTeams(user, currentTeams);

                const updatePayload = { team_somospadel: currentTeams };
                if (newLevel !== null) {
                    updatePayload.level = newLevel;
                    updatePayload.self_rate_level = newLevel;
                }

                await FirebaseDB.players.update(id, updatePayload);

                // Update Local and Re-render
                user.team_somospadel = currentTeams;
                if (newLevel !== null) {
                    user.level = newLevel;
                    user.self_rate_level = newLevel;
                }
                window.renderUserRows(window.filteredUsers);
            }
        } catch (e) {
            console.error(e);
            window.PremiumModal.alert({
                title: "❌ ERROR",
                message: "No se pudo añadir el jugador al equipo.",
                type: 'error'
            });
        }
    };

    window.quickRemoveTeam = async (id, teamToRemove) => {
        const confirmed = await window.PremiumModal.confirm({
            title: "🗑️ QUITAR EQUIPO",
            message: `¿Seguro que quieres quitar al jugador del equipo ${teamToRemove}?`,
            confirmText: "QUITAR",
            confirmColor: "#FF3B30"
        });
        if (!confirmed) return;
        try {
            const user = window.allUsersCache.find(u => u.id === id);
            if (!user) return;

            let currentTeams = Array.isArray(user.team_somospadel) ? [...user.team_somospadel] : (user.team_somospadel ? [user.team_somospadel] : []);

            currentTeams = currentTeams.filter(t => t !== teamToRemove);

            // AUTO-CALC LEVEL (Recalc after remove)
            // If no teams left, we DO NOT reset level to 0/3.5, we keep last known?
            // Or we check remaining.
            const newLevel = window._playerHasMatchHistory(user) ? null : window._calculateLevelFromTeams(user, currentTeams);

            const updatePayload = { team_somospadel: currentTeams };
            if (newLevel !== null) {
                updatePayload.level = newLevel;
                updatePayload.self_rate_level = newLevel;
            }

            await FirebaseDB.players.update(id, updatePayload);

            // Update Local and Re-render
            user.team_somospadel = currentTeams;
            if (newLevel !== null) {
                user.level = newLevel;
                user.self_rate_level = newLevel;
            }
            window.renderUserRows(window.filteredUsers);
        } catch (e) {
            console.error(e);
            window.PremiumModal.alert({
                title: "❌ ERROR",
                message: "No se pudo eliminar el equipo.",
                type: 'error'
            });
        }
    };

    // Existing helpers...
    window.multiFilterUsers = () => {
        const search = document.getElementById('global-search').value.toLowerCase();
        const fName = document.getElementById('filter-name').value.toLowerCase();
        const fPhone = document.getElementById('filter-phone').value.toLowerCase();
        const fLevel = document.getElementById('filter-level').value.toLowerCase();
        const fGender = document.getElementById('filter-gender').value;
        const fStatus = document.getElementById('filter-status').value;
        const fTeam = document.getElementById('filter-team').value;
        const fRel = document.getElementById('filter-reliability').value;

         window.filteredUsers = window.allUsersCache.filter(u => {
            const matchesGlobal = !search ||
                String(u.name || '').toLowerCase().includes(search) ||
                String(u.phone || '').includes(search);

            const matchesName = !fName || String(u.name || '').toLowerCase().includes(fName);
            const matchesPhone = !fPhone || String(u.phone || '').includes(fPhone);
            const matchesLevel = !fLevel || String(u.level || u.self_rate_level || '3.5').includes(fLevel);
            const matchesGender = !fGender || u.gender === fGender;
            const matchesStatus = !fStatus || u.status === fStatus;
            const matchesTeam = !fTeam || (Array.isArray(u.team_somospadel) ? u.team_somospadel.includes(fTeam) : u.team_somospadel === fTeam);

            let matchesRel = true;
            if (fRel && window.LevelReliabilityService) {
                const rel = window.LevelReliabilityService.getReliability(u);
                if (fRel === 'green') matchesRel = (rel.color === '#00ff64');
                else if (fRel === 'yellow') matchesRel = (rel.color === '#FFD700');
                else if (fRel === 'red') matchesRel = (rel.color === '#FF5555');
                else if (fRel === 'gray') matchesRel = (rel.color === '#888');
            }

            return matchesGlobal && matchesName && matchesPhone && matchesLevel && matchesGender && matchesStatus && matchesTeam && matchesRel;
        });

        if (window.userPaginationState) window.userPaginationState.page = 1;
        window.renderUserRows(window.filteredUsers);
        // Update total count display
        const totalEl = document.getElementById('players-total-count');
        if (totalEl) totalEl.textContent = `TOTAL: ${window.filteredUsers.length} `;
    };

    window.resetFilters = () => {
        document.getElementById('global-search').value = "";
        document.getElementById('filter-name').value = "";
        document.getElementById('filter-phone').value = "";
        document.getElementById('filter-level').value = "";
        document.getElementById('filter-gender').value = "";
        const statusEl = document.getElementById('filter-status');
        if (statusEl) {
            statusEl.value = "";
            statusEl.style.borderColor = "";
            statusEl.style.background = "";
            statusEl.style.fontWeight = "";
        }
        document.getElementById('filter-team').value = "";
        document.getElementById('filter-reliability').value = "";
        document.getElementById('pending-focus-banner')?.remove();
        window.multiFilterUsers();
    };

    window.checkAndApplyPendingFocus = () => {
        try {
            const urlParams = new URLSearchParams(window.location.search);
            const isPendingFromUrl = urlParams.get('filter') === 'pending' || 
                                     urlParams.get('status') === 'pending' || 
                                     window.location.hash.includes('pending');
            const isPendingFromSession = sessionStorage.getItem('admin_filter_status') === 'pending' || 
                                         sessionStorage.getItem('admin_pending_review') === 'true';

            if (isPendingFromUrl || isPendingFromSession) {
                sessionStorage.removeItem('admin_filter_status');
                sessionStorage.removeItem('admin_pending_review');

                const statusSelect = document.getElementById('filter-status');
                if (statusSelect) {
                    statusSelect.value = 'pending';
                    statusSelect.style.borderColor = '#f59e0b';
                    statusSelect.style.background = 'rgba(245, 158, 11, 0.12)';
                    statusSelect.style.fontWeight = '800';
                }

                if (typeof window.multiFilterUsers === 'function') {
                    window.multiFilterUsers();
                }

                // Inyectar banner destacado de atención inmediata
                const container = document.querySelector('.glass-card-enterprise');
                if (container && !document.getElementById('pending-focus-banner')) {
                    const banner = document.createElement('div');
                    banner.id = 'pending-focus-banner';
                    banner.style = "background: linear-gradient(90deg, rgba(245, 158, 11, 0.22), rgba(204, 255, 0, 0.12)); border-left: 5px solid #f59e0b; padding: 14px 20px; display: flex; align-items: center; justify-content: space-between; gap: 15px; border-bottom: 1px solid rgba(245, 158, 11, 0.3); animation: slideDown 0.3s ease-out;";
                    banner.innerHTML = `
                        <div style="display:flex; align-items:center; gap: 12px;">
                            <span style="font-size: 1.5rem;">⏳</span>
                            <div>
                                <div style="font-weight: 800; color: #b45309; font-size: 0.95rem; letter-spacing: 0.5px;">SOLICITUDES DE REGISTRO PENDIENTES</div>
                                <div style="font-size: 0.82rem; color: #334155;">Filtrando jugadores a la espera de aprobación. Pulsa el botón verde <strong>VALIDAR</strong> en la columna de acciones para activarlos.</div>
                            </div>
                        </div>
                        <button class="btn-micro" onclick="window.resetFilters();" style="background: white; border: 1px solid #cbd5e1; font-weight: 800; color: #0f172a; padding: 7px 14px; border-radius: 8px; cursor: pointer; white-space: nowrap; box-shadow: 0 2px 5px rgba(0,0,0,0.05);">
                            ✕ Ver Todos los Jugadores
                        </button>
                    `;
                    const filtersRow = container.querySelector('.filters-row');
                    if (filtersRow && filtersRow.nextSibling) {
                        container.insertBefore(banner, filtersRow.nextSibling);
                    } else {
                        container.prepend(banner);
                    }
                }

                // Scroll suave hacia la tabla
                setTimeout(() => {
                    const table = document.getElementById('users-tbody');
                    if (table) table.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }, 300);
            }
        } catch (e) {
            console.warn("Error en checkAndApplyPendingFocus:", e);
        }
    };

    window.togglePendingUsersFilter = () => {
        const statusSelect = document.getElementById('filter-status');
        if (!statusSelect) return;

        if (statusSelect.value === 'pending') {
            window.resetFilters();
        } else {
            statusSelect.value = 'pending';
            statusSelect.style.borderColor = '#f59e0b';
            statusSelect.style.background = 'rgba(245, 158, 11, 0.12)';
            statusSelect.style.fontWeight = '800';
            window.multiFilterUsers();

            // Inyectar banner destacado de atención inmediata
            const container = document.querySelector('.glass-card-enterprise');
            if (container && !document.getElementById('pending-focus-banner')) {
                const banner = document.createElement('div');
                banner.id = 'pending-focus-banner';
                banner.style = "background: linear-gradient(90deg, rgba(245, 158, 11, 0.22), rgba(204, 255, 0, 0.12)); border-left: 5px solid #f59e0b; padding: 14px 20px; display: flex; align-items: center; justify-content: space-between; gap: 15px; border-bottom: 1px solid rgba(245, 158, 11, 0.3); animation: slideDown 0.3s ease-out;";
                banner.innerHTML = `
                    <div style="display:flex; align-items:center; gap: 12px;">
                        <span style="font-size: 1.5rem;">⏳</span>
                        <div>
                            <div style="font-weight: 800; color: #b45309; font-size: 0.95rem; letter-spacing: 0.5px;">SOLICITUDES DE REGISTRO PENDIENTES</div>
                            <div style="font-size: 0.82rem; color: #334155;">Filtrando jugadores a la espera de aprobación. Pulsa el botón verde <strong>VALIDAR</strong> en la columna de acciones para activarlos.</div>
                        </div>
                    </div>
                    <button class="btn-micro" onclick="window.resetFilters();" style="background: white; border: 1px solid #cbd5e1; font-weight: 800; color: #0f172a; padding: 7px 14px; border-radius: 8px; cursor: pointer; white-space: nowrap; box-shadow: 0 2px 5px rgba(0,0,0,0.05);">
                        ✕ Ver Todos los Jugadores
                    </button>
                `;
                const filtersRow = container.querySelector('.filters-row');
                if (filtersRow && filtersRow.nextSibling) {
                    container.insertBefore(banner, filtersRow.nextSibling);
                } else {
                    container.prepend(banner);
                }
            }

            // Scroll suave hacia la tabla
            setTimeout(() => {
                const table = document.getElementById('users-tbody');
                if (table) table.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }, 200);
        }
    };

    window.approveUser = async (id) => {
        const cleanId = (id || '').toString().trim();
        if (!cleanId) return;

        const confirmed = await window.PremiumModal.confirm({
            title: "🚀 VALIDAR JUGADOR",
            message: "¿Quieres confirmar el acceso para este jugador? Pasará a estado ACTIVO inmediatamente.",
            confirmText: "VALIDAR"
        });
        if (!confirmed) return;

        try {
            // 1. Advertencia si se está ejecutando desde file:///
            if (window.location.protocol === 'file:') {
                throw new Error("Estás ejecutando la app directamente como archivo (file:///)." +
                    "\nPara validar jugadores en local, debes abrirla mediante un servidor HTTP local (ej: ejecuta 'ABRIR_APP.bat' o usa Live Server en http://localhost:8000), ya que Firebase requiere origen web para autenticar permisos.");
            }

            // 2. Garantizar sesión administrativa activa en Firebase Auth y Firestore
            if (window.AdminAuth && typeof window.AdminAuth.ensureStaffWriteSession === 'function') {
                const hasWrite = await window.AdminAuth.ensureStaffWriteSession();
                if (!hasWrite) {
                    throw new Error("Se requiere verificar tu sesión de Staff en Firebase para validar jugadores.");
                }
            } else if (window.AdminAuth && typeof window.AdminAuth.ensureFirebaseAdminSession === 'function') {
                await window.AdminAuth.ensureFirebaseAdminSession();
            }

            // 3. Actualizar estado del jugador a 'active'
            let updateResult = null;
            try {
                updateResult = await FirebaseDB.players.update(cleanId, { status: 'active' });
            } catch (firstErr) {
                if (window.AdminAuth && typeof window.AdminAuth.ensureStaffWriteSession === 'function') {
                    console.warn("⚠️ Reintentando verificación de sesión admin y actualización...");
                    const okRetry = await window.AdminAuth.ensureStaffWriteSession();
                    if (!okRetry) throw firstErr;
                    updateResult = await FirebaseDB.players.update(cleanId, { status: 'active' });
                } else {
                    throw firstErr;
                }
            }

            // 4. Actualizar inmediatamente la caché local para respuesta instantánea en la UI
            if (Array.isArray(window.allUsersCache)) {
                const target = window.allUsersCache.find(u => u.id === cleanId || u.uid === cleanId);
                if (target) target.status = 'active';
            }

            // 5. Refrescar datos y filtros
            try {
                const users = await FirebaseDB.players.getAll(true);
                if (Array.isArray(users) && users.length > 0) {
                    window.allUsersCache = users;
                }
            } catch (fetchErr) {
                console.warn("⚠️ Advertencia al refrescar jugadores tras validar:", fetchErr.message);
            }

            if (typeof window.multiFilterUsers === 'function') {
                window.multiFilterUsers();
            }
            if (window.AdminNotifications && typeof window.AdminNotifications.fetchNotifications === 'function') {
                try { window.AdminNotifications.fetchNotifications(); } catch (_) {}
            }

            window.PremiumModal.alert({
                title: "✅ ÉXITO",
                message: "Usuario validado y activado correctamente.",
                type: 'success'
            });
        } catch (e) {
            console.error("Error validando usuario:", e);
            let displayMsg = e.message || 'Error desconocido';
            if (displayMsg.includes('permission-denied') || displayMsg.includes('permisos de escritura')) {
                displayMsg = "No tienes permisos de administrador en Firestore. Asegúrate de haber iniciado sesión con el PIN de Admin o Super Admin.";
            }
            window.PremiumModal.alert({
                title: "❌ ERROR",
                message: "Error al validar: " + displayMsg,
                type: 'error'
            });
        }
    };

    window.exportToExcel = async () => {
        if (typeof XLSX === 'undefined') {
            try {
                await new Promise((resolve, reject) => {
                    const script = document.createElement('script');
                    script.src = "https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js?v=999";
                    script.onload = resolve;
                    script.onerror = () => reject(new Error("Error cargando SheetJS"));
                    document.head.appendChild(script);
                });
            } catch (loadErr) {
                if (window.PremiumModal) {
                    window.PremiumModal.alert({
                        title: "❌ ERROR DE CARGA",
                        message: "No se pudo cargar la librería de exportación a Excel. Comprueba tu conexión.",
                        type: 'error'
                    });
                } else {
                    alert("No se pudo cargar la librería de exportación.");
                }
                return;
            }
        }

        // Prepare data for Excel
        const data = window.filteredUsers.map(u => ({
            'NOMBRE': u.name,
            'TELÉFONO': u.phone,
            'NIVEL': u.level || u.self_rate_level || '3.5',
            'GÉNERO': u.gender === 'chica' ? 'FEMENINO' : 'MASCULINO',
            'ESTADO': (u.status || 'pending').toUpperCase(),
            'MEMBRESÍA': 'SOMOSPADEL BCN',
            'ROL': (window.RoleService ? window.RoleService.get(u.role).name : (u.role || 'JUGADOR')).toUpperCase(),
            'PARTIDOS JUGADOS': u.matches_played || 0
        }));

        const ws = XLSX.utils.json_to_sheet(data);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Jugadores");

        // Auto-size columns (basic implementation)
        const colWidths = [
            { wch: 30 }, // Nombre
            { wch: 15 }, // Teléfono
            { wch: 10 }, // Nivel
            { wch: 12 }, // Género
            { wch: 12 }, // Estado
            { wch: 15 }, // Membresía
            { wch: 15 }, // Rol
            { wch: 18 }  // Partidos
        ];
        ws['!cols'] = colWidths;

        XLSX.writeFile(wb, `Jugadores_Somospadel_${new Date().toISOString().split('T')[0]}.xlsx`);
    };

    // Also attach to window generally for html events
    window.multiFilterUsers = multiFilterUsers;
    window.resetFilters = resetFilters;
    window.approveUser = approveUser;
    window.exportToExcel = exportToExcel;
    window.togglePendingUsersFilter = togglePendingUsersFilter;
    window.checkAndApplyPendingFocus = checkAndApplyPendingFocus;

    // ========================================================
    // 👁️ PREMIUM COLUMN SELECTOR & SEARCH LOGIC
    // ========================================================
    
    // Mapeo de identificadores de columna a nombres legibles en español
    const COLUMN_LABELS = {
        identidad: "Identidad (Jugador)",
        equipos: "Equipos",
        contacto: "Contacto (WhatsApp)",
        nivel: "Nivel de Juego",
        genero: "Género",
        partidos: "Partidos Jugados",
        estado: "Estado de Acceso",
        acciones: "Acciones"
    };

    // Inicializar estado de visibilidad desde localStorage
    window.columnVisibility = JSON.parse(localStorage.getItem('admin_users_columns_visibility')) || {
        identidad: true,
        equipos: true,
        contacto: true,
        nivel: true,
        genero: true,
        partidos: true,
        estado: true,
        acciones: true
    };

    window.toggleColumnSelector = (event) => {
        if (event) event.stopPropagation();
        const dropdown = document.getElementById('column-selector-dropdown');
        if (!dropdown) return;
        dropdown.classList.toggle('hidden');
        if (!dropdown.classList.contains('hidden')) {
            window.populateColumnSelector();
            const searchInput = document.getElementById('column-search-input');
            if (searchInput) {
                searchInput.value = '';
                searchInput.focus();
            }
        }
    };

    window.populateColumnSelector = () => {
        const listContainer = document.getElementById('column-checkboxes-list');
        if (!listContainer) return;

        listContainer.innerHTML = Object.keys(COLUMN_LABELS).map(key => {
            const isVisible = window.columnVisibility[key] !== false;
            return `
                <label class="col-checkbox-label" data-col-key="${key}" style="display: flex !important; align-items: center !important; gap: 10px !important; margin: 4px 0 !important; cursor: pointer; color: #0f172a !important; font-weight: 600 !important; text-transform: none !important; font-size: 0.82rem !important; user-select: none; width: 100%;">
                    <input type="checkbox" id="col-checkbox-${key}" ${isVisible ? 'checked' : ''} onchange="window.toggleColumnVisibility('${key}')" style="width: 16px !important; height: 16px !important; margin: 0 !important; cursor: pointer; accent-color: #2563eb;">
                    <span>${COLUMN_LABELS[key]}</span>
                </label>
            `;
        }).join('');
    };

    window.filterColumnsInSelector = () => {
        const searchVal = document.getElementById('column-search-input').value.toLowerCase();
        const labels = document.querySelectorAll('.col-checkbox-label');
        labels.forEach(label => {
            const key = label.getAttribute('data-col-key');
            const text = COLUMN_LABELS[key].toLowerCase();
            if (text.includes(searchVal)) {
                label.style.setProperty('display', 'flex', 'important');
            } else {
                label.style.setProperty('display', 'none', 'important');
            }
        });
    };

    window.toggleColumnVisibility = (colName) => {
        window.columnVisibility[colName] = !window.columnVisibility[colName];
        window.applyColumnVisibility();
    };

    window.applyColumnVisibility = () => {
        let css = '';
        Object.keys(COLUMN_LABELS).forEach(col => {
            const isVisible = window.columnVisibility[col] !== false;
            if (!isVisible) {
                css += `[data-col="${col}"] { display: none !important; }\n`;
            }
            const cb = document.getElementById(`col-checkbox-${col}`);
            if (cb) cb.checked = isVisible;
        });

        let styleEl = document.getElementById('dynamic-column-styles');
        if (!styleEl) {
            styleEl = document.createElement('style');
            styleEl.id = 'dynamic-column-styles';
            document.head.appendChild(styleEl);
        }
        styleEl.innerHTML = css;

        localStorage.setItem('admin_users_columns_visibility', JSON.stringify(window.columnVisibility));
    };

    // Cerrar dropdown al hacer clic fuera de él
    document.addEventListener('click', (e) => {
        const dropdown = document.getElementById('column-selector-dropdown');
        if (!dropdown || dropdown.classList.contains('hidden')) return;

        const button = e.target.closest('button');
        const isClickInside = dropdown.contains(e.target) || (button && button.onclick && button.onclick.toString().includes('toggleColumnSelector'));
        
        if (!isClickInside) {
            dropdown.classList.add('hidden');
        }
    });

    // ========================================================
    // ↕️ INTERACTIVE COLUMN SORTING LOGIC
    // ========================================================
    window.currentSort = { key: 'name', asc: true };

    window.sortUsersByColumn = (key) => {
        const isSameKey = window.currentSort.key === key;
        window.currentSort.asc = isSameKey ? !window.currentSort.asc : true;
        window.currentSort.key = key;

        // Mostrar indicador visual de carga rápida si hay muchos registros
        const tbody = document.getElementById('users-tbody');
        if (tbody && window.filteredUsers.length > 150) {
            tbody.style.opacity = '0.5';
        }

        setTimeout(() => {
            window.filteredUsers.sort((a, b) => {
                let valA, valB;

                switch (key) {
                    case 'name':
                        valA = String(a.name || '').toLowerCase();
                        valB = String(b.name || '').toLowerCase();
                        break;
                    case 'teams':
                        const tA = Array.isArray(a.team_somospadel) ? a.team_somospadel.join(', ') : String(a.team_somospadel || '');
                        const tB = Array.isArray(b.team_somospadel) ? b.team_somospadel.join(', ') : String(b.team_somospadel || '');
                        valA = tA.toLowerCase();
                        valB = tB.toLowerCase();
                        break;
                    case 'phone':
                        valA = String(a.phone || '').replace(/\D/g, '');
                        valB = String(b.phone || '').replace(/\D/g, '');
                        break;
                    case 'level':
                        valA = parseFloat(a.level || a.self_rate_level || 3.5);
                        valB = parseFloat(b.level || b.self_rate_level || 3.5);
                        if (isNaN(valA)) valA = 3.5;
                        if (isNaN(valB)) valB = 3.5;
                        break;
                    case 'gender':
                        valA = String(a.gender || '').toLowerCase();
                        valB = String(b.gender || '').toLowerCase();
                        break;
                    case 'matches':
                        valA = parseInt(a.matches_played) || 0;
                        valB = parseInt(b.matches_played) || 0;
                        break;
                    case 'status':
                        valA = String(a.status || '').toLowerCase();
                        valB = String(b.status || '').toLowerCase();
                        break;
                    default:
                        return 0;
                }

                if (valA < valB) return window.currentSort.asc ? -1 : 1;
                if (valA > valB) return window.currentSort.asc ? 1 : -1;
                return 0;
            });

            // Re-renderizar con el nuevo orden
            window.renderUserRows(window.filteredUsers);
            if (tbody) tbody.style.opacity = '1';

            // Actualizar iconos e indicadores visuales de las cabeceras
            window.updateSortHeaders();
            
            // Re-aplicar visibilidad de columnas por si acaso se redibujó
            window.applyColumnVisibility();
        }, 10);
    };

    window.updateSortHeaders = () => {
        const headers = {
            name: 'identidad',
            teams: 'equipos',
            phone: 'contacto',
            level: 'nivel',
            gender: 'genero',
            matches: 'partidos',
            status: 'estado'
        };

        Object.keys(headers).forEach(k => {
            const colName = headers[k];
            const th = document.querySelector(`th[data-col="${colName}"]`);
            if (!th) return;

            // Quitar o crear el contenedor del icono de ordenación
            let iconSpan = th.querySelector('.sort-icon');
            if (!iconSpan) {
                iconSpan = document.createElement('span');
                iconSpan.className = 'sort-icon';
                iconSpan.style.marginLeft = '8px';
                iconSpan.style.fontSize = '0.72rem';
                iconSpan.style.display = 'inline-block';
                th.appendChild(iconSpan);
            }

            if (window.currentSort.key === k) {
                iconSpan.innerHTML = window.currentSort.asc 
                    ? '<i class="fas fa-long-arrow-up" style="color: #2563eb;"></i>' 
                    : '<i class="fas fa-long-arrow-down" style="color: #2563eb;"></i>';
                iconSpan.style.opacity = '1';
                th.style.color = '#2563eb';
                th.style.fontWeight = '900';
            } else {
                iconSpan.innerHTML = '<i class="fas fa-arrows-alt-v" style="color: #cbd5e1;"></i>';
                iconSpan.style.opacity = '0.35';
                th.style.color = 'inherit';
                th.style.fontWeight = '800';
            }
        });
    };

    // ========================================================
    // ⚡ INITIALIZATION: VISIBILITY & SORT INDICATORS
    // ========================================================
    setTimeout(() => {
        window.applyColumnVisibility();
        window.updateSortHeaders();
    }, 50);

    // ==========================================
    // MODULE: USER MODALS LOGIC (definidos globalmente al cargar el módulo)
    // ==========================================

    // ==========================================
    // DUPLICATE PLAYER LOGIC (QUICK CLONE)
    // ==========================================
    window.currentSourceUserToDuplicate = null;

    window.openDuplicateUserModal = (userOrId) => {
        let user = userOrId;
        if (typeof userOrId === 'string') {
            user = (window.allUsersCache || []).find(u => u.id === userOrId) || null;
        }
        if (!user) {
            console.warn("⚠️ [DuplicateUser] Jugador base no encontrado:", userOrId);
            return;
        }

        window.currentSourceUserToDuplicate = user;

        const nameEl = document.getElementById('dup-source-name');
        const badgesEl = document.getElementById('dup-source-badges');
        const newNameInput = document.getElementById('dup-user-name');
        const newPhoneInput = document.getElementById('dup-user-phone');
        const levelInput = document.getElementById('dup-user-level');
        const genderSelect = document.getElementById('dup-user-gender');
        const roleSelect = document.getElementById('dup-user-role');

        if (nameEl) nameEl.textContent = user.name || 'Sin nombre';

        if (badgesEl) {
            const teamText = Array.isArray(user.team_somospadel) && user.team_somospadel.length > 0
                ? user.team_somospadel.join(', ')
                : (user.team_somospadel || 'Sin equipo');
            
            const lvl = user.level || user.self_rate_level || 3.5;
            const genderText = user.gender === 'chica' ? '👩 Chica' : '👦 Chico';
            const roleText = user.role || 'player';

            badgesEl.innerHTML = `
                <span style="background: #e0f2fe; color: #0369a1; font-weight: 800; padding: 2px 8px; border-radius: 6px; font-size: 0.7rem; border: 1px solid #bae6fd;">⭐ Nivel ${lvl}</span>
                <span style="background: #f1f5f9; color: #475569; font-weight: 700; padding: 2px 8px; border-radius: 6px; font-size: 0.7rem; border: 1px solid #e2e8f0;">${genderText}</span>
                <span style="background: #fdf4ff; color: #9333ea; font-weight: 700; padding: 2px 8px; border-radius: 6px; font-size: 0.7rem; border: 1px solid #f5d0fe;">🏷️ ${roleText}</span>
                <span style="background: #ecfdf5; color: #059669; font-weight: 700; padding: 2px 8px; border-radius: 6px; font-size: 0.7rem; border: 1px solid #a7f3d0;">👥 ${teamText}</span>
            `;
        }

        if (newNameInput) {
            newNameInput.value = '';
            setTimeout(() => newNameInput.focus(), 120);
        }
        if (newPhoneInput) newPhoneInput.value = '';
        if (levelInput) levelInput.value = user.level || user.self_rate_level || 3.5;
        if (genderSelect) genderSelect.value = user.gender || 'chico';
        const cleanDupRole = (user.role === 'player_americanas') ? 'player' : (user.role === 'admin_player' ? 'admin' : (user.role || 'player'));
        if (roleSelect) roleSelect.value = cleanDupRole;

        const modal = document.getElementById('admin-duplicate-user-modal');
        const dupForm = document.getElementById('admin-duplicate-user-form');
        _clearAdminFormError(dupForm, 'admin-dup-form-error');
        if (modal) {
            _activateModalAccessibility(modal, window.closeDuplicateUserModal);
            modal.classList.remove('hidden');
            modal.style.display = 'flex';
        }
    };

    window.closeDuplicateUserModal = () => {
        window.currentSourceUserToDuplicate = null;
        const modal = document.getElementById('admin-duplicate-user-modal');
        const dupForm = document.getElementById('admin-duplicate-user-form');
        _clearAdminFormError(dupForm, 'admin-dup-form-error');
        if (modal) {
            modal.classList.add('hidden');
            modal.style.display = 'none';
            _deactivateModalAccessibility(modal);
        }
    };

    window.handleDuplicateUserSubmit = async (e) => {
        if (e) e.preventDefault();
        const baseUser = window.currentSourceUserToDuplicate;
        if (!baseUser) {
            window.closeDuplicateUserModal();
            return;
        }

        const dupForm = document.getElementById('admin-duplicate-user-form');
        _clearAdminFormError(dupForm, 'admin-dup-form-error');
        const btn = document.getElementById('dup-submit-btn');
        const originalHtml = btn ? btn.innerHTML : '';
        if (btn) {
            btn.innerHTML = '<i class="fas fa-spinner fa-spin" aria-hidden="true"></i> Duplicando...';
            btn.disabled = true;
        }

        let dupInlineHandled = false;
        try {
            const nameInput = document.getElementById('dup-user-name');
            const phoneInput = document.getElementById('dup-user-phone');
            const levelInput = document.getElementById('dup-user-level');
            const genderSelect = document.getElementById('dup-user-gender');
            const roleSelect = document.getElementById('dup-user-role');

            const newName = (nameInput ? nameInput.value : '').trim();
            const newPhone = _normalizeAdminPlayerPhone(phoneInput ? phoneInput.value : '');

            if (!newName || newName.split(/\s+/).filter(Boolean).length < 2) {
                dupInlineHandled = true;
                _showAdminFormError(dupForm, 'admin-dup-form-error', "Por favor introduce nombre y apellidos para el nuevo jugador.", nameInput);
                throw new Error("Por favor introduce nombre y apellidos para el nuevo jugador.");
            }
            if (newPhone.length !== 9 && newPhone !== 'NOA') {
                dupInlineHandled = true;
                _showAdminFormError(dupForm, 'admin-dup-form-error', "El teléfono debe contener exactamente 9 dígitos numéricos (o NOA).", phoneInput);
                throw new Error("El teléfono debe contener exactamente 9 dígitos numéricos.");
            }

            // Comprobar si el teléfono ya existe en el sistema
            const usersListDup = Array.isArray(window.allUsersCache) ? window.allUsersCache : [];
            if (usersListDup.length > 0) {
                const existing = usersListDup.find(u => {
                    const p = _normalizeAdminPlayerPhone(u.phone);
                    return p && p !== 'NOA' && p === newPhone;
                });
                if (existing) {
                    const proceed = await window.PremiumModal.confirm({
                        title: "⚠️ TELÉFONO YA EXISTENTE",
                        message: `El número ${_escHtml(newPhone)} ya está asignado al jugador "${_escHtml(existing.name)}". ¿Deseas registrar este duplicado con el mismo número de todos modos?`,
                        confirmText: "SÍ, REGISTRAR",
                        cancelText: "MODIFICAR TELÉFONO"
                    });
                    if (!proceed) {
                        if (btn) {
                            btn.innerHTML = originalHtml;
                            btn.disabled = false;
                        }
                        return;
                    }
                }
            }

            if (window.AdminAuth && typeof window.AdminAuth.ensureStaffWriteSession === 'function') {
                const hasWriteSession = await window.AdminAuth.ensureStaffWriteSession();
                if (!hasWriteSession) {
                    throw new Error("Se requiere verificar tu sesión de Staff en Firebase para duplicar jugadores.");
                }
            }

            let rawLevel = levelInput ? levelInput.value : '3.5';
            if (typeof rawLevel === 'string') rawLevel = rawLevel.replace(',', '.');
            let submittedLevel = parseFloat(rawLevel);
            if (isNaN(submittedLevel)) submittedLevel = parseFloat(baseUser.level || baseUser.self_rate_level || 3.5);

            const clonedUserData = {
                name: newName,
                phone: newPhone,
                level: submittedLevel,
                self_rate_level: submittedLevel,
                gender: genderSelect ? genderSelect.value : (baseUser.gender || 'chico'),
                membership: 'somospadel_bcn',
                role: roleSelect ? roleSelect.value : (baseUser.role === 'player_americanas' ? 'player' : (baseUser.role || 'player')),
                status: 'active',
                matches_played: 0,
                side_preference: resolveAdminSidePref(baseUser),
                play_preference: sidePrefToAppPref(resolveAdminSidePref(baseUser)),
                play_style: baseUser.play_style || 'ESTRATEGIA',
                team_somospadel: baseUser.team_somospadel
                    ? (Array.isArray(baseUser.team_somospadel) ? [...baseUser.team_somospadel] : baseUser.team_somospadel)
                    : null
            };

            // Guardar en Firestore a través de FirebaseDB.players.create
            await FirebaseDB.players.create(clonedUserData);

            // Refrescar caché y tabla
            const freshUsers = await FirebaseDB.players.getAll(true);
            window.allUsersCache = freshUsers;
            window.filteredUsers = [...freshUsers];
            window._allPlayersCache = freshUsers;

            if (typeof window.multiFilterUsers === 'function') {
                window.multiFilterUsers();
            } else if (typeof window.renderUserRows === 'function') {
                window.renderUserRows(window.filteredUsers);
            }

            window.closeDuplicateUserModal();

            window.PremiumModal.alert({
                title: "🎉 JUGADOR DUPLICADO",
                message: `¡"${_escHtml(newName)}" se ha creado con éxito clonando los atributos de "${_escHtml(baseUser.name)}"!`
            });

        } catch (err) {
            console.error("Error duplicando jugador:", err);
            const msg = err?.message || "No se pudo duplicar el jugador.";
            if (!dupInlineHandled) {
                _showAdminFormError(dupForm, 'admin-dup-form-error', msg);
                window.PremiumModal.alert({
                    title: "❌ ERROR AL DUPLICAR",
                    message: _escHtml(msg),
                    type: 'error'
                });
            }
        } finally {
            if (btn) {
                btn.innerHTML = originalHtml;
                btn.disabled = false;
            }
        }
    };

    // NEW: DELETE USER FUNCTION
    window.deleteUser = async (id, event) => {
        const userToDelete = window.allUsersCache.find(u => u.id === id);
        const name = userToDelete ? userToDelete.name : 'este usuario';

        const confirmed = await window.PremiumModal.confirm({
            title: "⚠️ ELIMINAR JUGADOR",
            message: `¿Estás seguro de que quieres eliminar a "${_escHtml(name.toUpperCase())}"?\n\nEsta acción es irreversible y borrará todo su historial.`,
            confirmText: "ELIMINAR PERMANENTEMENTE",
            confirmColor: "#FF3B30"
        });
        if (!confirmed) return;

        // Feedback visual en el botón
        const btn = event.target.closest('button');
        const originalContent = btn.innerHTML;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
        btn.disabled = true;

        try {
            console.log(`🗑️ Eliminando usuario ${id} (${name})...`);

            // PRIMERO: Borrar de Firebase y ESPERAR confirmación
            await FirebaseDB.players.delete(id);
            console.log(`✅ Usuario ${id} eliminado de Firebase correctamente`);

            // SEGUNDO: Esperar un momento para asegurar que Firebase procesó el borrado
            await new Promise(resolve => setTimeout(resolve, 500));

            // TERCERO: Recargar TODA la base de datos para asegurar sincronización
            console.log("🔄 Recargando base de datos completa...");
            const freshUsers = await FirebaseDB.players.getAll();

            // CUARTO: Verificar que el usuario realmente fue borrado
            const stillExists = freshUsers.find(u => u.id === id);
            if (stillExists) {
                throw new Error("El usuario sigue existiendo en la base de datos después del borrado. Puede ser un problema de permisos.");
            }

            // QUINTO: Actualizar caché y UI
            window.allUsersCache = freshUsers;
            window.filteredUsers = [...freshUsers];
            window._allPlayersCache = freshUsers;
            window.multiFilterUsers();

            // SEXTO: Mostrar confirmación
            window.PremiumModal.alert({
                title: "🗑️ ELIMINADO",
                message: `El jugador "${_escHtml(name)}" ha sido borrado de la base de datos.`,
                type: 'success'
            });

        } catch (e) {
            let errorMsg = e.message;
            if (errorMsg.includes('permission-denied')) {
                errorMsg = "No tienes permisos suficientes en Firebase para borrar jugadores.";
            }
            window.PremiumModal.alert({
                title: "❌ ERROR CRÍTICO",
                message: "No se pudo eliminar el registro: " + errorMsg,
                type: 'error'
            });

            // Restaurar botón y recargar datos para mostrar el estado real
            btn.innerHTML = originalContent;
            btn.disabled = false;

            // Recargar datos para asegurar que mostramos el estado real de la DB
            try {
                const freshUsers = await FirebaseDB.players.getAll();
                window.allUsersCache = freshUsers;
                window.filteredUsers = [...freshUsers];
                window._allPlayersCache = freshUsers;
                window.multiFilterUsers();
            } catch (reloadErr) {
                console.error("Error recargando datos:", reloadErr);
            }
        }
    };

    // FORM SUBMIT HANDLER (idempotente)
    if (typeof window.bindAdminUserFormHandler === 'function') {
        window.bindAdminUserFormHandler();
    }
};

// WhatsApp Actions Helper (Global)
window.openWhatsAppActions = (phone, name) => {
    // Just a shell for now, logic likely in main utils or simple alerts
    if (!phone) {
        window.PremiumModal.alert({ title: "⚠️ SIN TELÉFONO", message: "Este jugador no tiene un número registrado." });
        return;
    }
    const safePhone = phone.replace(/\D/g, '');
    const url = `https://wa.me/${safePhone}`;
    window.open(url, '_blank');
};

// NEW: RECALCULATE STATS FUNCTION (DESTRUCTIVE CLEANUP)
window.recalculateMatchesPlayed = async (silent = false) => {
    if (!silent) {
        const confirmed = await window.PremiumModal.confirm({
            title: "⚠️ MODO LIMPIEZA TOTAL",
            message: "¿Deseas ELIMINAR permanentemente los partidos huérfanos?\n\nEl sistema escaneará cada partido y borrará aquellos de eventos inexistentes.",
            confirmText: "INICIAR LIMPIEZA",
            confirmColor: "#FF3B30"
        });
        if (!confirmed) return;
    }

    const btn = silent ? null : document.querySelector('button[onclick="recalculateMatchesPlayed()"]');
    let originalText = "";
    if (btn) {
        originalText = btn.textContent;
        btn.textContent = "Limpiando DB...";
        btn.disabled = true;
        btn.style.backgroundColor = 'red';
        btn.style.color = 'white';
    }

    try {
        console.log("🧹 Iniciando LIMPIEZA DEEP CLEAN...");

        const players = await FirebaseDB.players.getAll();
        const statsMap = {};
        players.forEach(p => {
            statsMap[p.id] = { matches_played: 0, wins: 0, games_won: 0, total_points: 0 };
        });

        // 1. Fetch Active Events
        console.log("🔍 Identificando eventos activos...");
        const activeAmericanas = await FirebaseDB.americanas.getAll();
        const activeEntrenos = await FirebaseDB.entrenos.getAll();
        const validIds = new Set([
            ...activeAmericanas.map(a => a.id),
            ...activeEntrenos.map(e => e.id)
        ]);

        let deletedMatches = 0;
        let processedMatches = 0;

        // Helper Processor
        const processCollection = async (collectionName) => {
            const snapshot = await db.collection(collectionName).get();
            let batch = db.batch();
            let batchCount = 0;
            const MAX_BATCH = 450;

            for (const doc of snapshot.docs) {
                const m = doc.data();

                // CHECK INTEGRITY
                const parentId = m.americana_id;

                // If orphan -> DELETE
                if (parentId && !validIds.has(parentId)) {
                    batch.delete(doc.ref);
                    deletedMatches++;
                    batchCount++;
                } else if (!m.status || m.status === 'deleted') {
                    // Skip or Delete explicitly deleted
                    if (m.status === 'deleted') {
                        // batch.delete(doc.ref); // Optional clean deleted flags
                    }
                } else {
                    // VALID MATCH -> Process Stats
                    const isFinished = (m.status === 'finished') || (m.result && (m.result.set1 || m.score));
                    if (isFinished) {
                        calculateMatchStats(m, statsMap);
                        processedMatches++;
                    }
                }

                // Commit batch if full
                if (batchCount >= MAX_BATCH) {
                    await batch.commit();
                    batch = db.batch();
                    batchCount = 0;
                }
            }
            if (batchCount > 0) await batch.commit();
        };

        // Logic split to reuse
        const calculateMatchStats = (m, statsMap) => {
            let teamA = [], teamB = [];
            if (m.player1) teamA.push((m.player1.id || m.player1));
            if (m.player2) teamA.push((m.player2.id || m.player2));
            if (m.player3) teamB.push((m.player3.id || m.player3));
            if (m.player4) teamB.push((m.player4.id || m.player4));

            if (m.team_a_ids && m.team_a_ids.length > 0) teamA = m.team_a_ids;
            if (m.team_b_ids && m.team_b_ids.length > 0) teamB = m.team_b_ids;

            let scoreA = 0, scoreB = 0;
            if (m.score_a !== undefined && m.score_b !== undefined) {
                scoreA = parseInt(m.score_a || 0);
                scoreB = parseInt(m.score_b || 0);
            } else if (m.result && m.result.set1) {
                scoreA = parseInt(m.result.set1.a || 0); scoreB = parseInt(m.result.set1.b || 0);
            } else if (typeof m.score === 'string' && m.score.includes('-')) {
                const p = m.score.split('-'); scoreA = parseInt(p[0]); scoreB = parseInt(p[1]);
            }

            [...teamA, ...teamB].forEach(pid => {
                const id = (typeof pid === 'object' && pid.id) ? pid.id : pid;
                if (statsMap[id]) {
                    statsMap[id].matches_played++;
                    if (teamA.some(p => (p.id || p) === id)) statsMap[id].games_won += scoreA;
                    if (teamB.some(p => (p.id || p) === id)) statsMap[id].games_won += scoreB;
                }
            });

            if (scoreA > scoreB) teamA.forEach(pid => { if (statsMap[(pid.id || pid)]) statsMap[(pid.id || pid)].wins++; });
            else if (scoreB > scoreA) teamB.forEach(pid => { if (statsMap[(pid.id || pid)]) statsMap[(pid.id || pid)].wins++; });
        };

        // EXECUTE
        await processCollection('matches');
        await processCollection('entrenos_matches');

        console.log(`🗑️ Eliminados ${deletedMatches} partidos huérfanos.`);
        console.log(`📊 Procesados ${processedMatches} partidos reales.`);

        // UPDATE PLAYERS
        let updatedCount = 0;
        const updates = [];
        for (const pid in statsMap) {
            const c = statsMap[pid];
            const player = players.find(p => p.id === pid);
            if (!player) continue;

            const winRate = c.matches_played > 0 ? Math.round((c.wins / c.matches_played) * 100) : 0;
            const losses = c.matches_played - c.wins;
            const newData = { 
                matches_played: c.matches_played, 
                wins: c.wins, 
                losses: losses,
                total_matches: c.matches_played,
                games_won: c.games_won, 
                win_rate: winRate 
            };

            const current = {
                matches_played: player.matches_played || 0,
                wins: player.wins || 0,
                losses: player.losses || 0,
                total_matches: player.total_matches || 0,
                games_won: player.games_won || 0,
                win_rate: player.win_rate || 0
            };

            if (JSON.stringify(newData) !== JSON.stringify(current)) {
                updates.push(FirebaseDB.players.update(pid, newData));
                updatedCount++;
            }
        }
        await Promise.all(updates);

        if (!silent) {
            window.PremiumModal.alert({
                title: "✅ LIMPIEZA COMPLETA",
                message: `Partidos huérfanos eliminados: ${deletedMatches}\nPerfiles actualizados: ${updatedCount}`,
                type: 'success'
            });

            // Refresh
            const users = await FirebaseDB.players.getAll();
            window.allUsersCache = users;
            window.multiFilterUsers();
        }

    } catch (e) {
        console.error(e);
        if (!silent) {
            window.PremiumModal.alert({
                title: "❌ ERROR CRÍTICO",
                message: e.message,
                type: 'error'
            });
        } else {
            throw e;
        }
    } finally {
        if (btn) {
            btn.textContent = originalText;
            btn.disabled = false;
            btn.style.backgroundColor = '';
            btn.style.color = '';
        }
    }
};

// RECÁLCULO MAESTRO DE NIVELES - Motor ELO Pro Canónico
window.runUnifiedRecalculation = async (btn) => {
    if (!window.LevelService || !window.LevelService.recalculateAllLevels) {
        window.PremiumModal.alert({
            title: "❌ SERVICIO NO DISPONIBLE",
            message: "El motor de niveles ELO Pro no está cargado. Recarga la página e inténtalo de nuevo.",
            type: 'error'
        });
        return;
    }

    if (window._eloRecalcRunning) {
        console.warn("⚠️ [runUnifiedRecalculation] Ya hay un recálculo maestro en curso.");
        return;
    }
    window._eloRecalcRunning = true;

    const labelEl = btn ? (btn.querySelector('.nav-text') || btn) : null;
    let originalText = "";
    if (btn && labelEl) {
        originalText = labelEl.textContent;
        labelEl.textContent = "⏳ Calculando...";
        btn.disabled = true;
        btn.style.borderColor = '#888';
        btn.style.color = '#888';
    }

    const cancelToken = { cancelled: false };

    // Mostrar tarjeta de progreso con alto contraste en el área de contenido
    const content = document.getElementById('content-area');
    const progressId = 'recalc-progress-msg';
    if (content) {
        content.innerHTML = `
            <div style="min-height:60vh; display:flex; justify-content:center; align-items:center; padding:24px;">
                <div style="background:linear-gradient(145deg, #0f172a, #1e293b); border:1px solid rgba(204,255,0,0.28); border-radius:20px; padding:36px 28px; box-shadow:0 20px 50px rgba(15,23,42,0.22); max-width:480px; width:92%; display:flex; flex-direction:column; align-items:center; color:#f8fafc; gap:14px; text-align:center;">
                    <div id="recalc-spinner-icon" style="font-size:2.4rem;">⚡</div>
                    <div style="font-size:1.25rem; font-weight:900; color:#ccff00; letter-spacing:0.4px;">RECÁLCULO MAESTRO EN CURSO</div>
                    <div style="display:flex; align-items:center; gap:10px; font-size:0.82rem; font-weight:800; color:#e2e8f0;">
                        <span id="recalc-progress-step" style="background:rgba(204,255,0,0.14); color:#ccff00; padding:3px 10px; border-radius:999px; border:1px solid rgba(204,255,0,0.3);">Preparando</span>
                        <span id="recalc-progress-pct" style="color:#94a3b8;">0%</span>
                    </div>
                    <div id="${progressId}" style="color:#cbd5e1; font-size:0.86rem; font-weight:600; max-width:390px; min-height:22px;">Inicializando motor ELO Pro...</div>
                    <div style="width:100%; max-width:340px; height:8px; background:rgba(255,255,255,0.12); border-radius:99px; overflow:hidden;">
                        <div id="recalc-progress-bar" style="height:100%; background:#ccff00; border-radius:99px; width:0%; transition:width 0.35s ease;"></div>
                    </div>
                    <div style="color:#94a3b8; font-size:0.75rem; margin-top:2px;">No cierres esta ventana hasta que el proceso finalice.</div>
                    <div id="recalc-actions-box" style="margin-top:8px; display:flex; gap:10px; flex-wrap:wrap; justify-content:center;">
                        <button id="recalc-cancel-btn" type="button" style="background:rgba(248,113,113,0.14); color:#fca5a5; border:1px solid rgba(248,113,113,0.4); border-radius:10px; padding:8px 16px; font-size:0.78rem; font-weight:800; cursor:pointer;">Cancelar</button>
                    </div>
                </div>
            </div>`;

        const cancelBtn = document.getElementById('recalc-cancel-btn');
        if (cancelBtn) {
            cancelBtn.onclick = () => {
                cancelToken.cancelled = true;
                cancelBtn.disabled = true;
                cancelBtn.textContent = 'Cancelando...';
                const msgEl = document.getElementById(progressId);
                if (msgEl) msgEl.textContent = 'Cancelando recálculo de forma segura...';
            };
        }
    }

    const updateProgress = ({ step, current, total, message }) => {
        const stepEl = document.getElementById('recalc-progress-step');
        if (stepEl && step) stepEl.textContent = step;
        const pct = total > 0 ? Math.min(100, Math.max(0, Math.round((current / total) * 100))) : 0;
        const pctEl = document.getElementById('recalc-progress-pct');
        if (pctEl) pctEl.textContent = pct + '%';
        const el = document.getElementById(progressId);
        if (el) el.textContent = message || '';
        const bar = document.getElementById('recalc-progress-bar');
        if (bar && total > 0) {
            bar.style.width = pct + '%';
        }
    };

    try {
        console.log("⚡ [runUnifiedRecalculation] Iniciando Recálculo Maestro ELO Pro...");

        const success = await window.LevelService.recalculateAllLevels({
            silent: true, // El diálogo de confirmación y resultado lo gestionamos aquí
            onProgress: updateProgress,
            cancelToken
        });

        if (success) {
            await window.PremiumModal.alert({
                title: "✅ RECÁLCULO COMPLETADO",
                message: "El historial cronológico de niveles ha sido reconstruido con el algoritmo ELO Pro.<br><br>" +
                         "• Victorias, derrotas y rachas sincronizadas.<br>" +
                         "• Gráfico de evolución actualizado.",
                type: 'success'
            });
            window.location.reload();
        } else if (cancelToken.cancelled) {
            await window.PremiumModal.alert({
                title: "ℹ️ RECÁLCULO CANCELADO",
                message: "El proceso fue cancelado antes de completarse. Los datos anteriores de jugadores que no alcanzaron la fase de guardado no se vieron afectados.",
                type: 'info'
            });
            window.location.reload();
        } else {
            const detail = window.LevelService._lastRecalcError?.message || "El recálculo devolvió un error. Revisa la consola del navegador.";
            throw new Error(detail);
        }

    } catch (e) {
        console.error("❌ [runUnifiedRecalculation] Error:", e);
        const actionsBox = document.getElementById('recalc-actions-box');
        const msgEl = document.getElementById(progressId);
        if (msgEl) msgEl.textContent = "❌ Error: " + (e?.message || e);
        if (actionsBox) {
            actionsBox.innerHTML = `
                <button type="button" onclick="window.runUnifiedRecalculation && window.runUnifiedRecalculation(null)" style="background:#ccff00; color:#0f172a; border:none; border-radius:10px; padding:9px 18px; font-size:0.8rem; font-weight:900; cursor:pointer;">Reintentar</button>
                <button type="button" onclick="window.location.reload()" style="background:rgba(255,255,255,0.1); color:#e2e8f0; border:1px solid rgba(255,255,255,0.2); border-radius:10px; padding:9px 18px; font-size:0.8rem; font-weight:700; cursor:pointer;">Recargar panel</button>
            `;
        }
        window.PremiumModal.alert({
            title: "❌ ERROR EN RECÁLCULO",
            message: "Error: " + (e?.message || e),
            type: 'error'
        });
    } finally {
        window._eloRecalcRunning = false;
        if (btn && labelEl) {
            labelEl.textContent = originalText;
            btn.disabled = false;
            btn.style.borderColor = '';
            btn.style.color = '';
        }
    }
};

// --- BATCH ACTION: INICIALIZAR NIVEL BASE DESDE EQUIPOS ---
// Solo afecta a jugadores sin partidos jugados (total_matches = 0 o undefined).
// NO sobreescribe el nivel dinámico ELO de jugadores con historial de partidos.
window.batchUpdateTeamLevels = async () => {
    const confirmed = await window.PremiumModal.confirm({
        title: "🎯 NIVEL BASE DESDE EQUIPOS",
        message: "Esta acción establece el <b>nivel base inicial (self_rate_level)</b> de cada jugador según su equipo registrado.<br><br>" +
                 "⚠️ <b>Solo se aplica a jugadores sin partidos jugados</b>. Los jugadores con historial de partidos NO se ven afectados, preservando su progresión ELO real.<br><br>" +
                 "¿Deseas continuar?",
        confirmText: "SÍ, INICIALIZAR",
        confirmColor: "#f59e0b"
    });
    if (!confirmed) return;

    const users = window.allUsersCache || [];
    if (users.length === 0) {
        window.PremiumModal.alert({ title: "ℹ️ INFO", message: "No hay usuarios cargados para procesar." });
        return;
    }

    const content = document.getElementById('content-area');
    content.innerHTML = `
        <div style="height: 100%; display: flex; flex-direction:column; justify-content: center; align-items: center; color: white;">
            <div class="loader"></div>
            <div style="margin-top:20px; font-size: 1.2rem; font-weight: bold;">INICIALIZANDO NIVEL BASE...</div>
            <div style="color: #888; margin-top: 10px;">Solo jugadores sin partidos. El historial ELO queda intacto.</div>
        </div>`;

    let countUpdated = 0;
    let countSkipped = 0;
    try {
        for (let u of users) {
            // Saltar jugadores que ya tienen partidos registrados
            const totalMatches = parseInt(u.total_matches || u.matches_played || 0);
            if (totalMatches > 0) {
                countSkipped++;
                continue;
            }

            const teams = Array.isArray(u.team_somospadel) ? u.team_somospadel : (u.team_somospadel ? [u.team_somospadel] : []);
            const maxLevel = window._calculateLevelFromTeams ? window._calculateLevelFromTeams(u, teams) : null;

            if (maxLevel !== null && maxLevel > 0) {
                await FirebaseDB.players.update(u.id, {
                    self_rate_level: maxLevel
                    // NO tocamos 'level': ese es el nivel dinámico ELO
                });
                countUpdated++;
                console.log(`[NivelBase] ${u.name}: self_rate_level -> ${maxLevel} (sin partidos)`);
            }
        }

        window.PremiumModal.alert({
            title: "✅ PROCESO COMPLETADO",
            message: `<b>${countUpdated}</b> jugadores inicializados con nivel base desde equipo.<br><b>${countSkipped}</b> jugadores con historial omitidos (sin cambios).`,
            type: 'success'
        });
        window.location.reload();

    } catch (e) {
        console.error(e);
        window.PremiumModal.alert({
            title: "❌ ERROR EN PROCESO",
            message: e.message,
            type: 'error'
        });
        window.location.reload();
    }
};

// --- GLOBAL LEVEL RECALC WRAPPER ---
window.handleGlobalLevelRecalc = async () => {
    const confirmed = await window.PremiumModal.confirm({
        title: "⚠️ RECALCULO GLOBAL PRO",
        message: "Esta acción reseteará todos los niveles y los volverá a calcular usando el historial completo de partidos con la nueva sensibilidad PRO.<br><br>¿Deseas iniciar el proceso?",
        confirmText: "INICIAR RECALCULO",
        confirmColor: "#CCFF00"
    });

    if (!confirmed) return;

    const btn = document.querySelector('button[onclick="handleGlobalLevelRecalc()"]');
    let originalText = "";
    if (btn) {
        originalText = btn.textContent;
        btn.textContent = "Recalculando...";
        btn.disabled = true;
    }

    try {
        if (!window.LevelService) {
            throw new Error("El servicio de niveles no está cargado.");
        }
        await window.LevelService.recalculateAllLevels();
        window.location.reload();
    } catch (e) {
        console.error(e);
        window.PremiumModal.alert({
            title: "❌ ERROR",
            message: "Error al recalcular: " + e.message,
            type: 'error'
        });
    } finally {
        if (btn) {
            btn.textContent = originalText;
            btn.disabled = false;
        }
    }
};

/**
 * Visualización WOW de la evolución del jugador
 */
window.showPlayerLevelChart = async (userId, userName) => {
    console.log(`📊 Fetching history for ${userName} (${userId})...`);

    try {
        // 1. Fetch CURRENT ACTUAL LEVEL from player profile sync
        const playerDoc = await window.db.collection('players').doc(userId).get();
        const playerData = playerDoc.exists ? playerDoc.data() : {};
        const currentLiveLevel = parseFloat(playerData.level || playerData.self_rate_level || 3.5);

        // 2. Fetch History Log
        const historySnap = await window.db.collection('level_history')
            .where('userId', '==', userId)
            .get();

        if (historySnap.empty) {
            window.PremiumModal.alert({
                title: "SIN HISTORIAL",
                message: `El nivel actual de **${userName}** es **${currentLiveLevel.toFixed(2)}**, pero aún no tiene partidos registrados en el log histórico para dibujar la gráfica.`,
                type: 'info'
            });
            return;
        }

        let dataPoints = historySnap.docs.map((doc) => {
            const d = doc.data();
            const rawDate = d.timestamp || d.date;
            const parsedDate = rawDate ? (typeof rawDate.toDate === 'function' ? rawDate.toDate() : new Date(rawDate)) : new Date(0);
            return {
                id: doc.id,
                date: parsedDate,
                y: parseFloat(d.level || 0),
                delta: parseFloat(d.delta || 0),
                matchId: d.matchId || null,
                round: d.round || null,
                reason: d.reason || 'match'
            };
        });

        // Ordenar cronológicamente estricto (de más antiguo a más reciente)
        dataPoints.sort((a, b) => {
            const diff = a.date.getTime() - b.date.getTime();
            if (diff !== 0) return diff;
            return (a.id || '').localeCompare(b.id || '');
        });

        // Map to P1, P2... sequence
        dataPoints = dataPoints.map((p, idx) => ({ ...p, idx: idx + 1 }));

        // Sincronización limpia con el nivel vivo del perfil si hay edición administrativa
        const lastHistoryLevel = dataPoints.length > 0 ? dataPoints[dataPoints.length - 1].y : currentLiveLevel;
        if (Math.abs(currentLiveLevel - lastHistoryLevel) > 0.05 && dataPoints.length > 0) {
            dataPoints.push({
                idx: dataPoints.length + 1,
                date: new Date(),
                y: currentLiveLevel,
                delta: Math.round((currentLiveLevel - lastHistoryLevel) * 1000) / 1000,
                isManualAdjustment: true
            });
        }

        const canvasId = `chart-${userId}`;

        // Use custom modal for wide content (LANDSCAPE)
        window.PremiumModal.custom({
            title: `HISTORIAL PRO: ${userName.toUpperCase()}`,
            content: `
                <div id="chart-capture-area" style="background: linear-gradient(165deg, #1e293b 0%, #0f172a 100%); padding: 30px; border-radius: 24px; border: 1px solid rgba(255,255,255,0.05); margin-bottom: 20px;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 25px;">
                        <div style="display: flex; align-items: center; gap: 12px;">
                            <img src="img/logo_somospadel.png" style="height: 35px; filter: drop-shadow(0 0 10px var(--primary));">
                            <div>
                                <div style="color:white; font-weight:950; letter-spacing:1px; font-size:0.9rem;">SOMOSPADEL BCN</div>
                                <div style="color:#64748b; font-size:0.6rem; font-weight:800; text-transform:uppercase;">Player Performance Report</div>
                            </div>
                        </div>
                        <div style="text-align: right;">
                             <div style="color: var(--primary); font-weight: 950; font-size: 1.5rem; line-height:1;">${dataPoints[dataPoints.length - 1].y.toFixed(2)}</div>
                             <div style="color: #64748b; font-size: 0.65rem; font-weight: 900; text-transform: uppercase; margin-top:4px;">PRO LEVEL</div>
                        </div>
                    </div>
                    
                    <div style="height: 300px; position: relative; margin-bottom: 25px;">
                        <canvas id="${canvasId}"></canvas>
                    </div>

                    <!-- HORIZONTAL MATCH STRIP -->
                    <div style="margin-bottom: 20px;">
                         <div style="color: #64748b; font-size: 0.65rem; font-weight: 950; text-transform: uppercase; margin-bottom: 10px; display:flex; align-items:center; gap:8px;">
                            <i class="fas fa-list-ul" style="font-size:0.6rem;"></i> ÚLTIMOS PARTIDOS (FLUJO HORIZONTAL)
                         </div>
                         <div id="match-strip-${userId}" style="display: flex; gap: 8px; overflow-x: auto; padding-bottom: 10px; scrollbar-width: none; -ms-overflow-style: none;">
                             ${dataPoints.slice(-15).map(p => `
                                <div style="flex: 0 0 auto; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.05); border-radius: 12px; padding: 10px; text-align: center; min-width: 65px;">
                                    <div style="font-size: 0.6rem; color: ${p.isManualAdjustment ? '#f59e0b' : '#64748b'}; font-weight: 800; margin-bottom: 4px;">${p.isManualAdjustment ? 'ADMIN' : 'P' + p.idx}</div>
                                    <div style="font-size: 0.85rem; font-weight: 900; color: white; margin-bottom: 4px;">${p.y.toFixed(2)}</div>
                                    <div style="font-size: 0.65rem; font-weight: 900; color: ${p.delta >= 0 ? '#00ff88' : '#ff3b30'};">
                                        ${p.delta >= 0 ? '+' : ''}${p.delta.toFixed(3)}
                                    </div>
                                </div>
                            `).join('')}
                         </div>
                    </div>

                    <div style="display: flex; gap: 30px; justify-content: center; border-top: 1px solid rgba(255,255,255,0.05); padding-top: 20px;">
                        <div style="text-align:center;">
                            <div style="font-size: 0.65rem; color: #64748b; font-weight: 800; text-transform:uppercase;">Partidos</div>
                            <div style="font-size: 1.2rem; color: white; font-weight: 950;">${dataPoints.length}</div>
                        </div>
                         <div style="text-align:center;">
                            <div style="font-size: 0.65rem; color: #64748b; font-weight: 800; text-transform:uppercase;">Nivel Inicial</div>
                            <div style="font-size: 1.2rem; color: #64748b; font-weight: 950;">${dataPoints[0].y.toFixed(2)}</div>
                        </div>
                        <div style="text-align:center;">
                            <div style="font-size: 0.65rem; color: #64748b; font-weight: 800; text-transform:uppercase;">Net Progression</div>
                            <div style="font-size: 1.2rem; color: ${(dataPoints[dataPoints.length - 1].y - dataPoints[0].y) >= 0 ? '#00ff88' : '#ff3b30'}; font-weight: 950;">
                                ${(dataPoints[dataPoints.length - 1].y - dataPoints[0].y) >= 0 ? '+' : ''}${(dataPoints[dataPoints.length - 1].y - dataPoints[0].y).toFixed(2)}
                            </div>
                        </div>
                    </div>
                </div>

                <div style="padding: 0 10px;">
                    <button id="share-chart-btn" class="btn-primary-pro" style="width: 100%; height: 55px; background: #25D366; color: white; border: none; font-size: 1rem; display: flex; align-items: center; justify-content: center; gap: 12px; box-shadow: 0 10px 20px rgba(37, 211, 102, 0.2); border-radius:18px;">
                        <i class="fab fa-whatsapp" style="font-size: 1.4rem;"></i> COMPARTIR ANÁLISIS POR WHATSAPP
                    </button>
                    <p style="text-align: center; color: #444; font-size: 0.75rem; margin-top: 12px; font-weight: 600;">AL PULSAR SE GENERARÁ UNA INFOGRAFÍA PARA COMPARTIR</p>
                </div>
            `,
            width: '850px'
        });

        // Initialize chart with delay to ensure DOM is ready
        setTimeout(() => {
            const canvas = document.getElementById(canvasId);
            if (!canvas) return;

            const ctx = canvas.getContext('2d');
            const chartInstance = new Chart(ctx, {
                type: 'line',
                data: {
                    labels: dataPoints.map(p => `P${p.idx}`),
                    datasets: [{
                        label: 'Nivel PRO',
                        data: dataPoints.map(p => p.y),
                        borderColor: '#ccff00',
                        backgroundColor: (context) => {
                            const chart = context.chart;
                            const { ctx, chartArea } = chart;
                            if (!chartArea) return null;
                            const gradient = ctx.createLinearGradient(0, chartArea.bottom, 0, chartArea.top);
                            gradient.addColorStop(0, 'rgba(204, 255, 0, 0)');
                            gradient.addColorStop(1, 'rgba(204, 255, 0, 0.2)');
                            return gradient;
                        },
                        borderWidth: 5,
                        pointRadius: 5,
                        pointBackgroundColor: '#0f172a',
                        pointBorderColor: '#ccff00',
                        pointBorderWidth: 3,
                        tension: 0.4,
                        fill: true
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    animation: false, // Disable animations for reliable capture
                    layout: { padding: { top: 10, bottom: 10, left: 10, right: 30 } },
                    scales: {
                        x: {
                            grid: { display: false },
                            ticks: {
                                color: '#64748b',
                                font: { family: 'Outfit', weight: '700', size: 10 }
                            }
                        },
                        y: {
                            grid: { color: 'rgba(255,255,255,0.05)', drawBorder: false },
                            ticks: {
                                color: '#64748b',
                                font: { family: 'Outfit', weight: '700' }
                            }
                        }
                    },
                    plugins: {
                        legend: { display: false },
                        tooltip: {
                            backgroundColor: '#1e293b',
                            titleColor: '#fff',
                            bodyColor: '#ccff00',
                            padding: 15,
                            cornerRadius: 12,
                            displayColors: false,
                            titleFont: { family: 'Outfit', size: 13, weight: 'bold' },
                            bodyFont: { family: 'Outfit', size: 16, weight: '900' },
                            callbacks: {
                                label: (ctx) => `NIVEL: ${ctx.parsed.y.toFixed(3)}`
                            }
                        }
                    }
                }
            });

            // HANDLE SHARE BUTTON
            const shareBtn = document.getElementById('share-chart-btn');
            shareBtn.onclick = async () => {
                shareBtn.disabled = true;
                shareBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> GENERANDO IMAGEN...';

                try {
                    // Load html2canvas dynamically
                    if (!window.html2canvas) {
                        await new Promise((resolve, reject) => {
                            const script = document.createElement('script');
                            script.src = "https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js";
                            script.onload = resolve;
                            script.onerror = reject;
                            document.head.appendChild(script);
                        });
                    }

                    // A small delay to let things settle
                    await new Promise(r => setTimeout(r, 100));

                    const area = document.getElementById('chart-capture-area');
                    const canvasResult = await html2canvas(area, {
                        backgroundColor: '#0f172a',
                        scale: 1.5,
                        logging: false,
                        useCORS: true,
                        allowTaint: true
                    });

                    canvasResult.toBlob(async (blob) => {
                        if (!blob) throw new Error("Blob creation failed");

                        const file = new File([blob], `evolucion-${userName}.png`, { type: 'image/png' });
                        const shareText = `*ESTADÍSTICAS SOMOSPADEL BCN*\n\nJugador: *${userName.toUpperCase()}*\nNivel Actual: *${dataPoints[dataPoints.length - 1].y.toFixed(2)}*\nPartidos: ${dataPoints.length}\n\nProgreso: https://somospadel.eu/`;

                        if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
                            try {
                                await navigator.share({
                                    files: [file],
                                    title: `Evolución ${userName}`,
                                    text: shareText
                                });
                            } catch (e) {
                                // Fallback to WhatsApp link if share is cancelled or fails
                                window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`, '_blank');
                            }
                        } else {
                            // Fallback to text link if navigator.share files not supported
                            window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`, '_blank');
                        }

                        shareBtn.disabled = false;
                        shareBtn.innerHTML = '<i class="fab fa-whatsapp"></i> COMPARTIR ANÁLISIS POR WHATSAPP';
                    }, 'image/png');

                } catch (e) {
                    console.error("Share Error:", e);
                    // CRITICAL FALLBACK: Share as text only
                    const shareText = `*ESTADÍSTICAS SOMOSPADEL BCN*\n\nJugador: *${userName.toUpperCase()}*\nNivel Actual: *${dataPoints[dataPoints.length - 1].y.toFixed(2)}*\nPartidos: ${dataPoints.length}\n\nProgreso: https://somospadel.eu/`;
                    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`, '_blank');

                    shareBtn.disabled = false;
                    shareBtn.innerHTML = '<i class="fab fa-whatsapp"></i> COMPARTIR ANÁLISIS POR WHATSAPP';
                }
            };
        }, 450);

    } catch (e) {
        console.error("Error loading chart:", e);
        window.PremiumModal.alert({ title: "ERROR", message: e.message, type: 'danger' });
    }
};
