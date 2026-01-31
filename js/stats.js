import { Store } from "./store.js";

export async function renderTemplateStats(db, root, templateId) {
  const tpl = await Store.get(db, "recurringTemplates", templateId);
  const tasks = await Store.getAll(db, "tasks");

  const doneDates = new Set(
    tasks.filter(t => t.sourceTemplateId === templateId && t.done)
         .map(t => t.taskDate)
  );

  const days = 26 * 7;
  const start = new Date();
  start.setDate(start.getDate() - days);

  const cells = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    const ds = d.toISOString().slice(0,10);
    cells.push({ date: ds, done: doneDates.has(ds) });
  }

  root.innerHTML = `
    <section class="card">
      <h2>${tpl.title}</h2>
      <button class="btn" id="back">← 戻る</button>
    </section>

    <section class="card">
      <div class="heatmap">
        ${cells.map(c =>
          `<div class="cell ${c.done ? "on" : ""}" title="${c.date}"></div>`
        ).join("")}
      </div>
    </section>

    <style>
      .heatmap{
        display:grid;
        grid-auto-flow:column;
        grid-template-rows:repeat(7,12px);
        gap:4px;
        overflow-x:auto;
      }
      .cell{
        width:12px;height:12px;
        border:1px solid #ddd;
        border-radius:3px;
      }
      .cell.on{ background:#2f7cff; }
    </style>
  `;

  root.querySelector("#back").onclick = () => history.back();
}
