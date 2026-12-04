const elements = {
  themeToggle: document.getElementById("theme-toggle"),
  themeIcon: document.getElementById("theme-icon"),
  themeLabel: document.getElementById("theme-label"),
  duration: document.getElementById("duration-select"),
  difficulty: document.getElementById("difficulty-select"),
  newTest: document.getElementById("new-test-button"),
  status: document.getElementById("game-status"),
  time: document.getElementById("time-value"),
  wpm: document.getElementById("wpm-value"),
  accuracy: document.getElementById("accuracy-value"),
  words: document.getElementById("words-value"),
  progress: document.getElementById("progress-fill"),
  wordDisplay: document.getElementById("word-display"),
  wordCounter: document.getElementById("word-counter"),
  input: document.getElementById("word-input"),
  hint: document.getElementById("input-hint"),
  start: document.getElementById("start-button"),
  reset: document.getElementById("reset-button"),
  bestWpm: document.getElementById("best-wpm"),
  bestDetail: document.getElementById("best-detail"),
  history: document.getElementById("history-list"),
  clearHistory: document.getElementById("clear-history-button"),
  modal: document.getElementById("result-modal"),
  closeResult: document.getElementById("close-result-button"),
  tryAgain: document.getElementById("try-again-button"),
  resultWpm: document.getElementById("result-wpm"),
  resultAccuracy: document.getElementById("result-accuracy"),
  resultWords: document.getElementById("result-words"),
  resultMessage: document.getElementById("result-message")
};

const WORD_BANK = {
  easy: [
    "apple", "bright", "chair", "dream",
    "green", "happy", "light", "music",
    "ocean", "plant", "quick", "smile",
    "table", "water", "world", "yellow"
  ],

  medium: [
    "ability", "balance", "browser", "capture",
    "develop", "example", "feature", "journey",
    "keyboard", "library", "monitor", "practice",
    "project", "quality", "science", "website"
  ],

  hard: [
    "absolutely", "architecture", "consistency",
    "determination", "functionality", "implementation",
    "independent", "performance", "professional",
    "responsibility", "synchronization", "visualization"
  ]
};

const HISTORY_KEY = "typemaster-history-v1";
const THEME_KEY = "typemaster-theme-v1";

let gameState = "ready";
let currentWord = "";
let remainingSeconds = Number(elements.duration.value);
let totalSeconds = remainingSeconds;
let timerId = null;
let startedAt = null;

let completedWords = 0;
let completedCorrectChars = 0;
let completedTypedChars = 0;
let currentWordNumber = 1;

let latestWpm = 0;
let latestAccuracy = 100;

// Load saved history
function readHistory() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(HISTORY_KEY) || "[]"
    );

    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

// Save history
function saveHistory(history) {
  localStorage.setItem(
    HISTORY_KEY,
    JSON.stringify(history.slice(0, 10))
  );
}

// Theme management
function setTheme(theme) {
  const dark = theme === "dark";

  document.body.classList.toggle("dark-theme", dark);

  elements.themeIcon.textContent = dark ? "🌙" : "☀️";

  elements.themeLabel.textContent = dark
    ? "Dark mode"
    : "Light mode";

  localStorage.setItem(THEME_KEY, theme);
}

// Generate random word
function randomWord() {
  const list = WORD_BANK[elements.difficulty.value];

  let next = list[
    Math.floor(Math.random() * list.length)
  ];

  if (list.length > 1 && next === currentWord) {
    next = list[(list.indexOf(next) + 1) % list.length];
  }

  return next;
}

// Display next word
function showNextWord() {
  currentWord = randomWord();

  elements.wordDisplay.textContent = currentWord;

  elements.wordCounter.textContent =
    `Word ${currentWordNumber}`;
}

// Get current input statistics
function getCurrentInputStats() {
  const typed = elements.input.value;

  let correct = 0;

  for (let i = 0; i < typed.length; i++) {
    if (typed[i] === currentWord[i]) {
      correct++;
    }
  }

  return {
    typed: typed.length,
    correct: correct
  };
}

// Calculate elapsed time
function getElapsedSeconds() {
  if (!startedAt) return 0;

  return Math.max(
    0,
    (Date.now() - startedAt) / 1000
  );
}

// Calculate WPM and accuracy
function updateStats() {
  const current =
    gameState === "running"
      ? getCurrentInputStats()
      : { typed: 0, correct: 0 };

  const typedChars =
    completedTypedChars + current.typed;

  const correctChars =
    completedCorrectChars + current.correct;

  const elapsedMinutes = Math.max(
    getElapsedSeconds() / 60,
    1 / 60
  );

  // Standard typing calculation:
  // Five characters are counted as one word.
  latestWpm =
    gameState === "running"
      ? Math.round(
          (correctChars / 5) / elapsedMinutes
        )
      : latestWpm;

  latestAccuracy =
    typedChars === 0
      ? 100
      : Math.round(
          (correctChars / typedChars) * 100
        );

  elements.wpm.textContent = latestWpm;

  elements.accuracy.innerHTML =
    `${latestAccuracy}<span class="stat-unit">%</span>`;

  elements.words.textContent = completedWords;
}

