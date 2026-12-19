// ==========================================
// --- 1. INITIAL SETUP & GLOBALS ---
// ==========================================
const currentUser = JSON.parse(localStorage.getItem('currentUser'));
if (!currentUser || currentUser.role !== 'owner') window.location.href = 'index.html';
// GLOBAL VARIABLE FOR IMAGES
let stagedFiles = []; // Ye images ko hold karega
let amenitiesList = []; // Global Array for Amenities
let myProperties = [];  // Global Data for Edit

document.addEventListener("DOMContentLoaded", () => {
    updateNavbar();
    loadProps(); // Default load
});

// ==========================================
// --- 2. TAB SWITCHING LOGIC ---
// ==========================================
function switchTab(tabId, element) {
    // 1. Remove active class from all
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));

    // 2. Activate clicked tab
    element.classList.add('active');
    document.getElementById(tabId).classList.add('active');

    // 3. Load Data based on Tab
    if (tabId === 'props') loadProps();
    else if (tabId === 'reqs') loadReqs();
    else if (tabId === 'payments') loadPayments();
    else if (tabId === 'feedback') loadFeedback();
}

// ==========================================
// --- 3. PROPERTY MANAGEMENT (CRUD) ---
// ==========================================

// A. LOAD PROPERTIES
// --- LOAD PROPERTIES (With Slider) ---
function loadProps() {
    const list = document.getElementById('propList');
    list.innerHTML = '<p style="text-align:center;">Loading properties...</p>';

    fetch(`api/get_properties.php?owner_email=${currentUser.email}&t=${new Date().getTime()}`)
    .then(res => res.json())
    .then(flats => {
        myProperties = flats;
        list.innerHTML = '';
        
        if(flats.length === 0) {
            list.innerHTML = "<p style='text-align:center; color:#777; margin-top:20px;'>No properties listed.</p>";
            return;
        }
        
        flats.forEach(f => {
            // 1. Status Badge
            let statusBadge = f.status === 'Available' 
                ? '<span style="color:#2ecc71; background:#e8f5e9; padding:4px 10px; border-radius:20px; font-size:0.8rem;">Available</span>' 
                : '<span style="color:#e74c3c; background:#fadbd8; padding:4px 10px; border-radius:20px; font-size:0.8rem;">Occupied</span>';
            
            // 2. Slider Logic (Multiple Images)
            // Database se string "img1.jpg,img2.jpg" ko tod kar array banayenge
            let images = f.img_path ? f.img_path.split(',') : ['https://via.placeholder.com/300'];
            
            let sliderHTML = `<div class="image-slider">`;
            
            images.forEach((img, index) => {
                // Sirf pehli image active hogi
                let activeClass = index === 0 ? 'active' : '';
                sliderHTML += `<img src="${img.trim()}" class="slide-img ${activeClass}" onerror="this.src='https://via.placeholder.com/300'">`;
            });

            // Agar 1 se zyada images hain tou Next/Prev buttons dikhao
            if(images.length > 1) {
                sliderHTML += `
                    <button class="prev" onclick="moveSlide(this, -1)">&#10094;</button>
                    <button class="next" onclick="moveSlide(this, 1)">&#10095;</button>
                `;
            }
            sliderHTML += `</div>`;

            // 3. Final HTML
            // Note: Maine style 'display:block' kiya hai taaki slider poori width le
            list.innerHTML += `
            <div class="list-card" style="display:block; padding:0; overflow:hidden; margin-bottom:20px;">
                
                ${sliderHTML}

                <div style="padding:15px; display:flex; justify-content:space-between; align-items:flex-start;">
                    
                    <div>
                        <h4 style="margin:0; font-size:1.1rem;">${f.title}</h4>
                        <p style="margin:5px 0 0; color:#777; font-size:0.9rem;">
                            <i class="fas fa-map-marker-alt"></i> ${f.city}
                        </p>
                        <p style="margin:5px 0 0; color:#2c3e50; font-weight:bold;">
                            PKR ${parseInt(f.price).toLocaleString()}
                        </p>
                    </div>

                    <div style="text-align:right; display:flex; flex-direction:column; gap:8px; align-items:flex-end;">
                        <div style="display:flex; gap:15px;">
                            <i class="fas fa-edit" title="Edit" onclick="editProperty(${f.id})" 
                               style="color:#f39c12; cursor:pointer; font-size:1.1rem;"></i>
                            <i class="fas fa-trash-alt" title="Delete" onclick="deleteProperty(${f.id})" 
                               style="color:#e74c3c; cursor:pointer; font-size:1.1rem;"></i>
                        </div>
                        ${statusBadge}
                    </div>

                </div>
            </div>`;
        });
    });
}

