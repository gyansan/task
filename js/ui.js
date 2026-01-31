import { Store } from "./store.js";
import { todayStr, uuid } from "./recur.js";

export async function renderHome(db, root) {
  const projects = await Store.getAll(db, "projects");

  root.innerHTML = `
    <section class="card">
      <h2>プロジェクト</h2>
      <div class="row">
        <input class="input" id="name" placeholder="新規プロジェクト" />
        <button class="btn primary" id="add">追加</button>
      </div>
      <ul class="list">
        ${projects.map(p => `
        <li class="item">
          <a class="link" href="#/project/${p.id}">${p.name}</a>
        </li>`).join("")}
      </ul>
    </section>
  `;

  root.querySelector("#add").onclick = async () => {
    const nameEl = root.querySelector("#name");
    const name = nameEl.value.trim();
    if (!name) return;

    await Store.put(db, "projects", {
      id: uuid(),
      name,
      createdAt: Date.now(),
      updatedAt: Date.now()
    });

    nameEl.value = "";
    await renderHome(db, root);

    const list = root.querySelector(".list");
    list?.lastElementChild?.scrollIntoView({ behavior: "smooth", block: "end" });
  };
}

export async function renderProject(db, root, projectId) {
  const project = await Store.get(db, "projects", projectId);
  if (!project) {
    root.innerHTML = `<section class="card"><p>プロジェクトが見つかりません</p></section>`;
    return;
  }

  const today = todayStr();

  const allProjectTasks = await Store.indexGetAll(db, "tasks", "by_projectId", projectId);

  // 持ち越し：未完了で、taskDate が今日より前なら「今日」に移動
  for (const t of allProjectTasks) {
    if (t.taskDate == null) continue;      // 今後のタスクは対象外
    if (t.done) continue;                 // 完了は固定（完了一覧で見る）
    if (t.taskDate < today) {             // YYYY-MM-DD なので文字列比較でOK
      t.taskDate = today;
      t.updatedAt = Date.now();
      await Store.put(db, "tasks", t);
    }
  }

// 更新後にもう一回取り直す（確実）
const refreshed = await Store.indexGetAll(db, "tasks", "by_projectId", projectId);
const todayTasks = refreshed.filter(t => t.taskDate === today);
const futureTasks = refreshed.filter(t => t.taskDate == null);

  const templates = (await Store.getAll(db, "recurringTemplates"))
    .filter(t => t.projectId === projectId && t.isActive === true);

  root.innerHTML = `
    <section class="card">
      <div class="row" style="justify-content:space-between; width:100%">
        <h2 style="margin:0">${project.name}</h2>
        <div class="row">
          <button class="btn" id="back">← 戻る</button>
          <button class="btn danger" id="proj_del">プロジェクト削除</button>
        </div>
      </div>
      <div class="muted">今日: ${today}</div>
    </section>

    <section class="card">
      <h3>タスク追加</h3>
      <div class="row">
        <input class="input" id="task_title" placeholder="タスク名" />
        <button class="btn primary" id="task_add">追加</button>
      </div>
    </section>

    <section class="card">
      <h3>今日のタスク</h3>
      <ul class="list" id="today_list">
        ${todayTasks.map(t => `
          <li class="item">
            <span>${t.done ? "✅" : "⬜"} ${t.title}</span>
            <div class="row">
              <button class="btn" data-toggle="${t.id}">${t.done ? "戻す" : "完了"}</button>
              <button class="btn" data-tofuture="${t.id}">今後へ</button>
              <button class="btn" data-del="${t.id}">削除</button>
            </div>
          </li>`).join("")}
        ${todayTasks.length === 0 ? `<li class="item"><span class="muted">まだありません</span></li>` : ""}
      </ul>
    </section>

    <section class="card">
      <h3>毎日タスク</h3>

      <div class="row" style="margin-bottom:8px">
        <input class="input" id="tpl_title" placeholder="毎日タスク名" />
        <button class="btn primary" id="tpl_add">追加</button>
      </div>

      <ul class="list" id="tpl_list">
        ${templates.map(t => `
          <li class="item">
            <span>${t.title}</span>
            <div class="row">
              <span class="link" data-stats="${t.id}">達成状況</span>
              <button class="btn" data-tpldel="${t.id}">削除</button>
            </div>
          </li>`).join("")}
        ${templates.length === 0 ? `<li class="item"><span class="muted">まだありません</span></li>` : ""}
      </ul>
    </section>

    <section class="card">
      <h3>今後のタスク</h3>

      <div class="row" style="margin-bottom:8px">
        <input class="input" id="future_title" placeholder="今後のタスク名" />
        <button class="btn primary" id="future_add">追加</button>
      </div>

      <ul class="list" id="future_list">
        ${futureTasks.map(t => `
          <li class="item">
            <span>🗓️ ${t.title}</span>
            <div class="row">
              <button class="btn primary" data-totoday="${t.id}">今日に追加</button>
              <button class="btn" data-del="${t.id}">削除</button>
            </div>
          </li>`).join("")}
        ${futureTasks.length === 0 ? `<li class="item"><span class="muted">まだありません</span></li>` : ""}
      </ul>
    </section>
  `;

  // 戻る
  root.querySelector("#back").onclick = () => history.back();

  // 今日のタスク追加
  root.querySelector("#task_add").onclick = async () => {
    const el = root.querySelector("#task_title");
    const title = el.value.trim();
    if (!title) return;

    await Store.put(db, "tasks", {
      id: uuid(),
      projectId,
      title,
      done: false,
      taskDate: today,
      sourceTemplateId: null,
      createdAt: Date.now(),
      updatedAt: Date.now()
    });

    el.value = "";
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  };

  // 今後のタスク追加（taskDate を null のまま）
  root.querySelector("#future_add").onclick = async () => {
    const el = root.querySelector("#future_title");
    const title = el.value.trim();
    if (!title) return;

    await Store.put(db, "tasks", {
      id: uuid(),
      projectId,
      title,
      done: false,
      taskDate: null,
      sourceTemplateId: null,
      createdAt: Date.now(),
      updatedAt: Date.now()
    });

    el.value = "";
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  };

  // 毎日タスク追加
  root.querySelector("#tpl_add").onclick = async () => {
    const el = root.querySelector("#tpl_title");
    const title = el.value.trim();
    if (!title) return;

    await Store.put(db, "recurringTemplates", {
      id: uuid(),
      projectId,
      title,
      rule: { type: "daily" },
      isActive: true,
      createdAt: Date.now(),
      updatedAt: Date.now()
    });

    el.value = "";
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  };

  // 今日のタスク：完了/削除/今後へ
  root.querySelector("#today_list").onclick = async (e) => {
    const tog = e.target.closest("[data-toggle]");
    const del = e.target.closest("[data-del]");
    const toFuture = e.target.closest("[data-tofuture]");

    if (tog) {
      const t = await Store.get(db, "tasks", tog.dataset.toggle);
      if (!t) return;
      t.done = !t.done;
      t.updatedAt = Date.now();
      await Store.put(db, "tasks", t);
      window.dispatchEvent(new HashChangeEvent("hashchange"));
      return;
    }

    if (toFuture) {
      const t = await Store.get(db, "tasks", toFuture.dataset.tofuture);
      if (!t) return;
      t.done = false;
      t.taskDate = null;
      t.updatedAt = Date.now();
      await Store.put(db, "tasks", t);
      window.dispatchEvent(new HashChangeEvent("hashchange"));
      return;
    }

    if (del) {
      await Store.delete(db, "tasks", del.dataset.del);
      window.dispatchEvent(new HashChangeEvent("hashchange"));
      return;
    }
  };

  // 今後のタスク：今日に追加/削除
  root.querySelector("#future_list").onclick = async (e) => {
    const toToday = e.target.closest("[data-totoday]");
    const del = e.target.closest("[data-del]");

    if (toToday) {
      const t = await Store.get(db, "tasks", toToday.dataset.totoday);
      if (!t) return;
      t.taskDate = today;
      t.updatedAt = Date.now();
      await Store.put(db, "tasks", t);
      window.dispatchEvent(new HashChangeEvent("hashchange"));
      return;
    }

    if (del) {
      await Store.delete(db, "tasks", del.dataset.del);
      window.dispatchEvent(new HashChangeEvent("hashchange"));
      return;
    }
  };

  // 毎日タスク：達成状況 / 削除
  root.querySelector("#tpl_list").onclick = async (e) => {
    const stats = e.target.closest("[data-stats]");
    const del = e.target.closest("[data-tpldel]");

    if (stats) {
      location.hash = `#/stats/${stats.dataset.stats}`;
      return;
    }

    if (del) {
      await Store.delete(db, "recurringTemplates", del.dataset.tpldel);
      window.dispatchEvent(new HashChangeEvent("hashchange"));
      return;
    }
  };

  // プロジェクト削除（関連データも削除）
  root.querySelector("#proj_del").onclick = async () => {
    const ok = confirm("このプロジェクトを削除します。\n関連するタスク/毎日タスクも消えます。OK？");
    if (!ok) return;

    const allTasks = await Store.getAll(db, "tasks");
    for (const t of allTasks.filter(x => x.projectId === projectId)) {
      await Store.delete(db, "tasks", t.id);
    }

    const allTpl = await Store.getAll(db, "recurringTemplates");
    for (const r of allTpl.filter(x => x.projectId === projectId)) {
      await Store.delete(db, "recurringTemplates", r.id);
    }

    await Store.delete(db, "projects", projectId);
    location.hash = "#/home";
  };
}

export async function renderDone(db, root) {
  const tasks = (await Store.getAll(db, "tasks")).filter(t => t.done === true);

  root.innerHTML = `
    <section class="card">
      <h2>完了一覧</h2>
      <ul class="list">
        ${tasks.map(t => `<li class="item">${t.title}</li>`).join("")}
        ${tasks.length === 0 ? `<li class="item"><span class="muted">まだありません</span></li>` : ""}
      </ul>
    </section>
  `;
}
