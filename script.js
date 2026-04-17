// State Management
let state = {
    workouts: [],
    nutrition: [],
    calisthenics: {
        pushups: 0,
        pullups: 0,
        squats: 0
    },
    tasks: [],
    goals: {
        protein: 150,
        workouts: 5
    },
    theme: 'dark',
    streak: 0,
    lastUpdate: null
};

// Initialize App
function init() {
    loadData();
    applyTheme();
    setupEventListeners();
    updateDate();
    renderAll();
}

// Load from LocalStorage
function loadData() {
    const saved = localStorage.getItem('muscleMateState_v2');
    if (saved) {
        const parsed = JSON.parse(saved);
        state = { ...state, ...parsed };
        // Sync inputs with saved goals
        document.getElementById('goal-protein-input').value = state.goals.protein;
        document.getElementById('goal-workouts-input').value = state.goals.workouts;
    }
}

// Save to LocalStorage
function saveData() {
    localStorage.setItem('muscleMateState_v2', JSON.stringify(state));
    renderAll();
}

// Theme Logic
function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    const icon = document.getElementById('theme-icon');
    const text = document.getElementById('theme-text');
    if (state.theme === 'light') {
        icon.setAttribute('data-lucide', 'sun');
        text.textContent = 'Light Mode';
    } else {
        icon.setAttribute('data-lucide', 'moon');
        text.textContent = 'Dark Mode';
    }
    lucide.createIcons();
}

function toggleTheme() {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    saveData();
    applyTheme();
}

// Event Listeners
function setupEventListeners() {
    // Tab Switching
    document.querySelectorAll('.nav-links li').forEach(li => {
        li.addEventListener('click', () => {
            document.querySelectorAll('.nav-links li').forEach(i => i.classList.remove('active'));
            li.classList.add('active');
            
            const tabId = li.getAttribute('data-tab');
            document.querySelectorAll('.tab-content').forEach(tab => tab.classList.add('hidden'));
            document.getElementById(`${tabId}-tab`).classList.remove('hidden');
            document.getElementById('page-title').textContent = li.querySelector('span').textContent;
        });
    });

    // Theme Toggle
    document.getElementById('theme-toggle').addEventListener('click', toggleTheme);

    // Workout Form
    document.getElementById('workout-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const workout = {
            id: Date.now(),
            date: new Date().toISOString(),
            name: document.getElementById('ex-name').value,
            sets: document.getElementById('ex-sets').value,
            reps: document.getElementById('ex-reps').value,
            weight: document.getElementById('ex-weight').value
        };
        state.workouts.unshift(workout);
        e.target.reset();
        saveData();
    });

    // Protein Form
    document.getElementById('protein-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const entry = {
            id: Date.now(),
            date: new Date().toISOString(),
            name: document.getElementById('prot-name').value || 'Protein Intake',
            amount: parseInt(document.getElementById('prot-amount').value)
        };
        state.nutrition.unshift(entry);
        e.target.reset();
        saveData();
    });

    // Plan Form
    document.getElementById('add-plan-btn').addEventListener('click', () => {
        const input = document.getElementById('plan-input');
        if (input.value.trim()) {
            state.tasks.push({
                id: Date.now(),
                text: input.value.trim(),
                completed: false
            });
            input.value = '';
            saveData();
        }
    });

    // Save Goals
    document.getElementById('save-goals').addEventListener('click', () => {
        state.goals.protein = parseInt(document.getElementById('goal-protein-input').value) || 150;
        state.goals.workouts = parseInt(document.getElementById('goal-workouts-input').value) || 5;
        saveData();
        alert('Goals updated successfully!');
    });
}

// Calisthenics Logic
function updateBW(type, amount) {
    state.calisthenics[type] = Math.max(0, state.calisthenics[type] + amount);
    saveData();
}

// Task Logic
function toggleTask(id) {
    const task = state.tasks.find(t => t.id === id);
    if (task) task.completed = !task.completed;
    saveData();
}

function deleteTask(id) {
    state.tasks = state.tasks.filter(t => t.id !== id);
    saveData();
}

function updateDate() {
    const options = { weekday: 'long', month: 'long', day: 'numeric' };
    document.getElementById('current-date').textContent = new Date().toLocaleDateString('en-US', options);
}