// B. OPEN ADD MODAL
function openAddModal() {
    // ... baaki reset code same rahega ...

    // Reset Array
    stagedFiles = []; // Array khali kar do
    document.getElementById('img-preview').innerHTML = '<span style="color:#999; margin:auto;">No images selected</span>';
    
    // ... show modal code ...
    document.getElementById('addModal').style.display = 'flex';
}

// C. OPEN EDIT MODAL
function editProperty(id) {
    const flat = myProperties.find(p => p.id == id);
    if(!flat) return; 

    document.getElementById('p-id').value = flat.id;
    document.getElementById('p-existing-img').value = flat.img_path;
    document.getElementById('modalTitle').innerText = "Edit Property";
    
    document.getElementById('p-title').value = flat.title;
    document.getElementById('p-price').value = flat.price;
    document.getElementById('p-city').value = flat.city;
    document.getElementById('p-address').value = flat.address;
    document.getElementById('p-desc').value = flat.description;
    document.getElementById('p-beds').value = flat.beds;
    document.getElementById('p-baths').value = flat.baths;
    
    document.getElementById('img-preview').innerHTML = `<img src="${flat.img_path}" style="width:100%; height:100%; object-fit:cover;">`;

    amenitiesList = (flat.amenities && flat.amenities.trim() !== "") ? flat.amenities.split(', ') : [];
    renderAmenities();

    document.getElementById('addModal').style.display = 'flex';
}



// E. DELETE PROPERTY
function deleteProperty(id) {
    if(!confirm("Are you sure you want to delete this property?")) return;

    fetch('api/delete_property.php', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({id: id})
    })
    .then(res => res.json())
    .then(data => {
        if(data.status === 'success') {
            showBox("Deleted", "Property removed.", true);
            loadProps();
        } else {
            showBox("Error", "Could not delete.", false);
        }
    });
}

// --- 1. LOAD REQUESTS (Buttons Fix) ---
function loadReqs() {
    const list = document.getElementById('reqList');
    list.innerHTML = '<p style="text-align:center;">Checking requests...</p>';

    // Timestamp lagaya taaki refresh ho
    fetch(`api/get_requests.php?owner_email=${currentUser.email}&t=${new Date().getTime()}`)
    .then(res => res.json())
    .then(data => {
        list.innerHTML = '';
        const badge = document.getElementById('req-count');
        if(badge) badge.innerText = data.length;

        if(data.length === 0) {
            list.innerHTML = "<p style='text-align:center; color:#777; margin-top:20px;'>No pending requests.</p>";
            return;
        }

        data.forEach(r => {
            let buttons = '';
            
            // IMPORTANT: Strings ko single quotes '' mein wrap kia hai taaki JS error na aye
            if(r.status === 'Pending') {
                buttons = `
                <div style="margin-top:10px; display:flex; gap:10px;">
                    <button class="btn btn-success" onclick="updateRequest(${r.id}, 'Approved', '${r.tenant_email}')">Accept</button>
                    <button class="btn btn-danger" onclick="updateRequest(${r.id}, 'Rejected', '${r.tenant_email}')">Decline</button>
                </div>`;
            }

            let statusColor = r.status === 'Approved' ? '#2ecc71' : (r.status === 'Rejected' ? '#e74c3c' : '#f39c12');

            list.innerHTML += `
            <div class="list-card" style="flex-direction:column; align-items:flex-start;">
                <div style="display:flex; justify-content:space-between; width:100%;">
                    <div>
                        <h4 style="margin:0;">${r.property_title || 'Property'}</h4>
                        <p style="margin:5px 0 0; color:#333;">Tenant: <strong>${r.tenant_name}</strong></p>
                        <small style="color:#555;"><i class="fas fa-phone"></i> ${r.tenant_phone}</small>
                    </div>
                    <span style="color:${statusColor}; font-weight:bold;">${r.status}</span>
                </div>
                ${buttons}
            </div>`;
        });
    });
}

