// A key shows its app. Without this script the page shows Journal and everything else works.
const tabs = [...document.querySelectorAll('[role="tab"]')];
const panel = document.getElementById("app");
const box = panel?.querySelector(".window");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const curve = "cubic-bezier(0.2, 0, 0, 1)";

// The line under what is chosen slides there from the last one, unless that is in another row.
function slide(from, to) {
  if (still.matches || !from || !to) return;
  const [a, b] = [from.getBoundingClientRect(), to.getBoundingClientRect()];
  if (Math.abs(a.top - b.top) > 4) return;
  // Under a key the line is always as wide. In the menu it is as wide as the word.
  const key = to.matches('[role="tab"]');
  const left = a.left - b.left + (key ? (a.width - b.width) / 2 : 0);
  to.animate(
    { transform: [`translateX(${left}px) scaleX(${key ? 1 : a.width / b.width})`, "none"] },
    { duration: 200, easing: curve, pseudoElement: "::after" },
  );
}

let turn = 0;
async function show(app, way) {
  const mine = ++turn;
  const next = box.querySelector("picture").cloneNode(true);
  const swap = (path) => path.replace(/[a-z]+(-(?:dark|light)\.webp)$/, `${app}$1`);
  for (const source of next.querySelectorAll("source")) source.srcset = swap(source.srcset);
  const image = next.querySelector("img");
  image.src = swap(image.getAttribute("src"));
  // The last one stays until the new one is here.
  await image.decode().catch(() => {});
  if (mine !== turn) return;
  const tidy = () => {
    while (box.childElementCount > 1) box.firstElementChild.remove();
  };
  tidy();
  box.append(next);
  if (!still.matches)
    await next
      .animate({ opacity: [0, 1], transform: [`translateX(${way * 24}px)`, "none"] }, { duration: 200, easing: curve })
      .finished.catch(() => {});
  if (mine === turn) tidy();
}

function open(tab) {
  const last = tabs.find((t) => t.getAttribute("aria-selected") === "true");
  if (tab === last) return;
  for (const t of tabs) {
    t.setAttribute("aria-selected", String(t === tab));
    t.tabIndex = t === tab ? 0 : -1;
  }
  panel.setAttribute("aria-labelledby", tab.id);
  slide(last, tab);
  show(tab.id.slice(4), tabs.indexOf(tab) > tabs.indexOf(last) ? 1 : -1);
  document.getElementById("name").textContent = `${tab.textContent.trim()}.`;
  document.getElementById("about").textContent = tab.dataset.about;
}

for (const [i, tab] of tabs.entries()) {
  tab.addEventListener("click", () => open(tab));
  tab.addEventListener("keydown", (event) => {
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    const next = tabs[(to + tabs.length) % tabs.length];
    open(next);
    next.focus();
  });
}

// Marks the section that is being read, and on a phone keeps its name in view.
const nav = document.querySelector("nav");
const links = [...nav.querySelectorAll('a[href^="#"]')];
const sections = links.map((link) => document.querySelector(link.hash));
let current;
function mark() {
  const line = innerHeight / 3;
  let now = sections.findLastIndex((section) => section.getBoundingClientRect().top <= line);
  // The last one can be too short to reach the line.
  if (now >= 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 2) now = sections.length - 1;
  if (now === current) return;
  const last = links[current];
  current = now;
  for (const [i, link] of links.entries()) {
    if (i === now) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
  }
  slide(last, links[now]);
  const link = links[Math.max(now, 0)];
  nav.scrollTo({
    left: link.offsetLeft - nav.offsetLeft - (nav.clientWidth - link.offsetWidth) / 2,
    behavior: still.matches ? "auto" : "smooth",
  });
}
addEventListener("scroll", mark, { passive: true });
addEventListener("resize", mark);
mark();

// What is further down rises into place when it comes into view. Without this script it is simply there.
const seen = new IntersectionObserver(
  (entries) => {
    for (const { target, isIntersecting, boundingClientRect } of entries)
      if (isIntersecting || boundingClientRect.top < 0) {
        target.classList.remove("below");
        seen.unobserve(target);
      }
  },
  { rootMargin: "0px 0px -8% 0px" },
);
for (const e of document.querySelectorAll(
  "section:not(.opening) > :is(h2, h3, p, .systems), .three > div, .questions > div, .jobs tbody tr, .apps > li, .steps > li, .four > div, .day > li",
)) {
  if (e.getBoundingClientRect().top < innerHeight) continue;
  // Things side by side follow each other.
  if (e.parentElement.matches(".three, .four, .questions, .steps, .apps")) {
    const row = [...e.parentElement.children].filter((other) => other.offsetTop === e.offsetTop);
    e.style.setProperty("--n", row.indexOf(e));
  }
  e.classList.add("rises", "below");
  seen.observe(e);
}

// A note goes from the laptop to the others, then a photo from the phone. Once, and short.
const between = document.querySelector(".between");
function travel() {
  for (const card of between.querySelectorAll(".card")) {
    const later = card.matches(".app-notes") ? 0 : 1500;
    const [x, y] = ["x", "y"].map((side) => Number(card.querySelector("rect").getAttribute(side)));
    if (!card.dataset.from) {
      card.animate(
        { opacity: [0, 1], transform: ["translateY(8px)", "none"] },
        { duration: 200, delay: later, easing: curve, fill: "backwards" },
      );
      continue;
    }
    const [fromX, fromY] = card.dataset.from.split(" ").map(Number);
    // Past the phone it goes over the top.
    const over = Math.abs(fromX - x) > 300 ? 260 : 0;
    const steps = Array.from({ length: 21 }, (_, i) => {
      const rest = 1 - i / 20;
      return `translate(${(fromX - x) * rest}px, ${(fromY - y) * rest - over * rest * (1 - rest)}px)`;
    });
    card.animate({ transform: steps }, { duration: 900, delay: later + 500, easing: curve, fill: "backwards" });
    card.animate({ opacity: [0, 1] }, { duration: 120, delay: later + 500, fill: "backwards" });
  }
}
if (between && !still.matches && between.getBoundingClientRect().top > innerHeight) {
  between.classList.add("empty");
  new IntersectionObserver(
    ([{ isIntersecting }], watch) => {
      if (!isIntersecting) return;
      watch.disconnect();
      between.classList.remove("empty");
      travel();
    },
    { threshold: 0.7 },
  ).observe(between);
}