// Rendering Logic
function renderAll() {
    renderDashboard();
    renderHistory();
    renderCalisthenics();
    renderPlan();
}

function renderCalisthenics() {
    document.getElementById('pushup-count').textContent = state.calisthenics.pushups;
    document.getElementById('pullup-count').textContent = state.calisthenics.pullups;
    document.getElementById('squat-count').textContent = state.calisthenics.squats;
}

function renderPlan() {
    const todoList = document.getElementById('todo-list');
    todoList.innerHTML = state.tasks.map(task => `
        <div class="todo-item ${task.completed ? 'completed' : ''}">
            <div class="todo-text">${task.text}</div>
            <div class="actions">
                <button class="btn-icon" onclick="toggleTask(${task.id})">
                    <i data-lucide="${task.completed ? 'undo-2' : 'check-circle'}"></i>
                </button>
                <button class="btn-icon delete" onclick="deleteTask(${task.id})">
                    <i data-lucide="trash-2"></i>
                </button>
            </div>
        </div>
    `).join('');
    lucide.createIcons();
}

function renderDashboard() {
    // Protein Calculation (today)
    const today = new Date().toDateString();
    const todayProtein = state.nutrition
        .filter(item => new Date(item.date).toDateString() === today)
        .reduce((sum, item) => sum + item.amount, 0);

    document.getElementById('current-protein').textContent = todayProtein;
    document.getElementById('goal-protein').textContent = state.goals.protein;
    
    const proteinPerc = Math.min((todayProtein / state.goals.protein) * 100, 100);
    document.getElementById('protein-progress').style.width = `${proteinPerc}%`;

    // Workouts Calculation (this week)
    const startOfWeek = new Date();
    startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
    const weekWorkouts = state.workouts.filter(w => new Date(w.date) >= startOfWeek).length;

    document.getElementById('workout-count').textContent = weekWorkouts;
    document.getElementById('goal-workouts').textContent = state.goals.workouts;

    // Recent Activity
    const recentActivity = [...state.workouts.map(w => ({...w, type: 'workout'})), 
                            ...state.nutrition.map(n => ({...n, type: 'nutrition'}))]
                            .sort((a,b) => b.id - a.id)
                            .slice(0, 4);

    const activityList = document.getElementById('recent-activity-list');
    if (recentActivity.length === 0 && state.tasks.length === 0) {
        activityList.innerHTML = `<div class="empty-state"><i data-lucide="plus-circle"></i><p>No activity yet.</p></div>`;
    } else {
        activityList.innerHTML = recentActivity.map(item => `
            <div class="activity-item">
                <div class="activity-details">
                    <div class="activity-circle ${item.type === 'workout' ? 'gym' : 'food'}">
                        <i data-lucide="${item.type === 'workout' ? 'dumbbell' : 'utensils'}"></i>
                    </div>
                    <div class="activity-text">
                        <h4>${item.name}</h4>
                        <p>${new Date(item.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</p>
                    </div>
                </div>
                <div class="activity-value">${item.type === 'workout' ? item.sets + ' sets' : item.amount + 'g'}</div>
            </div>
        `).join('');
    }
    
    lucide.createIcons();
}

function renderHistory() {
    const workoutHistory = document.getElementById('workout-history');
    workoutHistory.innerHTML = state.workouts.map(w => `
        <div class="item-card">
            <h4>${w.name}</h4>
            <span class="meta">${new Date(w.date).toLocaleDateString()}</span>
            <div class="stats">
                <span class="stat-badge">${w.sets} sets</span>
                <span class="stat-badge">${w.reps} reps</span>
                <span class="stat-badge">${w.weight}kg</span>
            </div>
        </div>
    `).join('');

    const proteinHistory = document.getElementById('protein-history');
    proteinHistory.innerHTML = state.nutrition.map(n => `
        <div class="item-card">
            <h4>${n.name}</h4>
            <span class="meta">${new Date(n.date).toLocaleDateString()}</span>
            <div class="stats">
                <span class="stat-badge">${n.amount}g protein</span>
            </div>
        </div>
    `).join('');
}

// Start the app
init();
