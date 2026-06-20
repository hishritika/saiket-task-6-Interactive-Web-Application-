/**
 * ACHIEVO - Premium Productivity Dashboard Logic
 * Advanced Features: XP Gamification, Streak Logs, Task Search/Sort, Pinned Notes, Multi-color Notes, 3 Charts
 */

// --- 1. STATE MANAGEMENT ---
let state = {
    tasks: [],
    notes: [],
    goalTarget: 5,
    pomodoro: {
        timeRemaining: 1500, // 25 mins
        totalDuration: 1500,
        isActive: false,
        isPaused: false,
        currentPreset: 25,
        phase: 'Focus',
        sessionsCompleted: 6
    },
    // Gamification
    xp: 150,
    level: 2,
    streak: 7,
    goalTargetsCleared: 2,
    unlockedBadges: [],
    lastActionTimestamp: null,
    weeklyCompletions: [3, 5, 4, 6, 2, 4, 1], // Mon-Sun completion logs
    
    // UI Helpers
    theme: 'light',
    activeFilter: 'all',
    taskSearchQuery: '',
    taskSortOrder: 'date-new',
    noteSearchQuery: '',
    selectedNoteColor: '#FFFFFF',
    isNotePinned: false,
    
    // Focus Stats
    focusMinutesToday: 150,
    focusHoursWeekly: 12.5
};

const TIMER_CIRCUMFERENCE = 2 * Math.PI * 95; // 596.90
let timerInterval = null;

// Chart.js References
let completionChart = null;
let categoryChart = null;
let weeklyTrendChart = null;

// --- 2. LOCAL STORAGE PERSISTENCE ---
const STORAGE_KEY = 'achievo_premium_state_v2';

function saveStateToStorage() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function loadStateFromStorage() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
        try {
            const parsed = JSON.parse(saved);
            state = { ...state, ...parsed };
            // Ensure running timer is reset to a safe state on reload
            state.pomodoro.isActive = false;
            state.pomodoro.isPaused = false;
            state.pomodoro.timeRemaining = state.pomodoro.currentPreset * 60;
            state.pomodoro.totalDuration = state.pomodoro.currentPreset * 60;
        } catch (e) {
            console.error('Failed to parse premium app state from storage, using defaults.', e);
        }
    } else {
        // Load stunning initial mock data for immediate SaaS layout rendering
        loadInitialMockData();
    }
}

function loadInitialMockData() {
    state.tasks = [
        { id: 1681800000000, name: 'Prepare Study Plan for Semester', category: 'Study', priority: 'High', completed: true },
        { id: 1681800000001, name: 'Practice Interview Coding Challenges', category: 'Internship', priority: 'Medium', completed: false },
        { id: 1681800000002, name: 'Draft Architecture Diagram for Project', category: 'Projects', priority: 'High', completed: false },
        { id: 1681800000003, name: 'Evening Jog & Cardio', category: 'Health', priority: 'Low', completed: true }
    ];
    state.notes = [
        { id: 1681800000004, content: 'Remember to check the Linear guidelines for SaaS borders and shadows.', date: 'Jun 18, 2026', color: '#F3E8FF', pinned: true },
        { id: 1681800000005, content: 'Algorithms and Data Structures mid-term covers Chapters 3-7.', date: 'Jun 17, 2026', color: '#FEF3C7', pinned: false }
    ];
    state.unlockedBadges = ['badge-streak-master'];
    state.lastActionTimestamp = Date.now();
}

