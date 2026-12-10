const STORY_KEY = "polvere-story-v3";
const ROOT_ORDER = ["Documents", "Photographs", "Videos", "Messages", "????", "backup.zip"];
const AUTO_CLOSE_SECOND = 0;
const GARBLE_CHARS = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%^&*@!?~";

const PHOTO_NAMES = Object.keys(FS.children.Photographs.children).filter(n => {
  const node = FS.children.Photographs.children[n];
  return node.type === "image" && !node.locked;
});
const STORY_PHOTOS = { first: PHOTO_NAMES[0], second: PHOTO_NAMES[1], third: PHOTO_NAMES[2] };
const EXTRA_PHOTOS = PHOTO_NAMES.slice(3);

const GATED = {
  "Photographs": "masked",
  "Videos": "masked",
  "Messages": "masked",
  "????": "masked",
  "backup.zip": "masked"
};
GATED["Photographs/" + STORY_PHOTOS.second] = "masked";
if (STORY_PHOTOS.third) GATED["Photographs/" + STORY_PHOTOS.third] = "hidden";
EXTRA_PHOTOS.forEach(n => { GATED["Photographs/" + n] = "hidden"; });

function defaultStory() {
  return { revealed: ["Documents"], flags: {} };
}

function loadStory() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORY_KEY));
    if (saved && Array.isArray(saved.revealed)) return Object.assign(defaultStory(), saved);
  } catch (e) {}
  return defaultStory();
}

const story = loadStory();

function saveStory() {
  try {
    sessionStorage.setItem(STORY_KEY, JSON.stringify(story));
  } catch (e) {}
}

let freshKey = null;

function keyOf(path, name) {
  return path.concat(name).join("/");
}

function visibility(path, name) {
  const key = keyOf(path, name);
  if (story.revealed.includes(key)) return "visible";
  return GATED[key] || "visible";
}

function isMasked(path, name) {
  return visibility(path, name) !== "visible";
}

function revealEntry(path, name) {
  const key = keyOf(path, name);
  if (story.revealed.includes(key)) return;
  story.revealed.push(key);
  freshKey = key;
  saveStory();
  if (typeof refreshFolder === "function") refreshFolder(path);
}

function takeFresh(path, name) {
  const key = keyOf(path, name);
  if (freshKey !== key) return false;
  freshKey = null;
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
  return story.revealed.includes("Photographs") ? null : "Last accessed: Documents/untitled.txt";
}

