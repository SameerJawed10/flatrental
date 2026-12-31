// tenant.js - UPDATED WITH 20% PAYMENT FEATURE & NOTIFICATION OBJECT SUPPORT

let allProperties = [];
let currentTab = 'available';

// Global variables for Feedback Modal
let feedbackType = '';
let feedbackPropId = 0;
let feedbackOwnerEmail = '';

function resolveTenantImgSrc(rawPath, fallback = 'https://via.placeholder.com/300') {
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

function normalizeNotificationsResponse(data) {
    if (Array.isArray(data)) {
        return { items: data, count: data.length };
    }
    const items = Array.isArray(data?.notifications) ? data.notifications : [];
    const count = typeof data?.unread_count === 'number'
        ? data.unread_count
        : (parseInt(data?.unread_count ?? items.length, 10) || 0);
    return { items, count };
}

// --- 1. INITIALIZATION ---
document.addEventListener("DOMContentLoaded", () => {
    if (typeof updateNavbar === "function") updateNavbar();
    fetchProperties();

    const fCity = document.getElementById('filterCity');
    const fStatus = document.getElementById('filterStatus');
    const fPrice = document.getElementById('filterPrice');

    if (fCity) fCity.addEventListener('change', () => render());
    if (fStatus) fStatus.addEventListener('change', () => render());
    if (fPrice) fPrice.addEventListener('change', () => render());

    // --- NOTIFICATION STARTUP ---
    updateNotificationCount();
    setInterval(updateNotificationCount, 5000);
});

// --- 2. TAB SWITCHING ---
function switchTab(tabName) {
    currentTab = tabName;
    document.getElementById('btnAvailable').classList.remove('active');
    document.getElementById('btnRequested')?.classList.remove('active');
    document.getElementById('btnRented').classList.remove('active');
    document.getElementById('btnFavorites')?.classList.remove('active');

    if (tabName === 'available') {
        document.getElementById('btnAvailable').classList.add('active');
        document.getElementById('pageTitle').innerText = "Available Properties";
    } else if (tabName === 'requested') {
        document.getElementById('btnRequested')?.classList.add('active');
        document.getElementById('pageTitle').innerText = "Requested Properties";
    } else if (tabName === 'favorites') {
        document.getElementById('btnFavorites')?.classList.add('active');
        document.getElementById('pageTitle').innerText = "Favorite Properties";
    } else {
        document.getElementById('btnRented').classList.add('active');
        document.getElementById('pageTitle').innerText = "My Rented Properties";
    }
    render();
}

function toggleFavorite(event, propId) {
    if (event) event.stopPropagation();
    const user = JSON.parse(localStorage.getItem('currentUser'));
    if (!user || !user.email) return;

    fetch('api/toggle_favorite.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_email: user.email, property_id: propId })
    })
    .then(res => res.json())
    .then(data => {
        if (data.status === 'success') {
            const prop = allProperties.find(x => Number(x.id) === Number(propId));
            if (prop) prop.is_favorited = Number(data.is_favorited);
            const dHeart = document.getElementById('d-heart');
            if (dHeart) {
                const favNow = Number(data.is_favorited) === 1;
                dHeart.className = `${favNow ? 'fas' : 'far'} fa-heart heart-btn`;
                dHeart.style.color = favNow ? '#e74c3c' : '#7f8c8d';
            }
            render();
        }
    })
    .catch(err => console.error('Favorite toggle failed:', err));
}

// --- 3. FETCH PROPERTIES ---
function fetchProperties() {
    const user = JSON.parse(localStorage.getItem('currentUser'));
    let apiUrl = 'api/get_properties.php';

    if (user && user.email) {
        apiUrl += `?tenant_email=${encodeURIComponent(user.email)}`;
    }
    const separator = apiUrl.includes('?') ? '&' : '?';
    apiUrl += `${separator}t=${new Date().getTime()}`;

    fetch(apiUrl)
    .then(res => res.json())
    .then(flats => {
        allProperties = Array.isArray(flats) ? flats : [];
        populateCities();
        render();
    })
    .catch(err => console.error("Error loading properties:", err));
}