// --- 2. UPDATE REQUEST (Accept/Decline Action) ---
function updateRequest(id, status, tenantEmail) {
    console.log("Updating:", id, status, tenantEmail); // Debugging line

    fetch('api/update_request.php', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
            id: id, 
            status: status, 
            tenant_email: tenantEmail
        })
    })
    .then(res => res.json())
    .then(data => {
        if(data.status === 'success') {
            showBox("Success", "Request " + status, true);
            loadReqs(); // List Refresh
        } else {
            showBox("Error", data.message, false);
        }
    })
    .catch(err => {
        console.error(err);
        alert("Server Error. Check Console.");
    });
}

// --- 3. SHOW & CLEAR NOTIFICATIONS ---
function showNotifications() {
    const modal = document.getElementById('notificationModal');
    const list = document.getElementById('notificationList');
    modal.style.display = 'flex';
    
    // Clear All Button Add kia header mein
    list.innerHTML = `
    <div style="text-align:right; margin-bottom:10px;">
        <button onclick="clearAllNotifications()" style="background:none; border:none; color:#e74c3c; cursor:pointer; font-size:0.9rem;">
            <i class="fas fa-trash"></i> Clear All
        </button>
    </div>
    <div id="notif-content">Loading...</div>`;

    fetch(`api/get_notifications.php?email=${currentUser.email}`)
    .then(res => res.json())
    .then(data => {
        const content = document.getElementById('notif-content');
        content.innerHTML = '';
        
        if(data.length === 0) {
            content.innerHTML = "<p style='text-align:center; color:#777;'>No new notifications.</p>";
            return;
        }

        data.forEach(n => {
            content.innerHTML += `
            <div style="padding:10px; border-bottom:1px solid #eee; background:#fff;">
                <p style="margin:0; color:#333; font-size:0.95rem;">${n.message}</p>
                <small style="color:#999;">${n.created_at}</small>
            </div>`;
        });
    });
}

// Clear API Call
function clearAllNotifications() {
    fetch('api/clear_notifications.php', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ email: currentUser.email })
    })
    .then(res => res.json())
    .then(data => {
        if(data.status === 'success') {
            document.getElementById('notif-content').innerHTML = "<p style='text-align:center; color:#777;'>Notifications Cleared.</p>";
        }
    });
}



function loadPayments() {
    const list = document.getElementById('paymentList');
    list.innerHTML = '<p style="text-align:center;">Loading...</p>';
    fetch(`api/get_payments.php?owner_email=${currentUser.email}`)
    .then(res => res.json())
    .then(data => {
        list.innerHTML = '';
        if(data.length === 0) {
            list.innerHTML = "<p style='text-align:center; color:#777;'>No payment history.</p>";
            return;
        }
        data.forEach(p => {
            list.innerHTML += `
            <div class="list-card">
                <div>
                    <h4>${p.tenant_name}</h4>
                    <p style="color:#777;">${p.property_title}</p>
                </div>
                <div style="font-weight:bold; color:#2ecc71;">+ PKR ${p.amount}</div>
            </div>`;
        });
    });
}

