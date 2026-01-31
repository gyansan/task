import { Store } from "./store.js";
import { uuid } from "./recur.js";

export async function seedIfEmpty(db) {
  const projects = await Store.getAll(db, "projects");
  if (projects.length) return;

  const pid = uuid();
  await Store.put(db, "projects", {
    id: pid,
    name: "サンプル",
    createdAt: Date.now(),
    updatedAt: Date.now()
  });

  await Store.put(db, "recurringTemplates", {
    id: uuid(),
    projectId: pid,
    title: "毎日のチェック",
    rule: { type: "daily" },
    isActive: true,
    createdAt: Date.now(),
    updatedAt: Date.now()
  });
}