// --- 4. RENDER LOGIC ---
function render() {
    const container = document.getElementById('grid');
    if (!container) return;
    container.innerHTML = '';

    const cityEl = document.getElementById('filterCity');
    const priceEl = document.getElementById('filterPrice');
    const cityVal = cityEl ? cityEl.value : 'All';
    const priceVal = priceEl ? priceEl.value : 'default';

    let filtered = allProperties.filter(p => {
        if (cityVal !== 'All' && (p.city || "").toLowerCase().trim() !== cityVal.toLowerCase().trim()) return false;

        const pStatus = (p.status || "").toLowerCase();
        const myReq = (p.my_request_status || "").toLowerCase();
        const isApprovedForMe = (myReq === 'approved' || myReq === 'booked');
        const isOccupied = (pStatus === 'occupied' || pStatus === 'booked' || Number(p.has_approved_request) === 1);

        if (currentTab === 'available') {
            return !isOccupied && !isApprovedForMe && myReq !== 'pending';
        }
        if (currentTab === 'requested') {
            return !isApprovedForMe && (myReq === 'pending' || myReq === 'declined' || myReq === 'rejected');
        }
        if (currentTab === 'favorites') {
            return Number(p.is_favorited) === 1;
        }
        return isApprovedForMe;
    });

    if (priceVal === 'low') filtered.sort((a, b) => parseFloat(a.price) - parseFloat(b.price));
    else if (priceVal === 'high') filtered.sort((a, b) => parseFloat(b.price) - parseFloat(a.price));

    const noRes = document.getElementById('noResults');
    if (filtered.length === 0) {
        if (noRes) {
            noRes.style.display = 'block';
            noRes.innerText = currentTab === 'available' ? "No properties available." : currentTab === 'favorites' ? "You haven't saved any favorite properties yet." : currentTab === 'requested' ? "You haven't requested any properties yet." : "You haven't rented any properties yet.";
        }
    } else {
        if (noRes) noRes.style.display = 'none';

        filtered.forEach(flat => {
            let statusLower = (flat.status || "").toLowerCase();
            const myReqLower = (flat.my_request_status || "").toLowerCase();
            let badgeClass = 'status-available';
            let badgeText = flat.status || 'Available';
            const isPaidOrBookedForMe = (myReqLower === 'booked' || myReqLower === 'paid');
            const isApprovedPendingPay = (myReqLower === 'approved');
            const isDeclinedForMe = (myReqLower === 'declined' || myReqLower === 'rejected');

            if (currentTab === 'requested') {
                if (isDeclinedForMe) {
                    badgeClass = 'status-declined';
                    badgeText = 'Declined';
                } else if (isPaidOrBookedForMe) {
                    badgeClass = 'status-occupied';
                    badgeText = 'Rented by You';
                } else if (isApprovedPendingPay) {
                    badgeClass = 'status-requested';
                    badgeText = 'Pay to Rent';
                } else {
                    badgeClass = 'status-requested';
                    badgeText = 'Requested';
                }
            } else if (isPaidOrBookedForMe) {
                badgeClass = 'status-occupied';
                badgeText = 'Rented by You';
            } else if (isApprovedPendingPay) {
                badgeClass = 'status-requested';
                badgeText = 'Pay to Rent';
            } else if (statusLower === 'occupied' || statusLower === 'booked') {
                badgeClass = 'status-occupied';
                badgeText = 'Occupied';
            } else if (myReqLower === 'pending' || statusLower === 'requested') {
                badgeClass = 'status-requested';
                badgeText = 'Requested';
            }

            let priceDisplay = flat.price ? parseInt(flat.price, 10).toLocaleString() : "0";
            let images = flat.img_path
                ? flat.img_path.split(',').map(p => resolveTenantImgSrc(p.trim(), 'https://via.placeholder.com/300')).filter(Boolean)
                : ['https://via.placeholder.com/300'];

            let sliderHTML = `<div class="image-slider" style="position:relative; overflow:hidden; height:180px;">`;
            images.forEach((img, index) => {
                let activeClass = index === 0 ? 'active' : '';
                sliderHTML += `<img src="${img}" class="slide-img ${activeClass}" style="width:100%; height:100%; object-fit:cover; display:${index === 0 ? 'block' : 'none'};" onerror="this.src='https://via.placeholder.com/300'">`;
            });

            if (images.length > 1) {
                const btnStyle = "position:absolute; top:50%; transform:translateY(-50%); width:30px; height:30px; background:rgba(0,0,0,0.6); color:white; border:none; border-radius:50%; cursor:pointer; z-index:99; display:flex; align-items:center; justify-content:center; font-size:14px;";
                sliderHTML += `
                    <button type="button" style="${btnStyle} left:10px;" onclick="event.stopPropagation(); window.moveSlide(this, -1)">&#10094;</button>
                    <button type="button" style="${btnStyle} right:10px;" onclick="event.stopPropagation(); window.moveSlide(this, 1)">&#10095;</button>
                `;
            }
            sliderHTML += `</div>`;

            const proceedBtnHTML = isApprovedPendingPay ? `
                <div style="display:flex; justify-content:center; margin-top:12px;">
                    <button type="button"
                        onclick="event.stopPropagation(); openApplicationPaymentForProperty(${flat.id});"
                        style="background:#2ecc71; color:#fff; border:none; border-radius:8px; padding:9px 16px; font-weight:600; font-size:0.88rem; cursor:pointer; box-shadow:0 2px 6px rgba(46,204,113,0.28);">
                        Proceed to Payment
                    </button>
                </div>` : '';

            const isFav = Number(flat.is_favorited) === 1;
            const amenitiesArr = flat.amenities
                ? flat.amenities.split(',').map(a => a.trim()).filter(a => a && a !== '0')
                : [];
            const amenitiesHTML = `<div class="amenities-meta" style="margin-top:6px; font-size:0.82rem; color:#555;">
                <i class="fas fa-check-circle" style="color:#2ecc71;"></i> Amenities: ${amenitiesArr.length}
                ${amenitiesArr.length ? `<span style="color:#777;">(${amenitiesArr.slice(0, 3).join(', ')}${amenitiesArr.length > 3 ? '...' : ''})</span>` : ''}
            </div>`;
            const heartBtnHTML = `<button type="button" class="fav-btn"
                onclick="toggleFavorite(event, ${flat.id})"
                title="${isFav ? 'Remove from Favorites' : 'Add to Favorites'}"
                style="position:absolute; top:10px; right:10px; z-index:100; width:36px; height:36px; border-radius:50%; border:none; background:rgba(255,255,255,0.92); color:${isFav ? '#e74c3c' : '#7f8c8d'}; cursor:pointer; display:flex; align-items:center; justify-content:center; box-shadow:0 2px 6px rgba(0,0,0,0.18);">
                <i class="${isFav ? 'fas' : 'far'} fa-heart"></i>
            </button>`;

            container.innerHTML += `
            <div class="card" style="position:relative;" onclick="openDetails(${flat.id})">
                <span class="card-status ${badgeClass}">${badgeText}</span>
                ${heartBtnHTML}
                ${sliderHTML}
                <div class="card-body">
                    <span class="price">PKR ${priceDisplay}</span>
                    <h3>${flat.title}</h3>
                    <div class="location-tag"><i class="fas fa-map-marker-alt"></i> ${flat.city}</div>
                    ${amenitiesHTML}
                    ${proceedBtnHTML}
                </div>
            </div>`;
        });
    }
}