// --- 3. DOM ELEMENTS ---
const elements = {
    // Theme
    themeToggle: document.getElementById('theme-toggle'),
    themeIconDark: document.querySelector('.theme-icon-dark'),
    themeIconLight: document.querySelector('.theme-icon-light'),
    
    // Navbar
    menuToggle: document.getElementById('menu-toggle'),
    mobileMenu: document.getElementById('mobile-menu'),
    launchAppBtn: document.getElementById('launch-app-btn'),
    mobileLaunchBtn: document.getElementById('mobile-launch-btn'),
    
    // Hero Section Actions & Stats
    heroTitle: document.getElementById('hero-title'),
    heroGetStarted: document.getElementById('hero-get-started'),
    heroViewAnalytics: document.getElementById('hero-view-analytics'),
    heroStreakVal: document.getElementById('hero-streak-val'),
    heroFocusVal: document.getElementById('hero-focus-val'),
    heroLevelVal: document.getElementById('hero-level-val'),
    heroGoalRing: document.getElementById('hero-goal-ring'),
    heroProgressVal: document.getElementById('hero-progress-val'),
    
    // Dashboard Core Stats
    statsTotalTasks: document.getElementById('stats-total-tasks'),
    statsCompletedTasks: document.getElementById('stats-completed-tasks'),
    statsFocusSessions: document.getElementById('stats-focus-sessions'),
    statsProductivity: document.getElementById('stats-productivity'),
    
    // Gamification
    streakCountText: document.getElementById('streak-count-text'),
    userLevelBadge: document.getElementById('user-level-badge'),
    xpProgressText: document.getElementById('xp-progress-text'),
    xpBarInner: document.getElementById('xp-bar-inner'),
    badges: {
        taskCrusher: document.getElementById('badge-task-crusher'),
        focusChampion: document.getElementById('badge-focus-champion'),
        streakMaster: document.getElementById('badge-streak-master'),
        goalGetter: document.getElementById('badge-goal-getter')
    },
    
    // Task Manager
    taskForm: document.getElementById('task-form'),
    taskNameInput: document.getElementById('task-name'),
    taskCategorySelect: document.getElementById('task-category'),
    taskPrioritySelect: document.getElementById('task-priority'),
    taskSearch: document.getElementById('task-search'),
    taskSort: document.getElementById('task-sort'),
    taskList: document.getElementById('task-list'),
    taskListEmpty: document.getElementById('task-list-empty'),
    filterBtns: document.querySelectorAll('.filter-btn'),
    
    // Goal Tracker
    goalTargetInput: document.getElementById('goal-target'),
    goalProgressText: document.getElementById('goal-progress-text'),
    goalProgressBar: document.getElementById('goal-progress-bar'),
    goalCongratsMsg: document.getElementById('goal-congrats-msg'),
    
    // Pomodoro Focus Timer
    timerDisplay: document.getElementById('timer-display'),
    timerStatus: document.getElementById('timer-status'),
    timerProgress: document.getElementById('timer-progress'),
    timerStartBtn: document.getElementById('timer-start'),
    timerPauseBtn: document.getElementById('timer-pause'),
    timerResetBtn: document.getElementById('timer-reset'),
    timerPresets: document.querySelectorAll('.preset-btn'),
    sessionCountBadge: document.getElementById('session-count'),
    focusTimeToday: document.getElementById('focus-time-today'),
    focusWeeklyHours: document.getElementById('focus-weekly-hours'),
    
    // Quick Notes
    noteForm: document.getElementById('note-form'),
    noteInput: document.getElementById('note-input'),
    noteSearch: document.getElementById('note-search'),
    notePinToggle: document.getElementById('note-pin-toggle'),
    colorDots: document.querySelectorAll('.note-color-selectors .color-dot'),
    notesGrid: document.getElementById('notes-grid'),
    notesEmpty: document.getElementById('notes-empty'),
    
    // Modal Overlay
    levelUpModal: document.getElementById('level-up-modal'),
    levelUpText: document.getElementById('level-up-text'),
    levelUpClose: document.getElementById('level-up-close')
};

// --- 4. TIME OF DAY GREETINGS ---
function updateGreeting() {
    const hours = new Date().getHours();
    let greeting = 'Good Morning';
    if (hours >= 12 && hours < 18) greeting = 'Good Afternoon';
    else if (hours >= 18) greeting = 'Good Evening';
    
    elements.heroTitle.textContent = `${greeting}, Achiever`;
}

// --- 5. THEME SWITCHER ---
function initTheme() {
    if (state.theme === 'dark') {
        document.body.classList.add('dark-mode');
        elements.themeIconDark.style.display = 'none';
        elements.themeIconLight.style.display = 'block';
    } else {
        document.body.classList.remove('dark-mode');
        elements.themeIconDark.style.display = 'block';
        elements.themeIconLight.style.display = 'none';
    }
}

function toggleTheme() {
    state.theme = state.theme === 'light' ? 'dark' : 'light';
    saveStateToStorage();
    initTheme();
    updateChartsTheme();
}

// --- 6. GAMIFICATION ENGINE (XP, LEVELS, BADGES, STREAKS) ---
function addXP(amount) {
    state.xp += amount;
    
    // Level calculation: 100 XP per level
    const newLevel = Math.floor(state.xp / 100) + 1;
    if (newLevel > state.level) {
        state.level = newLevel;
        triggerLevelUpCelebration(newLevel);
    }
    
    saveStateToStorage();
    updateGamificationUI();
}

function updateStreak() {
    const today = new Date().toDateString();
    const lastAction = state.lastActionTimestamp ? new Date(state.lastActionTimestamp).toDateString() : null;
    
    if (lastAction !== today) {
        if (lastAction) {
            const diffTime = Math.abs(new Date(today) - new Date(lastAction));
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            
            if (diffDays === 1) {
                // Consecutive day
                state.streak++;
            } else if (diffDays > 1) {
                // Streak broken
                state.streak = 1;
            }
        } else {
            // First ever action
            state.streak = 1;
        }
        state.lastActionTimestamp = Date.now();
        saveStateToStorage();
    }
}

