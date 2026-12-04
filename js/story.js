const STORY_KEY = "polvere-story";
const MIN_POPUP_GAP = 8000;

const LOCK_MESSAGES = {
  denied: () => "Access denied. You do not have permission to open this file.",
  corrupted: (name) => `The file '${name}' is corrupted and cannot be read.`,
  missing: () => "Could not open location. The file may have been moved or deleted."
};

function defaultStory() {
  return { interactions: 0, popups: 0, restored: false };
}

function loadStory() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORY_KEY));
    if (saved) return Object.assign(defaultStory(), saved);
  } catch (e) {}
  return defaultStory();
}

const story = loadStory();

function saveStory() {
  try {
    sessionStorage.setItem(STORY_KEY, JSON.stringify(story));
  } catch (e) {}
}

function currentStage() {
  if (story.restored) return 3;
  return story.interactions >= 5 ? 2 : 1;
}

function folderAt(path) {
  return path.reduce((node, key) => node.children[key], FS);
}

function applyRestored() {
  TRASH.forEach(item => {
    if (item.restoreTo) folderAt(item.restoreTo).children[item.name] = item.node;
  });
}

function closeDialog() {
  const old = document.querySelector(".dialog-layer");
  if (old) old.remove();
}

function showDialog({ title = "Warning", text, icon = "warning", buttons = [{ label: "OK" }], onClose }) {
  closeDialog();

  const layer = document.createElement("div");
  layer.className = "dialog-layer";

  const box = document.createElement("div");
  box.className = "gdialog";
  box.innerHTML = `
    <div class="titlebar">
      <span class="title-text"></span>
      <span class="win-buttons">
        <button class="close-btn" data-icon="close" title="Close"></button>
      </span>
    </div>
    <div class="window-content dialog-body">
      <div class="dialog-main">
        <span class="ico dialog-icon" data-icon="dialog-${icon}"></span>
        <p class="dialog-text"></p>
      </div>
      <div class="dialog-buttons"></div>
    </div>
  `;

  box.querySelector(".title-text").textContent = title;
  box.querySelector(".dialog-text").textContent = text;

  function dismiss() {
    layer.remove();
    if (onClose) onClose();
  }

  box.querySelector(".close-btn").addEventListener("click", dismiss);

  const actions = box.querySelector(".dialog-buttons");
  buttons.forEach(b => {
    const btn = document.createElement("button");
    btn.className = "gbutton";
    btn.textContent = b.label;
    btn.addEventListener("click", () => {
      if (b.action) b.action();
      if (!b.keepOpen) dismiss();
    });
    actions.appendChild(btn);
  });

  layer.appendChild(box);
  document.getElementById("desktop").appendChild(layer);
  paintIcons(box);
}

function closeFileWindows() {
  document.querySelectorAll(".window.viewer, .window.chat, .window.video, .window.doc").forEach(w => {
    w.querySelector(".close-btn").click();
  });
}

const POPUPS = [
  { at: 5, title: "Information", icon: "info", text: "Session restored. The last session ended unexpectedly.", buttons: [{ label: "OK" }] },
  { at: 7, title: "Information", icon: "info", text: "i have been waiting years for you to log back in.", buttons: [{ label: "OK" }] },
  { at: 9, title: "Warning", icon: "warning", text: "Low memory. Close some files?", buttons: [{ label: "Close files", action: closeFileWindows }, { label: "Ignore" }] },
  { at: 11, onLocked: true, title: "Error", icon: "error", text: "This file is already open.", buttons: [{ label: "OK" }] },
  { at: 13, title: "Question", icon: "question", text: "Are you still there?", buttons: [{ label: "Yes", keepOpen: true }] }
];

let popupTimer = null;
let lastPopupAt = 0;

function showPopup(popup) {
  story.popups++;
  saveStory();
  lastPopupAt = Date.now();
  showDialog({
    title: popup.title,
    icon: popup.icon,
    text: popup.text,
    buttons: popup.buttons,
    onClose: tryTimedPopup
  });
}

function tryTimedPopup() {
  if (popupTimer || currentStage() !== 2) return;
  const next = POPUPS[story.popups];
  if (!next) return;

  const ready = next.onLocked
    ? story.interactions >= next.at + 3
    : story.interactions >= next.at;
  if (!ready) return;

  const wait = Math.max(1500, MIN_POPUP_GAP - (Date.now() - lastPopupAt));
  popupTimer = setTimeout(() => {
    popupTimer = null;
    if (currentStage() !== 2) return;
    if (document.querySelector(".dialog-layer")) {
      setTimeout(tryTimedPopup, 3000);
      return;
    }
    showPopup(next);
  }, wait);
}

