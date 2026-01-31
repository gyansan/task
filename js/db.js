const DB_NAME = "task_app_db";
const DB_VERSION = 1;

export function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = () => {
      const db = req.result;

      if (!db.objectStoreNames.contains("projects")) {
        const s = db.createObjectStore("projects", { keyPath: "id" });
        s.createIndex("by_updatedAt", "updatedAt");
      }

      if (!db.objectStoreNames.contains("tasks")) {
        const s = db.createObjectStore("tasks", { keyPath: "id" });
        s.createIndex("by_projectId", "projectId");
        s.createIndex("by_done", "done");
        s.createIndex("by_taskDate", "taskDate");
      }

      if (!db.objectStoreNames.contains("recurringTemplates")) {
        const s = db.createObjectStore("recurringTemplates", { keyPath: "id" });
        s.createIndex("by_project_active", ["projectId", "isActive"]);
      }
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