function checkBadges() {
    const completedTasks = state.tasks.filter(t => t.completed).length;
    const sessions = state.pomodoro.sessionsCompleted;
    
    let unlockedAny = false;
    const unlock = (badgeId) => {
        if (!state.unlockedBadges.includes(badgeId)) {
            state.unlockedBadges.push(badgeId);
            unlockedAny = true;
        }
    };
    
    // 1. Task Crusher: Complete 10 tasks
    if (completedTasks >= 10) unlock('badge-task-crusher');
    
    // 2. Focus Champion: Complete 3 Focus Sessions
    if (sessions >= 3) unlock('badge-focus-champion');
    
    // 3. Streak Master: Achieve a 3-day streak
    if (state.streak >= 3) unlock('badge-streak-master');
    
    // 4. Goal Getter: Reach daily task goal 3 times
    if (state.goalTargetsCleared >= 3) unlock('badge-goal-getter');
    
    if (unlockedAny) {
        saveStateToStorage();
        updateGamificationUI();
    }
}

function updateGamificationUI() {
    // Top-level stats
    elements.streakCountText.textContent = `${state.streak} Day Streak`;
    
    const levelTitle = getLevelTitle(state.level);
    elements.userLevelBadge.textContent = `Level ${state.level}: ${levelTitle}`;
    
    // Level progress bar calculations
    const levelBaseXP = (state.level - 1) * 100;
    const currentLevelXP = state.xp - levelBaseXP;
    const targetLevelXP = 100; // 100 XP increment per level
    
    elements.xpProgressText.textContent = `${currentLevelXP} / ${targetLevelXP} XP`;
    const xpPercent = Math.min((currentLevelXP / targetLevelXP) * 100, 100);
    elements.xpBarInner.style.width = `${xpPercent}%`;
    
    // Hero floating widgets
    elements.heroStreakVal.textContent = `${state.streak} Days`;
    elements.heroFocusVal.textContent = `${state.focusHoursWeekly.toFixed(1)} hrs`;
    elements.heroLevelVal.textContent = `Level ${state.level}`;
    
    // Badge grid update
    Object.keys(elements.badges).forEach(key => {
        const badgeElement = elements.badges[key];
        const badgeId = badgeElement.id;
        if (state.unlockedBadges.includes(badgeId)) {
            badgeElement.classList.remove('locked');
            badgeElement.classList.add('unlocked');
        } else {
            badgeElement.classList.remove('unlocked');
            badgeElement.classList.add('locked');
        }
    });
}

function getLevelTitle(level) {
    if (level < 2) return 'Beginner';
    if (level < 3) return 'Consistent';
    if (level < 5) return 'Focus Master';
    return 'Hyperproductive Scholar';
}

function triggerLevelUpCelebration(newLevel) {
    elements.levelUpText.textContent = `You've reached Level ${newLevel}!`;
    elements.levelUpModal.style.display = 'flex';
    playLevelUpChime();
}

function playLevelUpChime() {
    try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const now = audioCtx.currentTime;
        const notes = [261.63, 329.63, 392.00, 523.25]; // C4 -> E4 -> G4 -> C5
        
        notes.forEach((freq, idx) => {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now + idx * 0.12);
            
            gain.gain.setValueAtTime(0, now + idx * 0.12);
            gain.gain.linearRampToValueAtTime(0.2, now + idx * 0.12 + 0.03);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.12 + 0.4);
            
            osc.start(now + idx * 0.12);
            osc.stop(now + idx * 0.12 + 0.45);
        });
    } catch (e) {
        console.warn('Audio Level Up Blocked', e);
    }
}

// --- 7. STATISTICS & GOAL PROGRESS UPDATES ---
function updateDashboardStats() {
    const total = state.tasks.length;
    const completed = state.tasks.filter(t => t.completed).length;
    const pending = total - completed;
    const productivity = total > 0 ? Math.round((completed / total) * 100) : 0;
    
    // Update Stats Cards
    elements.statsTotalTasks.textContent = total;
    elements.statsCompletedTasks.textContent = completed;
    elements.statsFocusSessions.textContent = state.pomodoro.sessionsCompleted;
    elements.statsProductivity.textContent = `${productivity}%`;
    
    // Update Daily Goals Tracker
    elements.goalTargetInput.value = state.goalTarget;
    elements.goalProgressText.textContent = `${completed} / ${state.goalTarget} Tasks Completed`;
    
    const progressPercent = Math.min((completed / state.goalTarget) * 100, 100);
    elements.goalProgressBar.style.width = `${progressPercent}%`;
    
    // Hero circular Goal Ring stroke dasharray offset
    const ringFillLength = (progressPercent / 100) * 100;
    elements.heroGoalRing.style.strokeDasharray = `${ringFillLength}, 100`;
    elements.heroProgressVal.textContent = `${Math.round(progressPercent)}% Done`;
    
    if (completed >= state.goalTarget && state.goalTarget > 0) {
        if (elements.goalCongratsMsg.style.display !== 'block') {
            elements.goalCongratsMsg.style.display = 'block';
            // Increment goals target cleared counter
            state.goalTargetsCleared++;
            addXP(25); // Bonus XP for hitting daily goal!
            checkBadges();
            saveStateToStorage();
        }
    } else {
        elements.goalCongratsMsg.style.display = 'none';
    }
}