function garble(text) {
  return text.replace(/[^\s]/g, () => GARBLE_CHARS[Math.floor(Math.random() * GARBLE_CHARS.length)]);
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

function showMessage(text, onClose) {
  const old = document.querySelector(".dialog-layer");
  if (old) old.remove();

  const layer = document.createElement("div");
  layer.className = "dialog-layer";

  const box = document.createElement("div");
  box.className = "gdialog message-in";
  box.innerHTML = `
    <div class="titlebar"><span class="title-text"></span></div>
    <div class="window-content dialog-body">
      <div class="dialog-main">
        <span class="ico dialog-icon" data-icon="dialog-info"></span>
        <p class="dialog-text"></p>
      </div>
      <div class="dialog-buttons">
        <button type="button" class="gbutton default">OK</button>
      </div>
    </div>
  `;

  box.querySelector(".title-text").textContent = COPY.messageTitle;
  box.querySelector(".dialog-text").textContent = text;
  box.querySelector(".gbutton").addEventListener("click", () => {
    layer.remove();
    if (onClose) onClose();
  });

  layer.appendChild(box);
  document.getElementById("desktop").appendChild(layer);
  paintIcons(box);
}

function glitchScreen() {
  const layer = document.createElement("div");
  layer.className = "glitch screen";
  document.getElementById("desktop").appendChild(layer);
  setTimeout(() => layer.remove(), 900);
}

function addTint(instant) {
  if (document.getElementById("tint-layer")) return;
  const layer = document.createElement("div");
  layer.id = "tint-layer";
  if (instant) layer.classList.add("instant");
  document.getElementById("desktop").prepend(layer);
  requestAnimationFrame(() => requestAnimationFrame(() => layer.classList.add("on")));
}

function desktopReady() {
  setTimeout(() => showNotice(COPY.resumed, { duration: 7000 }), 1200);
}

function folderOpened(path) {
  if (path.join("/") === "Photographs" && !story.flags.introShown) {
    story.flags.introShown = true;
    saveStory();
    setTimeout(() => showMessage(COPY.photosIntro), 800);
  }
}

function imageOpened(path, name, win) {
  if (path.join("/") !== "Photographs") return;

  if (name === STORY_PHOTOS.first && !story.flags.photo1) {
    story.flags.photo1 = true;
    saveStory();
  }

  if (name === STORY_PHOTOS.second && !story.flags.photo2Seen) {
    story.flags.photo2Seen = true;
    saveStory();
    setTimeout(() => showNotice(COPY.imageRestored), 900);
    if (AUTO_CLOSE_SECOND > 0) {
      setTimeout(() => {
        if (win && win.closeWindow) win.closeWindow();
      }, AUTO_CLOSE_SECOND);
    }
  }
}

function trapOpen(name) {
  story.flags.trapped = true;
  saveStory();
  glitchScreen();
  setTimeout(() => openVideoPlayer(name, { blank: true }), 650);
}

function beforeOpen(path, name, node) {
  const here = path.join("/");

  if (here === "Documents" && name === "untitled.txt") {
    if (!story.flags.photo2Done) {
      return Object.assign({}, node, { text: garble(node.text) });
    }
    return node;
  }

  if (here === "Photographs" && STORY_PHOTOS.third && name === STORY_PHOTOS.third) {
    if (!story.flags.trapped) {
      trapOpen(name);
      return null;
    }
    if (!story.flags.blackDone) return null;
  }

  return node;
}

function sequenceB() {
  story.flags.docB = true;
  saveStory();
  addTint(false);
  setTimeout(() => showNotice(COPY.reconnected, { duration: 4000 }), 1200);
}

document.addEventListener("polvere:windowclosed", (e) => {
  const { title, extraClass } = e.detail;

  if (extraClass.includes("doc") && title === "untitled.txt") {
    if (!story.revealed.includes("Photographs")) {
      revealEntry([], "Photographs");
    } else if (story.flags.photo2Done && !story.flags.docB) {
      sequenceB();
    }
    return;
  }

  if (extraClass.includes("video") && title === STORY_PHOTOS.third &&
      story.flags.trapped && !story.flags.blackDone) {
    story.flags.blackDone = true;
    saveStory();
    EXTRA_PHOTOS.forEach((n, i) => {
      setTimeout(() => revealEntry(["Photographs"], n), 1000 + i * 700);
    });
    return;
  }

  if (!extraClass.includes("viewer")) return;

  if (title === STORY_PHOTOS.first && story.flags.photo1 && !story.flags.photo1Closed) {
    story.flags.photo1Closed = true;
    saveStory();
    revealEntry(["Photographs"], STORY_PHOTOS.second);
  }

  if (title === STORY_PHOTOS.second && story.flags.photo2Seen && !story.flags.photo2Done) {
    story.flags.photo2Done = true;
    saveStory();
    setTimeout(() => showMessage(COPY.afterPhotos), 700);
  }
});

const Story = {
  desktopReady,
  visibility,
  isMasked,
  reveal: revealEntry,
  takeFresh,
  sortRoot,
  lastAccessed: lastAccessedLine,
  folderOpened,
  imageOpened,
  beforeOpen,
  copy: COPY,
  notice: showNotice,
  message: showMessage,
  noteOpen() {},
  flag(name, value = true) {
    story.flags[name] = value;
    saveStory();
  },
  state() {
    return JSON.parse(JSON.stringify(story));
  },
  revealAll() {
    story.revealed = Object.keys(GATED);
    saveStory();
    if (typeof refreshFolder === "function") {
      refreshFolder([]);
      refreshFolder(["Photographs"]);
    }
  },
  reset() {
    try { sessionStorage.removeItem(STORY_KEY); } catch (e) {}
    location.reload();
  }
};

if (story.flags.docB) addTint(true);