// Update timer display
function updateTimerUI() {
  elements.time.innerHTML =
    `${remainingSeconds}<span class="stat-unit">s</span>`;

  elements.progress.style.width =
    `${Math.max(
      0,
      (remainingSeconds / totalSeconds) * 100
    )}%`;
}

// Update game status
function setStatus(status) {
  elements.status.textContent = status;
}

// Start game
function startGame() {
  if (gameState === "running") return;

  clearInterval(timerId);

  resetSessionData();

  gameState = "running";

  startedAt = Date.now();

  elements.input.disabled = false;
  elements.input.value = "";
  elements.input.placeholder = "Type the word here...";

  elements.duration.disabled = true;
  elements.difficulty.disabled = true;

  elements.start.disabled = true;
  elements.start.textContent = "Test running";

  elements.hint.textContent =
    "Type the displayed word correctly, then press Space or Enter.";

  setStatus("In progress");

  showNextWord();

  elements.input.focus();

  updateStats();

  timerId = setInterval(() => {
    const elapsed = Math.floor(getElapsedSeconds());

    remainingSeconds = Math.max(
      0,
      totalSeconds - elapsed
    );

    updateTimerUI();
    updateStats();

    if (remainingSeconds <= 0) {
      finishGame();
    }
  }, 100);
}

// Reset session data
function resetSessionData() {
  remainingSeconds = Number(elements.duration.value);

  totalSeconds = remainingSeconds;

  completedWords = 0;
  completedCorrectChars = 0;
  completedTypedChars = 0;

  currentWordNumber = 1;

  latestWpm = 0;
  latestAccuracy = 100;

  startedAt = null;

  elements.input.value = "";

  elements.time.innerHTML =
    `${remainingSeconds}<span class="stat-unit">s</span>`;

  elements.wpm.textContent = "0";

  elements.accuracy.innerHTML =
    '100<span class="stat-unit">%</span>';

  elements.words.textContent = "0";

  elements.progress.style.width = "100%";
}

// Reset complete game
function resetGame() {
  clearInterval(timerId);

  timerId = null;

  gameState = "ready";

  resetSessionData();

  currentWord = "";

  elements.wordDisplay.textContent = "ready";
  elements.wordCounter.textContent = "Word 1";

  elements.input.disabled = true;
  elements.input.placeholder =
    "Click Start test to begin...";

  elements.duration.disabled = false;
  elements.difficulty.disabled = false;

  elements.start.disabled = false;
  elements.start.textContent = "Start test";

  elements.hint.textContent =
    "Press Start test, then type each word and press Space or Enter.";

  setStatus("Ready");
}

// Finish game
function finishGame() {
  if (gameState !== "running") return;

  clearInterval(timerId);

  timerId = null;

  remainingSeconds = 0;

  updateTimerUI();

  const elapsedMinutes = Math.max(
    getElapsedSeconds() / 60,
    1 / 60
  );

  // Include the unfinished word in final statistics.
  const unfinished = getCurrentInputStats();

  const finalCorrectChars =
    completedCorrectChars + unfinished.correct;

  const finalTypedChars =
    completedTypedChars + unfinished.typed;

  latestWpm = Math.round(
    (finalCorrectChars / 5) / elapsedMinutes
  );

  latestAccuracy =
    finalTypedChars === 0
      ? 100
      : Math.round(
          (finalCorrectChars / finalTypedChars) * 100
        );

  gameState = "finished";

  elements.input.disabled = true;

  elements.duration.disabled = false;
  elements.difficulty.disabled = false;

  elements.start.disabled = false;
  elements.start.textContent = "Start again";

  setStatus("Completed");

  updateStatsAfterFinish();

  saveResult();

  renderHistory();
  renderBestScore();

  // Display results
  elements.resultWpm.textContent = latestWpm;

  elements.resultAccuracy.textContent =
    `${latestAccuracy}%`;

  elements.resultWords.textContent =
    completedWords;

  elements.resultMessage.textContent =
    latestWpm >= 40
      ? "Great session! Keep practising to improve your consistency."
      : "Good effort! Regular short sessions can help you build speed.";

  elements.modal.classList.remove("hidden");

  elements.tryAgain.focus();
}

