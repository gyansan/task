import { Store } from "./store.js";

export function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

export function uuid() {
  return crypto.randomUUID();
}

export async function generateTodayTasks(db) {
  const today = todayStr();
  const weekday = new Date().getDay();

  const templates = await Store.getAll(db, "recurringTemplates");
  const tasks = await Store.getAll(db, "tasks");

  for (const tpl of templates.filter(t => t.isActive)) {
    if (tpl.rule.type === "weekly" && !tpl.rule.days.includes(weekday)) continue;

    const exists = tasks.some(
      t => t.sourceTemplateId === tpl.id && t.taskDate === today
    );
    if (exists) continue;

    await Store.put(db, "tasks", {
      id: uuid(),
      projectId: tpl.projectId,
      title: tpl.title,
      done: false,
      taskDate: today,
      sourceTemplateId: tpl.id,
      createdAt: Date.now(),
      updatedAt: Date.now()
    });
  }
}