// --- 5. OPEN DETAILS MODAL ---
function openDetails(id) {
    const flat = allProperties.find(p => p.id == id);
    if (!flat) return;

    const imgContainer = document.getElementById('d-image-container');
    let images = flat.img_path
        ? flat.img_path.split(',').map(p => resolveTenantImgSrc(p.trim(), 'https://via.placeholder.com/600x400')).filter(Boolean)
        : ['https://via.placeholder.com/600x400'];

    let sliderHTML = `<div class="image-slider" style="position:relative; width:100%; height:100%; overflow:hidden;">`;
    images.forEach((img, index) => {
        let activeClass = index === 0 ? 'active' : '';
        sliderHTML += `<img src="${img}" class="slide-img ${activeClass}" style="width:100%; height:100%; object-fit:cover; display:${index === 0 ? 'block' : 'none'};" onerror="this.src='https://via.placeholder.com/600x400'">`;
    });

    if (images.length > 1) {
        const btnStyle = "position:absolute; top:50%; transform:translateY(-50%); width:40px; height:40px; background:rgba(0,0,0,0.8); color:white; border:none; border-radius:50%; cursor:pointer; z-index:9999; display:flex; align-items:center; justify-content:center; font-size:18px;";
        sliderHTML += `
            <button type="button" style="${btnStyle} left:15px;" onclick="window.moveSlide(this, -1)">&#10094;</button>
            <button type="button" style="${btnStyle} right:15px;" onclick="window.moveSlide(this, 1)">&#10095;</button>
        `;
    }
    sliderHTML += `</div>`;
    imgContainer.innerHTML = sliderHTML;

    document.getElementById('d-title').innerText = flat.title;
    document.getElementById('d-price').innerText = 'PKR ' + parseInt(flat.price || 0, 10).toLocaleString();
    document.getElementById('d-city').innerText = flat.city;
    document.getElementById('d-address').innerText = flat.address || "Address not provided";
    document.getElementById('d-desc').innerText = flat.description || "No description provided.";
    document.getElementById('d-owner').innerText = flat.owner_name || "Unknown";
    document.getElementById('d-beds').innerText = flat.beds || 0;
    document.getElementById('d-baths').innerText = flat.baths || 0;

    const dHeart = document.getElementById('d-heart');
    if (dHeart) {
        const isFavModal = Number(flat.is_favorited) === 1;
        dHeart.className = `${isFavModal ? 'fas' : 'far'} fa-heart heart-btn`;
        dHeart.style.color = isFavModal ? '#e74c3c' : '#7f8c8d';
        dHeart.onclick = (e) => toggleFavorite(e, flat.id);
    }

    const amenDiv = document.getElementById('d-amenities');
    const modalAmenities = (flat.amenities || '')
        .split(',')
        .map(i => i.trim())
        .filter(i => i && i !== '0');
    amenDiv.innerHTML = modalAmenities.length
        ? modalAmenities.map(i => `<span class="amenity"><i class="fas fa-check-circle"></i> ${i}</span>`).join('')
        : '<span style="color:#999;">No amenities.</span>';

    const actionArea = document.getElementById('actionArea');
    const statusLower = (flat.status || "").toLowerCase();
    const myReqLower = (flat.my_request_status || "").toLowerCase();
    const isPaidOrBooked = (myReqLower === 'booked' || myReqLower === 'paid');
    const isApprovedPendingPay = (myReqLower === 'approved');

    if (isApprovedPendingPay) {
        actionArea.innerHTML = `
            <div style="display:flex; justify-content:center;">
                <button type="button" class="btn-action"
                    onclick="openApplicationPaymentForProperty(${flat.id})"
                    style="background:#2ecc71; color:#fff; border:none; border-radius:8px; padding:11px 22px; font-weight:600; cursor:pointer;">
                    Proceed to Payment
                </button>
            </div>
        `;
    } else if (statusLower === 'available') {
        actionArea.innerHTML = `<button class="btn-action btn-rent" onclick="requestRent(${flat.id}, '${flat.owner_email}', '${encodeURIComponent(flat.title || '')}')">Request to Rent</button>`;
    } else if (statusLower === 'requested') {
        actionArea.innerHTML = `<button class="btn-action" style="background:#f39c12; color:#fff; cursor:not-allowed;" disabled>Requested</button>`;
    } else if (currentTab === 'rented' || isPaidOrBooked) {
        actionArea.innerHTML = `
            <div style="display:flex; gap:10px;">
                <button class="btn-action btn-review" onclick="openFeedbackModal('Review', ${flat.id}, '${flat.owner_email}')">
                    <i class="fas fa-star"></i> Write a Review
                </button>
                <button class="btn-action btn-report" onclick="openFeedbackModal('Report', ${flat.id}, '${flat.owner_email}')">
                    <i class="fas fa-exclamation-triangle"></i> Report Issue
                </button>
            </div>
        `;
    } else {
        actionArea.innerHTML = `<button class="btn-action" style="background:#ccc; cursor:not-allowed;" disabled>Property Occupied</button>`;
    }

    document.getElementById('detailModal').style.display = 'flex';
}