// ==========================================
// --- 4. FEEDBACK & REPORTS SECTION ---
// ==========================================

function loadFeedback() {
    const list = document.getElementById('feedbackList');
    list.innerHTML = '<p style="text-align:center;">Loading reviews & reports...</p>';

    // API Call
    fetch(`api/get_reviews.php?owner_email=${currentUser.email}`)
    .then(res => res.json())
    .then(data => {
        list.innerHTML = '';
        
        if(data.length === 0) {
            list.innerHTML = "<div style='text-align:center; padding:20px; color:#777;'>No reviews or reports found.</div>";
            return;
        }

        data.forEach(r => {
            // 1. Distinguish Report vs Review
            // Agar type 'Report' hai to Red color, agar 'Review' hai to Orange
            let isReport = r.type === 'Report';
            let borderColor = isReport ? '#e74c3c' : '#f39c12'; 
            let badgeBg = isReport ? '#fadbd8' : '#fef5e7';
            let badgeText = isReport ? '#c0392b' : '#d35400';
            
            // 2. Resolve Button Logic (Sirf Reports ke liye)
            let actionBtn = '';
            
            if (isReport) {
                if (r.status !== 'Resolved') {
                    // Agar Report pending hai to "Mark Resolved" button dikhao
                    actionBtn = `<button onclick="markResolved(${r.id})" style="background:#2ecc71; color:white; border:none; padding:6px 12px; border-radius:4px; cursor:pointer; font-size:0.85rem; margin-top:5px; transition:0.3s;">
                                    <i class="fas fa-check"></i> Mark Resolved
                                 </button>`;
                } else {
                    // Agar Resolved hai to Green Text dikhao
                    actionBtn = `<span style="color:#2ecc71; font-size:0.85rem; font-weight:600; margin-top:5px; display:inline-block;">
                                    <i class="fas fa-check-circle"></i> Issue Resolved
                                 </span>`;
                }
            }

            // 3. HTML Generate Karna
            list.innerHTML += `
            <div class="list-card" style="display:block; border-left: 5px solid ${borderColor}; padding: 15px 20px;">
                <div style="display:flex; justify-content:space-between; align-items:flex-start;">
                    <div style="flex: 1;">
                        <span style="background:${badgeBg}; color:${badgeText}; padding:2px 8px; border-radius:4px; font-size:0.75rem; font-weight:bold; text-transform:uppercase; letter-spacing:0.5px;">
                            ${r.type}
                        </span>
                        
                        <h4 style="margin:8px 0 4px 0; color:#333;">Property #${r.property_id}</h4>
                        <p style="color:#555; font-size:0.95rem; line-height:1.5; font-style:italic;">"${r.comment}"</p>
                        
                        <div style="margin-top:8px; font-size:0.85rem; color:#888;">
                            <i class="fas fa-user-circle"></i> ${r.tenant_email} &nbsp;|&nbsp; 
                            <i class="far fa-clock"></i> ${r.created_at}
                        </div>
                    </div>

                    <div style="text-align:right; margin-left:15px;">
                        ${actionBtn}
                    </div>
                </div>
            </div>`;
        });
    })
    .catch(err => {
        console.error(err);
        list.innerHTML = "<p style='text-align:center; color:red;'>Failed to load data.</p>";
    });
}

function markResolved(id) {
    

    fetch('api/resolve_report.php', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ id: id })
    })
    .then(res => res.json())
    .then(data => {
        if(data.status === 'success') {
            showBox("Success", "Issue marked as resolved.", true);
            loadFeedback(); // List ko refresh karein taake button gayab ho jaye
        } else {
            showBox("Error", data.message || "Failed to update status", false);
        }
    })
    .catch(err => {
        console.error(err);
        showBox("Error", "Server connection failed.", false);
    });
}