// Update final statistics
function updateStatsAfterFinish() {
  elements.wpm.textContent = latestWpm;

  elements.accuracy.innerHTML =
    `${latestAccuracy}<span class="stat-unit">%</span>`;

  elements.words.textContent = completedWords;
}

// Handle typing
function handleTyping(event) {
  if (gameState !== "running") return;

  const value = elements.input.value;

  updateStats();

  if (
    (event.inputType === "insertText" ||
      event.inputType === "insertFromPaste") &&
    (value.endsWith(" ") || value.endsWith("\n"))
  ) {
    const attempt = value.trim();

    if (attempt === currentWord) {
      completedWords++;

      completedCorrectChars += currentWord.length;
      completedTypedChars += currentWord.length;

      currentWordNumber++;

      elements.input.value = "";

      showNextWord();

      updateStats();
    } else {
      elements.input.value = attempt;

      elements.hint.textContent =
        "Not quite — correct the word and press Space or Enter.";
    }

    return;
  }

  // Accept exact word without requiring a trailing space.
  if (value === currentWord) {
    completedWords++;

    completedCorrectChars += currentWord.length;
    completedTypedChars += currentWord.length;

    currentWordNumber++;

    elements.input.value = "";

    showNextWord();

    updateStats();
  }
}

// Save completed test
function saveResult() {
  const history = readHistory();

  const result = {
    wpm: latestWpm,
    accuracy: latestAccuracy,
    words: completedWords,
    duration: totalSeconds,
    difficulty: elements.difficulty.value,
    date: new Date().toISOString()
  };

  history.unshift(result);

  saveHistory(history);
}

// Display history
function renderHistory() {
  const history = readHistory();

  if (history.length === 0) {
    elements.history.innerHTML =
      '<p class="empty-state">Your completed tests will appear here.</p>';

    return;
  }

  elements.history.innerHTML = history
    .slice(0, 5)
    .map((item) => {
      const date = new Date(item.date);

      const dateLabel = Number.isNaN(date.getTime())
        ? "Recent"
        : date.toLocaleDateString(undefined, {
            month: "short",
            day: "numeric"
          });

      return `
        <div class="history-row">
          <span>
            <strong>${item.wpm} WPM</strong>
            <span class="history-meta">
              · ${item.accuracy}% accuracy
            </span>
          </span>

          <span class="history-meta">
            ${dateLabel}
          </span>
        </div>
      `;
    })
    .join("");
}

// Display personal best
function renderBestScore() {
  const history = readHistory();

  if (history.length === 0) {
    elements.bestWpm.textContent = "—";

    elements.bestDetail.textContent =
      "Complete a test to set your personal best.";

    return;
  }

  const best = history.reduce(
    (top, item) =>
      item.wpm > top.wpm ? item : top,
    history[0]
  );

  elements.bestWpm.textContent = best.wpm;

  elements.bestDetail.textContent =
    `${best.accuracy}% accuracy · ${best.duration}s · ${best.difficulty}`;
}

// Theme button
elements.themeToggle.addEventListener("click", () => {
  const nextTheme =
    document.body.classList.contains("dark-theme")
      ? "light"
      : "dark";

  setTheme(nextTheme);
});

// Start button
elements.start.addEventListener(
  "click",
  startGame
);

// Reset button
elements.reset.addEventListener(
  "click",
  resetGame
);

// New test button
elements.newTest.addEventListener(
  "click",
  resetGame
);

// Typing input
elements.input.addEventListener(
  "input",
  handleTyping
);

// Difficulty selection
elements.duration.addEventListener(
  "change",
  resetGame
);

elements.difficulty.addEventListener(
  "change",
  resetGame
);

// Clear history
elements.clearHistory.addEventListener(
  "click",
  () => {
    if (!window.confirm("Clear all saved typing results?")) {
      return;
    }

    localStorage.removeItem(HISTORY_KEY);

    renderHistory();
    renderBestScore();
  }
);

// Close results
elements.closeResult.addEventListener(
  "click",
  () => {
    elements.modal.classList.add("hidden");
  }
);

// Try again
elements.tryAgain.addEventListener(
  "click",
  () => {
    elements.modal.classList.add("hidden");

    resetGame();

    startGame();
  }
);

// Close modal when clicking outside
elements.modal.addEventListener(
  "click",
  (event) => {
    if (event.target === elements.modal) {
      elements.modal.classList.add("hidden");
    }
  }
);

// Escape key
document.addEventListener(
  "keydown",
  (event) => {
    if (event.key === "Escape") {
      elements.modal.classList.add("hidden");
    }
  }
);

// Load saved theme
const savedTheme = localStorage.getItem(THEME_KEY);

setTheme(
  savedTheme === "dark" ? "dark" : "light"
);

// Initialize application
resetGame();

renderHistory();

renderBestScore();