// --- 8. CHART.JS ANALYTICS OVERHAUL (3 CHARTS) ---
function initCharts() {
    const isDark = state.theme === 'dark';
    const textColor = isDark ? '#F9FAFB' : '#1F2937';
    const gridColor = isDark ? '#242F47' : '#E5E7EB';
    
    // Chart 1: Doughnut Chart (Task Status)
    const completionCtx = document.getElementById('completion-doughnut-chart').getContext('2d');
    completionChart = new Chart(completionCtx, {
        type: 'doughnut',
        data: {
            labels: ['Completed', 'Pending'],
            datasets: [{
                data: [0, 0],
                backgroundColor: ['#22C55E', '#7C6CF6'],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: textColor,
                        font: { family: 'Poppins', size: 11, weight: '500' },
                        boxWidth: 12,
                        padding: 15
                    }
                },
                title: {
                    display: true,
                    text: 'TASK COMPLETION SHARE',
                    color: textColor,
                    font: { family: 'Poppins', size: 12, weight: '700' },
                    padding: { bottom: 10 }
                }
            },
            cutout: '65%'
        }
    });

    // Chart 2: Line Chart (Weekly Productivity Trends)
    const weeklyCtx = document.getElementById('weekly-trend-chart').getContext('2d');
    weeklyTrendChart = new Chart(weeklyCtx, {
        type: 'line',
        data: {
            labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
            datasets: [{
                label: 'Completed Tasks',
                data: state.weeklyCompletions,
                borderColor: '#7C6CF6',
                backgroundColor: 'rgba(124, 108, 246, 0.1)',
                borderWidth: 2.5,
                tension: 0.3,
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                title: {
                    display: true,
                    text: 'WEEKLY PRODUCTIVITY TREND',
                    color: textColor,
                    font: { family: 'Poppins', size: 12, weight: '700' },
                    padding: { bottom: 10 }
                }
            },
            scales: {
                x: {
                    grid: { display: false },
                    ticks: { color: textColor, font: { family: 'Poppins', size: 10 } }
                },
                y: {
                    grid: { color: gridColor },
                    ticks: { color: textColor, font: { family: 'Poppins', size: 10 }, stepSize: 1 },
                    border: { dash: [4, 4] }
                }
            }
        }
    });

    // Chart 3: Bar Chart (Category Distribution)
    const categoryCtx = document.getElementById('category-bar-chart').getContext('2d');
    categoryChart = new Chart(categoryCtx, {
        type: 'bar',
        data: {
            labels: ['📚 Study', '💼 Internship', '🛠️ Projects', '🏠 Personal', '🌱 Health'],
            datasets: [{
                data: [0, 0, 0, 0, 0],
                backgroundColor: '#9B8CFF',
                borderRadius: 6,
                borderWidth: 0,
                barThickness: 20
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                title: {
                    display: true,
                    text: 'TASKS BY CATEGORY',
                    color: textColor,
                    font: { family: 'Poppins', size: 12, weight: '700' },
                    padding: { bottom: 10 }
                }
            },
            scales: {
                x: {
                    grid: { display: false },
                    ticks: { color: textColor, font: { family: 'Poppins', size: 10 } }
                },
                y: {
                    grid: { color: gridColor },
                    ticks: { color: textColor, font: { family: 'Poppins', size: 10 }, stepSize: 1 },
                    border: { dash: [4, 4] }
                }
            }
        }
    });

    updateChartsData();
}

function updateChartsData() {
    if (!completionChart || !categoryChart || !weeklyTrendChart) return;
    
    // Status Data
    const completed = state.tasks.filter(t => t.completed).length;
    const pending = state.tasks.length - completed;
    completionChart.data.datasets[0].data = [completed, pending];
    
    // Category Data
    const categories = { Study: 0, Internship: 0, Projects: 0, Personal: 0, Health: 0 };
    state.tasks.forEach(task => {
        if (categories[task.category] !== undefined) {
            categories[task.category]++;
        }
    });
    categoryChart.data.datasets[0].data = [
        categories.Study,
        categories.Internship,
        categories.Projects,
        categories.Personal,
        categories.Health
    ];

    // Weekly Line Data
    weeklyTrendChart.data.datasets[0].data = state.weeklyCompletions;
    
    completionChart.update();
    categoryChart.update();
    weeklyTrendChart.update();
}

function updateChartsTheme() {
    if (!completionChart || !categoryChart || !weeklyTrendChart) return;
    
    const isDark = state.theme === 'dark';
    const textColor = isDark ? '#F9FAFB' : '#1F2937';
    const gridColor = isDark ? '#242F47' : '#E5E7EB';
    
    // Doughnut Legend
    completionChart.options.plugins.legend.labels.color = textColor;
    completionChart.options.plugins.title.color = textColor;
    
    // Bar Chart Axes
    categoryChart.options.plugins.title.color = textColor;
    categoryChart.options.scales.x.ticks.color = textColor;
    categoryChart.options.scales.y.ticks.color = textColor;
    categoryChart.options.scales.y.grid.color = gridColor;

    // Line Chart Axes
    weeklyTrendChart.options.plugins.title.color = textColor;
    weeklyTrendChart.options.scales.x.ticks.color = textColor;
    weeklyTrendChart.options.scales.y.ticks.color = textColor;
    weeklyTrendChart.options.scales.y.grid.color = gridColor;
    
    completionChart.update('none');
    categoryChart.update('none');
    weeklyTrendChart.update('none');
}

// --- 9. TASK MANAGER (SEARCHING, SORTING, FILTERING) ---
function renderTasks() {
    elements.taskList.innerHTML = '';
    
    // 1. Filter tasks by category/tab
    let filtered = state.tasks.filter(task => {
        if (state.activeFilter === 'pending') return !task.completed;
        if (state.activeFilter === 'completed') return task.completed;
        return true;
    });
    
    // 2. Filter tasks by search query
    if (state.taskSearchQuery.trim() !== '') {
        const query = state.taskSearchQuery.toLowerCase().trim();
        filtered = filtered.filter(task => task.name.toLowerCase().includes(query));
    }
    
    // 3. Sort tasks
    filtered.sort((a, b) => {
        if (state.taskSortOrder === 'date-new') {
            return b.id - a.id;
        }
        if (state.taskSortOrder === 'date-old') {
            return a.id - b.id;
        }
        if (state.taskSortOrder === 'priority-high') {
            const priorityVal = { High: 3, Medium: 2, Low: 1 };
            return (priorityVal[b.priority] || 0) - (priorityVal[a.priority] || 0);
        }
        if (state.taskSortOrder === 'priority-low') {
            const priorityVal = { High: 3, Medium: 2, Low: 1 };
            return (priorityVal[a.priority] || 0) - (priorityVal[b.priority] || 0);
        }
        if (state.taskSortOrder === 'name-asc') {
            return a.name.localeCompare(b.name);
        }
        return 0;
    });
    
    // Empty state trigger
    if (filtered.length === 0) {
        elements.taskListEmpty.style.display = 'flex';
    } else {
        elements.taskListEmpty.style.display = 'none';
    }
    
    filtered.forEach(task => {
        const li = document.createElement('li');
        li.className = `task-item ${task.completed ? 'completed' : ''}`;
        li.dataset.id = task.id;
        
        const priorityClass = `tag-priority-${task.priority.toLowerCase()}`;
        
        li.innerHTML = `
            <div class="task-item-left">
                <button class="task-checkbox-btn ${task.completed ? 'completed' : ''}" 
                        aria-label="${task.completed ? 'Mark task as incomplete' : 'Mark task as complete'}">
                    <i data-lucide="check" class="task-checkbox-icon"></i>
                </button>
                <div class="task-content-details">
                    <span class="task-item-name">${escapeHTML(task.name)}</span>
                    <div class="task-meta-tags">
                        <span class="tag tag-category">${task.category}</span>
                        <span class="tag ${priorityClass}">${task.priority} Priority</span>
                    </div>
                </div>
            </div>
            <div class="task-item-right">
                <button class="task-action-btn edit-btn" aria-label="Edit task name">
                    <i data-lucide="edit-2"></i>
                </button>
                <button class="task-action-btn delete-btn" aria-label="Delete task">
                    <i data-lucide="trash-2"></i>
                </button>
            </div>
        `;
        
        elements.taskList.appendChild(li);
    });
    
    lucide.createIcons();
}

function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
        tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
    );
}

