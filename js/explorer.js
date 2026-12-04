const ROOT_NAME = "user";
const FREE_SPACE = "4.8 GB";
const openFolders = {};

const FOLDER_MENUBAR = `
  <div class="menubar">
    <span><u>F</u>ile</span><span><u>E</u>dit</span><span><u>V</u>iew</span><span><u>H</u>elp</span>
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
  const target = typeof Story !== "undefined" ? Story.open(name, node) : node;
  if (!target) return;

  if (target.type === "image") {
    openImageViewer(folderPath, name);
    return;
  }
  if (target.type === "message") {
    openChatViewer(name, target);
    return;
  }
  if (target.type === "video") {
    openVideoPlayer(name, target);
    return;
  }
  if (target.type === "text") {
    openDocument(name, target);
    return;
  }
  createWindow({
    title: name,
    width: 360,
    height: 220,
    content: `<p>Type: ${target.type}</p><p>This file type has no viewer yet.</p>`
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

  function deselect() {
    area.querySelectorAll(".entry").forEach(x => x.classList.remove("selected"));
  }

  function render() {
    const node = getNode(path);
    if (!node) return;

    const names = Object.keys(node.children).filter(childName => {
      const child = node.children[childName];

      return !child.hiddenUntilIntro ||
        (typeof Story !== "undefined" && Story.stage() >= 2);
    });

    area.innerHTML = "";

    names.forEach(childName => {
      const child = node.children[childName];
      const entry = createEntry(childName, child);
      if (path.length === 0 && childName === "Documents") {
  entry.classList.add("last-accessed");
}

      entry.addEventListener("click", (e) => {
        e.stopPropagation();
        deselect();
        entry.classList.add("selected");
      });

      entry.addEventListener("dblclick", () => {
        if (child.type === "folder") {
          openFolder([...path, childName]);
        } else {
          openFile(path, childName, child);
        }
      });

      area.appendChild(entry);
    });

  const statusText = win.querySelector(".status-text");

if (path.length === 0) {
  statusText.textContent = "Last accessed: Documents/untitled.txt";
} else {
  statusText.textContent =
    names.length + (names.length === 1 ? " item" : " items") +
    ", Free space: " + FREE_SPACE;
}  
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

  return win;
}

function openExplorer() {
  return openFolder([]);
}