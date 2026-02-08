const minutesEl = document.getElementById("minutes");
const secondsEl = document.getElementById("seconds");
const startBtn = document.getElementById("start-btn");
const resetBtn = document.getElementById("reset-btn");
const timerDisplay = document.querySelector(".timer-display");
const statusEl = document.getElementById("status");
const focusInput = document.getElementById("focus-min");
const restInput = document.getElementById("rest-min");

let remainingSeconds = 0;
let phase = "focus"; // "focus" | "rest"
let intervalId = null;
let isRunning = false;
let audioContext = null;

function getFocusSeconds() {
  const min = parseInt(focusInput.value, 10);
  if (isNaN(min) || min < 1) return 25 * 60;
  return Math.min(120, Math.max(1, min)) * 60;
}

function getRestSeconds() {
  const min = parseInt(restInput.value, 10);
  if (isNaN(min) || min < 1) return 5 * 60;
  return Math.min(60, Math.max(1, min)) * 60;
}

function setInputsEnabled(enabled) {
  focusInput.disabled = !enabled;
  restInput.disabled = !enabled;
}

function getAudioContext() {
  if (!audioContext) {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
  }
  return audioContext;
}

function playAlarm() {
  try {
    const ctx = getAudioContext();
    if (ctx.state === "suspended") ctx.resume();
    const playBeep = (startTime, frequency = 880, duration = 0.15) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = frequency;
      osc.type = "sine";
      gain.gain.setValueAtTime(0.3, startTime);
      gain.gain.exponentialRampToValueAtTime(0.01, startTime + duration);
      osc.start(startTime);
      osc.stop(startTime + duration);
    };
    playBeep(0);
    playBeep(0.25);
    playBeep(0.5);
  } catch (_) {}
}

function pad(num) {
  return String(num).padStart(2, "0");
}

function render() {
  const mins = Math.floor(remainingSeconds / 60);
  const secs = remainingSeconds % 60;
  minutesEl.textContent = pad(mins);
  secondsEl.textContent = pad(secs);

  if (remainingSeconds === 0 && isRunning) {
    timerDisplay.classList.add("finished");
  } else {
    timerDisplay.classList.remove("finished");
  }
}

function switchPhase() {
  if (phase === "focus") {
    phase = "rest";
    remainingSeconds = getRestSeconds();
    statusEl.textContent = "Time's up! Take a break.";
  } else {
    phase = "focus";
    remainingSeconds = getFocusSeconds();
    statusEl.textContent = "Break over! Ready to focus.";
  }
  render();
}

function tick() {
  if (remainingSeconds <= 0) {
    remainingSeconds = 0;
    render();
    playAlarm();
    switchPhase();
    return;
  }
  remainingSeconds--;
  if (phase === "focus") {
    statusEl.textContent = "Focus…";
  } else {
    statusEl.textContent = "Break…";
  }
  render();
}

function startTimer() {
  if (isRunning) {
    stopTimer();
    startBtn.textContent = "Start";
    statusEl.textContent = "Paused";
    setInputsEnabled(true);
    return;
  }

  if (remainingSeconds <= 0) {
    phase = "focus";
    remainingSeconds = getFocusSeconds();
  }

  isRunning = true;
  startBtn.textContent = "Pause";
  startBtn.classList.add("running");
  setInputsEnabled(false);
  statusEl.textContent = phase === "focus" ? "Focus…" : "Break…";
  getAudioContext();

  intervalId = setInterval(tick, 1000);
}

function stopTimer() {
  isRunning = false;
  startBtn.textContent = "Start";
  startBtn.classList.remove("running");
  setInputsEnabled(true);
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
  }
}

function resetTimer() {
  stopTimer();
  phase = "focus";
  remainingSeconds = getFocusSeconds();
  render();
  statusEl.textContent = "";
}

startBtn.addEventListener("click", startTimer);
resetBtn.addEventListener("click", resetTimer);

focusInput.addEventListener("change", () => {
  if (!isRunning && phase === "focus") {
    remainingSeconds = getFocusSeconds();
    render();
  }
});
restInput.addEventListener("change", () => {
  if (!isRunning && phase === "rest") {
    remainingSeconds = getRestSeconds();
    render();
  }
});

// Initial display from focus interval
remainingSeconds = getFocusSeconds();
render();