function addTask(e) {
    e.preventDefault();
    const name = elements.taskNameInput.value.trim();
    const category = elements.taskCategorySelect.value;
    const priority = elements.taskPrioritySelect.value;
    
    if (!name) return;
    
    const newTask = {
        id: Date.now(),
        name,
        category,
        priority,
        completed: false
    };
    
    state.tasks.push(newTask);
    addXP(10); // +10 XP for task creation!
    updateStreak();
    checkBadges();
    saveStateToStorage();
    
    elements.taskForm.reset();
    renderTasks();
    updateDashboardStats();
    updateChartsData();
}

function handleTaskClick(e) {
    const taskItem = e.target.closest('.task-item');
    if (!taskItem) return;
    
    const taskId = parseInt(taskItem.dataset.id);
    const taskIndex = state.tasks.findIndex(t => t.id === taskId);
    if (taskIndex === -1) return;
    
    // Toggle Completion Checkbox Button
    if (e.target.closest('.task-checkbox-btn')) {
        const nowCompleted = !state.tasks[taskIndex].completed;
        state.tasks[taskIndex].completed = nowCompleted;
        
        // Log to weekly completions index
        const dayIdx = (new Date().getDay() + 6) % 7; // Mon=0, ..., Sun=6
        if (nowCompleted) {
            state.weeklyCompletions[dayIdx] = (state.weeklyCompletions[dayIdx] || 0) + 1;
            addXP(15); // +15 XP for completing a task!
            playTaskCompleteSound();
        } else {
            state.weeklyCompletions[dayIdx] = Math.max((state.weeklyCompletions[dayIdx] || 0) - 1, 0);
        }
        
        updateStreak();
        checkBadges();
        saveStateToStorage();
        renderTasks();
        updateDashboardStats();
        updateChartsData();
        return;
    }
    
    // Edit Action
    if (e.target.closest('.edit-btn')) {
        const currentName = state.tasks[taskIndex].name;
        const newName = prompt('Edit task name:', currentName);
        if (newName !== null && newName.trim() !== '') {
            state.tasks[taskIndex].name = newName.trim();
            saveStateToStorage();
            renderTasks();
        }
        return;
    }
    
    // Delete Action
    if (e.target.closest('.delete-btn')) {
        taskItem.classList.add('fade-out');
        taskItem.addEventListener('animationend', () => {
            state.tasks.splice(taskIndex, 1);
            saveStateToStorage();
            renderTasks();
            updateDashboardStats();
            updateChartsData();
        });
        return;
    }
}