function closeModal() { document.getElementById('detailModal').style.display = 'none'; }

// --- 6. FEEDBACK FUNCTIONS ---
function openFeedbackModal(type, propId, ownerEmail) {
    feedbackType = type;
    feedbackPropId = propId;
    feedbackOwnerEmail = ownerEmail;

    document.getElementById('fbTitle').innerText = (type === 'Report') ? "Report an Issue" : "Write a Review";
    document.getElementById('fbText').value = "";
    document.getElementById('fbText').placeholder = (type === 'Report')
        ? "Describe the issue (e.g., Water leakage, electrical fault)..."
        : "Share your experience living here...";

    document.getElementById('detailModal').style.display = 'none';
    document.getElementById('feedbackModal').style.display = 'flex';
}

function submitFeedback() {
    const user = JSON.parse(localStorage.getItem('currentUser'));
    const comment = document.getElementById('fbText').value.trim();

    if (comment === "") { alert("Please write something."); return; }

    const btn = document.querySelector('#feedbackModal .btn-action');
    btn.innerText = "Submitting...";
    btn.disabled = true;

    fetch('api/submit_review.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            tenant_email: user.email,
            owner_email: feedbackOwnerEmail,
            property_id: feedbackPropId,
            type: feedbackType,
            comment: comment
        })
    })
    .then(res => res.json())
    .then(data => {
        btn.innerText = "Submit";
        btn.disabled = false;
        if (data.status === 'success') {
            lastNotifSig = "0:";
            if (typeof showCustomAlert === 'function') showCustomAlert("Cleared", "All notifications cleared.", true);
            document.getElementById('feedbackModal').style.display = 'none';
            showCustomAlert("Success", data.message, true);
        } else {
            alert(data.message);
        }
    })
    .catch(err => {
        console.error(err);
        btn.innerText = "Submit";
        btn.disabled = false;
    });
}

