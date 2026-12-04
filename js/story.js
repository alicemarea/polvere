const STORY_KEY = "polvere-story-v2";
const ROOT_ORDER = ["Documents", "Photographs", "Videos", "Messages", "????", "backup.zip"];

function defaultStory() {
  return { revealed: ["Documents"] };
}

function loadStory() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORY_KEY));
    if (saved && Array.isArray(saved.revealed)) return saved;
  } catch (e) {}
  return defaultStory();
}

const story = loadStory();

function saveStory() {
  try {
    sessionStorage.setItem(STORY_KEY, JSON.stringify(story));
  } catch (e) {}
}

let freshName = null;

function isRevealed(name) {
  return story.revealed.includes(name);
}

function revealEntry(name) {
  if (isRevealed(name)) return;
  story.revealed.push(name);
  freshName = name;
  saveStory();
  if (typeof refreshFolder === "function") refreshFolder([]);
}

function takeFresh(name) {
  if (freshName !== name) return false;
  freshName = null;
  return true;
}

function sortRoot(names) {
  const rank = n => {
    const i = ROOT_ORDER.indexOf(n);
    return i === -1 ? ROOT_ORDER.length : i;
  };
  return names.slice().sort((a, b) => rank(a) - rank(b));
}

function lastAccessedLine() {
  return isRevealed("Photographs") ? null : "Last accessed: Documents/untitled.txt";
}

function showNotice(lines, options = {}) {
  const old = document.querySelector(".notice");
  if (old) old.remove();

  const box = document.createElement("div");
  box.className = "notice";
  lines.forEach((text, i) => {
    const p = document.createElement("p");
    if (i === 0) p.className = "notice-title";
    p.textContent = text;
    box.appendChild(p);
  });

  function hide() {
    box.classList.remove("visible");
    setTimeout(() => box.remove(), 700);
  }

  if (options.onClick) {
    box.classList.add("clickable");
    box.addEventListener("click", () => {
      options.onClick();
      hide();
    });
  }

  document.body.appendChild(box);
  requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add("visible")));
  setTimeout(hide, options.duration || 6000);
}

function desktopReady() {
  setTimeout(() => {
    showNotice([
      "SESSION RESUMED.",
      "Previous session was not terminated correctly.",
      "Some records may be incomplete."
    ], { duration: 7000 });
  }, 1200);
}

document.addEventListener("polvere:windowclosed", (e) => {
  const { title, extraClass } = e.detail;
  if (extraClass.includes("doc") && title === "untitled.txt") {
    revealEntry("Photographs");
  }
});

const Story = {
  desktopReady,
  isRevealed,
  reveal: revealEntry,
  takeFresh,
  sortRoot,
  lastAccessed: lastAccessedLine,
  notice: showNotice,
  noteOpen() {},
  revealAll() {
    story.revealed = ROOT_ORDER.slice();
    saveStory();
    if (typeof refreshFolder === "function") refreshFolder([]);
  },
  reset() {
    try { sessionStorage.removeItem(STORY_KEY); } catch (e) {}
    location.reload();
  }
};