// ==========================================
// --- 5. UTILITIES (Amenities, Navbar, Modal) ---
// ==========================================

// Amenities Logic
function addAmenityItem() {
    const input = document.getElementById('am-input');
    const val = input.value.trim();
    if(val !== "") {
        amenitiesList.push(val);
        input.value = "";
        renderAmenities();
    }
}

function renderAmenities() {
    const container = document.getElementById('added-amenities-list');
    container.innerHTML = '';
    amenitiesList.forEach((text, index) => {
        container.innerHTML += `
        <span style="background:#e3f2fd; color:#0d47a1; padding:5px 10px; border-radius:15px; font-size:0.85rem; display:inline-flex; align-items:center; gap:5px;">
            ${text} <i class="fas fa-times" onclick="removeAmenity(${index})" style="cursor:pointer; color:red;"></i>
        </span>`;
    });
}

function removeAmenity(index) {
    amenitiesList.splice(index, 1);
    renderAmenities();
}

// Navbar & Logout
function updateNavbar() {
    fetch(`api/get_user.php?email=${currentUser.email}&t=${new Date().getTime()}`)
    .then(res => res.json())
    .then(data => {
        if(data.status === 'success') {
            document.getElementById('navUser').innerText = data.user.name;
            if(data.user.avatar) {
                const img = document.getElementById('navAvatarImg');
                img.src = data.user.avatar;
                img.style.display = 'block';
                document.getElementById('navAvatarIcon').style.display = 'none';
            }
        }
    });
}

function logout() { localStorage.removeItem('currentUser'); window.location.href = 'index.html'; }
function toggleDropdown() { document.getElementById("dropdownMenu").classList.toggle('show'); }
function closeModals() { document.getElementById('addModal').style.display = 'none'; }
function closeCustomAlert() { document.getElementById('customAlert').style.display = 'none'; }

function showBox(title, msg, isSuccess) {
    document.getElementById('alertTitle').innerText = title;
    document.getElementById('alertMsg').innerText = msg;
    const icon = document.getElementById('alertIcon');
    icon.innerHTML = isSuccess ? '<i class="fas fa-check-circle" style="color:#2ecc71; font-size:3rem;"></i>' : '<i class="fas fa-times-circle" style="color:#e74c3c; font-size:3rem;"></i>';
    document.getElementById('customAlert').style.display = 'flex';
}

// Image Preview
document.getElementById('p-file').addEventListener('change', function(e) {
    if(e.target.files[0]) {
        const reader = new FileReader();
        reader.onload = function(ev) { 
            document.getElementById('img-preview').innerHTML = `<img src="${ev.target.result}" style="width:100%; height:100%; object-fit:cover;">`; 
        };
        reader.readAsDataURL(e.target.files[0]);
    }
});

// 1. SLIDER MOVE FUNCTION
function moveSlide(btn, direction) {
    // Button se parent slider dhoondo
    const slider = btn.parentElement;
    const slides = slider.querySelectorAll('.slide-img');
    let activeIndex = 0;

    // Current active index dhoondo
    slides.forEach((slide, index) => {
        if(slide.classList.contains('active')) {
            activeIndex = index;
            slide.classList.remove('active'); // Current ko chupao
        }
    });

    // Next index calculate karo
    let newIndex = activeIndex + direction;
    if(newIndex >= slides.length) newIndex = 0; // Loop Start
    if(newIndex < 0) newIndex = slides.length - 1; // Loop End

    // Nayi image dikhao
    slides[newIndex].classList.add('active');
}

// 2. PREVIEW MULTIPLE IMAGES (Modal mein)
function previewMultipleImages() {
    const input = document.getElementById('p-file');
    const container = document.getElementById('img-preview');
    container.innerHTML = ''; // Clear old

    if(input.files) {
        Array.from(input.files).forEach(file => {
            const reader = new FileReader();
            reader.onload = function(e) {
                container.innerHTML += `<img src="${e.target.result}" style="height:100%; width:auto; border-radius:4px;">`;
            }
            reader.readAsDataURL(file);
        });
    }
}

