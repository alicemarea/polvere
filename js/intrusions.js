const PHOTO_DIR = "assets/images/photos/";

const INTRUSIONS = [
  {
    id: "porch",
    requires: "docB",
    delay: [6000, 8000],
    photo: { src: PHOTO_DIR + "house_porch.jpg", title: "DSC00214.JPG" },
    text: COPY.porch,
    closePhoto: true,
    after: () => setTimeout(() => revealEntry(["Photographs"], STORY_PHOTOS.third), 1000)
  },
  {
    id: "flower",
    requires: "blackDone",
    delay: [4000, 6000],
    photo: { src: PHOTO_DIR + "flower.jpg", title: "IMG_0431.JPG" },
    messageTitle: COPY.flowerTitle,
    typed: COPY.flowerTyped,
    closePhoto: false
  }
];

function popupImage(src, title, done) {
  const probe = new Image();

  probe.onload = () => {
    const scale = Math.min(380 / probe.naturalWidth, 300 / probe.naturalHeight, 1);
    const w = Math.round(probe.naturalWidth * scale);
    const h = Math.round(probe.naturalHeight * scale);

    const win = createWindow({
      title,
      width: w + 10,
      height: h + 27,
      extraClass: "viewer popup",
      content: `<div class="v-canvas"></div>`
    });

    const img = document.createElement("img");
    img.className = "v-img";
    img.src = src;
    img.style.width = w + "px";
    img.style.height = h + "px";
    win.querySelector(".v-canvas").appendChild(img);

    const desktop = document.getElementById("desktop");
    const dw = desktop.clientWidth;
    const dh = desktop.clientHeight;
    const left = Math.random() < 0.5 ? dw * 0.06 : dw - win.offsetWidth - dw * 0.06;
    const top = 30 + Math.random() * Math.max(10, dh - win.offsetHeight - 80);
    win.style.left = Math.max(10, Math.round(left)) + "px";
    win.style.top = Math.round(top) + "px";

    done(win);
  };

  probe.onerror = () => done(null);
  probe.src = src;
}

function say(text, title, onClose) {
  const previous = COPY.messageTitle;
  if (title) COPY.messageTitle = title;
  showMessage(text, onClose);
  COPY.messageTitle = previous;
}

function sayTyped(steps, title, onClose) {
  say("", title, onClose);

  const layer = document.querySelector(".dialog-layer");
  const textEl = layer.querySelector(".dialog-text");
  const okBtn = layer.querySelector(".gbutton");
  textEl.classList.add("typing");
  okBtn.disabled = true;
  setTimeout(() => { okBtn.disabled = false; }, 30000);

  let buffer = "";
  let index = 0;
  let lastTyped = 0;

  function next() {
    if (!document.body.contains(textEl)) return;
    const step = steps[index++];

    if (!step) {
      okBtn.disabled = false;
      return;
    }

    if (step.w) {
      setTimeout(next, step.w);
    } else if (step.t) {
      let i = 0;
      const timer = setInterval(() => {
        buffer += step.t[i++];
        textEl.textContent = buffer;
        if (i >= step.t.length) {
          clearInterval(timer);
          lastTyped = step.t.length;
          next();
        }
      }, 55);
    } else if (step.e) {
      let n = step.e === "last" ? lastTyped : step.e;
      const timer = setInterval(() => {
        if (n <= 0) {
          clearInterval(timer);
          next();
          return;
        }
        buffer = buffer.slice(0, -1);
        textEl.textContent = buffer;
        n--;
      }, 35);
    }
  }

  setTimeout(next, 600);
}

function runIntrusion(item) {
  story.flags["seen_" + item.id] = true;
  saveStory();

  popupImage(item.photo.src, item.photo.title, (win) => {
    setTimeout(() => {
      const after = () => {
        if (item.closePhoto && win && win.closeWindow) {
          setTimeout(() => win.closeWindow(), 600);
        }
        if (item.after) item.after();
      };
      if (item.typed) {
        sayTyped(item.typed, item.messageTitle, after);
      } else {
        say(item.text, item.messageTitle, after);
      }
    }, 1200);
  });
}

const intrusionTimers = {};

function tryIntrusion(item) {
  const busy = document.querySelector(".dialog-layer, .notice");
  if (!document.body.classList.contains("desktop-active") || busy) {
    intrusionTimers[item.id] = setTimeout(() => tryIntrusion(item), 2000);
    return;
  }
  intrusionTimers[item.id] = null;
  runIntrusion(item);
}

function scheduleIntrusions() {
  if (!document.body.classList.contains("desktop-active")) return;

  INTRUSIONS.forEach(item => {
    if (story.flags["seen_" + item.id] || intrusionTimers[item.id]) return;
    if (item.requires && !story.flags[item.requires]) return;
    const wait = item.delay[0] + Math.random() * (item.delay[1] - item.delay[0]);
    intrusionTimers[item.id] = setTimeout(() => tryIntrusion(item), wait);
  });
}

setInterval(scheduleIntrusions, 2000);

const Intrusions = {
  run(id) {
    const item = INTRUSIONS.find(i => i.id === id);
    if (item) runIntrusion(item);
  },
  list() {
    return INTRUSIONS.map(i => i.id);
  }
};