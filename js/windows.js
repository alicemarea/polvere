let lastCreatedWindow = null;
let topZ = 10;
let windowCount = 0;

function createWindow({ title, content = "", width = 480, height = 320, extraClass = "", icon = "page" }) {
  const win = document.createElement("div");
  win.className = "window " + extraClass;
  win.style.width = width + "px";
  win.style.height = height + "px";
  win.style.left = 160 + (windowCount % 6) * 28 + "px";
  win.style.top = 30 + (windowCount % 6) * 28 + "px";
  windowCount++;

  win.innerHTML = `
    <div class="titlebar">
      <span class="ico title-icon" data-icon="${icon}"></span>
      <span class="title-text">${title}</span>
      <span class="win-buttons">
        <button class="min-btn" data-icon="min" title="Minimize"></button>
        <button class="max-btn" data-icon="max" title="Maximize"></button>
        <button class="close-btn" data-icon="close" title="Close"></button>
      </span>
    </div>
    <div class="window-content">${content}</div>
    <div class="resize-grip"></div>
  `;

  const taskBtn = document.createElement("button");
  taskBtn.className = "task-btn";
  taskBtn.dataset.icon = icon;
  taskBtn.textContent = title;
  document.getElementById("tasks").appendChild(taskBtn);

  paintIcons(win);
  paintIcons(taskBtn);

  let saved = null;

  function focusWindow() {
    document.querySelectorAll(".window").forEach(w => w.classList.remove("focused"));
    document.querySelectorAll(".task-btn").forEach(b => b.classList.remove("active"));
    win.classList.add("focused");
    taskBtn.classList.add("active");
    win.style.zIndex = ++topZ;
  }

  function closeWindow() {
    win.querySelectorAll("video, audio").forEach(m => m.pause());
    win.remove();
    taskBtn.remove();
    document.dispatchEvent(new CustomEvent("polvere:windowclosed", { detail: { title, extraClass } }));
  }

  function toggleMaximize() {
    if (win.classList.contains("maximized")) {
      win.classList.remove("maximized");
      Object.assign(win.style, saved);
    } else {
      saved = { left: win.style.left, top: win.style.top, width: win.style.width, height: win.style.height };
      win.classList.add("maximized");
      Object.assign(win.style, { left: "0px", top: "0px", width: "100%", height: "100%" });
    }
  }

  win.addEventListener("mousedown", focusWindow);
  win.querySelector(".close-btn").addEventListener("click", closeWindow);
  win.querySelector(".max-btn").addEventListener("click", toggleMaximize);
  win.querySelector(".titlebar").addEventListener("dblclick", (e) => {
    if (e.target.tagName !== "BUTTON") toggleMaximize();
  });
  win.querySelector(".min-btn").addEventListener("click", () => {
    win.style.display = "none";
    taskBtn.classList.remove("active");
  });
  taskBtn.addEventListener("click", () => {
    win.style.display = "flex";
    focusWindow();
  });

  makeDraggable(win, win.querySelector(".titlebar"));
  makeResizable(win, win.querySelector(".resize-grip"));

  document.getElementById("desktop").appendChild(win);
  focusWindow();
  win.taskBtn = taskBtn;
  win.closeWindow = closeWindow;
  lastCreatedWindow = win;
  return win;
}

function makeDraggable(win, handle) {
  handle.addEventListener("mousedown", (e) => {
    if (e.target.tagName === "BUTTON" || win.classList.contains("maximized")) return;
    const offsetX = e.clientX - win.offsetLeft;
    const offsetY = e.clientY - win.offsetTop - 25;

    function move(ev) {
      win.style.left = ev.clientX - offsetX + "px";
      win.style.top = Math.max(0, ev.clientY - offsetY - 25) + "px";
    }
    function stop() {
      document.removeEventListener("mousemove", move);
      document.removeEventListener("mouseup", stop);
    }
    document.addEventListener("mousemove", move);
    document.addEventListener("mouseup", stop);
  });
}

function makeResizable(win, grip) {
  grip.addEventListener("mousedown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    const startW = win.offsetWidth;
    const startH = win.offsetHeight;

    function move(ev) {
      win.style.width = Math.max(260, startW + ev.clientX - startX) + "px";
      win.style.height = Math.max(160, startH + ev.clientY - startY) + "px";
    }
    function stop() {
      document.removeEventListener("mousemove", move);
      document.removeEventListener("mouseup", stop);
    }
    document.addEventListener("mousemove", move);
    document.addEventListener("mouseup", stop);
  });
}