function playTaskCompleteSound() {
    try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, now); // C5
        osc.frequency.setValueAtTime(659.25, now + 0.08); // E5
        
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.2, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
        
        osc.start(now);
        osc.stop(now + 0.38);
    } catch (e) {
        console.warn('Sound feedback blocked', e);
    }
}

// --- 10. POMODORO FOCUS TIMER (WITH SOUNDS & STATS LOG) ---
function updateTimerDisplay() {
    const mins = Math.floor(state.pomodoro.timeRemaining / 60);
    const secs = state.pomodoro.timeRemaining % 60;
    elements.timerDisplay.textContent = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    
    // Progress ring offset update
    const progressFraction = state.pomodoro.timeRemaining / state.pomodoro.totalDuration;
    const strokeOffset = progressFraction * TIMER_CIRCUMFERENCE;
    elements.timerProgress.style.strokeDashoffset = strokeOffset.toFixed(2);
}

function playTimerChime() {
    try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const now = audioCtx.currentTime;
        
        const playTone = (freq, time, duration) => {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, time);
            gain.gain.setValueAtTime(0, time);
            gain.gain.linearRampToValueAtTime(0.2, time + 0.05);
            gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
            osc.start(time);
            osc.stop(time + duration);
        };
        
        playTone(880.00, now, 0.4);      // A5
        playTone(1109.73, now + 0.15, 0.5); // C#6
        playTone(1318.51, now + 0.3, 0.7);  // E6
    } catch (e) {
        console.warn('Chime audio blocked', e);
    }
}

function startTimer() {
    if (state.pomodoro.isActive && !state.pomodoro.isPaused) return;
    
    state.pomodoro.isActive = true;
    state.pomodoro.isPaused = false;
    
    elements.timerStartBtn.style.display = 'none';
    elements.timerPauseBtn.style.display = 'inline-flex';
    
    timerInterval = setInterval(() => {
        if (state.pomodoro.timeRemaining > 0) {
            state.pomodoro.timeRemaining--;
            updateTimerDisplay();
        } else {
            // Timer expired
            clearInterval(timerInterval);
            playTimerChime();
            
            if (state.pomodoro.phase === 'Focus') {
                state.pomodoro.sessionsCompleted++;
                elements.sessionCountBadge.textContent = `Sessions: ${state.pomodoro.sessionsCompleted}`;
                
                // Add Focus Statistics
                const minutesFocused = state.pomodoro.currentPreset;
                state.focusMinutesToday += minutesFocused;
                state.focusHoursWeekly += minutesFocused / 60;
                
                // Award Focus XP
                addXP(30); // Focus sessions reward +30 XP!
                updateStreak();
                checkBadges();
                
                // Switch presets
                state.pomodoro.phase = 'Break';
                state.pomodoro.timeRemaining = 5 * 60; // default 5m break
                state.pomodoro.totalDuration = 5 * 60;
                elements.timerStatus.textContent = 'Break Time!';
            } else {
                state.pomodoro.phase = 'Focus';
                state.pomodoro.timeRemaining = state.pomodoro.currentPreset * 60;
                state.pomodoro.totalDuration = state.pomodoro.currentPreset * 60;
                elements.timerStatus.textContent = 'Focus Time';
            }
            
            state.pomodoro.isActive = false;
            elements.timerStartBtn.style.display = 'inline-flex';
            elements.timerPauseBtn.style.display = 'none';
            
            updateTimerDisplay();
            updateTimerStatsUI();
            saveStateToStorage();
            updateDashboardStats();
        }
    }, 1000);
}

