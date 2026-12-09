const ROOT_NAME = "user";
const FREE_SPACE = "4.8 GB";
const openFolders = {};

const FOLDER_MENUBAR = `
  <div class="menubar">
    <span><u>F</u>ile</span><span><u>E</u>dit</span><span><u>V</u>iew</span><span><u>P</u>laces</span><span><u>H</u>elp</span>
  </div>
`;

function getNode(path) {
  let node = FS;
  for (const name of path) {
    node = node.children[name];
    if (!node) return null;
  }
  return node;
}

function createEntry(name, node) {
  const entry = document.createElement("div");
  entry.className = "entry";

  const ico = document.createElement("span");
  ico.className = "ico";

  if (node.type === "image" && node.src) {
    ico.classList.add("thumb");
    ico.style.backgroundImage = `url("${node.src}")`;
    const probe = new Image();
    probe.onerror = () => {
      ico.classList.remove("thumb");
      ico.style.backgroundImage = "";
      ico.dataset.icon = "page";
      paintIcons(ico);
    };
    probe.src = node.src;
  } else {
    ico.dataset.icon = node.type === "folder" ? "folder" : "page";
  }

  const label = document.createElement("span");
  label.className = "entry-label";
  label.textContent = name;

  entry.append(ico, label);
  paintIcons(entry);
  return entry;
}

function openFile(folderPath, name, node) {
  if (node.type === "image") {
    openImageViewer(folderPath, name);
    Story.imageOpened(folderPath, name, lastCreatedWindow);
    return;
  }
  if (node.type === "message") {
    openChatViewer(name, node);
    return;
  }
  if (node.type === "video") {
    openVideoPlayer(name, node);
    return;
  }
  if (node.type === "text") {
    openDocument(name, node);
    return;
  }
  createWindow({
    title: name,
    width: 360,
    height: 220,
    content: `<p>Type: ${node.type}</p><p>This file type has no viewer yet.</p>`
  });
}

function refreshFolder(path) {
  const win = openFolders[path.join("/")];
  if (win && document.body.contains(win) && win.refresh) win.refresh();
}

function openFolder(path) {
  const key = path.join("/");
  const existing = openFolders[key];
  if (existing && document.body.contains(existing)) {
    existing.style.display = "flex";
    existing.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    return existing;
  }

  const name = path.length ? path[path.length - 1] : ROOT_NAME;

  const win = createWindow({
    title: name,
    width: 520,
    height: 340,
    extraClass: "explorer",
    icon: "folder",
    content: FOLDER_MENUBAR + `
      <div class="file-area"></div>
      <div class="statusbar has-parent">
        <button class="parent-btn"><span class="parent-name"></span><span>▾</span></button>
        <span class="status-text"></span>
      </div>
    `
  });
  openFolders[key] = win;

  const area = win.querySelector(".file-area");
  const statusEl = win.querySelector(".status-text");
  let statusTimer = null;

  function setStatus() {
    const special = path.length === 0 ? Story.lastAccessed() : null;
    if (special) {
      statusEl.textContent = special;
      return;
    }
    const count = Object.keys(getNode(path).children).length;
    statusEl.textContent = count + (count === 1 ? " item" : " items") + ", Free space: " + FREE_SPACE;
  }

  function flashStatus(text) {
    statusEl.textContent = text;
    clearTimeout(statusTimer);
    statusTimer = setTimeout(setStatus, 3500);
  }

  function deselect() {
    area.querySelectorAll(".entry").forEach(x => x.classList.remove("selected"));
  }

  function render() {
    const node = getNode(path);
    let names = Object.keys(node.children);
    if (path.length === 0) names = Story.sortRoot(names);
    area.innerHTML = "";

    names.forEach(childName => {
      const child = node.children[childName];
      const masked = Story.isMasked(path, childName);
      const shown = masked ? Object.assign({}, child, { src: undefined }) : child;
      const entry = createEntry(masked ? "???" : childName, shown);

      if (masked) {
        entry.classList.add("masked");
      } else if (Story.takeFresh(path, childName)) {
        entry.classList.add("fresh");
      }

      entry.addEventListener("click", (e) => {
        e.stopPropagation();
        deselect();
        entry.classList.add("selected");
      });

      entry.addEventListener("dblclick", () => {
        if (masked) {
          flashStatus(Story.copy.incomplete);
          return;
        }
        if (child.type === "folder") {
          openFolder([...path, childName]);
        } else {
          openFile(path, childName, child);
        }
      });

      area.appendChild(entry);
    });

    setStatus();
  }

  area.addEventListener("click", deselect);
  win.querySelector(".parent-name").textContent = name;

  const parentBtn = win.querySelector(".parent-btn");
  parentBtn.addEventListener("click", () => {
    if (parentBtn.classList.contains("open")) {
      closeMenus();
      return;
    }
    const items = [];
    for (let i = path.length; i >= 0; i--) {
      const p = path.slice(0, i);
      items.push({
        label: i === 0 ? ROOT_NAME : p[p.length - 1],
        icon: "folder",
        action: () => openFolder(p)
      });
    }
    openMenu(parentBtn, items, { up: true });
  });

  win.refresh = render;
  render();
  Story.folderOpened(path);
  return win;
}

function openExplorer() {
  return openFolder([]);
}