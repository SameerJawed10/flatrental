// payment.js - COMPLETE UPDATED CODE

const user = JSON.parse(localStorage.getItem('currentUser'));

// URL Params
const params = new URLSearchParams(window.location.search);
const reqId = params.get('req_id');
const propId = params.get('prop_id');
const amount = params.get('amount');
const ownerEmail = params.get('owner_email');
const propTitle = params.get('title');

let selectedMethod = 'easypaisa'; 

document.addEventListener("DOMContentLoaded", () => {
    if(!user) { window.location.href = 'index.html'; return; }
    if(!reqId || !propId) { alert("Invalid Payment Link"); window.location.href = 'tenant.html'; return; }
    
    // Set Min Date for Expiry (Past dates select na ho sakein)
    const today = new Date().toISOString().slice(0, 7); // Returns YYYY-MM
    const expiryInput = document.getElementById('cardExpiry');
    if(expiryInput) expiryInput.min = today;

    loadPaymentDetails();
});

function loadPaymentDetails() {
    document.getElementById('propTitle').innerText = propTitle;
    document.getElementById('displayPrice').innerText = 'PKR ' + parseInt(amount).toLocaleString();

    fetch(`api/get_user.php?email=${ownerEmail}`)
    .then(res => res.json())
    .then(data => {
        if(data.status === 'success') {
            const owner = data.user;
            
            // 1. Wallet Info
            const phone = owner.phone || "0300-1234567";
            document.getElementById('ownerPhone').innerText = phone;
            document.getElementById('ownerNameDisplay').innerText = "Account Title: " + owner.name;

            // 2. Card Info (FIXED as requested)
            const fixedCardNumber = "4242424242424242"; 
            document.getElementById('ownerCardDisplay').innerText = formatCard(fixedCardNumber);
            document.getElementById('ownerCardName').innerText = "Account Title: Dream Home Admin"; 
        }
    });
}

function formatCard(num) {
    return num.replace(/(\d{4})(?=\d)/g, '$1 ');
}

function selectMethod(method, el) {
    selectedMethod = method;
    
    document.querySelectorAll('.method-option').forEach(opt => opt.classList.remove('active'));
    el.classList.add('active');

    if(method === 'card') {
        document.getElementById('wallet-form').style.display = 'none';
        document.getElementById('card-form').style.display = 'block';
    } else {
        document.getElementById('wallet-form').style.display = 'block';
        document.getElementById('card-form').style.display = 'none';
    }
}

/*function confirmPayment() {
    const btn = document.querySelector('.btn-pay');
    
    // --- VALIDATION ---
    if (selectedMethod === 'card') {
        const userCard = document.getElementById('userCardNum').value.trim();
        const expiry = document.getElementById('cardExpiry').value; // Calendar Value
        const cvc = document.getElementById('cardCvc').value.trim();

        if (userCard === "" || expiry === "" || cvc === "") {
            showBox("Missing Details", "Please fill all card details.", false); return;
        }
        if (userCard.length !== 16) {
            showBox("Invalid Card", "Card Number must be 16 digits.", false); return;
        }
        if (cvc.length !== 3) {
            showBox("Invalid CVC", "CVC must be 3 digits.", false); return;
        }

    } else {
        const sender = document.getElementById('senderNum').value.trim();
        const tid = document.getElementById('tidNum').value.trim();

        if (sender === "" || tid === "") { 
            showBox("Missing Details", "Please enter BOTH Account Number and TID.", false); return;
        }
        if (sender.length !== 11) {
            showBox("Invalid Number", "Account Number must be exactly 11 digits.", false); return;
        }
    }

    // --- PROCESSING ---
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
    btn.disabled = true;

    const payload = {
        req_id: reqId,
        property_id: propId,
        amount: amount,
        owner_email: ownerEmail,
        property_title: propTitle,
        tenant_email: user.email,
        tenant_name: user.name,
        method: selectedMethod
    };
    
    fetch('api/pay_booking.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    })
    .then(res => res.json())
    .then(data => {
        if(data.status === 'success') {
            btn.innerHTML = 'Success!';
            showBox("Booking Confirmed", "Payment Verified! Redirecting...", true);
            setTimeout(() => { window.location.href = 'tenant.html'; }, 2000);
        } else {
            btn.innerHTML = 'Pay Now';
            btn.disabled = false;
            showBox("Error", data.message || "Payment Failed", false);
        }
    })
    .catch(err => {
        console.error(err);
        btn.innerHTML = 'Pay Now';
        btn.disabled = false;
        showBox("Error", "Server Error", false);
    });
}*/

