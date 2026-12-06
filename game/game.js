// Word Garden — a 90-second anagram game plus a CAT to DOG word ladder.
// Everything runs offline in the browser: no network, no build step, no account.
// The word list lives in words.js and is checked with WORDS.has().

const LETTER_SETS = [
  ["GARDENS", "garden, danger, ranges"],
  ["PLANETS", "planet, plates, plants"],
  ["FLOWERS", "flower, slower, wolves"],
  ["STARTED", "started, darted, treats"],
  ["READING", "reading, dear, garden"],
];

const ROUND_SECONDS = 90;
const MIN_WORD = 3;
const MAX_COMBO = 5;
const BEST_KEY = "word-garden-best";

const state = {
  letters: "GARDENS",
  found: new Set(),
  score: 0,
  combo: 0,
  timeLeft: ROUND_SECONDS,
  timer: null,
  clockRunning: false,
};

const ladder = { current: "CAT", steps: 0 };

const el = (id) => document.getElementById(id);

function showLetters() {
  el("letters").innerHTML = state.letters
    .split("")
    .map((ch) => `<span>${ch}</span>`)
    .join("");
}

function usesOnlyOurLetters(word) {
  const pool = state.letters.split("");
  for (const ch of word) {
    const at = pool.indexOf(ch);
    if (at < 0) return false;
    pool.splice(at, 1);
  }
  return true;
}

function readBest() {
  try {
    return Number(localStorage.getItem(BEST_KEY) || 0) || 0;
  } catch (err) {
    return 0;
  }
}

function saveBest(value) {
  try {
    localStorage.setItem(BEST_KEY, String(value));
  } catch (err) {
    // Private mode can block storage; the game still works without it.
  }
}

function finishRound() {
  clearInterval(state.timer);
  const best = readBest();
  const input = el("word-input");
  input.disabled = true;
  if (state.score > best) {
    saveBest(state.score);
    el("message").textContent =
      `Time! New best: ${state.score} points with ${state.found.size} words. Press New letters to play again.`;
  } else {
    el("message").textContent =
      `Time! You found ${state.found.size} words and scored ${state.score} (best ${best}). Press New letters to play again.`;
  }
}

function startClock() {
  if (state.clockRunning) return;
  state.clockRunning = true;
  el("message").textContent = "Clock started — 90 seconds!";
  state.timer = setInterval(() => {
    state.timeLeft -= 1;
    el("time").textContent = state.timeLeft;
    if (state.timeLeft <= 0) finishRound();
  }, 1000);
}

function resetCombo() {
  state.combo = 0;
  el("combo").textContent = "×1";
}

function dealNewLetters() {
  const [letters, hint] = LETTER_SETS[Math.floor(Math.random() * LETTER_SETS.length)];
  Object.assign(state, {
    letters,
    found: new Set(),
    score: 0,
    combo: 0,
    timeLeft: ROUND_SECONDS,
    clockRunning: false,
  });
  clearInterval(state.timer);
  el("time").textContent = ROUND_SECONDS;
  el("score").textContent = 0;
  el("count").textContent = 0;
  el("combo").textContent = "×1";
  el("found").innerHTML = "";
  el("flowers").textContent = "";
  el("word-input").disabled = false;
  el("message").textContent = `New letters! Try: ${hint}.`;
  showLetters();
  el("word-input").focus();
}

function mixLetters() {
  state.letters = state.letters
    .split("")
    .sort(() => Math.random() - 0.5)
    .join("");
  showLetters();
}

function bloomFor(word) {
  if (word.length >= 6) return "🌻";
  if (word.length >= 5) return "🌷";
  return "🌼";
}

el("word-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const input = el("word-input");
  const word = input.value.trim().toUpperCase();
  input.value = "";
  if (word.length < MIN_WORD) {
    el("message").textContent = "Words need at least 3 letters.";
    return;
  }
  if (state.found.has(word)) {
    el("message").textContent = `${word} is already in your garden.`;
    resetCombo();
    return;
  }
  if (!usesOnlyOurLetters(word)) {
    el("message").textContent = `${word} does not use only these letters.`;
    resetCombo();
    return;
  }
  if (!WORDS.has(word.toLowerCase())) {
    el("message").textContent = `${word} is not in our word list — try a more common word.`;
    resetCombo();
    return;
  }
  startClock();
  state.found.add(word);
  state.combo += 1;
  const mult = Math.min(state.combo, MAX_COMBO);
  const points = word.length * 10 * mult;
  state.score += points;
  el("score").textContent = state.score;
  el("count").textContent = state.found.size;
  el("combo").textContent = `×${mult}`;
  const item = document.createElement("li");
  item.textContent = `${word} +${points}`;
  el("found").appendChild(item);
  el("flowers").textContent += bloomFor(word);
  el("message").textContent = `${word} bloomed! +${points} points.`;
});

el("shuffle").addEventListener("click", mixLetters);
el("new-game").addEventListener("click", dealNewLetters);

// ---- Tabs: switch between the anagram garden and the word ladder ----
el("tab-anagram").addEventListener("click", () => {
  el("tab-anagram").classList.add("active");
  el("tab-ladder").classList.remove("active");
  el("panel-anagram").classList.remove("hidden");
  el("panel-ladder").classList.add("hidden");
});
el("tab-ladder").addEventListener("click", () => {
  el("tab-ladder").classList.add("active");
  el("tab-anagram").classList.remove("active");
  el("panel-ladder").classList.remove("hidden");
  el("panel-anagram").classList.add("hidden");
});

// ---- Word ladder: CAT -> DOG, one letter changed per step ----
function differsByOne(a, b) {
  if (a.length !== b.length) return false;
  let changed = 0;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) changed += 1;
  }
  return changed === 1;
}

function addLadderStep(word) {
  ladder.steps += 1;
  el("ladder-steps").textContent = ladder.steps;
  const item = document.createElement("li");
  item.textContent = word;
  el("ladder-path").appendChild(item);
}

el("ladder-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const input = el("ladder-input");
  const word = input.value.trim().toUpperCase();
  input.value = "";
  if (!differsByOne(ladder.current, word)) {
    el("ladder-message").textContent =
      `${word} must change exactly one letter from ${ladder.current}.`;
    return;
  }
  if (word === "DOG") {
    addLadderStep(word);
    el("ladder-message").textContent =
      `You did it in ${ladder.steps} steps! CAT to DOG. Press Restart to climb again.`;
    return;
  }
  if (!WORDS.has(word.toLowerCase())) {
    el("ladder-message").textContent = `${word} is not in our word list.`;
    return;
  }
  ladder.current = word;
  addLadderStep(word);
  el("ladder-current").textContent = ladder.current;
  el("ladder-message").textContent =
    `Nice climb! Now find a word one letter away from ${ladder.current}.`;
});

el("ladder-reset").addEventListener("click", () => {
  ladder.current = "CAT";
  ladder.steps = 0;
  el("ladder-current").textContent = "CAT";
  el("ladder-steps").textContent = 0;
  el("ladder-path").innerHTML = "<li>CAT</li>";
  el("ladder-message").textContent = "CAT → COT → DOT → DOG. Can you do it in 3 steps?";
});

showLetters();
if (readBest() > 0) {
  el("message").textContent =
    `Ready? Press Plant it to start the clock. Your best is ${readBest()} points.`;
}