// --- 1. HANDLE NEW IMAGES (Add to Queue) ---
function handleNewImages() {
    const input = document.getElementById('p-file');
    const container = document.getElementById('img-preview');
    
    // Agar pehli baar select kar rahe hain aur "No images" likha hai tou saaf karo
    if(stagedFiles.length === 0) container.innerHTML = '';

    // Nayi files ko Global Array mein daalo
    if(input.files) {
        Array.from(input.files).forEach(file => {
            stagedFiles.push(file); // Array update
        });
    }

    // Preview refresh karo
    renderPreview();

    // Input ko reset karo taaki agar same file dobara select karein tou wo bhi utha le
    input.value = ''; 
}

// --- 2. RENDER PREVIEW (Show Images with X button) ---
function renderPreview() {
    const container = document.getElementById('img-preview');
    container.innerHTML = ''; // Pehle saaf karo

    if(stagedFiles.length === 0) {
        container.innerHTML = '<span style="color:#999; margin:auto;">No images selected</span>';
        return;
    }

    stagedFiles.forEach((file, index) => {
        const reader = new FileReader();
        reader.onload = function(e) {
            // Har image k liye box
            const div = document.createElement('div');
            div.style.cssText = "position:relative; width:80px; height:80px; border-radius:5px; overflow:hidden; border:1px solid #ccc;";
            
            div.innerHTML = `
                <img src="${e.target.result}" style="width:100%; height:100%; object-fit:cover;">
                <button onclick="removeImage(${index})" style="position:absolute; top:0; right:0; background:red; color:white; border:none; cursor:pointer; width:20px; height:20px; font-size:12px; line-height:1;">&times;</button>
            `;
            container.appendChild(div);
        }
        reader.readAsDataURL(file);
    });
}

// --- 3. REMOVE IMAGE (Delete from Queue) ---
function removeImage(index) {
    stagedFiles.splice(index, 1); // Array se uda do
    renderPreview(); // Dobara dikhao
}
function saveProperty() {
    const btn = document.querySelector('.btn-primary');
    btn.innerText = "Saving...";
    btn.disabled = true;

    const form = new FormData();
    // Baki fields same rahengi...
    form.append('id', document.getElementById('p-id').value);
    form.append('ownerEmail', currentUser.email);
    form.append('title', document.getElementById('p-title').value);
    form.append('price', document.getElementById('p-price').value);
    form.append('city', document.getElementById('p-city').value); // Ab ye Text Box se ayega
    form.append('address', document.getElementById('p-address').value);
    form.append('description', document.getElementById('p-desc').value);
    form.append('beds', document.getElementById('p-beds').value);
    form.append('baths', document.getElementById('p-baths').value);
    form.append('amenities', amenitiesList.join(', '));
    
    const existingImg = document.getElementById('p-existing-img');
    if(existingImg) form.append('existing_image', existingImg.value);

    // --- MAIN CHANGE HERE ---
    // Input se nahi, balki Global Array (stagedFiles) se images uthani hain
    if(stagedFiles.length > 0) {
        stagedFiles.forEach(file => {
            form.append('images[]', file);
        });
    }

    fetch('api/add_property.php', { method: 'POST', body: form })
    .then(res => res.json())
    .then(data => {
        btn.innerText = "Save Property";
        btn.disabled = false;
        if(data.status === 'success') {
            closeModals();
            showBox("Success", "Property Saved!", true);
            loadProps();
            
            // Array clear karo save hone k baad
            stagedFiles = []; 
        } else {
            showBox("Error", data.message, false);
        }
    });
}

// Close Dropdown on outside click
window.onclick = function(e) { if (!e.target.closest('.profile-dropdown')) document.getElementById("dropdownMenu").classList.remove('show'); }