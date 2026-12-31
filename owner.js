// ==========================================
// --- 1. INITIAL SETUP & GLOBALS ---
// ==========================================
const currentUser = JSON.parse(localStorage.getItem('currentUser'));
if (!currentUser || currentUser.role !== 'owner') window.location.href = 'index.html';

// GLOBAL VARIABLE FOR IMAGES
let stagedFiles = []; // Ye images ko hold karega
let existingImages = [];
let amenitiesList = []; // Global Array for Amenities
let myProperties = [];  // Global Data for Edit

function resolveImgSrc(rawPath, fallback = 'https://via.placeholder.com/300') {
    if (typeof window.dreamhomeResolveImageUrl === 'function') {
        return window.dreamhomeResolveImageUrl(rawPath, fallback);
    }
    if (!rawPath || typeof rawPath !== 'string') return fallback;
    const first = rawPath.split(',')[0].trim();
    if (!first) return fallback;
    const match = first.match(/^s3:\/\/[^/]+\/(.+)$/i);
    if (match) return 'api/s3_image.php?key=' + encodeURIComponent(match[1]);
    return first;
}

function notifySave(message, type = 'success') {
    if (typeof window.dreamhomeShowToast === 'function') {
        window.dreamhomeShowToast(message, type);
    }
}

function setNotifBadge(count) {
    const num = Math.max(0, parseInt(count || 0, 10));
    const badge = document.getElementById('req-count') || document.getElementById('notif-count') || document.getElementById('notifBadge');
    if (badge) {
        badge.innerText = num;
        badge.style.display = num > 0 ? 'inline-flex' : 'none';
    }
}

function refreshOwnerNotifBadge() {
    if (!currentUser || !currentUser.email) return;
    fetch(`api/get_notifications.php?email=${encodeURIComponent(currentUser.email)}&t=${Date.now()}`)
    .then(res => res.json())
    .then(data => {
        const items = Array.isArray(data) ? data : (data.notifications || []);
        const count = Array.isArray(data) ? items.length : (data.unread_count ?? items.length);
        setNotifBadge(count);
    })
    .catch(() => {});
}

document.addEventListener("DOMContentLoaded", () => {
    updateNavbar();
    loadProps(); // Default load
    refreshOwnerNotifBadge();
    setInterval(refreshOwnerNotifBadge, 5000);
});

// ==========================================
// --- 2. TAB SWITCHING LOGIC ---
// ==========================================
function switchTab(tabId, element) {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));

    element.classList.add('active');
    document.getElementById(tabId).classList.add('active');

    if (tabId === 'props') loadProps();
    else if (tabId === 'reqs') loadReqs();
    else if (tabId === 'payments') loadPayments();
    else if (tabId === 'feedback') loadFeedback();
}

// ==========================================
// --- 3. PROPERTY MANAGEMENT (CRUD) ---
// ==========================================

