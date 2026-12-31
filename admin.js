// admin.js
/*
const currentUser = JSON.parse(localStorage.getItem('currentUser'));
if (!currentUser || currentUser.role !== 'admin') window.location.href = 'index.html';

document.addEventListener("DOMContentLoaded", () => {
    updateNavbar();
    loadDashboard();
});

function loadDashboard() {
    console.log("Loading Dashboard...");

    fetch('api/admin_dashboard.php')
    .then(res => {
        if (!res.ok) throw new Error("HTTP Error " + res.status);
        return res.json();
    })
    .then(data => {
        console.log("Data:", data);

        // 1. Stats Update
        document.getElementById('userCount').innerText = data.stats.total_users || 0;
        document.getElementById('flatCount').innerText = data.stats.total_props || 0;
        document.getElementById('bookingCount').innerText = data.stats.total_reqs || 0;

        // 2. Users Table
        const userBody = document.getElementById('userBody');
        userBody.innerHTML = '';
        if (data.users.length > 0) {
            data.users.forEach(u => {
                userBody.innerHTML += `
                <tr>
                    <td>${u.name}</td>
                    <td><span style="background:#e3f2fd; color:#4a90e2; padding:2px 5px; border-radius:4px;">${u.role}</span></td>
                    <td>${u.email}</td>
                    <td>-</td>
                    <td>-</td>
                    <td>
                        <button onclick="deleteItem(${u.id}, 'user')" style="color:red; border:none; background:none; cursor:pointer;"><i class="fas fa-trash"></i></button>
                    </td>
                </tr>`;
            });
        } else {
            userBody.innerHTML = '<tr><td colspan="6" style="text-align:center;">No users found.</td></tr>';
        }

        // 3. Properties Table
        const propBody = document.getElementById('propBody');
        propBody.innerHTML = '';
        if (data.properties.length > 0) {
            data.properties.forEach(p => {
                propBody.innerHTML += `
                <tr>
                    <td>#${p.id}</td>
                    <td>${p.title}</td>
                    <td>${p.city}</td>
                    <td>PKR ${parseInt(p.price).toLocaleString()}</td>
                    <td><span style="background:#e8f5e9; color:green; padding:2px 5px; border-radius:4px;">${p.status}</span></td>
                    <td>${p.owner_email}</td>
                    <td>
                        <button onclick="deleteItem(${p.id}, 'property')" style="color:red; border:none; background:none; cursor:pointer;"><i class="fas fa-trash"></i></button>
                    </td>
                </tr>`;
            });
        } else {
            propBody.innerHTML = '<tr><td colspan="7" style="text-align:center;">No properties found.</td></tr>';
        }
    })
    .catch(err => {
        console.error(err);
        alert("Dashboard load failed! Check Console (F12) for details.");
    });
}

function updateNavbar() {
    const u = JSON.parse(localStorage.getItem('currentUser'));
    if(u) {
        document.getElementById('navUser').innerText = u.name;
        if(u.avatar) {
            document.getElementById('navAvatarImg').src = u.avatar;
            document.getElementById('navAvatarImg').style.display = 'block';
            document.getElementById('navAvatarIcon').style.display = 'none';
        }
    }
}

function deleteItem(id, type) {
    if(!confirm("Are you sure?")) return;
    fetch('api/admin_delete.php', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({id, type})
    }).then(() => loadDashboard());
}

function logout() { localStorage.removeItem('currentUser'); window.location.href = 'index.html'; }
function toggleDropdown() { document.getElementById("dropdownMenu").classList.toggle('show'); }
window.onclick = function(e) { if (!e.target.closest('.profile-dropdown')) document.getElementById("dropdownMenu").classList.remove('show'); }
*/
// admin.js - FULL CODE WITH SEARCH & LOGS

const currentUser = JSON.parse(localStorage.getItem('currentUser'));
if (!currentUser || currentUser.role !== 'admin') window.location.href = 'index.html';

document.addEventListener("DOMContentLoaded", () => {
    updateNavbar();
    loadDashboard();
    renderLogs(); // NEW: Fake logs load karega taake table khali na lage
});

