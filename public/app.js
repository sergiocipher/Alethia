// ═════════════════════════════════════════════════════════════════════════════
// Alethia — Dashboard Client (v2.0)
// Socket.IO-powered real-time UI for watching the agent work
// ═════════════════════════════════════════════════════════════════════════════

(function () {
  'use strict';

  // ─── DOM Elements ────────────────────────────────────────────────────────
  const $taskInput     = document.getElementById('task-input');
  const $btnStart      = document.getElementById('btn-start');
  const $btnStop       = document.getElementById('btn-stop');
  const $btnClean      = document.getElementById('btn-clean');
  const $btnVision     = document.getElementById('btn-vision');
  const $btnClearLog   = document.getElementById('btn-clear-log');
  const $statusDot     = document.querySelector('.status-dot');
  const $statusText    = document.querySelector('.status-text');
  const $screenshotImg = document.getElementById('screenshot-img');
  const $screenshotBox = document.getElementById('screenshot-container');
  const $emptyState    = document.getElementById('empty-state');
  const $logContainer  = document.getElementById('log-container');
  const $stepText      = document.getElementById('step-text');
  const $toastBox      = document.getElementById('toast-container');
  const $logCount      = document.getElementById('log-count');
  const $progressWrap  = document.getElementById('progress-bar-wrap');
  const $progressBar   = document.getElementById('progress-bar');
  const $suggestions   = document.getElementById('task-suggestions');

  // ─── State ───────────────────────────────────────────────────────────────
  let currentView = 'clean';
  let cleanScreenshot = null;
  let visionScreenshot = null;
  let isRunning = false;
  let logEntryCount = 0;
  let currentStep = 0;
  let maxSteps = 20;

  // ─── Socket.IO Connection ────────────────────────────────────────────────
  const socket = io();

  socket.on('connect', () => {
    console.log('Connected to Alethia server');
  });

  socket.on('disconnect', () => {
    console.log('Disconnected from server');
    showToast('Connection lost — retrying…', 'error');
  });

  // ─── Event Handlers ─────────────────────────────────────────────────────

  socket.on('screenshot', (data) => {
    cleanScreenshot = data.base64;
    if (currentView === 'clean') showScreenshot(cleanScreenshot);
  });

  socket.on('annotated_screenshot', (data) => {
    visionScreenshot = data.base64;
    if (currentView === 'vision') showScreenshot(visionScreenshot);
  });

  socket.on('action', (data) => {
    addLogEntry(data);
    if (data.step && data.maxSteps) {
      currentStep = data.step;
      maxSteps = data.maxSteps;
      $stepText.textContent = `Step ${data.step} / ${data.maxSteps}`;
      updateProgress(data.step, data.maxSteps);
    }
  });

  socket.on('log', (data) => {
    if (['ACTION', 'ERROR', 'SUCCESS', 'AI'].includes(data.level)) {
      addSimpleLogEntry(data);
    }
  });

  socket.on('status', (data) => {
    setStatus(data.state);
  });

  socket.on('error', (data) => {
    showToast(data.message, 'error');
  });

  socket.on('task_complete', (data) => {
    showToast(`Task completed in ${data.steps} steps!`, 'success');
    $stepText.textContent = `Done in ${data.steps} steps`;
    updateProgress(1, 1);
  });

  socket.on('pause_for_user', (data) => {
    showPauseBanner(data.message);
    addLogEntry({
      action: 'pause_for_user',
      elementId: null,
      params: { message: data.message },
      reasoning: data.reasoning,
      step: data.step,
      timestamp: data.timestamp,
    });
  });

  // ─── UI Actions ──────────────────────────────────────────────────────────

  $btnStart.addEventListener('click', startTask);
  $btnStop.addEventListener('click', () => socket.emit('stop_task'));
  $btnClean.addEventListener('click', () => switchView('clean'));
  $btnVision.addEventListener('click', () => switchView('vision'));

  $btnClearLog.addEventListener('click', () => {
    $logContainer.innerHTML = '<div class="log-empty"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" opacity="0.3"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg><p>Actions will appear here as the agent works…</p></div>';
    logEntryCount = 0;
    $logCount.textContent = '0';
  });

  // Suggestion chips
  if ($suggestions) {
    $suggestions.addEventListener('click', (e) => {
      const chip = e.target.closest('.suggestion-chip');
      if (chip && !isRunning) {
        $taskInput.value = chip.dataset.task;
        $taskInput.focus();
      }
    });
  }

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !isRunning && document.activeElement === $taskInput) {
      e.preventDefault();
      startTask();
    }
    if (e.key === 'Escape' && isRunning) {
      socket.emit('stop_task');
    }
  });

  // ─── Helper Functions ────────────────────────────────────────────────────

  function startTask() {
    const task = $taskInput.value.trim();
    if (!task) {
      showToast('Please enter a task first', 'error');
      $taskInput.focus();
      return;
    }
    cleanScreenshot = null;
    visionScreenshot = null;
    $logContainer.innerHTML = '';
    logEntryCount = 0;
    $logCount.textContent = '0';
    currentStep = 0;
    $stepText.textContent = 'Starting…';
    updateProgress(0, 1);

    // Hide suggestions when running
    if ($suggestions) {
      $suggestions.querySelectorAll('.suggestion-chip').forEach(c => c.classList.add('hidden'));
    }

    socket.emit('start_task', { task });
  }

  function setStatus(state) {
    isRunning = state === 'running' || state === 'paused';

    $statusDot.className = 'status-dot ' + state;

    const labels = {
      idle: 'Idle',
      running: 'Running',
      paused: 'Waiting for you',
      error: 'Error',
      complete: 'Complete'
    };
    $statusText.textContent = labels[state] || state;

    $btnStart.disabled = isRunning;
    $btnStop.disabled = !isRunning;
    $taskInput.disabled = isRunning;

    // Screenshot glow
    $screenshotBox.classList.toggle('active', state === 'running');

    // Progress bar
    $progressWrap.classList.toggle('hidden', state === 'idle');

    // Remove pause banner if running again
    if (state === 'running') removePauseBanner();

    // Re-show suggestions when idle
    if (state === 'idle' || state === 'complete') {
      if ($suggestions) {
        $suggestions.querySelectorAll('.suggestion-chip').forEach(c => c.classList.remove('hidden'));
      }
    }

    // Step text
    if (state === 'idle') $stepText.textContent = 'Ready';
    else if (state === 'error') $stepText.textContent = 'Error';
    else if (state === 'paused') $stepText.textContent = 'Paused — waiting for you';
  }

  function showScreenshot(base64) {
    if (!base64) return;
    $emptyState.style.display = 'none';
    $screenshotImg.style.display = 'block';
    $screenshotImg.src = 'data:image/png;base64,' + base64;
  }

  function switchView(view) {
    currentView = view;
    $btnClean.classList.toggle('active', view === 'clean');
    $btnVision.classList.toggle('active', view === 'vision');

    if (view === 'clean' && cleanScreenshot) showScreenshot(cleanScreenshot);
    else if (view === 'vision' && visionScreenshot) showScreenshot(visionScreenshot);
  }

  function updateProgress(step, total) {
    const pct = Math.min((step / total) * 100, 100);
    $progressBar.style.width = pct + '%';
    $progressWrap.classList.remove('hidden');
  }

  // Action type → icon + CSS class
  const ACTION_META = {
    navigate:       { icon: '🧭', cls: 'navigate', label: 'Navigate' },
    click:          { icon: '👆', cls: 'click',    label: 'Click' },
    type:           { icon: '⌨️', cls: 'type',     label: 'Type' },
    scroll:         { icon: '📜', cls: 'scroll',   label: 'Scroll' },
    wait:           { icon: '⏳', cls: 'wait',     label: 'Wait' },
    TASK_COMPLETE:  { icon: '✅', cls: 'success',  label: 'Complete' },
    verify_success: { icon: '✓',  cls: 'verify',   label: 'Verified' },
    verify_failed:  { icon: '✗',  cls: 'error',    label: 'Verify Failed' },
    loop_detected:  { icon: '🔄', cls: 'error',    label: 'Loop Detected' },
    pause_for_user: { icon: '⏸',  cls: 'scroll',   label: 'Paused' },
    select_option:  { icon: '📋', cls: 'click',    label: 'Select' },
    press_key:      { icon: '⌨️',  cls: 'type',     label: 'Key Press' },
  };

  function addLogEntry(data) {
    const empty = $logContainer.querySelector('.log-empty');
    if (empty) empty.remove();

    const meta = ACTION_META[data.action] || { icon: '❓', cls: 'wait', label: data.action };
    const time = data.timestamp ? new Date(data.timestamp).toLocaleTimeString() : '';

    let desc = meta.label;
    if (data.action === 'click' && data.elementId) {
      desc = `Click element [${data.elementId}]`;
    } else if (data.action === 'type' && data.params?.text) {
      desc = `Type: "${data.params.text.substring(0, 60)}${data.params.text.length > 60 ? '…' : ''}"`;
    } else if (data.action === 'navigate' && data.params?.url) {
      desc = `Navigate to ${data.params.url.substring(0, 50)}…`;
    } else if (data.action === 'scroll') {
      desc = `Scroll ${data.params?.direction || 'down'} ${data.params?.amount || 400}px`;
    } else if (data.action === 'verify_success') {
      desc = `✓ Verified text entered correctly`;
    } else if (data.action === 'verify_failed') {
      desc = `✗ Text verification failed — retrying`;
    } else if (data.action === 'press_key') {
      desc = `Press key: ${data.params?.key || '?'}`;
    } else if (data.action === 'pause_for_user') {
      desc = `⏸ ${data.params?.message || 'Waiting for user action'}`;
    } else if (data.action === 'select_option') {
      desc = `Select "${data.params?.value || ''}" in element [${data.elementId}]`;
    }

    const entry = document.createElement('div');
    entry.className = `log-entry ${meta.cls}`;
    entry.innerHTML = `
      <span class="log-icon">${meta.icon}</span>
      <div class="log-body">
        <div class="log-action">${desc}</div>
        ${data.reasoning ? `<div class="log-reasoning">${data.reasoning}</div>` : ''}
      </div>
      <span class="log-time">${time}</span>
    `;

    $logContainer.appendChild(entry);
    $logContainer.scrollTop = $logContainer.scrollHeight;
    logEntryCount++;
    $logCount.textContent = logEntryCount;
  }

  function addSimpleLogEntry(data) {
    const empty = $logContainer.querySelector('.log-empty');
    if (empty) empty.remove();

    const levelMeta = {
      ACTION:  { icon: '⚡', cls: 'click' },
      ERROR:   { icon: '❌', cls: 'error' },
      SUCCESS: { icon: '✅', cls: 'success' },
      AI:      { icon: '🧠', cls: 'ai' },
    };

    const meta = levelMeta[data.level] || { icon: 'ℹ️', cls: 'wait' };
    const time = data.timestamp ? new Date(data.timestamp).toLocaleTimeString() : '';

    const entry = document.createElement('div');
    entry.className = `log-entry ${meta.cls}`;
    entry.innerHTML = `
      <span class="log-icon">${meta.icon}</span>
      <div class="log-body">
        <div class="log-action">${data.message.substring(0, 120)}</div>
      </div>
      <span class="log-time">${time}</span>
    `;

    $logContainer.appendChild(entry);
    $logContainer.scrollTop = $logContainer.scrollHeight;
    logEntryCount++;
    $logCount.textContent = logEntryCount;
  }

  function showToast(message, type = 'error') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    $toastBox.appendChild(toast);

    setTimeout(() => {
      toast.style.animation = 'toastOut 0.3s ease-in forwards';
      setTimeout(() => toast.remove(), 300);
    }, 5000);
  }

  // ─── Pause Banner ──────────────────────────────────────────────────────

  function showPauseBanner(message) {
    removePauseBanner();
    const banner = document.createElement('div');
    banner.id = 'pause-banner';
    banner.className = 'pause-banner';
    banner.innerHTML = `
      <div class="pause-content">
        <span class="pause-icon">⏸</span>
        <div class="pause-text">
          <strong>Agent paused — needs your help</strong>
          <p>${message}</p>
        </div>
        <button id="btn-resume" class="btn btn-start" onclick="document.getElementById('pause-banner').remove()">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
          Resume
        </button>
      </div>
    `;
    $screenshotBox.prepend(banner);

    banner.querySelector('#btn-resume').addEventListener('click', () => {
      socket.emit('resume_task');
      removePauseBanner();
    });
  }

  function removePauseBanner() {
    const existing = document.getElementById('pause-banner');
    if (existing) existing.remove();
  }

})();