// --- 7. OTHER UTILITIES (Rent, Navbar, etc.) ---
function requestRent(propId, ownerEmail, encodedTitle) {
    const user = JSON.parse(localStorage.getItem('currentUser'));
    if (!user) { alert("Please login first!"); return; }

    const btn = document.querySelector('.btn-rent');
    if (btn) {
        btn.innerText = "Sending...";
        btn.disabled = true;
    }

    let propTitle = encodedTitle ? decodeURIComponent(encodedTitle) : '';
    if (!propTitle) propTitle = document.getElementById('d-title').innerText;

    fetch('api/send_request.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            property_id: propId,
            tenant_email: user.email,
            owner_email: ownerEmail,
            property_title: propTitle
        })
    })
    .then(res => res.json())
    .then(data => {
        if (data.status === 'success') {
            closeModal();
            showCustomAlert("Request Sent", "Owner notified.", true);
            fetchProperties();
        } else {
            alert(data.message);
        }
        if (btn) {
            btn.innerText = "Request to Rent";
            btn.disabled = false;
        }
    })
    .catch(err => {
        console.error(err);
        if (btn) {
            btn.innerText = "Request to Rent";
            btn.disabled = false;
        }
    });
}

function updateNavbar() {
    const localUser = JSON.parse(localStorage.getItem('currentUser'));
    if (!localUser) { window.location.href = 'index.html'; return; }
    fetch(`api/get_user.php?email=${encodeURIComponent(localUser.email)}&t=${new Date().getTime()}`)
    .then(res => res.json())
    .then(data => {
        if (data.status === 'success') {
            document.getElementById('navUser').innerText = data.user.name;
            const img = document.getElementById('navAvatarImg');
            if (data.user.avatar && img) {
                img.src = resolveTenantImgSrc(data.user.avatar, '');
                img.style.display = 'block';
                document.getElementById('navAvatarIcon').style.display = 'none';
            }
        }
    });
}