function lockedPopup() {
  if (currentStage() !== 2) return false;
  const next = POPUPS[story.popups];
  if (!next || !next.onLocked || story.interactions < next.at) return false;
  showPopup(next);
  return true;
}

function openFileGate(name, node) {
  const stage = currentStage();
  story.interactions++;
  saveStory();

  let target = node;

  if (node.locked) {
    if (lockedPopup()) return null;

    if (stage >= 2 && node.partial !== undefined) {
      target = Object.assign({}, node, { text: node.partial });
    } else {
      const message = (LOCK_MESSAGES[node.locked] || LOCK_MESSAGES.denied)(name);
      showDialog({ title: "Error", icon: "error", text: message });
      tryTimedPopup();
      return null;
    }
  }

  tryTimedPopup();
  return target;
}

function noteAppOpen() {
  story.interactions++;
  saveStory();
  tryTimedPopup();
}

function startReveal(instant) {
  if (document.getElementById("reveal-layer")) return;
  const layer = document.createElement("div");
  layer.id = "reveal-layer";
  if (instant) layer.classList.add("instant");
  document.getElementById("desktop").prepend(layer);
  requestAnimationFrame(() => requestAnimationFrame(() => layer.classList.add("on")));
}

function restoreFromTrash(item) {
  folderAt(item.restoreTo).children[item.name] = item.node;
  story.restored = true;
  saveStory();
  if (typeof refreshFolder === "function") refreshFolder(item.restoreTo);
  startReveal(false);
}

let trashWindow = null;

function openTrash() {
  if (trashWindow && document.body.contains(trashWindow)) {
    trashWindow.style.display = "flex";
    trashWindow.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    return;
  }

  const win = createWindow({
    title: "Wastebasket",
    width: 520,
    height: 340,
    extraClass: "explorer",
    icon: "trash",
    content: `
      <div class="menubar">
        <span class="t-file"><u>F</u>ile</span><span><u>E</u>dit</span><span><u>V</u>iew</span><span><u>P</u>laces</span><span><u>H</u>elp</span>
      </div>
      <div class="file-area"></div>
      <div class="statusbar"><span class="status-text"></span></div>
    `
  });
  trashWindow = win;

  const area = win.querySelector(".file-area");
  const status = win.querySelector(".status-text");
  const fileMenu = win.querySelector(".t-file");
  let selected = null;

  function select(entry, item) {
    area.querySelectorAll(".entry").forEach(x => x.classList.remove("selected"));
    entry.classList.add("selected");
    selected = item;
  }

  function tryRestore() {
    if (!selected) return;
    if (selected.restoreTo && currentStage() >= 2) {
      restoreFromTrash(selected);
      render();
    } else {
      showDialog({ title: "Error", icon: "error", text: LOCK_MESSAGES.missing() });
    }
  }

  function render() {
    const items = TRASH.filter(item => !(item.restoreTo && story.restored));
    area.innerHTML = "";
    selected = null;

    items.forEach(item => {
      const entry = createEntry(item.name, item.node);

      entry.addEventListener("click", (e) => {
        e.stopPropagation();
        select(entry, item);
      });

      entry.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        select(entry, item);
        openMenuAt(e.clientX, e.clientY, [{ label: "Restore", action: tryRestore }]);
      });

      entry.addEventListener("dblclick", () => {
        showDialog({ title: "Error", icon: "error", text: LOCK_MESSAGES.missing() });
      });

      area.appendChild(entry);
    });

    status.textContent = items.length + (items.length === 1 ? " item" : " items") + ", Free space: " + FREE_SPACE;
  }

  area.addEventListener("click", () => {
    area.querySelectorAll(".entry").forEach(x => x.classList.remove("selected"));
    selected = null;
  });

  fileMenu.addEventListener("click", () => {
    openMenu(fileMenu, [
      { label: "Restore", disabled: !selected, action: tryRestore },
      { label: "Empty Wastebasket", disabled: true }
    ]);
  });

  render();
}

const Story = {
  open: openFileGate,
  noteOpen: noteAppOpen,
  stage: currentStage,
  reset() {
    try { sessionStorage.removeItem(STORY_KEY); } catch (e) {}
    location.reload();
  },
  setCount(n) {
    story.interactions = n;
    saveStory();
    tryTimedPopup();
  }
};

if (story.restored) {
  applyRestored();
  startReveal(true);
}