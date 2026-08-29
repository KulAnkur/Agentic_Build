const api = {
  async health() {
    const res = await fetch("/api/health");
    if (!res.ok) throw new Error("health check failed");
    return res.json();
  },
  async list() {
    const res = await fetch("/api/builds");
    return (await res.json()).builds;
  },
  async create(name, branch) {
    const res = await fetch("/api/builds", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, branch }),
    });
    return res.json();
  },
  async run(id) {
    await fetch(`/api/builds/${id}/run`, { method: "POST" });
  },
};

const els = {
  form: document.getElementById("build-form"),
  name: document.getElementById("name"),
  branch: document.getElementById("branch"),
  builds: document.getElementById("builds"),
  empty: document.getElementById("empty-state"),
  healthDot: document.getElementById("health-dot"),
  healthText: document.getElementById("health-text"),
  lastUpdated: document.getElementById("last-updated"),
  statTotal: document.getElementById("stat-total"),
  statRunning: document.getElementById("stat-running"),
  statSuccess: document.getElementById("stat-success"),
  statFailed: document.getElementById("stat-failed"),
};

function stageEl(stage) {
  const li = document.createElement("span");
  li.className = `stage ${stage.status}`;
  li.textContent = stage.name;
  return li;
}

function buildCard(build) {
  const li = document.createElement("li");
  li.className = "build";
  li.dataset.id = build.id;

  const top = document.createElement("div");
  top.className = "build-top";
  top.innerHTML = `
    <div>
      <span class="build-title">${escapeHtml(build.name)}</span>
      <span class="build-branch">${escapeHtml(build.branch)}</span>
    </div>
    <span class="badge ${build.status}">${build.status}</span>
  `;

  const progress = document.createElement("div");
  progress.className = "progress";
  const bar = document.createElement("div");
  bar.className = `progress-bar ${build.status === "failed" ? "failed" : ""}`;
  bar.style.width = `${build.progress}%`;
  progress.appendChild(bar);

  const stages = document.createElement("div");
  stages.className = "stages";
  build.stages.forEach((s) => stages.appendChild(stageEl(s)));

  const runBtn = document.createElement("button");
  runBtn.className = "run-btn";
  runBtn.textContent = build.status === "queued" ? "Run pipeline" : "Re-run";
  runBtn.disabled = build.status === "running";
  runBtn.addEventListener("click", async () => {
    runBtn.disabled = true;
    await api.run(build.id);
    await refresh();
  });

  li.append(top, progress, stages, runBtn);
  return li;
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function renderStats(builds) {
  els.statTotal.textContent = builds.length;
  els.statRunning.textContent = builds.filter((b) => b.status === "running").length;
  els.statSuccess.textContent = builds.filter((b) => b.status === "success").length;
  els.statFailed.textContent = builds.filter((b) => b.status === "failed").length;
}

async function refresh() {
  const builds = await api.list();
  els.builds.innerHTML = "";
  builds.forEach((b) => els.builds.appendChild(buildCard(b)));
  els.empty.classList.toggle("hidden", builds.length > 0);
  renderStats(builds);
  els.lastUpdated.textContent = `updated ${new Date().toLocaleTimeString()}`;
}

async function pollHealth() {
  try {
    const h = await api.health();
    els.healthDot.className = "dot ok";
    els.healthText.textContent = `healthy · up ${h.uptimeSeconds}s`;
  } catch {
    els.healthDot.className = "dot down";
    els.healthText.textContent = "unreachable";
  }
}

els.form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = els.name.value.trim();
  if (!name) return;
  await api.create(name, els.branch.value.trim() || "main");
  els.form.reset();
  await refresh();
});

pollHealth();
refresh();
setInterval(refresh, 1000);
setInterval(pollHealth, 5000);
