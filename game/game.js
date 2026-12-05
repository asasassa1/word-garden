// Word Garden — offline anagram + word ladder game. No network, no build step.
const SETS = [
  { letters: "GARDENS", hint: "garden, danger, ranges" },
  { letters: "PLANETS", hint: "planet, plates, plants" },
  { letters: "FLOWERS", hint: "flower, slower, wolves" },
  { letters: "STARTED", hint: "started, darted, treats" },
  { letters: "READING", hint: "reading, dear, garden" },
];

let letters = "GARDENS", found = new Set(), score = 0, combo = 0, timeLeft = 90, timer = null, started = false;

const $ = (id) => document.getElementById(id);

function renderLetters() {
  $("letters").innerHTML = [...letters].map((c) => `<span>${c}</span>`).join("");
}
function canSpell(word) {
  const pool = [...letters];
  for (const ch of word) {
    const i = pool.indexOf(ch);
    if (i === -1) return false;
    pool.splice(i, 1);
  }
  return true;
}
function startTimer() {
  if (started) return;
  started = true;
  $("message").textContent = "Clock started — 90 seconds!";
  timer = setInterval(() => {
    timeLeft--;
    $("time").textContent = timeLeft;
    if (timeLeft <= 0) {
      clearInterval(timer);
      // Remember the best score on this device, so a return visit has a target.
      let best = 0;
      try { best = Number(localStorage.getItem("word-garden-best") || 0); } catch (e) { best = 0; }
      if (score > best) {
        best = score;
        try { localStorage.setItem("word-garden-best", String(best)); } catch (e) {}
        $("message").textContent = `Time! New best: ${score} points with ${found.size} words. Press New letters to play again.`;
      } else {
        $("message").textContent = `Time! You found ${found.size} words and scored ${score} (best ${best}). Press New letters to play again.`;
      }
      $("word-input").disabled = true;
    }
  }, 1000);
}
function newGame() {
  const pick = SETS[Math.floor(Math.random() * SETS.length)];
  letters = pick.letters; found = new Set(); score = 0; combo = 0; timeLeft = 90; started = false;
  clearInterval(timer);
  $("time").textContent = 90; $("score").textContent = 0; $("count").textContent = 0; $("combo").textContent = "×1";
  $("found").innerHTML = ""; $("flowers").textContent = ""; $("word-input").disabled = false;
  $("message").textContent = `New letters! Try: ${pick.hint}.`;
  renderLetters(); $("word-input").focus();
}
function shuffle() {
  letters = [...letters].sort(() => Math.random() - 0.5).join("");
  renderLetters();
}

$("word-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const input = $("word-input");
  const word = input.value.trim().toUpperCase();
  input.value = "";
  if (word.length < 3) { $("message").textContent = "Words need at least 3 letters."; return; }
  if (found.has(word)) { $("message").textContent = `${word} is already in your garden.`; combo = 0; $("combo").textContent = "×1"; return; }
  if (!canSpell(word)) { $("message").textContent = `${word} does not use only these letters.`; combo = 0; $("combo").textContent = "×1"; return; }
  if (!WORDS.has(word.toLowerCase())) { $("message").textContent = `${word} is not in our word list — try a more common word.`; combo = 0; $("combo").textContent = "×1"; return; }
  startTimer();
  found.add(word); combo++;
  const mult = Math.min(combo, 5);
  const pts = word.length * 10 * mult;
  score += pts;
  $("score").textContent = score; $("count").textContent = found.size; $("combo").textContent = `×${mult}`;
  const li = document.createElement("li");
  li.textContent = `${word} +${pts}`;
  $("found").appendChild(li);
  $("flowers").textContent += word.length >= 6 ? "🌻" : word.length >= 5 ? "🌷" : "🌼";
  $("message").textContent = `${word} bloomed! +${pts} points.`;
});

$("shuffle").addEventListener("click", shuffle);
$("new-game").addEventListener("click", newGame);

// Tabs
$("tab-anagram").addEventListener("click", () => {
  $("tab-anagram").classList.add("active"); $("tab-ladder").classList.remove("active");
  $("panel-anagram").classList.remove("hidden"); $("panel-ladder").classList.add("hidden");
});
$("tab-ladder").addEventListener("click", () => {
  $("tab-ladder").classList.add("active"); $("tab-anagram").classList.remove("active");
  $("panel-ladder").classList.remove("hidden"); $("panel-anagram").classList.add("hidden");
});

// Word ladder: CAT -> DOG
let current = "CAT", steps = 0;
function diffOne(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d++;
  return d === 1;
}
$("ladder-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const input = $("ladder-input");
  const word = input.value.trim().toUpperCase();
  input.value = "";
  if (word === "DOG") {
    if (!diffOne(current, word)) { $("ladder-message").textContent = "DOG must differ by exactly one letter from " + current + "."; return; }
    steps++;
    $("ladder-steps").textContent = steps;
    const li = document.createElement("li"); li.textContent = "DOG"; $("ladder-path").appendChild(li);
    $("ladder-message").textContent = `You did it in ${steps} steps! CAT to DOG. Press Restart to climb again.`;
    return;
  }
  if (!diffOne(current, word)) { $("ladder-message").textContent = `${word} must change exactly one letter from ${current}.`; return; }
  if (!WORDS.has(word.toLowerCase())) { $("ladder-message").textContent = `${word} is not in our word list.`; return; }
  current = word; steps++;
  $("ladder-current").textContent = current; $("ladder-steps").textContent = steps;
  const li = document.createElement("li"); li.textContent = word; $("ladder-path").appendChild(li);
  $("ladder-message").textContent = `Nice climb! Now find a word one letter away from ${current}.`;
});
$("ladder-reset").addEventListener("click", () => {
  current = "CAT"; steps = 0;
  $("ladder-current").textContent = "CAT"; $("ladder-steps").textContent = 0;
  $("ladder-path").innerHTML = "<li>CAT</li>";
  $("ladder-message").textContent = "CAT → COT → DOT → DOG. Can you do it in 3 steps?";
});

renderLetters();
