document.addEventListener('DOMContentLoaded', () => {
    const logContainer = document.getElementById('system-logs');
    const userTableBody = document.getElementById('user-table-body');
    const noUsersMsg = document.getElementById('no-users-msg');
    const userCountVal = document.getElementById('user-count-val');
    const wipeBtn = document.getElementById('wipe-all-db');
    const adminLogout = document.getElementById('admin-logout');

    // 1. Tab Navigation
    const navItems = document.querySelectorAll('.admin-nav-item[data-tab]');
    const tabs = document.querySelectorAll('.admin-tab');

    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const target = item.getAttribute('data-tab');
            navItems.forEach(i => i.classList.remove('active'));
            item.classList.add('active');

            tabs.forEach(t => {
                t.style.display = t.id === `tab-${target}` ? 'block' : 'none';
            });
        });
    });

    if (adminLogout) {
        adminLogout.onclick = () => window.location.href = 'index.html';
    }

    // 2. Mock Log Generation
    const logMessages = [
        "[SYSTEM] Server initialized on port 8080 (Virtual)...",
        "[AUTH] Admin logged in successfully.",
        "[DB] Connected to LocalStorage Instance.",
        "[APT] GET /api/goals 200 OK",
        "[CRON] Daily maintenance completed",
        "[EVENT] Goal 'Master React' updated by user",
        "[DB] Indexing 142 resources...",
        "[SECURITY] Unauthorized access attempt blocked",
        "[APT] POST /api/activity 201 Created",
        "[SYSTEM] Garbage collection (24MB freed)"
    ];

    function addLog(msg) {
        const time = new Date().toLocaleTimeString();
        const line = document.createElement('div');
        line.className = 'terminal-line';
        line.innerHTML = `<span>[${time}]</span> ${msg}`;
        logContainer.appendChild(line);
        logContainer.scrollTop = logContainer.scrollHeight;
    }

    // Initial Logs
    logMessages.forEach((msg, i) => {
        setTimeout(() => addLog(msg), i * 300);
    });

    // Random Continuous Logs
    setInterval(() => {
        if (Math.random() > 0.7) {
            const randomMsg = logMessages[Math.floor(Math.random() * logMessages.length)];
            addLog(randomMsg);
        }
    }, 4000);

    // 3. Render Users as Cards
    const usersGrid = document.getElementById('users-grid');
    const totalUsersEl = document.getElementById('total-users');

    function renderUsers() {
        const users = JSON.parse(localStorage.getItem('gravity_all_users')) || [];
        const currentUser = JSON.parse(localStorage.getItem('gravity_profile')) || {};

        // Show all users for admin view
        const displayUsers = users;

        userCountVal.textContent = displayUsers.length;
        if (totalUsersEl) totalUsersEl.textContent = displayUsers.length;

        // Clear both grid and table
        if (usersGrid) usersGrid.innerHTML = '';
        userTableBody.innerHTML = '';

        if (displayUsers.length === 0) {
            noUsersMsg.style.display = 'block';
            return;
        }
        noUsersMsg.style.display = 'none';

        displayUsers.forEach((u, index) => {
            // Generate avatar initials
            const initials = `${(u.firstName || 'U')[0]}${(u.lastName || '')[0] || ''}`.toUpperCase();
            const avatarColors = ['#6366f1', '#ec4899', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];
            const avatarColor = avatarColors[index % avatarColors.length];

            // Determine role badge
            const isAdmin = u.email === 'devadmin@gmail.com';
            const roleBadge = isAdmin
                ? '<span style="background: rgba(239, 68, 68, 0.2); color: #ef4444; padding: 0.2rem 0.5rem; border-radius: 4px; font-size: 0.7rem; font-weight: 600;">ADMIN</span>'
                : '<span style="background: rgba(99, 102, 241, 0.2); color: #6366f1; padding: 0.2rem 0.5rem; border-radius: 4px; font-size: 0.7rem; font-weight: 600;">USER</span>';

            // Create user card
            if (usersGrid) {
                const card = document.createElement('div');
                card.style.cssText = 'background: rgba(15, 23, 42, 0.6); border: 1px solid rgba(255,255,255,0.05); border-radius: 12px; padding: 1.25rem; display: flex; gap: 1rem; align-items: flex-start;';
                card.innerHTML = `
                    <div style="width: 50px; height: 50px; border-radius: 12px; background: ${avatarColor}; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 1.1rem; color: white; flex-shrink: 0;">
                        ${initials}
                    </div>
                    <div style="flex: 1; min-width: 0;">
                        <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.25rem;">
                            <span style="font-weight: 600; font-size: 1rem;">${u.firstName || 'Unknown'} ${u.lastName || ''}</span>
                            ${roleBadge}
                        </div>
                        <div style="color: #94a3b8; font-size: 0.85rem; margin-bottom: 0.5rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${u.email}</div>
                        <div style="display: flex; flex-wrap: wrap; gap: 0.75rem; font-size: 0.75rem; color: #64748b;">
                            <span><ion-icon name="trophy-outline" style="vertical-align: middle;"></ion-icon> Level ${u.level || 1}</span>
                            <span><ion-icon name="log-in-outline" style="vertical-align: middle;"></ion-icon> ${u.loginCount || 0} logins</span>
                        </div>
                        <div style="font-size: 0.7rem; color: #475569; margin-top: 0.5rem;">
                            <ion-icon name="time-outline" style="vertical-align: middle;"></ion-icon> 
                            Last: ${u.lastLogin || u.joined || 'Never'}
                        </div>
                    </div>
                    <button onclick="deleteUser(${index})" style="background: rgba(239, 68, 68, 0.1); border: none; color: #ef4444; padding: 0.5rem; border-radius: 8px; cursor: pointer; display: flex; align-items: center; justify-content: center;">
                        <ion-icon name="trash-outline"></ion-icon>
                    </button>
                `;
                usersGrid.appendChild(card);
            }

            // Also update table for backwards compatibility
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${u.email}</td>
                <td>${u.firstName} ${u.lastName}</td>
                <td>LVL ${u.level || 1}</td>
                <td>${u.joined || 'N/A'}</td>
                <td>
                    <button class="btn" style="background: rgba(255,255,255,0.05); padding: 0.3rem 0.6rem; font-size: 0.8rem;" onclick="deleteUser(${index})">
                        <ion-icon name="trash-outline"></ion-icon>
                    </button>
                </td>
            `;
            userTableBody.appendChild(tr);
        });
    }

    window.deleteUser = (index) => {
        if (confirm('Permanently delete this user record?')) {
            const users = JSON.parse(localStorage.getItem('gravity_all_users')) || [];
            users.splice(index, 1);
            localStorage.setItem('gravity_all_users', JSON.stringify(users));
            renderUsers();
            addLog(`[DB] User record deleted at index ${index}`);
        }
    };

    renderUsers();

    // 4. Wipe Database
    if (wipeBtn) {
        wipeBtn.onclick = () => {
            if (confirm('CRITICAL: This will wipe ALL application data from LocalStorage (Goals, Profile, Users). Proceed?')) {
                const keys = Object.keys(localStorage);
                keys.forEach(k => {
                    if (k.startsWith('gravity')) localStorage.removeItem(k);
                });
                alert('Database Purged. Redirecting to login...');
                window.location.href = 'login.html';
            }
        };
    }

    // 5. Refresh Button
    const refreshBtn = document.getElementById('refresh-db');
    if (refreshBtn) {
        refreshBtn.onclick = () => {
            renderUsers();
            addLog('[REFRESH] User database reloaded');
            alert('Database refreshed! Check the Users Db tab.');
        };
    }

    // 6. Debug Button - Shows raw localStorage data
    const debugBtn = document.getElementById('debug-db');
    if (debugBtn) {
        debugBtn.onclick = () => {
            const allUsers = localStorage.getItem('gravity_all_users');
            const profile = localStorage.getItem('gravity_profile');
            const isLoggedIn = localStorage.getItem('gravity_isLoggedIn');
            const userRole = localStorage.getItem('gravity_userRole');

            let debugInfo = '=== GRAVITY DATABASE DEBUG ===\n\n';
            debugInfo += `📌 Is Logged In: ${isLoggedIn}\n`;
            debugInfo += `📌 User Role: ${userRole}\n\n`;
            debugInfo += `📌 Current Profile:\n${profile || 'null'}\n\n`;
            debugInfo += `📌 All Users (${allUsers ? JSON.parse(allUsers).length : 0} records):\n${allUsers || '[]'}`;

            console.log(debugInfo);
            alert(debugInfo);
            addLog('[DEBUG] Database dump to console');
        };
    }
});