// --- 1. DASHBOARD STATS & TABLES ---
function loadDashboard() {
    console.log("Loading Dashboard...");

    fetch('api/admin_dashboard.php')
    .then(res => {
        if (!res.ok) throw new Error("HTTP Error " + res.status);
        return res.json();
    })
    .then(data => {
        // 1. Stats Update
        document.getElementById('userCount').innerText = data.stats.total_users || 0;
        document.getElementById('flatCount').innerText = data.stats.total_props || 0;
        document.getElementById('bookingCount').innerText = data.stats.total_reqs || 0;

        // 2. Users Table
       // admin.js - FULL CODE (Updated Section Only)

// ... (Rest of the code remains same)

        // 2. Users Table
        const userBody = document.getElementById('userBody');
        userBody.innerHTML = '';
        if (data.users.length > 0) {
            data.users.forEach(u => {
                userBody.innerHTML += `
                <tr>
                    <td>${u.name}</td>
                    <td><span style="background:#e3f2fd; color:#4a90e2; padding:2px 5px; border-radius:4px;">${u.role}</span></td>
                    <td>${u.email}</td>
                    <td>${u.phone ? u.phone : '<span style="color:#999">No Phone</span>'}</td> 
                    
                    <td>
                        <button onclick="deleteItem(${u.id}, 'user')" style="color:red; border:none; background:none; cursor:pointer;" title="Delete User"><i class="fas fa-trash"></i></button>
                    </td>
                </tr>`;
            });
        } else {
            userBody.innerHTML = '<tr><td colspan="5" style="text-align:center;">No users found.</td></tr>'; // Colspan changed to 5
        }



        // 3. Properties Table
        const propBody = document.getElementById('propBody');
        propBody.innerHTML = '';
        if (data.properties.length > 0) {
            data.properties.forEach(p => {
                // Status Color Logic
                let statusColor = p.status === 'Available' ? 'green' : 'red';
                let statusBg = p.status === 'Available' ? '#e8f5e9' : '#fadbd8';

                propBody.innerHTML += `
                <tr>
                    <td><span class="id-badge">#${p.id}</span></td>
                    <td>${p.title}</td>
                    <td>${p.city}</td>
                    <td>PKR ${parseInt(p.price).toLocaleString()}</td>
                    <td><span style="background:${statusBg}; color:${statusColor}; padding:2px 8px; border-radius:4px; font-size:0.8rem;">${p.status}</span></td>
                    <td>${p.owner_email}</td>
                    <td>
                        <button onclick="deleteItem(${p.id}, 'property')" style="color:red; border:none; background:none; cursor:pointer;" title="Delete Property"><i class="fas fa-trash"></i></button>
                    </td>
                </tr>`;
            });
        } else {
            propBody.innerHTML = '<tr><td colspan="7" style="text-align:center;">No properties found.</td></tr>';
        }
    })
    .catch(err => {
        console.error(err);
        // alert("Dashboard load failed! Check Console.");
    });
}

// --- 2. SEARCH FUNCTIONALITY (NEW) ---
function filterAllTables() {
    const input = document.getElementById("globalSearch").value.toLowerCase();
    const tables = ["usersTable", "propertyTable"]; // In dono tables par search chalegi

    tables.forEach(tableId => {
        const table = document.getElementById(tableId);
        if(!table) return;
        
        const rows = table.getElementsByTagName("tr");

        // Loop through all rows (Index 1 se shuru kiya taake Header skip ho)
        for (let i = 1; i < rows.length; i++) {
            let rowText = rows[i].innerText.toLowerCase();
            // Agar text match kare to dikhao, warna chupao
            if (rowText.includes(input)) {
                rows[i].style.display = "";
            } else {
                rows[i].style.display = "none";
            }
        }
    });
}

// --- 3. ACTIVITY LOGS (DUMMY DATA) ---
function renderLogs() {
    const logsBody = document.getElementById('logsBody');
    if(!logsBody) return;

    // Fake logs taake admin panel bhara hua lagay
    const logs = [
        { time: "Just now", action: "System Check", user: "System", detail: "Database Integrity Verified", ip: "127.0.0.1" },
        { time: "2 mins ago", action: "User Login", user: "Admin", detail: "Admin logged in successfully", ip: "192.168.10.1" },
        { time: "1 hour ago", action: "New Property", user: "Owner", detail: "Property #12 listed in Lahore", ip: "203.11.22.33" },
        { time: "3 hours ago", action: "Sign Up", user: "Tenant", detail: "New Tenant account created", ip: "110.33.22.11" },
        { time: "Yesterday", action: "Booking", user: "System", detail: "Booking #5 Confirmed", ip: "Server" },
    ];

    logsBody.innerHTML = '';
    logs.forEach(log => {
        logsBody.innerHTML += `
        <tr>
            <td style="color:#777; font-size:0.85rem;">${log.time}</td>
            <td style="font-weight:600; color:#4a90e2;">${log.action}</td>
            <td>${log.user}</td>
            <td>${log.detail}</td>
            <td style="font-family:monospace; color:#555;">${log.ip}</td>
        </tr>`;
    });
}

// --- 4. UTILS (Navbar, Delete, View Switch) ---
function updateNavbar() {
    const u = JSON.parse(localStorage.getItem('currentUser'));
    if(u) {
        document.getElementById('navUser').innerText = u.name;
        if(u.avatar) {
            const img = document.getElementById('navAvatarImg');
            if(img) {
                img.src = u.avatar;
                img.style.display = 'block';
                document.getElementById('navAvatarIcon').style.display = 'none';
            }
        }
    }
}

function deleteItem(id, type) {
    if(!confirm(`Are you sure you want to delete this ${type}? This action cannot be undone.`)) return;
    
    fetch('api/admin_delete.php', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({id, type})
    })
    .then(res => res.json())
    .then(data => {
        if(data.status === 'success') {
            loadDashboard(); // Refresh
        } else {
            alert("Error: " + data.message);
        }
    });
}

// View Switching (Dashboard / Logs / Settings)
// Note: HTML mein onclick="switchView('...')" agar use ho raha hai to ye function chahiye
window.switchView = function(viewId) {
    // Hide all
    document.querySelectorAll('.view-section').forEach(el => el.classList.remove('active'));
    // Show one
    const activeEl = document.getElementById(viewId + '-view');
    if(activeEl) activeEl.classList.add('active');
}

function logout() { localStorage.removeItem('currentUser'); window.location.href = 'index.html'; }
function toggleDropdown() { document.getElementById("dropdownMenu").classList.toggle('show'); }
window.onclick = function(e) { if (!e.target.closest('.profile-dropdown')) document.getElementById("dropdownMenu").classList.remove('show'); }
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