function populateCities() {
    const citySelect = document.getElementById('filterCity');
    if (!citySelect) return;
    const currentVal = citySelect.value;
    citySelect.innerHTML = '<option value="All">All Cities</option>';
    const cities = [...new Set(allProperties.map(item => (item.city || "").trim()))];
    cities.forEach(city => {
        if (city) citySelect.innerHTML += `<option value="${city.toLowerCase()}">${city}</option>`;
    });
    if (currentVal !== 'All') citySelect.value = currentVal;
}

function handleLogout() { localStorage.removeItem('currentUser'); window.location.href = 'index.html'; }
function toggleDropdown() { document.getElementById("dropdownMenu").classList.toggle("show"); }

window.onclick = function (event) {
    if (!event.target.closest('.profile-dropdown')) {
        const dd = document.getElementById("dropdownMenu");
        if (dd) dd.classList.remove('show');
    }
    if (event.target.classList.contains('modal-overlay')) event.target.style.display = "none";
};

function showCustomAlert(title, msg, isSuccess) {
    const box = document.getElementById('customAlert');
    if (box) {
        document.getElementById('alertTitle').innerText = title;
        document.getElementById('alertMsg').innerText = msg;
        document.getElementById('alertIcon').innerHTML = isSuccess
            ? '<i class="fas fa-check-circle" style="color:#2ecc71"></i>'
            : '<i class="fas fa-times-circle" style="color:#e74c3c"></i>';
        box.style.display = 'flex';
    } else alert(msg);
}
function closeCustomAlert() { document.getElementById('customAlert').style.display = 'none'; }

// Global Slider Move
window.moveSlide = function (btn, direction) {
    const slider = btn.parentElement;
    const slides = slider.querySelectorAll('.slide-img');
    if (slides.length === 0) return;
    let activeIndex = 0;
    slides.forEach((slide, index) => {
        if (slide.style.display === 'block') {
            activeIndex = index;
            slide.style.display = 'none';
        }
    });
    let newIndex = activeIndex + direction;
    if (newIndex >= slides.length) newIndex = 0;
    if (newIndex < 0) newIndex = slides.length - 1;
    slides[newIndex].style.display = 'block';
};