// Updated confirmPayment Function

function confirmPayment() {
    const btn = document.querySelector('.btn-pay');
    let finalTID = '';

    // --- VALIDATION LOGIC ---
    if (selectedMethod === 'card') {
        const userCard = document.getElementById('userCardNum').value.trim();
        const expiry = document.getElementById('cardExpiry').value;
        const cvc = document.getElementById('cardCvc').value.trim();

        if (userCard === "" || expiry === "" || cvc === "") {
            showBox("Missing Details", "Please fill all card details.", false); return;
        }
        if (userCard.length !== 16) {
            showBox("Invalid Card", "Card Number must be 16 digits.", false); return;
        }
        if (cvc.length !== 3) {
            showBox("Invalid CVC", "CVC must be 3 digits.", false); return;
        }
        // Card ke liye random TID generate karein
        finalTID = 'CARD-' + Math.floor(100000 + Math.random() * 900000);

    } else {
        const sender = document.getElementById('senderNum').value.trim();
        const tid = document.getElementById('tidNum').value.trim();

        if (sender === "" || tid === "") { 
            showBox("Missing Details", "Please enter BOTH Account Number and TID.", false); return;
        }
        if (sender.length !== 11) {
            showBox("Invalid Number", "Account Number must be exactly 11 digits.", false); return;
        }
        finalTID = tid; // Wallet ka TID user ne diya hai
    }

    // --- PROCESSING ---
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
    btn.disabled = true;

    const payload = {
        req_id: reqId,
        property_id: propId,
        amount: amount,
        owner_email: ownerEmail,
        property_title: propTitle,
        tenant_email: user.email,
        tenant_name: user.name,
        method: selectedMethod,
        tid: finalTID // TID bhi bhej rahe hain
    };
    
    fetch('api/pay_booking.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    })
    .then(res => res.json())
    .then(data => {
        if(data.status === 'success') {
            btn.innerHTML = 'Success!';
            showBox("Booking Confirmed", "Payment Verified! Generating Invoice...", true);
            
            // --- REDIRECT TO INVOICE PAGE (NEW LOGIC) ---
            setTimeout(() => {
                // URL Parameters bana rahe hain taaki Invoice page par data dikh sake
                const url = `invoice.html?name=${encodeURIComponent(user.name)}&email=${encodeURIComponent(user.email)}&amount=${amount}&tid=${finalTID}&prop=${encodeURIComponent(propTitle)}&method=${selectedMethod}`;
                window.location.href = url; 
            }, 2000);

        } else {
            btn.innerHTML = 'Pay Now';
            btn.disabled = false;
            showBox("Error", data.message || "Payment Failed", false);
        }
    })
    .catch(err => {
        console.error(err);
        btn.innerHTML = 'Pay Now';
        btn.disabled = false;
        showBox("Error", "Server Error", false);
    });
}

function goBack() { window.history.back(); }
function showBox(title, msg, isSuccess) {
    document.getElementById('alertTitle').innerText = title;
    document.getElementById('alertMsg').innerText = msg;
    const icon = document.getElementById('alertIcon');
    icon.innerHTML = isSuccess ? '<i class="fas fa-check-circle" style="color:#2ecc71"></i>' : '<i class="fas fa-exclamation-circle" style="color:#e74c3c"></i>';
    document.getElementById('customAlert').style.display = 'flex';
}
function closeCustomAlert() { document.getElementById('customAlert').style.display = 'none'; }