// A. LOAD PROPERTIES (With Slider)
function loadProps() {
    const list = document.getElementById('propList');
    list.innerHTML = '<p style="text-align:center;">Loading properties...</p>';

    fetch(`api/get_properties.php?owner_email=${encodeURIComponent(currentUser.email)}&t=${Date.now()}`)
    .then(res => res.json())
    .then(flats => {
        myProperties = Array.isArray(flats) ? flats : [];
        list.innerHTML = '';

        if (myProperties.length === 0) {
            list.innerHTML = "<p style='text-align:center; color:#777; margin-top:20px;'>No properties listed.</p>";
            return;
        }

        myProperties.forEach(f => {
            let statusBadge = f.status === 'Available'
                ? '<span style="color:#2ecc71; background:#e8f5e9; padding:4px 10px; border-radius:20px; font-size:0.8rem;">Available</span>'
                : (f.status === 'Requested'
                    ? '<span style="color:#f39c12; background:#fef5e7; padding:4px 10px; border-radius:20px; font-size:0.8rem;">Requested</span>'
                    : '<span style="color:#e74c3c; background:#fadbd8; padding:4px 10px; border-radius:20px; font-size:0.8rem;">Occupied</span>');

            let images = f.img_path
                ? f.img_path.split(',').map(p => resolveImgSrc(p.trim(), 'https://via.placeholder.com/300')).filter(Boolean)
                : ['https://via.placeholder.com/300'];

            let sliderHTML = `<div class="image-slider">`;
            images.forEach((img, index) => {
                let activeClass = index === 0 ? 'active' : '';
                sliderHTML += `<img src="${img}" class="slide-img ${activeClass}" onerror="this.src='https://via.placeholder.com/300'">`;
            });

            if (images.length > 1) {
                sliderHTML += `
                    <button class="prev" onclick="moveSlide(this, -1)">&#10094;</button>
                    <button class="next" onclick="moveSlide(this, 1)">&#10095;</button>
                `;
            }
            sliderHTML += `</div>`;

            list.innerHTML += `
            <div class="list-card" style="display:block; padding:0; overflow:hidden; margin-bottom:20px;">
                ${sliderHTML}
                <div style="padding:15px; display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap;">
                    <div style="min-width:0; flex:1; text-align:left;">
                        <h4 style="margin:0; font-size:1.1rem;">${f.title}</h4>
                        <p style="margin:5px 0 0; color:#777; font-size:0.9rem;">
                            <i class="fas fa-map-marker-alt"></i> ${f.city}
                        </p>
                        <p style="margin:6px 0 0; color:#2c3e50; font-weight:bold;">
                            PKR ${parseInt(f.price || 0, 10).toLocaleString()}
                        </p>
                    </div>
                    <div style="display:flex; flex-direction:column; align-items:flex-end; gap:8px; flex-shrink:0;">
                        <div style="display:flex; align-items:center; gap:14px;">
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
    })
    .catch(err => {
        console.error(err);
        list.innerHTML = "<p style='text-align:center; color:red;'>Failed to load properties.</p>";
    });
}

// B. OPEN ADD MODAL
function openAddModal() {
    document.getElementById('p-id').value = '';
    document.getElementById('p-existing-img').value = '';
    document.getElementById('modalTitle').innerText = 'List New Property';
    document.getElementById('p-title').value = '';
    document.getElementById('p-price').value = '';
    document.getElementById('p-city').value = '';
    document.getElementById('p-address').value = '';
    document.getElementById('p-desc').value = '';
    document.getElementById('p-beds').value = 1;
    document.getElementById('p-baths').value = 1;
    amenitiesList = [];
    renderAmenities();

    stagedFiles = [];
    existingImages = [];
    renderPreview();
    document.getElementById('addModal').style.display = 'flex';
}

// C. OPEN EDIT MODAL
function editProperty(id) {
    const flat = myProperties.find(p => p.id == id);
    if (!flat) return;

    document.getElementById('p-id').value = flat.id;
    document.getElementById('p-existing-img').value = flat.img_path || '';
    document.getElementById('modalTitle').innerText = "Edit Property";

    document.getElementById('p-title').value = flat.title;
    document.getElementById('p-price').value = flat.price;
    document.getElementById('p-city').value = flat.city;
    document.getElementById('p-address').value = flat.address;
    document.getElementById('p-desc').value = flat.description;
    document.getElementById('p-beds').value = flat.beds;
    document.getElementById('p-baths').value = flat.baths;

    stagedFiles = [];
    const rawImgs = flat.raw_img_path || flat.img_path || '';
    existingImages = typeof rawImgs === 'string'
        ? rawImgs.split(',').map(s => s.trim()).filter(s => s && s !== '0')
        : [];
    renderPreview();

    amenitiesList = (flat.amenities && flat.amenities.trim() !== '' && flat.amenities.trim() !== '0') ? flat.amenities.split(',').map(s => s.trim()).filter(s => s && s !== '0') : [];
    renderAmenities();

    document.getElementById('addModal').style.display = 'flex';
}

// E. DELETE PROPERTY (Custom Modal)
let pendingDeleteId = null;

function closeDeleteModal() {
    pendingDeleteId = null;
    const modal = document.getElementById('deleteConfirmModal');
    if (modal) modal.style.display = 'none';
}

function deleteProperty(id) {
    pendingDeleteId = id;
    const modal = document.getElementById('deleteConfirmModal');
    const confirmBtn = document.getElementById('confirmDeleteBtn');
    if (!modal || !confirmBtn) return;

    modal.style.display = 'flex';
    confirmBtn.onclick = () => {
        const targetId = pendingDeleteId;
        closeDeleteModal();
        if (!targetId) return;

        fetch('api/delete_property.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: targetId })
        })
        .then(res => res.json())
        .then(data => {
            if (data.status === 'success') {
                showBox("Deleted", "Property removed.", true);
                notifySave("Property removed.", "success");
                loadProps();
            } else {
                showBox("Error", "Could not delete.", false);
            }
        });
    };
}

function deleteProperty(id) {
    pendingDeleteId = id;
    const modal = document.getElementById('deleteConfirmModal');
    const confirmBtn = document.getElementById('confirmDeleteBtn');
    if (!modal || !confirmBtn) return;

    modal.style.display = 'flex';
    confirmBtn.onclick = () => {
        const targetId = pendingDeleteId;
        closeDeleteModal();
        if (!targetId) return;

        fetch('api/delete_property.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: targetId })
        })
        .then(res => res.json())
        .then(data => {
            if (data.status === 'success') {
                showBox("Deleted", "Property removed.", true);
                notifySave("Property removed.", "success");
                loadProps();
            } else {
                showBox("Error", "Could not delete.", false);
            }
        });
    };
}

// --- 1. LOAD REQUESTS ---
function loadReqs() {
    const list = document.getElementById('reqList');
    list.innerHTML = '<p style="text-align:center;">Checking requests...</p>';

    fetch(`api/get_requests.php?owner_email=${encodeURIComponent(currentUser.email)}&t=${Date.now()}`)
    .then(res => res.json())
    .then(data => {
        list.innerHTML = '';
        const items = Array.isArray(data) ? data : [];
        const badge = document.getElementById('req-count');
        if (badge) badge.innerText = items.length;

        if (items.length === 0) {
            list.innerHTML = "<p style='text-align:center; color:#777; margin-top:20px;'>No pending requests.</p>";
            return;
        }

        items.forEach(r => {
            let buttons = '';
            if (r.status === 'Pending') {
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

// --- 2. UPDATE REQUEST ---
function updateRequest(id, status, tenantEmail) {
    fetch('api/update_request.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: id, status: status, tenant_email: tenantEmail })
    })
    .then(res => res.json())
    .then(data => {
        if (data.status === 'success') {
            showBox("Success", "Request " + status, true);
            loadReqs();
            loadProps();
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

    list.innerHTML = `
    <div style="text-align:right; margin-bottom:10px;">
        <button onclick="clearAllNotifications()" style="background:none; border:none; color:#e74c3c; cursor:pointer; font-size:0.9rem;">
            <i class="fas fa-trash"></i> Clear All
        </button>
    </div>
    <div id="notif-content">Loading...</div>`;

    fetch(`api/get_notifications.php?email=${encodeURIComponent(currentUser.email)}&t=${Date.now()}`)
    .then(res => res.json())
    .then(data => {
        const content = document.getElementById('notif-content');
        content.innerHTML = '';

        const items = Array.isArray(data) ? data : (data.notifications || []);
        const count = Array.isArray(data) ? items.length : (data.unread_count ?? items.length);
        setNotifBadge(count);

        if (items.length === 0) {
            content.innerHTML = "<p style='text-align:center; color:#777;'>No new notifications.</p>";
            return;
        }

        items.forEach(n => {
            content.innerHTML += `
            <div style="padding:10px; border-bottom:1px solid #eee; background:#fff;">
                <p style="margin:0; color:#333; font-size:0.95rem;">${n.message}</p>
                <small style="color:#999;">${n.created_at}</small>
            </div>`;
        });
    });
}

let ownerClearConfirmPending = false;
function clearAllNotifications() {
    const email = (typeof currentUser !== 'undefined' && currentUser && currentUser.email)
        ? currentUser.email
        : (JSON.parse(localStorage.getItem('currentUser') || 'null') || {}).email;
    if (!email) return;

    if (!ownerClearConfirmPending) {
        ownerClearConfirmPending = true;
        const container = document.getElementById('notif-content');
        if (container && !document.getElementById('clearNotifConfirmBar')) {
            const bar = document.createElement('div');
            bar.id = 'clearNotifConfirmBar';
            bar.style.cssText = "padding:12px 14px;margin-bottom:10px;background:#fff8eb;border:1px solid #f3d299;border-left:4px solid #e74c3c;border-radius:10px;display:flex;justify-content:space-between;align-items:center;gap:12px;font-size:0.9rem;box-shadow:0 2px 8px rgba(15,23,42,0.06);";
            bar.innerHTML = "<span style=\"color:#1e293b;font-weight:600;line-height:1.3;\">Clear all notifications?</span><span style=\"display:flex;gap:8px;flex-shrink:0;\"><button type=\"button\" onclick=\"confirmClearAllNotifications()\" style=\"padding:6px 14px;border:none;border-radius:8px;background:#e74c3c;color:#fff;font-weight:600;font-size:0.84rem;cursor:pointer;box-shadow:0 2px 6px rgba(231,76,60,0.28);\">Confirm</button><button type=\"button\" onclick=\"cancelClearAllNotifications()\" style=\"padding:6px 12px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#334155;font-weight:600;font-size:0.84rem;cursor:pointer;\">Cancel</button></span>";
            container.prepend(bar);
        }
        return;
    }
    confirmClearAllNotifications();
}
function cancelClearAllNotifications() {
    ownerClearConfirmPending = false;
    document.getElementById('clearNotifConfirmBar')?.remove();
}
function confirmClearAllNotifications() {
    ownerClearConfirmPending = false;
    document.getElementById('clearNotifConfirmBar')?.remove();
    const email = (typeof currentUser !== 'undefined' && currentUser && currentUser.email)
        ? currentUser.email
        : (JSON.parse(localStorage.getItem('currentUser') || 'null') || {}).email;
    if (!email) return;

    fetch('api/clear_notifications.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
    })
    .then(res => res.json())
    .then(data => {
        if (data.status === 'success') {
            if (typeof setNotifBadge === 'function') setNotifBadge(0);
            const container = document.getElementById('notif-content');
            if (container) container.innerHTML = "<p style='text-align:center; color:#777;'>Notifications Cleared.</p>";
        }
    })
    .catch(err => console.error(err));
}

function loadPayments() {
    const list = document.getElementById('paymentList');
    list.innerHTML = '<p style="text-align:center;">Loading...</p>';
    fetch(`api/get_payments.php?owner_email=${encodeURIComponent(currentUser.email)}`)
    .then(res => res.json())
    .then(data => {
        list.innerHTML = '';
        if (!Array.isArray(data) || data.length === 0) {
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

    fetch(`api/get_reviews.php?owner_email=${encodeURIComponent(currentUser.email)}`)
    .then(res => res.json())
    .then(data => {
        list.innerHTML = '';

        if (!Array.isArray(data) || data.length === 0) {
            list.innerHTML = "<div style='text-align:center; padding:20px; color:#777;'>No reviews or reports found.</div>";
            return;
        }

        data.forEach(r => {
            let isReport = r.type === 'Report';
            let borderColor = isReport ? '#e74c3c' : '#f39c12';
            let badgeBg = isReport ? '#fadbd8' : '#fef5e7';
            let badgeText = isReport ? '#c0392b' : '#d35400';

            let actionBtn = '';
            if (isReport) {
                if (r.status !== 'Resolved') {
                    actionBtn = `<button onclick="markResolved(${r.id})" style="background:#2ecc71; color:white; border:none; padding:6px 12px; border-radius:4px; cursor:pointer; font-size:0.85rem; margin-top:5px; transition:0.3s;">
                                    <i class="fas fa-check"></i> Mark Resolved
                                 </button>`;
                } else {
                    actionBtn = `<span style="color:#2ecc71; font-size:0.85rem; font-weight:600; margin-top:5px; display:inline-block;">
                                    <i class="fas fa-check-circle"></i> Issue Resolved
                                 </span>`;
                }
            }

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
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: id })
    })
    .then(res => res.json())
    .then(data => {
        if (data.status === 'success') {
            showBox("Success", "Issue marked as resolved.", true);
            loadFeedback();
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
function addAmenityItem() {
    const input = document.getElementById('am-input');
    const val = input.value.trim();
    if (val !== "") {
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

function updateNavbar() {
    fetch(`api/get_user.php?email=${encodeURIComponent(currentUser.email)}&t=${Date.now()}`)
    .then(res => res.json())
    .then(data => {
        if (data.status === 'success') {
            document.getElementById('navUser').innerText = data.user.name;
            if (data.user.avatar) {
                const img = document.getElementById('navAvatarImg');
                img.src = resolveImgSrc(data.user.avatar, '');
                img.style.display = 'block';
                document.getElementById('navAvatarIcon').style.display = 'none';
            }
        }
    });
}

function logout() { localStorage.removeItem('currentUser'); window.location.href = 'index.html'; }
function toggleDropdown() { document.getElementById("dropdownMenu").classList.toggle('show'); }
function closeModals() {
    document.getElementById('addModal').style.display = 'none';
    const rejectModal = document.getElementById('rejectModal');
    if (rejectModal) rejectModal.style.display = 'none';
}
function closeCustomAlert() { document.getElementById('customAlert').style.display = 'none'; }

function showBox(title, msg, isSuccess) {
    document.getElementById('alertTitle').innerText = title;
    document.getElementById('alertMsg').innerText = msg;
    const icon = document.getElementById('alertIcon');
    icon.innerHTML = isSuccess
        ? '<i class="fas fa-check-circle" style="color:#2ecc71; font-size:3rem;"></i>'
        : '<i class="fas fa-times-circle" style="color:#e74c3c; font-size:3rem;"></i>';
    document.getElementById('customAlert').style.display = 'flex';
}

function moveSlide(btn, direction) {
    const slider = btn.parentElement;
    const slides = slider.querySelectorAll('.slide-img');
    let activeIndex = 0;

    slides.forEach((slide, index) => {
        if (slide.classList.contains('active')) {
            activeIndex = index;
            slide.classList.remove('active');
        }
    });

    let newIndex = activeIndex + direction;
    if (newIndex >= slides.length) newIndex = 0;
    if (newIndex < 0) newIndex = slides.length - 1;

    slides[newIndex].classList.add('active');
}

function handleNewImages() {
    const input = document.getElementById('p-file');
    if (input.files) {
        Array.from(input.files).forEach(file => stagedFiles.push(file));
    }
    renderPreview();
    input.value = '';
}

function removeExistingImage(idx) {
    existingImages.splice(idx, 1);
    const hidden = document.getElementById('p-existing-img');
    if (hidden) hidden.value = existingImages.join(',');
    renderPreview();
}

function removeStagedImage(idx) {
    stagedFiles.splice(idx, 1);
    renderPreview();
}

function renderPreview() {
    const container = document.getElementById('img-preview');
    container.innerHTML = '';

    if (existingImages.length === 0 && stagedFiles.length === 0) {
        container.innerHTML = '<span style="color:#999; margin:auto;">No images selected</span>';
        return;
    }

    existingImages.forEach((imgPath, index) => {
        const div = document.createElement('div');
        div.style.cssText = "position:relative; width:80px; height:80px; border-radius:5px; overflow:hidden; border:1px solid #ccc; flex-shrink:0;";

        const img = document.createElement('img');
        img.src = resolveImgSrc(imgPath, 'https://via.placeholder.com/300');
        img.style.cssText = "width:100%; height:100%; object-fit:cover;";

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.innerHTML = '&times;';
        btn.style.cssText = "position:absolute; top:2px; right:2px; width:20px; height:20px; border:none; border-radius:3px; background:#e74c3c; color:#fff; cursor:pointer; line-height:1; font-size:14px;";
        btn.onclick = () => removeExistingImage(index);

        div.appendChild(img);
        div.appendChild(btn);
        container.appendChild(div);
    });

    stagedFiles.forEach((file, index) => {
        const reader = new FileReader();
        reader.onload = function (e) {
            const div = document.createElement('div');
            div.style.cssText = "position:relative; width:80px; height:80px; border-radius:5px; overflow:hidden; border:1px solid #ccc; flex-shrink:0;";

            const img = document.createElement('img');
            img.src = e.target.result;
            img.style.cssText = "width:100%; height:100%; object-fit:cover;";

            const btn = document.createElement('button');
            btn.type = 'button';
            btn.innerHTML = '&times;';
            btn.style.cssText = "position:absolute; top:2px; right:2px; width:20px; height:20px; border:none; border-radius:3px; background:#e74c3c; color:#fff; cursor:pointer; line-height:1; font-size:14px;";
            btn.onclick = () => removeStagedImage(index);

            div.appendChild(img);
            div.appendChild(btn);
            container.appendChild(div);
        };
        reader.readAsDataURL(file);
    });
}

function removeImage(index) {
    stagedFiles.splice(index, 1);
    renderPreview();
}

function saveProperty() {
    const btn = document.getElementById('savePropertyBtn') || document.querySelector('#addModal .btn-primary');
    const originalText = btn ? btn.innerText : 'Save Property';
    if (btn) {
        btn.innerText = "Saving...";
        btn.disabled = true;
    }

    const form = new FormData();
    form.append('id', document.getElementById('p-id').value);
    form.append('ownerEmail', currentUser.email);
    form.append('title', document.getElementById('p-title').value);
    form.append('price', document.getElementById('p-price').value);
    form.append('city', document.getElementById('p-city').value);
    form.append('address', document.getElementById('p-address').value);
    form.append('description', document.getElementById('p-desc').value);
    form.append('beds', document.getElementById('p-beds').value);
    form.append('baths', document.getElementById('p-baths').value);
    const cleanAmenities = amenitiesList.map(s => String(s).trim()).filter(s => s && s !== '0');
    form.append('amenities', cleanAmenities.join(', '));

    form.append('existing_image', existingImages.join(','));
    form.append('existing_image_present', '1');

    if (stagedFiles.length > 0) {
        stagedFiles.forEach(file => form.append('images[]', file));
    }

    fetch('api/add_property.php', { method: 'POST', body: form })
    .then(async res => {
        const text = await res.text();
        try {
            return JSON.parse(text);
        } catch {
            throw new Error(text || 'Invalid JSON response from server');
        }
    })
    .then(data => {
        if (btn) {
            btn.innerText = originalText;
            btn.disabled = false;
        }

        if (data.status === 'success') {
            const hasS3Err = Array.isArray(data.s3_errors) && data.s3_errors.length > 0;
            stagedFiles = [];
            closeModals();

            if (hasS3Err) {
                const warnMsg = "Saved, but S3 warning: " + data.s3_errors.join(' | ');
                notifySave(warnMsg, "warn");
                showBox("Saved with Warning", warnMsg, false);
            } else {
                const okMsg = data.uploaded_to_s3 ? "Property saved & uploaded to S3!" : "Property Saved!";
                notifySave(okMsg, "success");
                showBox("Success", okMsg, true);
            }
            loadProps();
        } else {
            const errMsg = data.message || "Failed to save property.";
            notifySave(errMsg, "error");
            showBox("Error", errMsg, false);
        }
    })
    .catch(err => {
        console.error(err);
        if (btn) {
            btn.innerText = originalText;
            btn.disabled = false;
        }
        const errMsg = "Save failed: " + err.message;
        notifySave(errMsg, "error");
        showBox("Error", errMsg, false);
    });
}

// Close Dropdown on outside click
window.onclick = function (e) {
    if (!e.target.closest('.profile-dropdown')) {
        const menu = document.getElementById("dropdownMenu");
        if (menu) menu.classList.remove('show');
    }
};
window.addEventListener("pageshow", function(e) {
  var u = null;
  try { u = JSON.parse(localStorage.getItem("currentUser") || "null"); } catch (err) {}
  var img = document.getElementById("navAvatarImg");
  if (img && u && u.avatar) {
    var sep = u.avatar.indexOf("?") >= 0 ? "&" : "?";
    img.src = u.avatar.replace(/([?&])t=\d+(&|$)/, "$1").replace(/[?&]$/, "") + sep + "t=" + Date.now();
    img.style.display = "block";
  }
  if (u && u.email && (e.persisted || document.visibilityState === "visible")) {
    fetch("api/get_user.php?email=" + encodeURIComponent(u.email) + "&t=" + Date.now())
      .then(function(r){ return r.json(); })
      .then(function(d){
        if (d && d.status === "success" && d.user && d.user.avatar) {
          u.name = d.user.name || u.name;
          u.avatar = d.user.avatar;
          localStorage.setItem("currentUser", JSON.stringify(u));
          if (img) {
            var s = d.user.avatar.indexOf("?") >= 0 ? "&" : "?";
            img.src = d.user.avatar + s + "t=" + Date.now();
            img.style.display = "block";
          }
        }
      }).catch(function(){});
  }
});