// --- UPDATED: Application Modal with 20% Payment Logic ---
function openRentalModal() {
    const user = JSON.parse(localStorage.getItem('currentUser'));
    if (!user) return;
    const list = document.getElementById('rentalList');
    document.getElementById('rentalModal').style.display = 'flex';
    list.innerHTML = '<p style="text-align:center;">Loading...</p>';

    fetch(`api/get_my_requests.php?email=${encodeURIComponent(user.email)}&t=${new Date().getTime()}`)
    .then(res => res.json())
    .then(data => {
        list.innerHTML = '';
        if (!Array.isArray(data) || data.length === 0) {
            list.innerHTML = "<p style='text-align:center; color:#777;'>No applications found.</p>";
            return;
        }

        data.forEach(r => {
            let statusColor = '#f39c12';
            let actionArea = '';

            if (r.status === 'Approved') {
                statusColor = '#2ecc71';
                let advance = parseInt(r.price, 10) * 0.20;
                actionArea = `
                    <div style="margin-top:10px; background:#e8f5e9; padding:10px; border-radius:5px; border:1px solid #c8e6c9;">
                        <p style="margin:0 0 5px 0; font-size:0.9rem; color:#2e7d32;"><strong><i class="fas fa-check-circle"></i> Approved!</strong></p>
                        <p style="margin:0 0 10px 0; font-size:0.85rem; color:#555;">Please pay 20% security deposit to confirm booking.</p>
                        <button onclick="payBooking(${r.id}, ${r.property_id}, ${r.price}, '${r.owner_email}', '${r.property_title}')"
                            class="btn-action" style="background:#2ecc71; width:100%;">
                            Pay PKR ${advance.toLocaleString()} Now
                        </button>
                    </div>`;
            } else if (r.status === 'Rejected') {
                statusColor = '#e74c3c';
            } else if (r.status === 'Booked') {
                statusColor = '#3498db';
            }

            list.innerHTML += `
            <div class="list-card" style="background:#f9f9f9; padding:15px; border-radius:8px; margin-bottom:10px; border-left: 5px solid ${statusColor};">
                <div style="display:flex; justify-content:space-between;">
                    <h4 style="margin:0;">${r.property_title}</h4>
                    <span style="color:${statusColor}; font-weight:bold;">${r.status}</span>
                </div>
                <p style="margin:5px 0; color:#555;">Rent: PKR ${parseInt(r.price, 10).toLocaleString()}</p>
                <p style="margin:0; font-size:0.8rem; color:#999;">Date: ${new Date(r.created_at).toLocaleDateString()}</p>
                ${actionArea}
            </div>`;
        });
    });
}

function payBooking(reqId, propId, price, ownerEmail, title) {
    let advanceAmount = parseInt(price, 10) * 0.20;
    window.location.href = `payment.html?req_id=${reqId}&prop_id=${propId}&amount=${advanceAmount}&owner_email=${encodeURIComponent(ownerEmail)}&title=${encodeURIComponent(title)}`;
}

// --- 8. NOTIFICATION FUNCTIONS ---
let lastNotifSig = null;
function updateNotificationCount() {
    const user = JSON.parse(localStorage.getItem('currentUser'));
    if (!user || !user.email) return;

    fetch(`api/get_notifications.php?email=${encodeURIComponent(user.email)}&t=${new Date().getTime()}`)
    .then(res => res.json())
    .then(data => {
        const badge = document.getElementById('notif-count');
        if (!badge) return;
        const { count } = normalizeNotificationsResponse(data);
        if (count > 0) {
            badge.innerText = count;
            badge.style.display = 'block';
        } else {
            badge.innerText = '0';
            badge.style.display = 'none';
        }
        const { items } = normalizeNotificationsResponse(data);
        const topId = items[0]?.id ?? items[0]?.notification_id ?? "";
        const sig = `${count}:${topId}`;
        if (lastNotifSig !== null && sig !== lastNotifSig && typeof fetchProperties === "function") {
            fetchProperties();
        }
        lastNotifSig = sig;
    })
    .catch(err => console.error("Notif Error:", err));
}

function showNotifications() {
    const user = JSON.parse(localStorage.getItem('currentUser'));
    const modal = document.getElementById('notificationModal');
    const list = document.getElementById('notificationList');

    if (!modal) { console.error("Notification Modal missing in HTML"); return; }

    modal.style.display = 'flex';
    list.innerHTML = '<p style="text-align:center;">Loading...</p>';

    fetch(`api/get_notifications.php?email=${encodeURIComponent(user.email)}&t=${new Date().getTime()}`)
    .then(res => res.json())
    .then(data => {
        list.innerHTML = '';
        const { items, count } = normalizeNotificationsResponse(data);

        const badge = document.getElementById('notif-count');
        if (badge) {
            badge.innerText = count;
            badge.style.display = count > 0 ? 'block' : 'none';
        }

        if (items.length > 0) {
            list.innerHTML += `<div style="text-align:right; margin-bottom:10px;">
                <button onclick="clearAllNotifications()" style="background:none; border:none; color:#e74c3c; cursor:pointer; font-size:0.9rem;">Clear All</button>
            </div>`;
        }

        if (items.length === 0) {
            list.innerHTML = "<p style='text-align:center; color:#777;'>No new notifications.</p>";
        } else {
            items.forEach(n => {
                list.innerHTML += `
                <div style="padding:12px; border-bottom:1px solid #eee; background:#fff; margin-bottom:5px; border-radius:5px;">
                    <p style="margin:0; font-size:0.95rem; color:#333;">${n.message}</p>
                    <small style="color:#999; display:block; margin-top:5px;">${new Date(n.created_at).toLocaleString()}</small>
                </div>`;
            });
        }
    });
}

