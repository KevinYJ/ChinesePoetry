// Constants
const TIME_POMODORO = 25 * 60;
const TIME_SHORT_BREAK = 5 * 60;
const TIME_LONG_BREAK = 15 * 60;

const THEME_POMODORO = '#ba4949';
const THEME_SHORT_BREAK = '#38858a';
const THEME_LONG_BREAK = '#397097';

// State
let tasks = JSON.parse(localStorage.getItem('focusToDo_tasks')) || [];
let activeTaskId = null;
let currentMode = 'pomodoro'; // pomodoro, short_break, long_break
let timeLeft = TIME_POMODORO;
let isRuning = false;
let timerInterval = null;

// DOM Elements
const timeLeftDisplay = document.getElementById('time-left');
const btnStartFocus = document.getElementById('btn-start-focus');
const btnSkip = document.getElementById('btn-skip');
const btnPomodoro = document.getElementById('btn-pomodoro');
const btnShortBreak = document.getElementById('btn-short-break');
const btnLongBreak = document.getElementById('btn-long-break');
const currentTaskLabel = document.getElementById('current-task-label');

const taskInput = document.getElementById('task-input');
const taskPomEst = document.getElementById('task-pomodoros-est');
const taskList = document.getElementById('task-list');
const alarmSound = document.getElementById('alarm-sound');

// Initialize
function init() {
    renderTasks();
    updateTimerDisplay();
    setupEventListeners();
}

function saveTasks() {
    localStorage.setItem('focusToDo_tasks', JSON.stringify(tasks));
}

// Timer Logic
function updateTimerDisplay() {
    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;
    timeLeftDisplay.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

function startTimer() {
    if (isRuning) return;
    
    isRuning = true;
    btnStartFocus.textContent = '暂停';
    btnStartFocus.style.transform = 'translateY(4px)';
    btnStartFocus.style.boxShadow = 'none';
    btnSkip.style.display = 'inline-block';

    timerInterval = setInterval(() => {
        timeLeft--;
        updateTimerDisplay();
        
        if (timeLeft <= 0) {
            clearInterval(timerInterval);
            isRuning = false;
            handleTimerComplete();
        }
    }, 1000);
}

function pauseTimer() {
    if (!isRuning) return;
    clearInterval(timerInterval);
    isRuning = false;
    btnStartFocus.textContent = '开始';
    btnStartFocus.style.transform = 'none';
    btnStartFocus.style.boxShadow = '0 4px 0 #ebebeb';
}

function handleTimerComplete() {
    alarmSound.play().catch(e => console.log('Audio play failed', e));

    if (currentMode === 'pomodoro' && activeTaskId) {
        const task = tasks.find(t => t.id === activeTaskId);
        if (task) {
            task.pomodorosCompleted += 1;
            saveTasks();
            renderTasks();
        }
        // Auto switch to short break
        setMode('short_break');
    } else {
        // Break is over, switch to Pomodoro
        setMode('pomodoro');
    }
}

function setMode(mode) {
    pauseTimer();
    currentMode = mode;
    btnPomodoro.classList.remove('active');
    btnShortBreak.classList.remove('active');
    btnLongBreak.classList.remove('active');

    if (mode === 'pomodoro') {
        btnPomodoro.classList.add('active');
        timeLeft = TIME_POMODORO;
        document.body.style.backgroundColor = THEME_POMODORO;
        btnStartFocus.style.color = THEME_POMODORO;
    } else if (mode === 'short_break') {
        btnShortBreak.classList.add('active');
        timeLeft = TIME_SHORT_BREAK;
        document.body.style.backgroundColor = THEME_SHORT_BREAK;
        btnStartFocus.style.color = THEME_SHORT_BREAK;
    } else if (mode === 'long_break') {
        btnLongBreak.classList.add('active');
        timeLeft = TIME_LONG_BREAK;
        document.body.style.backgroundColor = THEME_LONG_BREAK;
        btnStartFocus.style.color = THEME_LONG_BREAK;
    }
    btnSkip.style.display = 'none';
    updateTimerDisplay();
}

// Task Management
function addTask(title, est) {
    const newTask = {
        id: Date.now().toString(),
        title: title,
        completed: false,
        pomodorosEstimated: parseInt(est) || 1,
        pomodorosCompleted: 0
    };
    tasks.push(newTask);
    saveTasks();
    renderTasks();
    
    // Auto select if first task
    if (tasks.length === 1) {
        selectTask(newTask.id);
    }
}

function toggleTaskComplete(id) {
    const task = tasks.find(t => t.id === id);
    if (task) {
        task.completed = !task.completed;
        saveTasks();
        renderTasks();
    }
}

function deleteTask(id, event) {
    event.stopPropagation(); // prevent selecting task
    tasks = tasks.filter(t => t.id !== id);
    if (activeTaskId === id) {
        activeTaskId = null;
        currentTaskLabel.textContent = "当前未选择任务，请在下方点击选择一个任务开始";
    }
    saveTasks();
    renderTasks();
}

function selectTask(id) {
    activeTaskId = id;
    const task = tasks.find(t => t.id === id);
    if (task) {
        currentTaskLabel.textContent = task.title;
    }
    renderTasks();
}

function renderTasks() {
    taskList.innerHTML = '';
    
    tasks.forEach(task => {
        const li = document.createElement('li');
        li.className = `task-item ${task.completed ? 'completed' : ''} ${activeTaskId === task.id ? 'active' : ''}`;
        li.onclick = () => selectTask(task.id);
        
        li.innerHTML = `
            <div class="task-check" onclick="event.stopPropagation(); toggleTaskComplete('${task.id}')">
                <i class="fas fa-check"></i>
            </div>
            <div class="task-title">${task.title}</div>
            <div class="task-meta">
                <span class="pomodoro-count">${task.pomodorosCompleted} / ${task.pomodorosEstimated}</span>
                <button class="btn-delete" onclick="deleteTask('${task.id}', event)"><i class="fas fa-trash"></i></button>
            </div>
        `;
        taskList.appendChild(li);
    });

    if (activeTaskId) {
        const actTask = tasks.find(t => t.id === activeTaskId);
        if (actTask) currentTaskLabel.textContent = actTask.title;
    }
}

// Event Listeners
function setupEventListeners() {
    btnStartFocus.addEventListener('click', () => {
        if (isRuning) pauseTimer();
        else startTimer();
    });

    btnPomodoro.addEventListener('click', () => setMode('pomodoro'));
    btnShortBreak.addEventListener('click', () => setMode('short_break'));
    btnLongBreak.addEventListener('click', () => setMode('long_break'));

    btnSkip.addEventListener('click', () => {
        clearInterval(timerInterval);
        isRuning = false;
        handleTimerComplete();
    });

    taskInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && taskInput.value.trim() !== '') {
            addTask(taskInput.value.trim(), taskPomEst.value);
            taskInput.value = '';
            taskPomEst.value = '1';
        }
    });
}

// Start
init();