function pauseTimer() {
    if (!state.pomodoro.isActive || state.pomodoro.isPaused) return;
    
    clearInterval(timerInterval);
    state.pomodoro.isPaused = true;
    
    elements.timerStartBtn.style.display = 'inline-flex';
    elements.timerPauseBtn.style.display = 'none';
}

function resetTimer() {
    clearInterval(timerInterval);
    state.pomodoro.isActive = false;
    state.pomodoro.isPaused = false;
    state.pomodoro.phase = 'Focus';
    elements.timerStatus.textContent = 'Focus Time';
    
    state.pomodoro.timeRemaining = state.pomodoro.currentPreset * 60;
    state.pomodoro.totalDuration = state.pomodoro.currentPreset * 60;
    
    elements.timerStartBtn.style.display = 'inline-flex';
    elements.timerPauseBtn.style.display = 'none';
    
    updateTimerDisplay();
}

function setTimerPreset(e) {
    const mins = parseInt(e.target.dataset.minutes);
    if (isNaN(mins)) return;
    
    elements.timerPresets.forEach(btn => btn.classList.remove('active'));
    e.target.classList.add('active');
    
    state.pomodoro.currentPreset = mins;
    saveStateToStorage();
    resetTimer();
}

function updateTimerStatsUI() {
    elements.focusTimeToday.textContent = `${state.focusMinutesToday}m`;
    elements.focusWeeklyHours.textContent = `${state.focusHoursWeekly.toFixed(1)}h`;
}

// --- 11. QUICK NOTES (PINNING, COLOR SELECTORS, SEARCH) ---
function renderNotes() {
    elements.notesGrid.innerHTML = '';
    
    let filtered = state.notes;
    
    // Notes Search filter
    if (state.noteSearchQuery.trim() !== '') {
        const query = state.noteSearchQuery.toLowerCase().trim();
        filtered = filtered.filter(n => n.content.toLowerCase().includes(query));
    }
    
    // Sorting: Pinned notes always display first
    filtered.sort((a, b) => {
        if (a.pinned && !b.pinned) return -1;
        if (!a.pinned && b.pinned) return 1;
        return b.id - a.id; // Newest first for identical pin status
    });
    
    if (filtered.length === 0) {
        elements.notesEmpty.style.display = 'flex';
    } else {
        elements.notesEmpty.style.display = 'none';
    }
    
    filtered.forEach(note => {
        const card = document.createElement('div');
        
        // Decide color class
        let bgClass = 'note-bg-default';
        if (note.color === '#FEE2E2') bgClass = 'note-bg-red';
        else if (note.color === '#DBEAFE') bgClass = 'note-bg-blue';
        else if (note.color === '#FEF3C7') bgClass = 'note-bg-yellow';
        else if (note.color === '#D1FAE5') bgClass = 'note-bg-green';
        else if (note.color === '#F3E8FF') bgClass = 'note-bg-purple';
        
        card.className = `note-card ${bgClass} ${note.pinned ? 'pinned' : 'not-pinned'}`;
        card.dataset.id = note.id;
        
        card.innerHTML = `
            <button class="note-card-pin-indicator" aria-label="Toggle pin note">
                <i data-lucide="pin"></i>
            </button>
            <p class="note-body">${escapeHTML(note.content)}</p>
            <div class="note-footer">
                <span class="note-date">${note.date}</span>
                <button class="note-delete-btn" aria-label="Delete note">
                    <i data-lucide="trash-2"></i>
                </button>
            </div>
        `;
        
        elements.notesGrid.appendChild(card);
    });
    
    lucide.createIcons();
}

function handleNoteColorClick(e) {
    const colorBtn = e.target.closest('.color-dot');
    if (!colorBtn) return;
    
    elements.colorDots.forEach(btn => btn.classList.remove('active'));
    colorBtn.classList.add('active');
    state.selectedNoteColor = colorBtn.dataset.color;
}

function toggleNotePin() {
    state.isNotePinned = !state.isNotePinned;
    if (state.isNotePinned) {
        elements.notePinToggle.classList.add('pinned');
    } else {
        elements.notePinToggle.classList.remove('pinned');
    }
}

function addNote(e) {
    e.preventDefault();
    const content = elements.noteInput.value.trim();
    if (!content) return;
    
    const formattedDate = new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    });
    
    const newNote = {
        id: Date.now(),
        content,
        date: formattedDate,
        color: state.selectedNoteColor,
        pinned: state.isNotePinned
    };
    
    state.notes.unshift(newNote);
    
    // Reset inputs
    elements.noteInput.value = '';
    state.selectedNoteColor = '#FFFFFF';
    state.isNotePinned = false;
    elements.notePinToggle.classList.remove('pinned');
    elements.colorDots.forEach(btn => {
        if (btn.dataset.color === '#FFFFFF') btn.classList.add('active');
        else btn.classList.remove('active');
    });
    
    addXP(5); // +5 XP for taking note cards
    saveStateToStorage();
    renderNotes();
}

