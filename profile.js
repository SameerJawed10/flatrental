// --- INIT SETUP ---
const user = JSON.parse(localStorage.getItem('currentUser'));
if (!user) window.location.href = 'index.html';

document.addEventListener("DOMContentLoaded", () => {
    loadProfileData();
});

// --- 1. POPUP HELPER FUNCTIONS (New) ---
function showBox(title, msg, type) {
    document.getElementById('alertTitle').innerText = title;
    document.getElementById('alertMsg').innerText = msg;
    const icon = document.getElementById('alertIcon');
    
    // Icon Logic matching Login Page
    if(type === 'success') {
        icon.innerHTML = '<i class="fas fa-check-circle" style="color:#2ecc71"></i>';
    } else if (type === 'error') {
        icon.innerHTML = '<i class="fas fa-times-circle" style="color:#e74c3c"></i>';
    } else {
        icon.innerHTML = '<i class="fas fa-info-circle" style="color:#4a90e2"></i>';
    }
    
    // Show Modal
    document.getElementById('customAlert').style.display = 'flex';
}

function closeCustomAlert() {
    document.getElementById('customAlert').style.display = 'none';
}

// --- 2. LOAD DATA ---
function loadProfileData() {
    fetch(`api/get_user.php?email=${user.email}`)
    .then(res => res.json())
    .then(data => {
        if(data.status === 'success') {
            const u = data.user;
            // Sidebar
            document.getElementById('dispName').innerText = u.name;
            document.getElementById('dispRole').innerText = u.role.toUpperCase();
            if(u.avatar) document.getElementById('avatarPreview').src = u.avatar;

            // Form Fields
            document.getElementById('pName').value = u.name;
            document.getElementById('pEmail').value = u.email;
            document.getElementById('pPhone').value = u.phone || ''; 
            document.getElementById('pCNIC').value = u.cnic || '';

            // Update Local Storage quietly
            user.name = u.name;
            user.avatar = u.avatar;
            localStorage.setItem('currentUser', JSON.stringify(user));
        }
    })
    .catch(err => console.error("Error:", err));
}

// --- 3. SAVE PROFILE (Updated with Popup) ---
function saveProfile(e) {
    e.preventDefault();
    
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerText;
    
    submitBtn.innerText = "Saving...";
    submitBtn.disabled = true;
    
    const formData = new FormData();
    formData.append('email', user.email); 
    formData.append('name', document.getElementById('pName').value);
    formData.append('phone', document.getElementById('pPhone').value);
    formData.append('cnic', document.getElementById('pCNIC').value);
    
    const pass = document.getElementById('pPass').value;
    if(pass) formData.append('password', pass);

    const fileInput = document.getElementById('fileInput');
    if(fileInput.files.length > 0) {
        formData.append('avatar', fileInput.files[0]);
    }

    fetch('api/update_profile.php', {
        method: 'POST',
        body: formData
    })
    .then(res => res.json())
    .then(data => {
        submitBtn.innerText = originalText;
        submitBtn.disabled = false;

        if(data.status === 'success') {
            // Yahan ab Alert ki jagah Custom Box ayega
            showBox("Success", "Profile Updated Successfully!", "success");
            
            // Local Storage Update
            user.name = document.getElementById('pName').value;
            if(data.new_avatar) { const sep = data.new_avatar.includes("?") ? "&" : "?"; user.avatar = data.new_avatar + sep + "t=" + Date.now(); }
            localStorage.setItem('currentUser', JSON.stringify(user));
            
            // 2 Second wait karein taaki user popup dekh sake, phir reload
            setTimeout(() => {
                location.reload(); 
            }, 2000);
            
        } else {
            showBox("Error", data.message, "error");
        }
    })
    .catch(err => {
        console.error(err);
        submitBtn.innerText = originalText;
        submitBtn.disabled = false;
        showBox("Error", "Server Connection Failed", "error");
    });
}

// --- UTILS ---
function goBack() { window.history.back(); }

function previewImage(event) {
    const reader = new FileReader();
    reader.onload = function(){ document.getElementById('avatarPreview').src = reader.result; }
    reader.readAsDataURL(event.target.files[0]);
}
window.addEventListener("pageshow", (e) => { if (e.persisted) location.reload(); });
