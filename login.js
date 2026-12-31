// --- 1. ANIMATION & SETUP ---
document.addEventListener("DOMContentLoaded", () => {
    setTimeout(() => {
        document.body.classList.remove('loading');
    }, 2500);

    const regFieldIds = ['regName', 'regRole', 'regCNIC', 'regPhone', 'regEmail', 'regPass', 'regConfirmPass'];
    regFieldIds.forEach((id) => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener('input', () => clearFieldError(id));
        }
    });
});

// --- 2. UI HELPER FUNCTIONS ---
function showBox(title, msg, type) {
    document.getElementById('alertTitle').innerText = title;
    document.getElementById('alertMsg').innerText = msg;
    const icon = document.getElementById('alertIcon');

    if (type === 'success') {
        icon.innerHTML = '<i class="fas fa-check-circle" style="color:#2ecc71"></i>';
    } else if (type === 'error') {
        icon.innerHTML = '<i class="fas fa-times-circle" style="color:#e74c3c"></i>';
    } else {
        icon.innerHTML = '<i class="fas fa-info-circle" style="color:#4a90e2"></i>';
    }
    document.getElementById('customAlert').style.display = 'flex';
}

function closeCustomAlert() {
    document.getElementById('customAlert').style.display = 'none';
}

function togglePass(inputId, icon) {
    const input = document.getElementById(inputId);
    if (!input) return;
    if (input.type === "password") {
        input.type = "text";
        icon.classList.remove("fa-eye");
        icon.classList.add("fa-eye-slash");
    } else {
        input.type = "password";
        icon.classList.remove("fa-eye-slash");
        icon.classList.add("fa-eye");
    }
}

function clearFieldError(fieldId) {
    const input = document.getElementById(fieldId);
    if (!input) return;
    input.setCustomValidity('');
    input.style.borderColor = '';
    const errEl = document.getElementById(fieldId + '-error');
    if (errEl) errEl.textContent = '';
}

function clearAllRegisterErrors() {
    ['regName', 'regRole', 'regCNIC', 'regPhone', 'regEmail', 'regPass', 'regConfirmPass'].forEach(clearFieldError);
}

function showFieldError(fieldId, message) {
    const input = document.getElementById(fieldId);
    if (!input) {
        showBox("Error", message, "error");
        return;
    }

    const anchor = input.closest('.input-group') || input.parentElement || input;
    let errEl = document.getElementById(fieldId + '-error');
    if (!errEl) {
        errEl = document.createElement('small');
        errEl.id = fieldId + '-error';
        errEl.className = 'field-error-msg';
        errEl.style.cssText = 'color:#e74c3c; display:block; margin-top:4px; font-size:0.82rem; font-weight:500;';
        anchor.insertAdjacentElement('afterend', errEl);
    }

    input.style.borderColor = '#e74c3c';
    errEl.textContent = message;
    input.setCustomValidity(message);
    input.reportValidity();
}

function toggle() {
    document.getElementById('loginForm').classList.toggle('hidden');
    document.getElementById('regForm').classList.toggle('hidden');
    document.querySelectorAll('input').forEach(i => i.value = '');
    clearAllRegisterErrors();
    const checklist = document.getElementById('checklist');
    if (checklist) checklist.classList.remove('visible');
}

// Password Strength Checker
function checkStrength() {
    const input = document.getElementById('regPass');
    const val = input ? input.value : '';

    const lenItem = document.getElementById('req-len');
    const upperItem = document.getElementById('req-upper');
    const numItem = document.getElementById('req-num');

    if (lenItem) updateRuleItem(lenItem, val.length >= 8);
    if (upperItem) updateRuleItem(upperItem, /[A-Z]/.test(val));
    if (numItem) updateRuleItem(numItem, /\d/.test(val));
}

function updateRuleItem(element, isValid) {
    element.classList.toggle('valid', isValid);
    const icon = element.querySelector('i');
    if (!icon) return;
    if (isValid) {
        icon.classList.remove('fa-circle');
        icon.classList.add('fa-check-circle');
    } else {
        icon.classList.remove('fa-check-circle');
        icon.classList.add('fa-circle');
    }
}

function markValid(element) { updateRuleItem(element, true); }
function markInvalid(element) { updateRuleItem(element, false); }

function updateRule(id, isValid) {
    const item = document.getElementById(id);
    if (item) updateRuleItem(item, isValid);
}

// --- 3. BACKEND HANDLERS ---