function handleNotesGridClick(e) {
    const card = e.target.closest('.note-card');
    if (!card) return;
    
    const noteId = parseInt(card.dataset.id);
    const noteIndex = state.notes.findIndex(n => n.id === noteId);
    if (noteIndex === -1) return;
    
    // Toggle Pin Click
    if (e.target.closest('.note-card-pin-indicator')) {
        state.notes[noteIndex].pinned = !state.notes[noteIndex].pinned;
        saveStateToStorage();
        renderNotes();
        return;
    }
    
    // Delete Note Click
    if (e.target.closest('.note-delete-btn')) {
        state.notes.splice(noteIndex, 1);
        saveStateToStorage();
        renderNotes();
        return;
    }
}

// --- 12. INITIALIZATION AND ROUTING ---
function init() {
    loadStateFromStorage();
    initTheme();
    updateGreeting();
    
    // Init Progress bar lengths
    elements.timerProgress.style.strokeDasharray = TIMER_CIRCUMFERENCE;
    updateTimerDisplay();
    updateTimerStatsUI();
    
    renderTasks();
    renderNotes();
    updateGamificationUI();
    updateDashboardStats();
    initCharts();
    
    // --- 13. EVENT BINDINGS ---
    
    // Theme Toggle
    elements.themeToggle.addEventListener('click', toggleTheme);
    
    // Mobile Navigation Drawer Toggle
    elements.menuToggle.addEventListener('click', () => {
        elements.mobileMenu.classList.toggle('open');
        const isOpen = elements.mobileMenu.classList.contains('open');
        elements.menuToggle.innerHTML = isOpen ? '<i data-lucide="x"></i>' : '<i data-lucide="menu"></i>';
        lucide.createIcons();
    });
    
    // Smooth scroll navigation links closed menu behavior
    const allLinks = document.querySelectorAll('.nav-item, .mobile-nav-item, .logo-link');
    allLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            elements.mobileMenu.classList.remove('open');
            elements.menuToggle.innerHTML = '<i data-lucide="menu"></i>';
            lucide.createIcons();
            
            // Toggle active visual states on navbar links
            if (e.target.classList.contains('nav-item')) {
                document.querySelectorAll('.nav-item').forEach(btn => btn.classList.remove('active'));
                e.target.classList.add('active');
            }
        });
    });
    
    // Hero CTA button hooks
    const focusOnTasks = () => {
        elements.taskNameInput.focus();
        elements.taskNameInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };
    
    elements.heroGetStarted.addEventListener('click', focusOnTasks);
    elements.launchAppBtn.addEventListener('click', focusOnTasks);
    elements.mobileLaunchBtn.addEventListener('click', focusOnTasks);
    
    elements.heroViewAnalytics.addEventListener('click', () => {
        document.getElementById('analytics').scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    
    // Modal Overlay closer
    elements.levelUpClose.addEventListener('click', () => {
        elements.levelUpModal.style.display = 'none';
    });
    
    // Task manager additions & searching/sorting events
    elements.taskForm.addEventListener('submit', addTask);
    elements.taskList.addEventListener('click', handleTaskClick);
    
    elements.taskSearch.addEventListener('input', (e) => {
        state.taskSearchQuery = e.target.value;
        renderTasks();
    });
    
    elements.taskSort.addEventListener('change', (e) => {
        state.taskSortOrder = e.target.value;
        renderTasks();
    });
    
    // Filters tabs selector
    elements.filterBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            elements.filterBtns.forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            state.activeFilter = e.target.dataset.filter;
            renderTasks();
        });
    });
    
    // Goals Input
    elements.goalTargetInput.addEventListener('input', (e) => {
        const val = parseInt(e.target.value);
        if (!isNaN(val) && val > 0) {
            state.goalTarget = val;
            saveStateToStorage();
            updateDashboardStats();
        }
    });
    
    // Timer controls
    elements.timerStartBtn.addEventListener('click', startTimer);
    elements.timerPauseBtn.addEventListener('click', pauseTimer);
    elements.timerResetBtn.addEventListener('click', resetTimer);
    elements.timerPresets.forEach(btn => btn.addEventListener('click', setTimerPreset));
    
    // Quick Notes controls
    elements.noteForm.addEventListener('submit', addNote);
    elements.noteSearch.addEventListener('input', (e) => {
        state.noteSearchQuery = e.target.value;
        renderNotes();
    });
    elements.notePinToggle.addEventListener('click', toggleNotePin);
    
    // Document clicks for color selector dot triggers
    document.querySelector('.note-color-selectors').addEventListener('click', handleNoteColorClick);
    elements.notesGrid.addEventListener('click', handleNotesGridClick);
}

// Start application
document.addEventListener('DOMContentLoaded', init);