let clearConfirmPending = false;
function clearAllNotifications() {
    const user = JSON.parse(localStorage.getItem('currentUser'));
    if (!user || !user.email) return;
    if (!clearConfirmPending) {
        clearConfirmPending = true;
        const list = document.getElementById('notificationList');
        if (list && !document.getElementById('clearNotifConfirmBar')) {
            const bar = document.createElement('div');
            bar.id = 'clearNotifConfirmBar';
            bar.style.cssText = "padding:12px 14px;margin-bottom:10px;background:#fff8eb;border:1px solid #f3d299;border-left:4px solid #e74c3c;border-radius:10px;display:flex;justify-content:space-between;align-items:center;gap:12px;font-size:0.9rem;box-shadow:0 2px 8px rgba(15,23,42,0.06);";
            bar.innerHTML = "<span style=\"color:#1e293b;font-weight:600;line-height:1.3;\">Clear all notifications?</span><span style=\"display:flex;gap:8px;flex-shrink:0;\"><button type=\"button\" onclick=\"confirmClearAllNotifications()\" style=\"padding:6px 14px;border:none;border-radius:8px;background:#e74c3c;color:#fff;font-weight:600;font-size:0.84rem;cursor:pointer;box-shadow:0 2px 6px rgba(231,76,60,0.28);\">Confirm</button><button type=\"button\" onclick=\"cancelClearAllNotifications()\" style=\"padding:6px 12px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#334155;font-weight:600;font-size:0.84rem;cursor:pointer;\">Cancel</button></span>";
            list.prepend(bar);
        }
        return;
    }
    confirmClearAllNotifications();
}
function cancelClearAllNotifications() {
    clearConfirmPending = false;
    document.getElementById('clearNotifConfirmBar')?.remove();
}
function confirmClearAllNotifications() {
    clearConfirmPending = false;
    document.getElementById('clearNotifConfirmBar')?.remove();
    const user = JSON.parse(localStorage.getItem('currentUser'));
    if (!user || !user.email) return;

    fetch('api/clear_notifications.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user.email })
    })
    .then(res => res.json())
    .then(data => {
        if (data.status === 'success') {
            document.getElementById('notificationList').innerHTML = "<p style='text-align:center; color:#777;'>No new notifications.</p>";
            const badge = document.getElementById('notif-count');
            if (badge) {
                badge.innerText = '0';
                badge.style.display = 'none';
            }
        }
    })
    .catch(err => console.error(err));
}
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
function openApplicationPaymentForProperty(propId) {
    if (typeof closeModal === 'function') closeModal();
    if (typeof openRentalModal === 'function') {
        openRentalModal();
    }
    const user = JSON.parse(localStorage.getItem('currentUser') || 'null');
    if (!user || !user.email || !propId) return;

    fetch(`api/get_my_applications.php?email=${encodeURIComponent(user.email)}`)
        .then(res => res.json())
        .then(apps => {
            const match = Array.isArray(apps)
                ? apps.find(a => String(a.property_id) === String(propId) && String(a.status).toLowerCase() === 'approved')
                : null;
            if (match && typeof payBooking === 'function') {
                payBooking(match.id, match.property_id, match.price, match.owner_email, match.property_title);
            }
        })
        .catch(() => {});
}
