// A key shows its app. Without this script the page shows Journal and everything else works.
const tabs = [...document.querySelectorAll('[role="tab"]')];
const panel = document.getElementById("app");
const box = panel.querySelector(".window");

function open(tab) {
  const app = tab.id.slice(4);
  for (const t of tabs) {
    t.setAttribute("aria-selected", String(t === tab));
    t.tabIndex = t === tab ? 0 : -1;
  }
  panel.setAttribute("aria-labelledby", tab.id);
  const swap = (path) => path.replace(/[a-z]+(-(?:dark|light)\.webp)$/, `${app}$1`);
  for (const source of box.querySelectorAll("source")) source.srcset = swap(source.srcset);
  box.querySelector("img").src = `shots/${app}-light.webp`;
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
