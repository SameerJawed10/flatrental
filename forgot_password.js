// forgot_password.js

function handleReset(e) {
    e.preventDefault(); // Page refresh hone se rokein

    // HTML elements uthayen
    const email = document.getElementById('email').value;
    const phone = document.getElementById('phone').value;
    const newPass = document.getElementById('newPass').value;
    const btn = document.getElementById('btn');
    const msg = document.getElementById('msgBox');

    // Phone validation (Optional double check)
    if(phone.length !== 11) {
        msg.style.display = 'block';
        msg.className = 'alert-box error';
        msg.innerText = "Phone number must be exactly 11 digits.";
        return;
    }

    // Button ko loading state mein dalein
    btn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Verifying...';
    btn.disabled = true;
    btn.style.opacity = '0.7';
    msg.style.display = 'none'; // Purane messages chupayen

    // Backend API ko data bhejein
    fetch('api/reset_password.php', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ 
            email: email, 
            phone: phone, 
            new_password: newPass 
        })
    })
    .then(res => res.json())
    .then(data => {
        // Button wapis normal karein
        btn.innerText = "Update Password";
        btn.disabled = false;
        btn.style.opacity = '1';
        
        // Message show karein
        msg.style.display = 'block';
        msg.className = data.status === 'success' ? 'alert-box success' : 'alert-box error';
        msg.innerText = data.message;

        // Agar success ho to redirect karein
        if(data.status === 'success') {
            document.getElementById('resetForm').reset();
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 2000);
        }
    })
    .catch(err => {
        console.error("Error:", err);
        btn.innerText = "Update Password";
        btn.disabled = false;
        btn.style.opacity = '1';
        
        msg.style.display = 'block';
        msg.className = 'alert-box error';
        msg.innerText = "Server Error. Please try again.";
    });
}

// --- PASSWORD SHOW/HIDE FUNCTION ---
function togglePass(icon) {
    const input = document.getElementById('newPass');
    if (input.type === "password") {
        input.type = "text";
        icon.classList.remove('fa-eye');
        icon.classList.add('fa-eye-slash'); // Icon change (Eye Slash)
    } else {
        input.type = "password";
        icon.classList.remove('fa-eye-slash');
        icon.classList.add('fa-eye'); // Icon wapis normal
    }
}