// Handle Login
function handleLogin(e) {
    e.preventDefault();

    const email = document.getElementById('loginEmail').value.trim();
    const pass = document.getElementById('loginPass').value;
    const btn = e.target.querySelector('.btn');
    const originalBtnHtml = btn ? btn.innerHTML : 'Login';

    if (btn) {
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Authenticating...';
        btn.disabled = true;
    }

    fetch('api/login.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email, password: pass })
    })
    .then(async (response) => {
        const raw = await response.text();
        try {
            return JSON.parse(raw);
        } catch {
            throw new Error(raw || `HTTP ${response.status}`);
        }
    })
    .then((data) => {
        if (btn) {
            btn.innerHTML = originalBtnHtml;
            btn.disabled = false;
        }

        if (data.status === 'success') {
            localStorage.setItem('currentUser', JSON.stringify(data.user));

            if (data.user.role === 'admin') {
                window.location.href = 'admin.html';
                return;
            }

            showBox("Success", "Login Successful!", "success");
            setTimeout(() => {
                if (data.user.role === 'owner') window.location.href = 'owner.html';
                else window.location.href = 'tenant.html';
            }, 1000);
        } else {
            showBox("Error", data.message || "Invalid credentials.", "error");
        }
    })
    .catch((error) => {
        if (btn) {
            btn.innerHTML = originalBtnHtml;
            btn.disabled = false;
        }
        console.error('Error:', error);
        showBox("Server Error", "Could not connect to database.", "error");
    });
}

// Handle Register
function handleRegister(e) {
    e.preventDefault();
    clearAllRegisterErrors();

    const name = document.getElementById('regName').value.trim();
    const role = document.getElementById('regRole').value;
    const cnic = document.getElementById('regCNIC').value.trim();
    const phone = document.getElementById('regPhone').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const pass = document.getElementById('regPass').value;
    const confirmPass = document.getElementById('regConfirmPass').value;
    const btn = e.target.querySelector('.btn');
    const originalBtnHtml = btn ? btn.innerHTML : 'Register';

    // --- Frontend Validations (Inline style) ---
    if (!name) {
        showFieldError('regName', 'Full name is required.');
        return;
    }
    if (!email || !email.includes('@')) {
        showFieldError('regEmail', 'Please enter a valid email address.');
        return;
    }
    if (cnic.length !== 13 || !/^\d{13}$/.test(cnic)) {
        showFieldError('regCNIC', 'CNIC must be exactly 13 digits.');
        return;
    }
    if (phone.length !== 11 || !/^\d{11}$/.test(phone)) {
        showFieldError('regPhone', 'Phone number must be exactly 11 digits.');
        return;
    }
    if (pass.length < 8 || !/[A-Z]/.test(pass) || !/[0-9!@#$%^&*]/.test(pass)) {
        showFieldError('regPass', 'Follow password checklist requirements.');
        return;
    }
    if (pass !== confirmPass) {
        showFieldError('regConfirmPass', 'Passwords do not match.');
        return;
    }

    if (btn) {
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Registering...';
        btn.disabled = true;
    }

    const userData = { name, role, cnic, phone, email, password: pass };

    fetch('api/register.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData)
    })
    .then(async (response) => {
        const raw = await response.text();
        try {
            return { ok: response.ok, status: response.status, data: JSON.parse(raw) };
        } catch {
            return { ok: false, status: response.status, data: null, raw };
        }
    })
    .then(({ ok, status, data, raw }) => {
        if (btn) {
            btn.innerHTML = originalBtnHtml;
            btn.disabled = false;
        }

        if (data && data.status === 'success') {
            showBox("Success", "Account created! Please Login.", "success");
            toggle();
            return;
        }

        const msg = (data && data.message) ? data.message : (raw || `Registration failed (${status}).`);
        const lower = msg.toLowerCase();

        if (lower.includes('cnic')) {
            showFieldError('regCNIC', msg);
        } else if (lower.includes('email')) {
            showFieldError('regEmail', msg);
        } else if (lower.includes('phone')) {
            showFieldError('regPhone', msg);
        } else if (lower.includes('password')) {
            showFieldError('regPass', msg);
        } else {
            showBox("Registration Error", msg, "error");
        }
    })
    .catch((error) => {
        if (btn) {
            btn.innerHTML = originalBtnHtml;
            btn.disabled = false;
        }
        console.error('Error:', error);
        showBox("Server Error", "Registration failed.", "error");
    });
}