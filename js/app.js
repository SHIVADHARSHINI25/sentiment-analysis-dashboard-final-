// ---------- NAVIGATION BETWEEN SECTIONS ----------
const navLinks = document.querySelectorAll(".sidebar__link");
const sections = document.querySelectorAll(".section");
// const API_BASE = "http://127.0.0.1:5000";  
// Track dataset status
let datasetUploaded = false;

navLinks.forEach((link) => {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    const sectionName = link.getAttribute("data-section");

    // 🔒 DATA-FIRST UX: Block sections if no dataset uploaded
    if (!datasetUploaded && !["upload", "analyze"].includes(sectionName)) {
      e.stopPropagation();
      alert("Please upload a dataset first to access analytics.");
      return;
    }

    navLinks.forEach((l) => l.classList.remove("sidebar__link--active"));
    link.classList.add("sidebar__link--active");

    sections.forEach((section) => {
      section.classList.remove("section--active");
    });
    const activeSection = document.querySelector(`#section-${sectionName}`);
    if (activeSection) {
      activeSection.classList.add("section--active");
    }
  });
});

// ---------- MOBILE SIDEBAR ----------
const sidebar = document.querySelector(".sidebar");
const sidebarToggle = document.getElementById("sidebarToggle");

if (sidebarToggle) {
  sidebarToggle.addEventListener("click", () => {
    sidebar.classList.toggle("sidebar--open");
  });
}

// ---------- DUMMY ASPECTS / EMOTIONS / FORECAST / ALERTS ----------
let sampleAspects = [];
let sampleEmotions = [];
let sampleForecast = [];
let sampleAlerts = [];
let currentAspects = [];

// ---------- SIMPLE AUTH (frontend only) ----------
const USER_KEY = "si_current_user";
let currentUser = null;

function loadUser() {
  const saved = localStorage.getItem(USER_KEY);
  currentUser = saved ? JSON.parse(saved) : null;
}

