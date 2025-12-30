document.addEventListener('DOMContentLoaded', () => {
    // 1. Auth Guard (Rudimentary)
    const isLoggedIn = localStorage.getItem('gravity_isLoggedIn');
    const isLoginPage = window.location.pathname.includes('login.html');

    if (!isLoggedIn && !isLoginPage) {
        window.location.href = 'login.html';
        return;
    }

    // 2. Navigation Logic
    const navItems = document.querySelectorAll('.nav-item');
    const sections = document.querySelectorAll('.section');
    const pageTitle = document.getElementById('page-title');
    const userRole = localStorage.getItem('gravity_userRole') || 'user';

    // RBAC: Hide Developer-only features
    if (userRole !== 'developer') {
        const dbNavItem = document.getElementById('nav-database');
        if (dbNavItem) dbNavItem.style.display = 'none';
    } else {
        // Add Developer Badge to header for clarity
        const logo = document.querySelector('.sidebar .logo');
        if (logo && !document.querySelector('.dev-badge')) {
            const badge = document.createElement('span');
            badge.className = 'dev-badge';
            badge.textContent = 'DEV';
            badge.style.cssText = 'font-size: 0.6rem; background: var(--color-primary); color: white; padding: 2px 6px; border-radius: 4px; margin-left: 0.5rem; vertical-align: middle;';
            logo.appendChild(badge);
        }
    }

    // Navigation Logic
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const targetId = item.getAttribute('data-target');
            if (!targetId && item.id !== 'nav-database') return;

            navItems.forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');

            if (item.id === 'nav-database') {
                window.location.href = 'admin.html';
                return;
            }

            sections.forEach(sec => sec.classList.remove('active'));
            const targetSection = document.getElementById(targetId);
            if (targetSection) {
                targetSection.classList.add('active');
                if (pageTitle) pageTitle.textContent = item.querySelector('span').textContent;
            }
        });
    });

    // Profile Trigger Logic
    const profileTrigger = document.getElementById('user-profile-trigger');
    if (profileTrigger) {
        profileTrigger.addEventListener('click', (e) => {
            if (e.target.closest('a')) return;
            navItems.forEach(nav => nav.classList.remove('active'));
            pageTitle.textContent = 'User Profile';
            sections.forEach(sec => sec.classList.remove('active'));
            const profileSection = document.getElementById('profile');
            if (profileSection) {
                profileSection.classList.add('active');
                animateProgressBars();
                loadProfile(); // Load profile data when section is opened
            }
        });
    }

    // --- Profile Persistence Logic ---
    const profileForm = document.getElementById('profile-form');

    function saveProfile(e) {
        if (e) e.preventDefault();
        const profileData = {
            firstName: document.getElementById('profile-first-name').value,
            lastName: document.getElementById('profile-last-name').value,
            email: document.getElementById('profile-email').value,
            bio: document.getElementById('profile-bio').value
        };
        localStorage.setItem('gravity_profile', JSON.stringify(profileData));

        // Update UI headers
        updateProfileUI(profileData);

        // Show feedback
        const btn = profileForm.querySelector('button');
        const originalText = btn.textContent;
        btn.textContent = 'Changes Saved! ✨';
        btn.style.background = 'var(--color-secondary)';
        setTimeout(() => {
            btn.textContent = originalText;
            btn.style.background = '';
        }, 3000);

        addActivity(`Updated profile: ${profileData.firstName} ${profileData.lastName}`, 'primary');
    }

    function loadProfile() {
        const profileData = JSON.parse(localStorage.getItem('gravity_profile'));
        if (profileData) {
            if (document.getElementById('profile-first-name')) document.getElementById('profile-first-name').value = profileData.firstName;
            if (document.getElementById('profile-last-name')) document.getElementById('profile-last-name').value = profileData.lastName;
            if (document.getElementById('profile-email')) document.getElementById('profile-email').value = profileData.email;
            if (document.getElementById('profile-bio')) document.getElementById('profile-bio').value = profileData.bio;
            updateProfileUI(profileData);
        }
    }

    function updateProfileUI(data) {
        const userName = document.querySelector('#user-profile-trigger span');
        const userAvatar = document.querySelector('.avatar');
        const profileAvatarLarge = document.querySelector('.profile-avatar-large');

        if (userName) userName.textContent = `${data.firstName} ${data.lastName}`;
        const initials = (data.firstName.charAt(0) + (data.lastName ? data.lastName.charAt(0) : '')).toUpperCase();
        if (userAvatar) userAvatar.textContent = initials;
        if (profileAvatarLarge) profileAvatarLarge.textContent = initials;
    }

    if (profileForm) {
        profileForm.addEventListener('submit', saveProfile);
    }

    // Initial Load
    loadProfile();

    // Add simple animation to progress bars on load
    setTimeout(() => {
        animateProgressBars();
    }, 500);

    // Global Header Actions
    const globalAddBtn = document.getElementById('global-add-btn');
    const globalAddMenu = document.getElementById('global-add-menu');
    const notificationBtn = document.getElementById('notification-btn');

    if (globalAddBtn) {
        globalAddBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            globalAddMenu.classList.toggle('active');
        });
    }

    if (notificationBtn) {
        notificationBtn.addEventListener('click', () => {
            alert('No new notifications.');
        });
    }

    // Close global dropdown when clicking outside
    window.addEventListener('click', (e) => {
        if (globalAddMenu && !globalAddMenu.contains(e.target) && e.target !== globalAddBtn) {
            globalAddMenu.classList.remove('active');
        }
    });

    // --- Modal Management Logic ---
    const goalModal = document.getElementById('goal-modal');
    let eventModal = document.getElementById('event-modal');
    const closeButtons = document.querySelectorAll('.close-modal');
    const goalForm = document.getElementById('goal-form');
    let eventForm = document.getElementById('event-form');
    const goalsContainer = document.getElementById('goals-container');

    // Load goals from local storage
    let goals = JSON.parse(localStorage.getItem('gravityGoals')) || [];

    // Initial Render
    setTimeout(() => {
        renderGoals();
        updateDashboard();
    }, 100);

    // Close Modals
    closeButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            goalModal.classList.remove('active');
            if (eventModal) eventModal.classList.remove('active');
        });
    });

    window.addEventListener('click', (e) => {
        if (e.target === goalModal) goalModal.classList.remove('active');
        if (e.target === eventModal) eventModal.classList.remove('active');
    });

    // Add New Goal
    if (goalForm) {
        goalForm.addEventListener('submit', (e) => {
            e.preventDefault();

            const title = document.getElementById('goal-title').value;
            const category = document.getElementById('goal-category').value;
            const target = parseInt(document.getElementById('goal-target').value);

            const newGoal = {
                id: Date.now(),
                title,
                category,
                targetHours: target,
                currentHours: 0,
                progress: 0
            };

            goals.push(newGoal);
            saveGoals();
            renderGoals();
            updateDashboard();

            goalForm.reset();
            goalModal.classList.remove('active');
            addActivity(`Created new goal: "${title}"`, 'primary');
        });
    }

    // --- Activity Log Logic ---
    let activities = JSON.parse(localStorage.getItem('gravityActivities')) || [];

    function addActivity(message, type = 'primary') {
        const newActivity = {
            id: Date.now(),
            message,
            type,
            timestamp: new Date().toISOString()
        };
        activities.unshift(newActivity);
        if (activities.length > 20) activities.pop(); // Increased to 20
        localStorage.setItem('gravityActivities', JSON.stringify(activities));
        renderActivities();
    }

    function renderActivities() {
        const activityLog = document.getElementById('activity-log');
        if (!activityLog) return;

        if (activities.length === 0) {
            activityLog.innerHTML = `
                <li style="text-align: center; padding: 2rem; color: var(--color-text-muted); grid-column: 1/-1;">
                    <p>No recent activity. Your progress will appear here!</p>
                </li>
            `;
            return;
        }

        activityLog.innerHTML = '';
        activities.forEach(act => {
            const li = document.createElement('li');
            li.style.cssText = 'display: flex; align-items: center; gap: 1.2rem; padding: 1.2rem; background: rgba(255,255,255,0.02); border-radius: 16px; border: 1px solid var(--glass-border);';

            const timeAgo = getTimeAgo(new Date(act.timestamp));
            const color = act.type === 'primary' ? 'var(--color-primary)' :
                act.type === 'secondary' ? 'var(--color-secondary)' : 'var(--color-accent)';

            li.innerHTML = `
                <div style="width: 12px; height: 12px; border-radius: 50%; background: ${color}; box-shadow: 0 0 15px ${color};"></div>
                <span style="font-size: 1.1rem; color: white;">${act.message}</span>
                <div style="margin-left: auto; display: flex; align-items: center; gap: 1rem;">
                    <span style="font-size: 0.9rem; opacity: 0.6;">${timeAgo}</span>
                    <button class="btn-icon" onclick="deleteActivity(${act.id})" style="width: 28px; height: 28px; font-size: 0.8rem; background: transparent; border: none; color: #ff6b6b; opacity: 0.4; transition: 0.3s;" onmouseover="this.style.opacity=1" onmouseout="this.style.opacity=0.4">
                        <ion-icon name="close-outline"></ion-icon>
                    </button>
                </div>
            `;
            activityLog.appendChild(li);
        });
    }

    window.deleteActivity = (id) => {
        activities = activities.filter(act => act.id !== id);
        localStorage.setItem('gravityActivities', JSON.stringify(activities));
        renderActivities();
    };

    window.clearActivities = () => {
        if (activities.length > 0 && confirm('Clear all recent activities?')) {
            activities = [];
            localStorage.setItem('gravityActivities', JSON.stringify(activities));
            renderActivities();
        }
    };

    function getTimeAgo(date) {
        const seconds = Math.floor((new Date() - date) / 1000);
        if (seconds < 60) return 'Just now';
        const minutes = Math.floor(seconds / 60);
        if (minutes < 60) return `${minutes}m ago`;
        const hours = Math.floor(minutes / 60);
        if (hours < 24) return `${hours}h ago`;
        return date.toLocaleDateString();
    }

    // Initial Activities Render
    setTimeout(renderActivities, 200);

    function saveGoals() {
        localStorage.setItem('gravityGoals', JSON.stringify(goals));
    }

    function renderGoals() {
        if (!goalsContainer) return;
        goalsContainer.innerHTML = '';

        if (goals.length === 0) {
            goalsContainer.innerHTML = `
                <div style="grid-column: 1/-1; text-align: center; padding: 5rem 2rem; color: var(--color-text-muted);">
                    <ion-icon name="rocket-outline" style="font-size: 4rem; opacity: 0.2; margin-bottom: 1rem;"></ion-icon>
                    <p style="font-size: 1.2rem;">Your learning universe is waiting.</p>
                    <p style="font-size: 0.9rem; margin-top: 0.5rem;">Click "New Goal" to get started!</p>
                </div>
            `;
            return;
        }

        goals.forEach(goal => {
            const card = document.createElement('div');
            card.className = 'goal-card glass-panel';
            card.innerHTML = `
                <span class="goal-category">${goal.category}</span>
                <h3 class="goal-title">${goal.title}</h3>
                <div class="progress-container">
                    <div class="progress-fill" style="width: ${goal.progress}%"></div>
                </div>
                <div class="goal-meta">
                    <span>${goal.currentHours} / ${goal.targetHours} Hrs</span>
                    <span>${goal.progress}%</span>
                </div>
                <div style="margin-top: 1rem; display: flex; gap: 0.5rem;">
                    <button class="btn" style="padding: 0.25rem 0.5rem; font-size: 0.8rem; background: rgba(255,255,255,0.1);" onclick="logProgress(${goal.id})">+ 1 Hr</button>
                    <button class="btn" style="padding: 0.25rem 0.5rem; font-size: 0.8rem; background: rgba(255,0,0,0.1); color: #ff6b6b;" onclick="deleteGoal(${goal.id})">Delete</button>
                </div>
            `;
            goalsContainer.appendChild(card);
        });

        // Re-trigger animations for new elements
        setTimeout(animateProgressBars, 100);
    }

    // Expose functions to window for inline onclicks
    window.logProgress = (id) => {
        const goal = goals.find(g => g.id === id);
        if (goal && goal.currentHours < goal.targetHours) {
            goal.currentHours += 1;
            goal.progress = Math.round((goal.currentHours / goal.targetHours) * 100);
            saveGoals();
            renderGoals();
            updateDashboard();
            addActivity(`Logged 1hr for "${goal.title}"`, 'secondary');
        }
    };

    window.deleteGoal = (id) => {
        const goal = goals.find(g => g.id === id);
        if (goal && confirm(`Delete goal "${goal.title}"?`)) {
            const title = goal.title;
            goals = goals.filter(g => g.id !== id);
            saveGoals();
            renderGoals();
            updateDashboard();
            addActivity(`Deleted goal: "${title}"`, 'accent');
        }
    };

    window.clearGoals = () => {
        if (goals.length > 0 && confirm('Delete all learning goals? This cannot be undone.')) {
            goals = [];
            saveGoals();
            renderGoals();
            updateDashboard();
            addActivity(`Cleared all goals`, 'accent');
        }
    };

    function updateDashboard() {
        // Calculate Totals for Dashboard
        const totalGoals = goals.length;
        const totalHours = goals.reduce((acc, curr) => acc + curr.currentHours, 0);
        const avgProgress = totalGoals > 0 ? Math.round(goals.reduce((acc, curr) => acc + curr.progress, 0) / totalGoals) : 0;

        const statProgress = document.getElementById('stat-progress');
        const statProgressBar = document.getElementById('stat-progress-bar');
        const statGoals = document.getElementById('stat-goals');
        const statHours = document.getElementById('stat-hours');

        if (statProgress) statProgress.textContent = avgProgress + '%';
        if (statProgressBar) statProgressBar.style.width = avgProgress + '%';
        if (statGoals) statGoals.textContent = totalGoals;
        if (statHours) statHours.textContent = totalHours;
    }

    function animateProgressBars() {
        const progressFills = document.querySelectorAll('.progress-fill');
        progressFills.forEach(fill => {
            // If width is inline style, use it, else 0
            const finalWidth = fill.style.width || '0%';
            fill.style.width = '0%';
            // Force reflow
            void fill.offsetWidth;
            fill.style.width = finalWidth;
        });
    }


    // --- Resource Library & Global Search Logic ---
    let searchInput = document.getElementById('global-search-input');
    let searchResultsContainer = document.getElementById('search-results-container');
    const filterPills = document.querySelectorAll('.filter-pill');
    let currentFilter = 'all';

    const resources = [];

    // Removed redundant declaration

    // --- Advanced Calendar Logic ---
    const calendarGrid = document.getElementById('calendar-grid');
    const calendarAgenda = document.getElementById('calendar-agenda');
    const calendarSearch = document.getElementById('calendar-event-search');
    eventModal = document.getElementById('event-modal');
    const btnCreateEvent = document.getElementById('btn-create-event');
    eventForm = document.getElementById('event-form');
    let calendarMonthDisplay = document.querySelector('.calendar-main h3');

    // Track current displayed date & view
    let currentDisplayDate = new Date(); // Defaults to today
    let currentView = 'month'; // month, week, day

    // Remove pre-added events, only use localStorage
    let events = JSON.parse(localStorage.getItem('gravityEvents')) || [];

    if (calendarGrid) {
        renderCalendar();
        renderAgenda();
        setupCalendarNav();
        setupViewToggles();
    }

    function setupViewToggles() {
        const toggles = document.querySelectorAll('.btn-view');
        toggles.forEach(btn => {
            btn.onclick = () => {
                toggles.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                currentView = btn.getAttribute('data-view');
                renderCalendar();
            };
        });
    }

    function setupCalendarNav() {
        const prevBtn = document.getElementById('btn-prev');
        const nextBtn = document.getElementById('btn-next');
        const todayBtn = document.getElementById('btn-today');

        if (prevBtn) {
            prevBtn.onclick = () => {
                if (currentView === 'month') currentDisplayDate.setMonth(currentDisplayDate.getMonth() - 1);
                else if (currentView === 'week') currentDisplayDate.setDate(currentDisplayDate.getDate() - 7);
                else currentDisplayDate.setDate(currentDisplayDate.getDate() - 1);
                renderCalendar();
            };
        }
        if (nextBtn) {
            nextBtn.onclick = () => {
                if (currentView === 'month') currentDisplayDate.setMonth(currentDisplayDate.getMonth() + 1);
                else if (currentView === 'week') currentDisplayDate.setDate(currentDisplayDate.getDate() + 7);
                else currentDisplayDate.setDate(currentDisplayDate.getDate() + 1);
                renderCalendar();
            };
        }
        if (todayBtn) {
            todayBtn.onclick = () => {
                currentDisplayDate = new Date();
                renderCalendar();
            };
        }

        // Month/Year Jump
        if (calendarMonthDisplay) {
            calendarMonthDisplay.style.cursor = 'pointer';
            calendarMonthDisplay.title = 'Jump to Date';
            calendarMonthDisplay.onclick = () => {
                const val = prompt("Enter Month and Year (e.g., March 2026):");
                if (val) {
                    const parsed = new Date(val);
                    if (!isNaN(parsed)) {
                        currentDisplayDate = parsed;
                        renderCalendar();
                    }
                }
            };
        }
    }

    if (calendarSearch) {
        calendarSearch.addEventListener('input', (e) => {
            renderCalendar(e.target.value.toLowerCase());
            renderAgenda(e.target.value.toLowerCase());
        });
    }

    if (btnCreateEvent) {
        btnCreateEvent.addEventListener('click', () => {
            // Set default date in modal to current display month/day
            document.getElementById('event-date').value = currentDisplayDate.toISOString().split('T')[0];
            eventModal.classList.add('active');
        });
    }

    if (eventForm) {
        eventForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const newEvent = {
                id: Date.now(),
                title: document.getElementById('event-title').value,
                date: document.getElementById('event-date').value,
                time: document.getElementById('event-time').value,
                type: document.getElementById('event-type').value,
                desc: document.getElementById('event-desc').value,
                reminder: document.getElementById('event-reminder').checked
            };
            events.push(newEvent);
            localStorage.setItem('gravityEvents', JSON.stringify(events));
            renderCalendar();
            renderAgenda();
            eventForm.reset();
            eventModal.classList.remove('active');
            addActivity(`Scheduled event: "${newEvent.title}"`, 'primary');
        });
    }

    function renderAgenda(query = '') {
        if (!calendarAgenda) return;
        calendarAgenda.innerHTML = '';

        const sorted = [...events].sort((a, b) => new Date(a.date + 'T' + a.time) - new Date(b.date + 'T' + b.time));
        const filtered = query ? sorted.filter(e => e.title.toLowerCase().includes(query)) : sorted;

        if (filtered.length === 0) {
            calendarAgenda.innerHTML = '<p style="font-size:0.8rem; color:var(--color-text-muted);">No upcoming events.</p>';
            return;
        }

        filtered.slice(0, 5).forEach(evt => {
            const item = document.createElement('div');
            item.className = 'glass-panel';
            item.style.fontSize = '0.8rem';
            item.style.padding = '0.5rem';
            item.style.borderLeft = `2px solid var(--color-${evt.type === 'Learning Path' ? 'primary' : evt.type === 'Sessions' ? 'secondary' : 'accent'})`;
            item.style.background = 'rgba(255,255,255,0.02)';
            item.style.borderRadius = '0 4px 4px 0';

            const eventDate = new Date(evt.date + 'T00:00:00');
            const dateStr = eventDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

            item.innerHTML = `
                <div style="font-weight: bold;">${evt.title}</div>
                <div style="color: var(--color-text-muted); font-size: 0.7rem;">${dateStr} • ${evt.time}</div>
            `;
            calendarAgenda.appendChild(item);
        });
    }

    function renderCalendar(query = '') {
        if (!calendarGrid) return;
        calendarGrid.innerHTML = '';
        const gridHeader = document.querySelector('.calendar-grid-header');

        // Update Header Title
        if (calendarMonthDisplay) {
            if (currentView === 'month') {
                calendarMonthDisplay.textContent = currentDisplayDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
                gridHeader.style.display = 'grid';
                calendarGrid.style.gridTemplateColumns = 'repeat(7, 1fr)';
            } else if (currentView === 'week') {
                const startOfWeek = new Date(currentDisplayDate);
                startOfWeek.setDate(currentDisplayDate.getDate() - currentDisplayDate.getDay());
                const endOfWeek = new Date(startOfWeek);
                endOfWeek.setDate(startOfWeek.getDate() + 6);
                calendarMonthDisplay.textContent = `${startOfWeek.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${endOfWeek.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
                gridHeader.style.display = 'grid';
                calendarGrid.style.gridTemplateColumns = 'repeat(7, 1fr)';
            } else {
                calendarMonthDisplay.textContent = currentDisplayDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
                gridHeader.style.display = 'none';
                calendarGrid.style.gridTemplateColumns = '1fr';
            }
        }

        if (currentView === 'month') renderMonthView(query);
        else if (currentView === 'week') renderWeekView(query);
        else renderDayView(query);
    }

    function renderMonthView(query) {
        const year = currentDisplayDate.getFullYear();
        const month = currentDisplayDate.getMonth();
        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();

        for (let i = 0; i < firstDay; i++) {
            const empty = document.createElement('div');
            empty.className = 'calendar-day';
            empty.style.opacity = '0.1';
            calendarGrid.appendChild(empty);
        }

        for (let d = 1; d <= daysInMonth; d++) {
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            const day = createDayElement(d, dateStr, query);
            calendarGrid.appendChild(day);
        }
    }

    function renderWeekView(query) {
        const startOfWeek = new Date(currentDisplayDate);
        startOfWeek.setDate(currentDisplayDate.getDate() - currentDisplayDate.getDay());

        for (let i = 0; i < 7; i++) {
            const d = new Date(startOfWeek);
            d.setDate(startOfWeek.getDate() + i);
            const dateStr = d.toISOString().split('T')[0];
            const day = createDayElement(d.getDate(), dateStr, query);
            day.style.minHeight = '300px';
            calendarGrid.appendChild(day);
        }
    }

    function renderDayView(query) {
        const dateStr = currentDisplayDate.toISOString().split('T')[0];
        const day = createDayElement(currentDisplayDate.getDate(), dateStr, query);
        day.style.minHeight = '500px';
        calendarGrid.appendChild(day);
    }

    function createDayElement(dayNum, dateStr, query) {
        const day = document.createElement('div');
        day.className = 'calendar-day';
        const today = new Date().toISOString().split('T')[0];
        if (dateStr === today) day.classList.add('today');

        day.innerHTML = `<span style="display:inline-block; margin-bottom:0.5rem;">${dayNum}</span>`;
        const dayEvents = events.filter(e => e.date === dateStr);
        const filtered = query ? dayEvents.filter(e => e.title.toLowerCase().includes(query)) : dayEvents;

        filtered.forEach(evt => {
            const typeClass = evt.type === 'Learning Path' ? 'event-learning' :
                evt.type === 'Sessions' ? 'event-session' : 'event-collab';

            const eventEl = document.createElement('div');
            eventEl.className = `calendar-event ${typeClass}`;
            eventEl.innerHTML = `<b>${evt.time}</b> ${evt.title}`;
            setupEventInteractions(eventEl, evt);
            day.appendChild(eventEl);
        });
        return day;
    }

    function setupEventInteractions(el, evt) {
        el.onmouseenter = (e) => {
            const popover = document.getElementById('event-popover');
            if (popover) {
                popover.innerHTML = `
                    <div style="font-weight:800; color:var(--color-primary); margin-bottom:0.5rem;">${evt.title}</div>
                    <div style="font-size:0.8rem; margin-bottom:1rem; opacity:0.8;">${evt.desc || 'Scheduled learning session.'}</div>
                    <div style="display:flex; justify-content:space-between; font-size:0.75rem; color:var(--color-secondary);">
                        <span><ion-icon name="time-outline"></ion-icon> ${evt.time}</span>
                        <span><ion-icon name="apps-outline"></ion-icon> ${evt.type}</span>
                    </div>
                `;
                popover.classList.add('active');
                popover.style.left = (e.pageX + 20) + 'px';
                popover.style.top = (e.pageY - 20) + 'px';
            }
        };

        el.onmouseleave = () => {
            const popover = document.getElementById('event-popover');
            if (popover) popover.classList.remove('active');
        };

        el.onclick = (e) => {
            e.stopPropagation();
            if (confirm(`Delete activity: "${evt.title}"?`)) {
                events = events.filter(ev => ev.id !== evt.id);
                renderCalendar();
                renderAgenda();
                addActivity(`Removed activity: "${evt.title}"`, 'accent');
            }
        };
    }

    // --- AI Coach Logic ---
    const aiInput = document.getElementById('ai-input');
    const sendBtn = document.getElementById('send-btn');
    const chatMessages = document.getElementById('chat-messages');

    if (sendBtn && aiInput) {
        sendBtn.addEventListener('click', sendMessage);
        aiInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') sendMessage();
        });
    }

    function sendMessage() {
        const text = aiInput.value.trim();
        if (!text) return;

        // User Message
        addMessage(text, 'user');
        aiInput.value = '';

        // Typing Indicator
        const typingDiv = document.createElement('div');
        typingDiv.className = 'glass-panel ai-msg typing-indicator';
        typingDiv.style.cssText = 'align-self: flex-start; max-width: 80%; padding: 1rem; background: rgba(100, 100, 255, 0.05); border-bottom-left-radius: 0;';
        typingDiv.innerHTML = '<p style="font-style: italic; opacity: 0.6;">AI Coach is thinking...</p>';
        chatMessages.appendChild(typingDiv);
        chatMessages.scrollTop = chatMessages.scrollHeight;

        // Simulate AI Thinking
        setTimeout(() => {
            typingDiv.remove();
            const response = getAIResponse(text);
            addMessage(response, 'ai');
        }, 1500);
    }

    function addMessage(text, type) {
        const div = document.createElement('div');
        div.className = `glass-panel ${type === 'ai' ? 'ai-msg' : 'user-msg'}`;
        div.style.alignSelf = type === 'ai' ? 'flex-start' : 'flex-end';
        div.style.maxWidth = '85%';
        div.style.padding = '1.5rem';
        div.style.lineHeight = '1.7';
        div.style.background = type === 'ai' ? 'rgba(100, 100, 255, 0.08)' : 'rgba(255, 255, 255, 0.05)';
        if (type === 'ai') div.style.borderBottomLeftRadius = '0';
        else div.style.borderBottomRightRadius = '0';

        // Advanced AI Formatting (Markdown-lite)
        let formattedText = text
            // 1. Code Blocks (```language ... ```)
            .replace(/```([\s\S]*?)```/g, (match, content) => {
                const parts = content.split('\n');
                const lang = parts[0].trim() || 'javascript';
                const code = parts.slice(1).join('\n').trim();
                return `<div class="code-block">
                    <div class="code-header">
                        <span>${lang.toUpperCase()}</span>
                        <button class="copy-btn" onclick="copyToClipboard(this)">Copy</button>
                    </div>
                    <pre><code>${code}</code></pre>
                </div>`;
            })
            // 2. Bold headers (### Header)
            .replace(/### (.*)/g, '<h4 style="color:var(--color-primary); margin: 1.5rem 0 0.8rem 0; font-size: 1.2rem;">$1</h4>')
            // 3. Bold text (**text**)
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            // 4. Bullet lists (- item)
            .replace(/^- (.*)/gm, '<li>$1</li>')
            // 5. Wrap lists in <ul> (Multi-line bullet points)
            .replace(/(<li>.*<\/li>)/gms, '<ul>$1</ul>')
            // 6. Newlines
            .replace(/\n(?!<li|<\/ul|<\/div|<pre)/g, '<br>');

        div.innerHTML = `<div class="msg-content">${formattedText}</div>`;
        chatMessages.appendChild(div);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    window.copyToClipboard = (btn) => {
        const code = btn.closest('.code-block').querySelector('code').innerText;
        navigator.clipboard.writeText(code).then(() => {
            btn.innerText = 'Copied!';
            setTimeout(() => btn.innerText = 'Copy', 2000);
        });
    };

    const KNOWLEDGE_BASE = {
        reactjs: {
            path: `### Phase 1: The Core Fundamentals (Week 1)
- **JSX**: Syntax that looks like HTML but is JavaScript.
- **Components**: Functional vs Class components (Focus on Functional!).
- **Props**: How to pass data from parent to child.

### Phase 2: Mastering Hooks (Week 2)
- **useState**: Managing local component state.
- **useEffect**: Handling side effects like API calls or timers.
- **Rules of Hooks**: Don't call hooks inside loops or conditions.

### Phase 3: Advanced State & Context (Week 3)
- **Context API**: Managing global state without "prop drilling".
- **useReducer**: For complex state logic.
- **Custom Hooks**: Reusing logic across components.

### Phase 4: Modern Toolkit (Week 4)
- **React Router**: For multi-page navigation.
- **Performance**: useMemo, useCallback, and Memoization.
- **Fetching**: Using TanStack Query (React Query).`,
            example: `\`\`\`javascript
// A simple React Counter Component
import { useState } from 'react';

function Counter() {
  const [count, setCount] = useState(0);

  return (
    <div>
      <p>You clicked {count} times</p>
      <button onClick={() => setCount(count + 1)}>
        Click me
      </button>
    </div>
  );
}
export default Counter;
\`\`\``
        },
        productivity: {
            tip: "Use the **Pomodoro Technique**: 25 minutes of deep work followed by a 5-minute break. After 4 sessions, take a longer 30-minute break."
        }
    };

    function getAIResponse(query) {
        const q = query.toLowerCase();

        // 1. Check for ReactJS path specifically
        if (q.includes('reactjs') && (q.includes('path') || q.includes('curriculum') || q.includes('learn'))) {
            return `I've defined a structured **ReactJS Mastery Path** for you! \n\n${KNOWLEDGE_BASE.reactjs.path} \n\n**PRO TIP:** Start by building a simple "To-Do" list to practice Phases 1 and 2. Would you like a code example for a React component?`;
        }

        if (q.includes('reactjs') && (q.includes('example') || q.includes('code'))) {
            return `Here is a foundational example of a **React Functional Component** using the \`useState\` hook: \n\n${KNOWLEDGE_BASE.reactjs.example} \n\nThis simple counter demonstrates **State** and **Event Handling**, two of React's most important concepts.`;
        }

        // 2. Analysis Context: Goals & Progress
        const progressKeywords = ['progress', 'how am i doing', 'status', 'summary', 'weekly'];
        const goalKeywords = ['goal', 'next', 'priority', 'what should i do', 'recommend'];
        const explainKeywords = ['explain', 'what is', 'how does', 'concept', 'learn'];

        const totalGoals = goals.length;
        const lowProgressGoal = [...goals].sort((a, b) => a.progress - b.progress)[0];

        if (progressKeywords.some(k => q.includes(k))) {
            const avgProgress = totalGoals > 0 ? Math.round(goals.reduce((acc, curr) => acc + curr.progress, 0) / totalGoals) : 0;
            let response = `Your overall progress is currently at **${avgProgress}%**. \n\n`;
            if (lowProgressGoal) response += `Focus area: **"${lowProgressGoal.title}"** (${lowProgressGoal.progress}%). `;
            return response;
        }

        if (goalKeywords.some(k => q.includes(k))) {
            if (totalGoals === 0) return "You haven't set any goals yet! Try adding **'Master ReactJS'** as your first goal.";
            return `Based on your path, focus on **"${lowProgressGoal.title}"** today. \n\n**Plan:** Dedicate 1 hour to focused study, then build a small prototype.`;
        }

        if (explainKeywords.some(k => q.includes(k))) {
            return `### Strategic Explanation \n\nWhen exploring new concepts, try the **First Principles** approach: strip the concept down to its most basic truths. \n\n**Example:** A "Database" is just a high-speed filing cabinet. A "Function" is just a reusable machine that takes an input and produces an output. \n\nWould you like more examples or a breakdown of a specific technology?`;
        }

        if (q.includes('productivity') || q.includes('focus')) {
            return `To boost your productivity, ${KNOWLEDGE_BASE.productivity.tip}`;
        }

        return "I'm ready to help! Ask me about **ReactJS**, your **Learning Path**, or for **Code Examples**. I'm watching your progress and here to guide you to mastery.";
    }

    // --- Logout Logic ---
    window.logout = () => {
        if (confirm('Are you sure you want to logout?')) {
            localStorage.removeItem('gravity_isLoggedIn');
            localStorage.removeItem('gravity_userRole');
            window.location.href = 'login.html';
        }
    };

    // filterPills and currentFilter are already declared above
    if (filterPills) {
        filterPills.forEach(pill => {
            pill.addEventListener('click', () => {
                filterPills.forEach(p => p.classList.remove('active'));
                pill.classList.add('active');
                currentFilter = pill.getAttribute('data-filter');
                renderSearchResults(searchInput.value);
            });
        });
    }

    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            renderSearchResults(e.target.value);
        });

        // Keyboard shortcuts
        searchInput.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                searchInput.value = '';
                renderSearchResults('');
                searchInput.blur();
            }
            if (e.key === 'Enter') {
                handleSearchAction();
            }
        });

        // New Direct Google Button
        const directGoogleBtn = document.getElementById('direct-google-btn');
        if (directGoogleBtn) {
            directGoogleBtn.addEventListener('click', () => {
                const query = searchInput.value.trim();
                if (query) {
                    searchGoogle(query);
                } else {
                    searchInput.focus();
                }
            });
        }
    }

    function handleSearchAction() {
        const query = searchInput.value.trim();
        if (!query) return;

        if (currentFilter === 'web') {
            searchGoogle(query);
        } else {
            renderSearchResults(query);
        }
    }

    function searchGoogle(query) {
        window.open(`https://www.google.com/search?q=${encodeURIComponent(query)}`, '_blank');
        addActivity(`Searched web for: "${query}"`, 'secondary');
    }

    window.renderSearchResults = function (query) {
        if (!searchResultsContainer) return;
        searchResultsContainer.innerHTML = '';
        const q = query.toLowerCase();

        // 1. Filter Goals
        const matchedGoals = (currentFilter === 'all' || currentFilter === 'goals')
            ? goals.filter(g => g.title.toLowerCase().includes(q) || g.category.toLowerCase().includes(q))
            : [];

        // 2. Filter Local Resources
        const matchedResources = (currentFilter === 'all' || currentFilter === 'library')
            ? resources.filter(r => r.title.toLowerCase().includes(q) || r.category.toLowerCase().includes(q))
            : [];

        // 3. Simulated Web Results
        let webResults = [];
        if ((currentFilter === 'all' || currentFilter === 'web') && q.length > 2) {
            webResults = [
                { title: `Advanced Guide to ${query}`, type: 'Detailed Guide', author: 'Expert Author', icon: 'book-outline', category: 'Deep Dive' },
                { title: `Interactive Course: ${query}`, type: 'Course', author: 'Academy', icon: 'school-outline', category: 'Learning' },
                { title: `Documentation: ${query}`, type: 'Official', author: 'Docs', icon: 'document-text-outline', category: 'Reference' }
            ];
        }

        // --- Render ---
        if (q === '' && currentFilter === 'all') {
            addSectionTitle('Discover Your Paths');
            resources.slice(0, 3).forEach(res => searchResultsContainer.appendChild(createResourceCard(res)));
            return;
        }

        if (matchedGoals.length > 0) {
            addSectionTitle('Your Progress');
            matchedGoals.forEach(goal => {
                const card = document.createElement('div');
                card.className = 'goal-card glass-panel';
                card.style.borderLeft = '4px solid var(--color-primary)';
                card.innerHTML = `
                   <div style="display:flex; justify-content:space-between; align-items:start;">
                       <h3 class="goal-title">${goal.title}</h3>
                       <span class="goal-category">${goal.category}</span>
                   </div>
                   <div class="progress-container" style="margin: 1rem 0;">
                       <div class="progress-fill" style="width: ${goal.progress}%"></div>
                   </div>
                   <div style="font-size: 0.85rem; color: var(--color-text-muted);">Current Progress: <b>${goal.progress}%</b></div>
                `;
                searchResultsContainer.appendChild(card);
            });
        }

        if (matchedResources.length > 0) {
            if (q !== '') addSectionTitle('Library Highlights');
            matchedResources.forEach(res => searchResultsContainer.appendChild(createResourceCard(res)));
        }

        if (webResults.length > 0) {
            addSectionTitle('Global Discoveries');
            webResults.forEach(res => {
                const card = createResourceCard(res);
                card.style.background = 'rgba(6, 182, 212, 0.05)';
                card.style.borderColor = 'rgba(6, 182, 212, 0.2)';
                card.onclick = () => searchGoogle(res.title);
                searchResultsContainer.appendChild(card);
            });
        }

        if (matchedGoals.length === 0 && matchedResources.length === 0 && webResults.length === 0 && q !== '') {
            searchResultsContainer.innerHTML = `<div style="grid-column: 1/-1; text-align: center; color: var(--color-text-muted); padding: 4rem;">
                <ion-icon name="search-outline" style="font-size: 3rem; opacity: 0.1;"></ion-icon>
                <p style="margin-top: 1rem;">No matching knowledge found for "${query}"</p>
            </div>`;
        }
    }

    function addSectionTitle(title) {
        const div = document.createElement('div');
        div.className = 'search-section-title';
        div.textContent = title;
        searchResultsContainer.appendChild(div);
    }

    // --- Reminder System ---
    setInterval(checkReminders, 60000); // Check every minute

    function checkReminders() {
        const now = new Date();
        events.forEach(evt => {
            if (!evt.reminder) return;
            const eventTime = new Date(`${evt.date}T${evt.time}`);
            const diff = (eventTime - now) / 60000; // minutes

            if (diff > 0 && diff <= 10 && !evt.notified) {
                alert(`Reminder: "${evt.title}" is starting in ${Math.round(diff)} minutes!`);
                evt.notified = true; // Prevent multiple alerts
            }
        });
    }

    function createResourceCard(res) {
        const card = document.createElement('div');
        card.className = 'resource-card glass-panel';
        card.innerHTML = `
            <span class="resource-type">${res.type}</span>
            <h3 class="resource-title">${res.title}</h3>
            <p class="resource-desc">${res.category} resource curated by ${res.author}.</p>
            <div class="resource-meta">
                <div style="display: flex; align-items: center; gap: 0.5rem;">
                    <ion-icon name="${res.icon}"></ion-icon>
                    <span>${res.author}</span>
                </div>
            </div>
        `;
        return card;
    }

    // --- Developer Data Manager Logic ---
    const rawEditor = document.getElementById('raw-database-editor');

    window.renderDataManager = function () {
        if (!rawEditor) return;
        const fullData = {
            goals: JSON.parse(localStorage.getItem('gravityGoals')) || [],
            activities: JSON.parse(localStorage.getItem('gravityActivities')) || [],
            events: JSON.parse(localStorage.getItem('gravityEvents')) || [],
            profile: JSON.parse(localStorage.getItem('gravity_profile')) || {}
        };
        rawEditor.value = JSON.stringify(fullData, null, 4);
    };

    window.saveRawDatabase = function () {
        try {
            const data = JSON.parse(rawEditor.value);
            localStorage.setItem('gravityGoals', JSON.stringify(data.goals || []));
            localStorage.setItem('gravityActivities', JSON.stringify(data.activities || []));
            localStorage.setItem('gravityEvents', JSON.stringify(data.events || []));
            localStorage.setItem('gravity_profile', JSON.stringify(data.profile || {}));

            alert('Database updated successfully! Reloading to apply changes...');
            window.location.reload();
        } catch (e) {
            alert('Invalid JSON format. Please check your syntax.\nError: ' + e.message);
        }
    };

    window.resetDatabase = function () {
        if (confirm('CRITICAL: This will wipe all your custom data and restore defaults. Proceed?')) {
            localStorage.removeItem('gravityGoals');
            localStorage.removeItem('gravityActivities');
            localStorage.removeItem('gravityEvents');
            localStorage.removeItem('gravity-calendar-events'); // Just in case
            localStorage.removeItem('gravity_profile');
            alert('Database reset. Reloading...');
            window.location.reload();
        }
    };
});
