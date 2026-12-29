// The invitation is what comes after the # in the address. Browsers don't send that to the server, and this script
// doesn't either: it asks for nothing, writes nothing down, and only hands it on when a button is pressed.
const page = document.documentElement;
const views = [...document.querySelectorAll("[data-language]")];
const all = (what) => document.querySelectorAll(what);

// An iPad says it is a Mac, but has a touch screen.
const agent = navigator.userAgent;
const phone = /Android|iPhone|iPad|iPod/.test(agent) || (/Macintosh/.test(agent) && navigator.maxTouchPoints > 1);
const system = phone
  ? "phone"
  : /Macintosh/.test(agent)
    ? "mac"
    : /Windows/.test(agent)
      ? "windows"
      : /Linux/.test(agent)
        ? "linux"
        : "other";
page.dataset.system = system;

let code = "";
const whole = () => `${location.origin}${location.pathname}#${code}`;
function read() {
  // Some apps count the full stop behind a link as a part of it. A whole invitation has 80 letters and digits:
  // Invite::code in crates/engine/src/pair.rs.
  code = location.hash.slice(1).match(/^([a-z2-7]{80,})(?:[^a-z0-9].*)?$/i)?.[1] ?? "";
  page.dataset.link = code ? "whole" : "broken";
  for (const a of all(".open")) {
    if (code) a.href = `ctrlkeep:i#${code}`;
    else a.removeAttribute("href");
  }
  name();
}

function name() {
  const view = views.find((v) => !v.hidden);
  document.title = view.querySelector(code ? ".invited h1" : ".broken h1").textContent;
}
function speak(language) {
  page.lang = language;
  for (const view of views) view.hidden = view.dataset.language !== language;
  for (const button of all("[data-speak]")) button.setAttribute("aria-pressed", button.dataset.speak === language);
  name();
}

for (const button of all("[data-speak]")) button.addEventListener("click", () => speak(button.dataset.speak));
for (const a of all(".open")) a.addEventListener("click", () => (a.closest("li").querySelector("details").open = true));

async function copy(button) {
  const says = button.parentElement.querySelector('[role="status"]');
  says.textContent = await navigator.clipboard.writeText(whole()).then(
    () => button.dataset.copied,
    () => button.dataset.not,
  );
}
for (const button of all(".copy")) button.addEventListener("click", () => copy(button));
// The phone's own list of apps and people. Where there is none, the link is copied.
for (const button of all(".send"))
  button.addEventListener("click", async () => {
    if (!navigator.share) return copy(button);
    await navigator.share({ url: whole() }).catch((error) => {
      // Closing the list is fine.
      if (error.name !== "AbortError") return copy(button);
    });
  });

const wanted = navigator.languages.map((l) => l.slice(0, 2)).find((l) => views.some((v) => v.dataset.language === l));
speak(wanted ?? "en");
addEventListener("hashchange", read);
read();
