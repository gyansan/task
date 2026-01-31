import { openDB } from "./db.js";
import { generateTodayTasks } from "./recur.js";
import { renderHome, renderProject, renderDone } from "./ui.js";
import { renderTemplateStats } from "./stats.js";
import { seedIfEmpty } from "./seed.js";

const root = document.getElementById("app");
let db;

init();

async function init() {
  db = await openDB();
  await seedIfEmpty(db);

  await generateTodayTasks(db);

  window.addEventListener("hashchange", route);
  if (!location.hash) location.hash = "#/home";
  await route();
}

async function route() {
  await generateTodayTasks(db);

  const hash = location.hash || "#/home";
  const p = hash.match(/^#\/project\/(.+)$/);
  const s = hash.match(/^#\/stats\/(.+)$/);

  if (hash === "#/home") return renderHome(db, root);
  if (hash === "#/done") return renderDone(db, root);
  if (p) return renderProject(db, root, p[1]);
  if (s) return renderTemplateStats(db, root, s[1]);

  location.hash = "#/home";
}