function saveUser(user) {
  currentUser = user;
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

function applyUserToUI() {
  const loginSection = document.getElementById("loginSection");
  const appLayout = document.getElementById("appLayout");
  const profileName = document.getElementById("profileName");
  const profileEmail = document.getElementById("profileEmail");
  const avatar = document.getElementById("profileAvatar");

  if (!loginSection || !appLayout) return;

  if (!currentUser) {
    loginSection.style.display = "flex";
    appLayout.style.display = "none";
  } else {
    loginSection.style.display = "none";
    appLayout.style.display = "flex";
    if (profileName) profileName.textContent = currentUser.name;
    if (profileEmail) profileEmail.textContent = currentUser.email;
    if (avatar) avatar.textContent = (currentUser.name || "?")[0].toUpperCase();
  }
}

// ---------- ANALYSIS HISTORY (frontend only) ----------
let analysisHistory = [];

// history persistence
function loadHistory() {
  const saved = localStorage.getItem("si_history");
  analysisHistory = saved ? JSON.parse(saved) : [];
}

function saveHistory() {
  localStorage.setItem("si_history", JSON.stringify(analysisHistory));
}

function addToHistory(entry) {
  analysisHistory.unshift(entry); // newest first
  if (analysisHistory.length > 100) {
    analysisHistory = analysisHistory.slice(0, 100);
  }
  renderHistoryTable();
  saveHistory();
}

// alert settings
const ALERT_SETTINGS_KEY = "si_alert_settings";
let alertSettings = { critical: 40, warning: 25 };

function loadAlertSettings() {
  const saved = localStorage.getItem(ALERT_SETTINGS_KEY);
  if (saved) {
    alertSettings = JSON.parse(saved);
  }
}

function saveAlertSettings() {
  localStorage.setItem(ALERT_SETTINGS_KEY, JSON.stringify(alertSettings));
}

// uploaded CSV samples for drill-down & filters
let uploadedSamples = []; // [{ label: "POSITIVE", score: 0.93, text: "..." }]

// ---------- ANALYSIS HISTORY TABLE ----------
// ---------- ANALYSIS HISTORY TABLE ----------
function renderHistoryTable() {
  const tbody = document.getElementById("historyTableBody");
  if (!tbody) return;
  tbody.innerHTML = "";

  const filterSelect = document.getElementById("historyFilterSelect");
  const filter = filterSelect ? filterSelect.value : "all";

  let rows = analysisHistory;
  if (filter !== "all") {
    rows = rows.filter((r) => r.label === filter);
  }

  if (rows.length === 0) {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td colspan="6">No analyses yet.</td>`;
    tbody.appendChild(tr);
  } else {
    rows.forEach((r, index) => {
      const tr = document.createElement("tr");
      const sentimentClass =
        r.label === "POSITIVE"
          ? "badge badge--success"
          : r.label === "NEGATIVE"
          ? "badge badge--danger"
          : "badge badge--neutral";

      tr.innerHTML = `
        <td>${r.time}</td>
        <td>${r.textType}</td>
        <td><span class="${sentimentClass}">${r.label}</span></td>
        <td>${r.score}%</td>
        <td>${r.text}</td>
        <td>
          <button class="btn-delete-history" data-index="${index}">✕</button>
        </td>
      `;
      tbody.appendChild(tr);
    });
  }

  // update manual count
  const manualCountEl = document.getElementById("manualCount");
  if (manualCountEl) {
    manualCountEl.textContent = analysisHistory.length;
  }

  // attach delete handlers AFTER rows are created
  const buttons = tbody.querySelectorAll(".btn-delete-history");
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const index = Number(btn.getAttribute("data-index"));
      analysisHistory.splice(index, 1);   // remove that entry
      saveHistory();                      // your existing persistence
      renderHistoryTable();               // redraw table & pie
    });
  });

  createManualHistoryPie();
}


// ---------- HELPERS ----------
async function fetchOverviewConfig() {
  const brandSelect = document.getElementById("brandSelect");
  const languageSelect = document.getElementById("languageSelect");

  const brand = brandSelect ? brandSelect.value : "brandA";
  const language = languageSelect ? languageSelect.value : "all";

  const url =  `http://127.0.0.1:5000/api/overview?brand=${brand}&lang=${language}`;

  const response = await fetch(url);
  const data = await response.json();
  return data;
}

async function updateTopCards() {
  const config = await fetchOverviewConfig();
  document.getElementById("healthScore").textContent = config.healthScore;
  document.getElementById("positivePct").textContent = config.positive + "%";
  document.getElementById("negativePct").textContent = config.negative + "%";
  document.getElementById("volumeCount").textContent = config.volume;
  return config;
}

async function fetchAggregateMetrics() {
  const brandSelect = document.getElementById("brandSelect");
  const languageSelect = document.getElementById("languageSelect");
  const brand = brandSelect ? brandSelect.value : "brandA";
  const language = languageSelect ? languageSelect.value : "all";

  const url = `http://127.0.0.1:5000/api/aggregate?brand=${brand}&lang=${language}`;

  const response = await fetch(url);
  const data = await response.json();
  return data;
}

function updateAllFromAggregate(agg) {
  const pos = agg.positive_pct;
  const neg = agg.negative_pct;
  const neu = agg.neutral_pct;

  sampleEmotions = [
    { emotion: "Joy", value: pos },
    { emotion: "Anger", value: neg },
    { emotion: "Neutral", value: neu }
  ];

  sampleAspects = [
    {
      aspect: "Overall positivity",
      sentiment: pos >= 60 ? "Very Positive" : "Positive",
      mentions: pos
    },
    {
      aspect: "Overall negativity",
      sentiment: neg >= alertSettings.critical ? "Very Negative" : "Negative",
      mentions: neg
    },
    {
      aspect: "Neutral share",
      sentiment: "Neutral",
      mentions: neu
    }
  ];

  sampleForecast = [
    `With ${pos}% positive, sentiment is likely to ${
      pos > 60 ? "improve" : "stabilize"
    } over the next 72 hours.`,
    `Negative share at ${neg}% highlights areas to fix in support and quality.`,
    `If current trend continues, health score is expected near ${
      pos - Math.floor(neg / 2)
    }.`
  ];

  sampleAlerts = [];
  if (neg > alertSettings.critical) {
    sampleAlerts.push({
      level: "critical",
      title: "High negative sentiment",
      desc: `Negative share reached ${neg}%. Immediate action recommended.`,
      tag: "Critical"
    });
  } else if (neg > alertSettings.warning) {
    sampleAlerts.push({
      level: "warning",
      title: "Elevated negative sentiment",
      desc: `Negative share at ${neg}%. Monitor closely and respond to feedback.`,
      tag: "Warning"
    });
  }
  if (pos > 60) {
    sampleAlerts.push({
      level: "info",
      title: "Strong positive sentiment",
      desc: `Positive share at ${pos}%. Current campaigns performing well.`,
      tag: "Info"
    });
  }

  renderAspects();
  renderEmotions();
  renderForecast();
  renderAlerts();
}

async function updateAggregateCard() {
  try {
    const agg = await fetchAggregateMetrics();
    const el = document.getElementById("modelPositivePct");
    if (el) {
      el.textContent = agg.positive_pct + "%";
    }
    updateAllFromAggregate(agg);
  } catch (e) {
    const el = document.getElementById("modelPositivePct");
    if (el) {
      el.textContent = "--%";
    }
  }
}

// ---------- RENDER BASIC LISTS / TABLE ----------
async function renderRecentPosts() {
  const tbody = document.getElementById("recentPostsBody");
  if (!tbody) return;
  tbody.innerHTML = "";

  const brandSelect = document.getElementById("brandSelect");
  const languageSelect = document.getElementById("languageSelect");
  const brand = brandSelect ? brandSelect.value : "brandA";
  const language = languageSelect ? languageSelect.value : "all";

  try {
    const url = `http://127.0.0.1:5000/api/posts?brand=${brand}&lang=${language}`;
    const response = await fetch(url);
    const posts = await response.json();

    posts.forEach((post) => {
      const tr = document.createElement("tr");

      const sentimentClass =
        post.sentiment === "Positive"
          ? "badge badge--success"
          : post.sentiment === "Negative"
          ? "badge badge--danger"
          : "badge badge--neutral";

      tr.innerHTML = `
        <td>${post.time}</td>
        <td>${post.platform}</td>
        <td>${post.lang}</td>
        <td><span class="${sentimentClass}">${post.sentiment}</span></td>
        <td>${post.text}</td>
        <td>
          <button class="btn-delete-history" data-id="${post.id}">
          ✕
        </button>
        </td>
      `;
      tbody.appendChild(tr);
    });
  } catch (e) {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td colspan="5">Failed to load posts from backend.</td>`;
    tbody.appendChild(tr);
  }
}

function renderAspects() {
  const list = document.getElementById("aspectSummaryList");
  if (!list) return;
  list.innerHTML = "";

  const data = sampleAspects.length
    ? sampleAspects
    : [
        {
          aspect: "No data yet",
          sentiment: "Neutral",
          mentions: 0
        }
      ];

  data.forEach((item) => {
    const li = document.createElement("li");
    li.innerHTML = `
      <span class="list__label">${item.aspect}</span>
      <span class="list__value">${item.sentiment} • ${item.mentions} points</span>
    `;
    list.appendChild(li);
  });

  createAspectBarChart();
}

function renderEmotions() {
  const list = document.getElementById("emotionHighlightsList");
  if (list) {
    list.innerHTML = "";
    sampleEmotions.forEach((item) => {
      const li = document.createElement("li");
      li.innerHTML = `
        <span class="list__label">${item.emotion}</span>
        <span class="list__value">${item.value}%</span>
      `;
      list.appendChild(li);
    });
  }
  createEmotionRadarChart();
}

function renderForecast() {
  const list = document.getElementById("forecastSummaryList");
  if (!list) return;
  list.innerHTML = "";

  sampleForecast.forEach((text) => {
    const li = document.createElement("li");
    li.textContent = text;
    list.appendChild(li);
  });
}

function renderAlerts() {
  const list = document.getElementById("alertsList");
  if (!list) return;
  list.innerHTML = "";

  sampleAlerts.forEach((alert) => {
    const li = document.createElement("li");
    li.classList.add("alert", `alert--${alert.level}`);
    li.innerHTML = `
      <div class="alert__left">
        <div class="alert__title">${alert.title}</div>
        <div class="alert__desc">${alert.desc}</div>
      </div>
      <span class="alert__badge">${alert.tag}</span>
    `;
    list.appendChild(li);
  });
}

// ---------- BADGE STYLE (INLINE) ----------
const style = document.createElement("style");
style.innerHTML = `
  .badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 2px 8px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 500;
  }
  .badge--success { background: rgba(34, 197, 94, 0.15); color: #bbf7d0; }
  .badge--danger { background: rgba(248, 113, 113, 0.15); color: #fecaca; }
  .badge--neutral { background: rgba(148, 163, 184, 0.15); color: #e5e7eb; }
`;
document.head.appendChild(style);

// ---------- CHART.JS CHARTS ----------
let sentimentTrendChartInstance,
  languagePieChartInstance,
  emotionRadarChartInstance;
let forecastLineChartInstance,
  aspectBarChartInstance,
  manualHistoryPieInstance;
let uploadedSentimentBarInstance,
  uploadedLineChartInstance,
  uploadedHistChartInstance;
let uploadedScatterChartInstance;

function createSentimentTrendChart(config) {
  const canvas = document.getElementById("sentimentTrendChart");
  if (!canvas || typeof Chart === "undefined") return;
  const ctx = canvas.getContext("2d");
  const labels = config.sentimentTrend.labels;
  const positive = config.sentimentTrend.positive;
  const negative = config.sentimentTrend.negative;
  if (sentimentTrendChartInstance) sentimentTrendChartInstance.destroy();
  sentimentTrendChartInstance = new Chart(ctx, {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label: "Positive %",
          data: positive,
          borderColor: "#4ade80",
          backgroundColor: "rgba(74, 222, 128, 0.15)",
          tension: 0.35,
          fill: true
        },
        {
          label: "Negative %",
          data: negative,
          borderColor: "#fb7185",
          backgroundColor: "rgba(248, 113, 113, 0.15)",
          tension: 0.35,
          fill: false
        }
      ]
    },
    options: {}
  });
}

function createLanguagePieChart(config) {
  const canvas = document.getElementById("languagePieChart");
  if (!canvas || typeof Chart === "undefined") return;
  const ctx = canvas.getContext("2d");
  const data = config.languageSplit;
  if (languagePieChartInstance) languagePieChartInstance.destroy();
  languagePieChartInstance = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels: ["English", "Spanish", "Hindi"],
      datasets: [
        {
          data,
          backgroundColor: ["#38bdf8", "#a855f7", "#f97316"],
          borderColor: "#020617",
          borderWidth: 1
        }
      ]
    },
    options: {}
  });
}

function createEmotionRadarChart() {
  const canvas = document.getElementById("emotionRadarChart");
  if (!canvas || typeof Chart === "undefined" || sampleEmotions.length === 0)
    return;
  const ctx = canvas.getContext("2d");
  if (emotionRadarChartInstance) emotionRadarChartInstance.destroy();
  const labels = sampleEmotions.map((e) => e.emotion);
  const values = sampleEmotions.map((e) => e.value);
  emotionRadarChartInstance = new Chart(ctx, {
    type: "pie",
    data: {
      labels,
      datasets: [
        {
          data: values,
          backgroundColor: ["#4ade80", "#fb7185", "#a1a1aa"],
          borderWidth: 0
        }
      ]
    },
    options: { responsive: true, maintainAspectRatio: false }
  });
}

function createForecastLineChart() {
  const canvas = document.getElementById("forecastLineChart");
  if (!canvas || typeof Chart === "undefined") return;
  const ctx = canvas.getContext("2d");
  const labels = ["Now", "+12h", "+24h", "+36h", "+48h", "+60h", "+72h"];
  const forecast = [82, 80, 78, 76, 75, 77, 79];
  if (forecastLineChartInstance) forecastLineChartInstance.destroy();
  forecastLineChartInstance = new Chart(ctx, {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label: "Sentiment Health Score (forecast)",
          data: forecast,
          borderColor: "#facc15",
          backgroundColor: "rgba(250, 204, 21, 0.15)",
          tension: 0.35,
          fill: true
        }
      ]
    },
    options: { responsive: true, maintainAspectRatio: false }
  });
}

function createAspectBarChart() {
  const canvas = document.getElementById("aspectBarChart");
  if (!canvas || typeof Chart === "undefined") return;
  const ctx = canvas.getContext("2d");
  const data = sampleAspects.length ? sampleAspects : [];
  const labels = data.map((a) => a.aspect);
  const scores = data.map((a) => {
    const s = a.sentiment.toLowerCase();
    if (s.includes("positive")) return 1;
    if (s.includes("negative")) return -1;
    return 0;
  });
  if (aspectBarChartInstance) aspectBarChartInstance.destroy();
  aspectBarChartInstance = new Chart(ctx, {
    type: "bar",
    data: {
      labels,
      datasets: [
        {
          label: "Aspect sentiment score",
          data: scores,
          backgroundColor: scores.map((v) =>
            v > 0
              ? "rgba(74, 222, 128, 0.7)"
              : v < 0
              ? "rgba(248, 113, 113, 0.7)"
              : "rgba(148, 163, 184, 0.7)"
          ),
          borderRadius: 6
        }
      ]
    },
    options: { responsive: true, maintainAspectRatio: false }
  });
}

function createManualHistoryPie() {
  const canvas = document.getElementById("manualHistoryPie");
  if (!canvas || typeof Chart === "undefined") return;
  const ctx = canvas.getContext("2d");
  const positiveCount = analysisHistory.filter(
    (r) => r.label === "POSITIVE"
  ).length;
  const negativeCount = analysisHistory.filter(
    (r) => r.label === "NEGATIVE"
  ).length;
  const neutralCount = analysisHistory.filter(
    (r) => r.label === "NEUTRAL"
  ).length;
  const total = analysisHistory.length;
  if (manualHistoryPieInstance) manualHistoryPieInstance.destroy();
  if (total === 0) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#64748b";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "16px Inter, sans-serif";
    ctx.fillText("No analyses yet", canvas.width / 2, canvas.height / 2);
    return;
  }
  manualHistoryPieInstance = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels: ["Positive", "Negative", "Neutral"],
      datasets: [
        {
          data: [positiveCount, negativeCount, neutralCount],
          backgroundColor: ["#4ade80", "#fb7185", "#a1a1aa"],
          borderWidth: 0
        }
      ]
    },
    options: { responsive: true, maintainAspectRatio: false, cutout: "70%" }
  });
}

// --- Upload drill-down & filters helpers ---
function renderSampleRows(filterLabel) {
  const tbody = document.getElementById("sampleRowsBody");
  const tag = document.getElementById("sampleRowsTag");
  if (!tbody) return;

  tbody.innerHTML = "";

  let rows = uploadedSamples;
  if (filterLabel && filterLabel !== "All") {
    rows = rows.filter((r) => r.label === filterLabel);
  }

  if (tag) {
    tag.textContent =
      filterLabel && filterLabel !== "All"
        ? `Showing ${filterLabel.toLowerCase()} rows`
        : "Click a bar to drill down";
  }

  if (!rows.length) {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td colspan="3">No rows available for this selection.</td>`;
    tbody.appendChild(tr);
    return;
  }

  rows.slice(0, 50).forEach((r) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${r.label}</td>
      <td>${(r.score * 100).toFixed(1)}%</td>
      <td>${r.text}</td>
    `;
    tbody.appendChild(tr);
  });
}

function getFilteredSamples() {
  const sel = document.getElementById("uploadFilterSelect");
  const filter = sel ? sel.value : "all";
  if (filter === "all") return uploadedSamples;
  return uploadedSamples.filter((r) => r.label === filter);
}

function rebuildUploadChartsFromSamples() {
  const samples = getFilteredSamples();
  if (!samples || !samples.length) return;

  const line = {
    x: samples.map((_, i) => i + 1),
    y: samples.map((s) => s.score)
  };
  createUploadedLineChart(line);

  const counts = [0, 0, 0, 0];
  samples.forEach((s) => {
    const v = s.score;
    if (v < 0.25) counts[0]++;
    else if (v < 0.5) counts[1]++;
    else if (v < 0.75) counts[2]++;
    else counts[3]++;
  });
  const hist = {
    bins: ["0–0.25", "0.25–0.5", "0.5–0.75", "0.75–1.0"],
    counts
  };
  createUploadedHistChart(hist);

  const scatter = {
    x: samples.map((s) => s.text.length),
    y: samples.map((s) => s.score)
  };
  createUploadedScatterChart(scatter);
}

// Uploaded charts
function createUploadedSentimentBar(data) {
  const canvas = document.getElementById("uploadedSentimentBar");
  if (!canvas || typeof Chart === "undefined") return;
  const ctx = canvas.getContext("2d");
  const values = [
    data.positive_pct || 0,
    data.negative_pct || 0,
    data.neutral_pct || 0
  ];
  if (uploadedSentimentBarInstance) uploadedSentimentBarInstance.destroy();
  uploadedSentimentBarInstance = new Chart(ctx, {
    type: "bar",
    data: {
      labels: ["Positive", "Negative", "Neutral"],
      datasets: [
        {
          label: "Share (%)",
          data: values,
          backgroundColor: ["#4ade80", "#fb7185", "#a1a1aa"],
          borderRadius: 8
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: { y: { beginAtZero: true, max: 100 } },
      onClick: (evt, elements) => {
        if (!elements.length) return;
        const idx = elements[0].index;
        const label = uploadedSentimentBarInstance.data.labels[idx];
        renderSampleRows(label.toUpperCase());
      }
    }
  });

  renderSampleRows("All");
}

function createUploadedLineChart(line) {
  const canvas = document.getElementById("uploadedLineChart");
  if (!canvas || typeof Chart === "undefined") return;
  const ctx = canvas.getContext("2d");
  if (uploadedLineChartInstance) uploadedLineChartInstance.destroy();
  uploadedLineChartInstance = new Chart(ctx, {
    type: "line",
    data: {
      labels: line.x,
      datasets: [
        {
          label: "Sentiment score",
          data: line.y,
          borderColor: "#38bdf8",
          backgroundColor: "rgba(56,189,248,0.15)",
          tension: 0.25,
          fill: true
        }
      ]
    },
    options: { scales: { y: { beginAtZero: false, min: 0, max: 1 } } }
  });
}

function createUploadedHistChart(hist) {
  const canvas = document.getElementById("uploadedHistChart");
  if (!canvas || typeof Chart === "undefined") return;
  const ctx = canvas.getContext("2d");
  if (uploadedHistChartInstance) uploadedHistChartInstance.destroy();
  uploadedHistChartInstance = new Chart(ctx, {
    type: "bar",
    data: {
      labels: hist.bins,
      datasets: [
        {
          label: "Count",
          data: hist.counts,
          backgroundColor: "#a855f7",
          borderRadius: 8
        }
      ]
    },
    options: { responsive: true, maintainAspectRatio: false }
  });
}

function createUploadedScatterChart(scatter) {
  const canvas = document.getElementById("uploadedScatterChart");
  if (!canvas || typeof Chart === "undefined") return;
  const ctx = canvas.getContext("2d");
  if (uploadedScatterChartInstance) uploadedScatterChartInstance.destroy();
  const points = scatter.x.map((xVal, i) => ({ x: xVal, y: scatter.y[i] }));
  uploadedScatterChartInstance = new Chart(ctx, {
    type: "scatter",
    data: {
      datasets: [
        {
          label: "Samples",
          data: points,
          backgroundColor: "rgba(244, 63, 94, 0.7)"
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: { title: { display: true, text: "Text length" } },
        y: { title: { display: true, text: "Score" }, min: 0, max: 1 }
      }
    }
  });
}

// ---------- EXPORT OVERVIEW ----------
function exportOverviewCSV() {
  const health = document.getElementById("healthScore")?.textContent || "";
  const pos = document.getElementById("positivePct")?.textContent || "";
  const neg = document.getElementById("negativePct")?.textContent || "";
  const vol = document.getElementById("volumeCount")?.textContent || "";

  const rows = [
    ["Metric", "Value"],
    ["HealthScore", health],
    ["PositivePct", pos],
    ["NegativePct", neg],
    ["Volume", vol]
  ];

  const csv = rows.map((r) => r.join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "sentiment_overview_summary.csv";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ---------- REFRESH DASHBOARD ----------
async function refreshDashboard() {
  const config = await updateTopCards();
  createSentimentTrendChart(config);
  createLanguagePieChart(config);
  createEmotionRadarChart();
  createForecastLineChart();
  createAspectBarChart();
  await updateAggregateCard();
}

const brandSelect = document.getElementById("brandSelect");
const languageSelect = document.getElementById("languageSelect");

if (brandSelect) {
  brandSelect.addEventListener("change", () => {
    refreshDashboard();
    renderRecentPosts();
  });
}
if (languageSelect) {
  languageSelect.addEventListener("change", () => {
    refreshDashboard();
    renderRecentPosts();
  });
}

const historyFilterSelect = document.getElementById("historyFilterSelect");
if (historyFilterSelect) {
  historyFilterSelect.addEventListener("change", renderHistoryTable);
}

// ---------- SINGLE TEXT ANALYZER ----------
async function analyzeTestText() {
  const input = document.getElementById("testTextInput");
  const resultDiv = document.getElementById("testResult");
  const typeSelect = document.getElementById("textTypeSelect");
  if (!input || !resultDiv) return;

  const text = input.value.trim();
  const textType = typeSelect ? typeSelect.value : "tweet";
  if (!text) {
    resultDiv.textContent = "Please enter some text.";
    return;
  }

  resultDiv.textContent = "Analyzing...";

  try {
    const response = await fetch("http://127.0.0.1:5000/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text })
    });

    const data = await response.json();
    if (data.error) {
      resultDiv.textContent = "Error: " + data.error;
      return;
    }

    const label = data.label;
    const scorePct = (data.score * 100).toFixed(1);
    const cleaned = data.cleaned_text || text;
    resultDiv.textContent = `Cleaned: "${cleaned}" → Sentiment: ${label} (${scorePct}% confidence)`;

    const now = new Date();
    const timeStr = now.toLocaleTimeString();

    addToHistory({
      time: timeStr,
      textType,
      label,
      score: scorePct,
      text
    });
  } catch (err) {
    resultDiv.textContent = "Error calling backend. Is the server running?";
  }
}

const testAnalyzeButton = document.getElementById("testAnalyzeButton");
if (testAnalyzeButton) {
  testAnalyzeButton.addEventListener("click", analyzeTestText);
}

// ---------- AUTH ----------
const loginButton = document.getElementById("loginButton");
if (loginButton) {
  loginButton.addEventListener("click", () => {
    const nameInput = document.getElementById("loginName");
    const emailInput = document.getElementById("loginEmail");
    const passwordInput = document.getElementById("loginPassword");
    const name = nameInput ? nameInput.value.trim() : "";
    const email = emailInput ? emailInput.value.trim() : "";
    const password = passwordInput ? passwordInput.value.trim() : "";
    if (!name || !email || !password) {
      alert("Please enter name, email, and password.");
      return;
    }
    saveUser({ name, email });
    applyUserToUI();
  });
}

const logoutButton = document.getElementById("logoutButton");
if (logoutButton) {
  logoutButton.addEventListener("click", () => {
    localStorage.removeItem(USER_KEY);
    currentUser = null;
    applyUserToUI();
  });
}

// ---------- CSV UPLOAD ----------
const csvFileInput = document.getElementById("csvFileInput");
const csvUploadButton = document.getElementById("csvUploadButton");
const csvUploadStatus = document.getElementById("csvUploadStatus");

if (csvUploadButton && csvFileInput) {
  csvUploadButton.addEventListener("click", async () => {
    if (!csvFileInput.files || csvFileInput.files.length === 0) {
      if (csvUploadStatus)
        csvUploadStatus.textContent = "Please choose a CSV file first.";
      return;
    }
    const file = csvFileInput.files[0];
    const formData = new FormData();
    formData.append("file", file);
    if (csvUploadStatus)
      csvUploadStatus.textContent = "Uploading and analyzing...";
    try {
      const response = await fetch(
        "http://127.0.0.1:5000/api/upload_csv",
        { method: "POST", body: formData }
      );
      const data = await response.json();
      uploadedSamples = (data.samples || []).map(s => {
      const raw = String(s.label || "").toUpperCase();
      let label = "NEUTRAL";
      if (raw.includes("POS")) label = "POSITIVE";
      else if (raw.includes("NEG")) label = "NEGATIVE";
      return {
        label,
        score: Number(s.score || 0),
        text: String(s.text || "")
     };
   });



      if (!response.ok) {
        csvUploadStatus.textContent = "Error: " + (data.error || "Upload failed");
        return;
      }
      csvUploadStatus.textContent = "✅ Done. Dataset uploaded successfully!";

      datasetUploaded = true;

      uploadedSamples = data.samples || [];

      createUploadedSentimentBar(data);
      rebuildUploadChartsFromSamples();

      refreshDashboard();
      renderRecentPosts();
    } catch (err) {
      if (csvUploadStatus)
        csvUploadStatus.textContent =
          "Error calling backend. Is it running?";
    }
  });
}
function getFilteredSamples() {
  // no filtering, always use all uploaded samples
  return uploadedSamples;
}

function rebuildUploadChartsFromSamples() {
  const samples = uploadedSamples;
  if (!samples || !samples.length) return;

  const line = {
    x: samples.map((_, i) => i + 1),
    y: samples.map(s => s.score)
  };
  createUploadedLineChart(line);

  const counts = [0, 0, 0, 0];
  samples.forEach(s => {
    const v = s.score;
    if (v < 0.25) counts[0]++;
    else if (v < 0.5) counts[1]++;
    else if (v < 0.75) counts[2]++;
    else counts[3]++;
  });
  const hist = {
    bins: ["0–0.25", "0.25–0.5", "0.5–0.75", "0.75–1.0"],
    counts
  };
  createUploadedHistChart(hist);

  const scatter = {
    x: samples.map(s => s.text.length),
    y: samples.map(s => s.score)
  };
  createUploadedScatterChart(scatter);
}


function rebuildUploadChartsFromSamples() {
  const samples = getFilteredSamples();
  if (!samples || !samples.length) return;

  const line = {
    x: samples.map((_, i) => i + 1),
    y: samples.map(s => s.score)
  };
  createUploadedLineChart(line);

  const counts = [0, 0, 0, 0];
  samples.forEach(s => {
    const v = s.score;
    if (v < 0.25) counts[0]++;
    else if (v < 0.5) counts[1]++;
    else if (v < 0.75) counts[2]++;
    else counts[3]++;
  });
  const hist = {
    bins: ["0–0.25", "0.25–0.5", "0.5–0.75", "0.75–1.0"],
    counts
  };
  createUploadedHistChart(hist);

  const scatter = {
    x: samples.map(s => s.text.length),
    y: samples.map(s => s.score)
  };
  createUploadedScatterChart(scatter);
}


// ---------- INITIAL RENDER ----------
loadUser();
loadHistory();
loadAlertSettings();
applyUserToUI();

renderRecentPosts();
renderAspects();
renderEmotions();
renderForecast();
renderAlerts();
renderHistoryTable();
refreshDashboard();

const exportBtn = document.getElementById("exportOverviewButton");
if (exportBtn) {
  exportBtn.addEventListener("click", exportOverviewCSV);
}
const uploadFilterSelect = document.getElementById("uploadFilterSelect");
if (uploadFilterSelect) {
  uploadFilterSelect.addEventListener("change", () => {
    rebuildUploadChartsFromSamples();
    const val = uploadFilterSelect.value;
    renderSampleRows(val === "all" ? "All" : val);
  });
}


const criticalInput = document.getElementById("alertCriticalInput");
const warningInput = document.getElementById("alertWarningInput");
const alertSaveButton = document.getElementById("alertSaveButton");

if (criticalInput && warningInput) {
  criticalInput.value = alertSettings.critical;
  warningInput.value = alertSettings.warning;
}

if (alertSaveButton && criticalInput && warningInput) {
  alertSaveButton.addEventListener("click", () => {
    alertSettings.critical = Number(criticalInput.value) || 40;
    alertSettings.warning = Number(warningInput.value) || 25;
    saveAlertSettings();
    fetchAggregateMetrics().then(updateAllFromAggregate);
  });
}
