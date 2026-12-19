// --- 1. ANIMATION & SETUP (Purana Code) ---
document.addEventListener("DOMContentLoaded", () => {
    // Animation Logic
    setTimeout(() => {
        document.body.classList.remove('loading');
    }, 2500);
});

// --- 2. UI HELPER FUNCTIONS (Popups, Toggles - Purana Code) ---
function showBox(title, msg, type) {
    document.getElementById('alertTitle').innerText = title;
    document.getElementById('alertMsg').innerText = msg;
    const icon = document.getElementById('alertIcon');
    
    if(type === 'success') {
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
    if(input.type === "password") { 
        input.type = "text"; 
        icon.classList.remove("fa-eye"); 
        icon.classList.add("fa-eye-slash"); 
    } else { 
        input.type = "password"; 
        icon.classList.remove("fa-eye-slash"); 
        icon.classList.add("fa-eye"); 
    } 
}

function toggle() { 
    document.getElementById('loginForm').classList.toggle('hidden'); 
    document.getElementById('regForm').classList.toggle('hidden'); 
    document.querySelectorAll('input').forEach(i => i.value = '');
    document.getElementById('checklist').classList.remove('visible');
}

// Password Strength Checker
function checkStrength() {
    // 1. Aapki HTML wali IDs ko select kiya
    const input = document.getElementById('regPass'); 
    const val = input.value;

    const lenItem = document.getElementById('req-len');
    const upperItem = document.getElementById('req-upper');
    const numItem = document.getElementById('req-num');

    // 2. Logic Check karein
    
    // Check: Length >= 8
    if (val.length >= 8) {
        markValid(lenItem);
    } else {
        markInvalid(lenItem);
    }

    // Check: 1 Uppercase Letter (A-Z)
    if (/[A-Z]/.test(val)) {
        markValid(upperItem);
    } else {
        markInvalid(upperItem);
    }

    // Check: 1 Number (0-9)
    if (/\d/.test(val)) {
        markValid(numItem);
    } else {
        markInvalid(numItem);
    }
}

// Helper Function: Item ko Green aur Tick mark karne ke liye
function markValid(element) {
    element.classList.add('valid'); // Green color add karega
    const icon = element.querySelector('i');
    icon.classList.remove('fa-circle');       // Dot hataya
    icon.classList.add('fa-check-circle');    // Tick lagaya
}

// Helper Function: Item ko wapis Grey aur Dot karne ke liye
function markInvalid(element) {
    element.classList.remove('valid'); // Green color hataya
    const icon = element.querySelector('i');
    icon.classList.remove('fa-check-circle'); // Tick hataya
    icon.classList.add('fa-circle');          // Dot wapis lagaya
}

// Password Eye Toggle Function (Jo aapki HTML mein onclick="togglePass..." hai)
function togglePass(inputId, icon) {
    const input = document.getElementById(inputId);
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
function updateRule(id, isValid) {
    const item = document.getElementById(id);
    const icon = item.querySelector('i');
    if (isValid) { item.classList.add('valid'); icon.className = 'fas fa-check-circle'; } 
    else { item.classList.remove('valid'); icon.className = 'fas fa-circle'; }
}

// --- 3. BACKEND HANDLERS (Naya PHP Logic) ---

// Handle Login (Connected to PHP)
function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('loginEmail').value.trim();
    const pass = document.getElementById('loginPass').value;
    const btn = e.target.querySelector('.btn');

    // UI Effect (Loading)
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Authenticating...';
    
    const loginData = { email: email, password: pass };

    // API Call
    fetch('api/login.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loginData)
    })
    .then(response => response.json())
    .then(data => {
        btn.innerHTML = 'Login'; // Reset button text

        if(data.status === 'success') {
            // Admin Check (Static check + DB check logic)
            if(data.user.role === 'admin') {
                localStorage.setItem('currentUser', JSON.stringify(data.user));
                window.location.href = 'admin.html';
                return;
            }

            // Save Session
            localStorage.setItem('currentUser', JSON.stringify(data.user));
            
            showBox("Success", "Login Successful!", "success");
            
            // Redirect after 1 second
            setTimeout(() => {
                if(data.user.role === 'owner') window.location.href = 'owner.html';
                else window.location.href = 'tenant.html';
            }, 1000);

        } else {
            showBox("Error", data.message, "error");
        }
    })
    .catch(error => {
        btn.innerHTML = 'Login';
        console.error('Error:', error);
        showBox("Server Error", "Could not connect to database.", "error");
    });
}

// Handle Register (Connected to PHP)
function handleRegister(e) {
    e.preventDefault();

    const name = document.getElementById('regName').value;
    const role = document.getElementById('regRole').value;
    const cnic = document.getElementById('regCNIC').value;
    const phone = document.getElementById('regPhone').value;
    const email = document.getElementById('regEmail').value.trim();
    const pass = document.getElementById('regPass').value;
    const confirmPass = document.getElementById('regConfirmPass').value;

    // --- Frontend Validations (Purana logic) ---
    if (cnic.length !== 13) { showBox("Invalid CNIC", "Must be 13 digits.", "error"); return; }
    if (phone.length !== 11) { showBox("Invalid Phone", "Must be 11 digits.", "error"); return; }
    if (pass.length < 8 || !/[A-Z]/.test(pass) || !/[0-9!@#$%^&*]/.test(pass)) { 
        showBox("Weak Password", "Follow checklist requirements.", "error"); return; 
    }
    if (pass !== confirmPass) { showBox("Mismatch", "Passwords do not match.", "error"); return; }

    // --- API Call (Naya Logic) ---
    const userData = { name, role, cnic, phone, email, password: pass };

    fetch('api/register.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData)
    })
    .then(response => response.json())
    .then(data => {
        if(data.status === 'success') {
            showBox("Success", "Account created! Please Login.", "success");
            toggle(); // Switch back to login form
        } else {
            showBox("Error", data.message, "error");
        }
    })
    .catch(error => {
        console.error('Error:', error);
        showBox("Server Error", "Registration failed.", "error");
    });
}