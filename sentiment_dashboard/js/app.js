// ---------- NAVIGATION BETWEEN SECTIONS ----------
const navLinks = document.querySelectorAll(".sidebar__link");
const sections = document.querySelectorAll(".section");

navLinks.forEach((link) => {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    const sectionName = link.getAttribute("data-section");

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
const sampleAspects = [
  { aspect: "Battery life", sentiment: "Very Positive", mentions: 1320 },
  { aspect: "Customer service", sentiment: "Negative", mentions: 980 },
  { aspect: "Pricing", sentiment: "Negative", mentions: 750 },
  { aspect: "Performance", sentiment: "Positive", mentions: 1550 },
  { aspect: "Delivery", sentiment: "Neutral", mentions: 640 }
];

const sampleEmotions = [
  { emotion: "Joy", change: "+12%", comment: "Feature launch performing well" },
  { emotion: "Anger", change: "+8%", comment: "Spike around pricing discussion" },
  { emotion: "Trust", change: "+4%", comment: "Positive reviews from influencers" },
  { emotion: "Fear", change: "-3%", comment: "System issues resolved" }
];

const sampleForecast = [
  "Sentiment likely to dip slightly in the next 24h due to pricing concerns.",
  "If no new incidents, negative share expected to fall below 18% in 72h.",
  "Engagement on Spanish posts is forecasted to grow by 15%."
];

const sampleAlerts = [
  {
    level: "critical",
    title: "Major negative spike detected",
    desc: "Anger around 'customer service' increased 3x in the last 2 hours.",
    tag: "Critical"
  },
  {
    level: "warning",
    title: "Gradual decline in sentiment",
    desc: "Overall health score dropped 7 points over the last 24 hours.",
    tag: "Warning"
  },
  {
    level: "info",
    title: "Viral positive campaign",
    desc: "Influencer posts are driving a 35% increase in positive mentions.",
    tag: "Info"
  }
];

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
    loginSection.style.display = "flex"; // login still visible until DOM ready
    appLayout.style.display = "flex";
    loginSection.style.display = "none";

    if (profileName) profileName.textContent = currentUser.name;
    if (profileEmail) profileEmail.textContent = currentUser.email;
    if (avatar) avatar.textContent = (currentUser.name || "?")[0].toUpperCase();
  }
}

// ---------- ANALYSIS HISTORY (frontend only) ----------
let analysisHistory = [];

// ---------- ANALYSIS HISTORY HELPERS ----------
function addToHistory(entry) {
  analysisHistory.unshift(entry); // newest first
  if (analysisHistory.length > 100) {
    analysisHistory = analysisHistory.slice(0, 100);
  }
  renderHistoryTable();
}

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
    tr.innerHTML = `<td colspan="5">No analyses yet.</td>`;
    tbody.appendChild(tr);
  } else {
    rows.forEach((r) => {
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
      `;
      tbody.appendChild(tr);
    });
  }

  const manualCountEl = document.getElementById("manualCount");
  if (manualCountEl) {
    manualCountEl.textContent = analysisHistory.length;
  }

  createManualHistoryPie();
}

// ---------- HELPERS ----------
async function fetchOverviewConfig() {
  const brandSelect = document.getElementById("brandSelect");
  const languageSelect = document.getElementById("languageSelect");

  const brand = brandSelect ? brandSelect.value : "brandA";
  const language = languageSelect ? languageSelect.value : "all";

  const url = `http://127.0.0.1:5000/api/overview?brand=${brand}&lang=${language}`;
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

// aggregate metrics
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

async function updateAggregateCard() {
  try {
    const agg = await fetchAggregateMetrics();
    const el = document.getElementById("modelPositivePct");
    if (el) {
      el.textContent = agg.positive_pct + "%";
    }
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

  sampleAspects.forEach((item) => {
    const li = document.createElement("li");
    li.innerHTML = `
      <span class="list__label">${item.aspect}</span>
      <span class="list__value">${item.sentiment} • ${item.mentions} mentions</span>
    `;
    list.appendChild(li);
  });
}

function renderEmotions() {
  const list = document.getElementById("emotionHighlightsList");
  if (!list) return;
  list.innerHTML = "";

  sampleEmotions.forEach((item) => {
    const li = document.createElement("li");
    li.innerHTML = `
      <span class="list__label">${item.emotion}</span>
      <span class="list__value">${item.change} • ${item.comment}</span>
    `;
    list.appendChild(li);
  });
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
  .badge--success {
    background: rgba(34, 197, 94, 0.15);
    color: #bbf7d0;
  }
  .badge--danger {
    background: rgba(248, 113, 113, 0.15);
    color: #fecaca;
  }
  .badge--neutral {
    background: rgba(148, 163, 184, 0.15);
    color: #e5e7eb;
  }
`;
document.head.appendChild(style);

// ---------- CHART.JS CHARTS ----------
let sentimentTrendChartInstance;
let languagePieChartInstance;
let emotionRadarChartInstance;
let forecastLineChartInstance;
let aspectBarChartInstance;
let manualHistoryPieInstance;

function createSentimentTrendChart(config) {
  const canvas = document.getElementById("sentimentTrendChart");
  if (!canvas || typeof Chart === "undefined") return;

  const ctx = canvas.getContext("2d");
  const labels = config.sentimentTrend.labels;
  const positive = config.sentimentTrend.positive;
  const negative = config.sentimentTrend.negative;

  if (sentimentTrendChartInstance) {
    sentimentTrendChartInstance.destroy();
  }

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

  if (languagePieChartInstance) {
    languagePieChartInstance.destroy();
  }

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

function createEmotionRadarChart(config) {
  const canvas = document.getElementById("emotionRadarChart");
  if (!canvas || typeof Chart === "undefined") return;

  const ctx = canvas.getContext("2d");
  const values = config.emotions;

  if (emotionRadarChartInstance) {
    emotionRadarChartInstance.destroy();
  }

  const labels = [
    "Joy",
    "Sadness",
    "Anger",
    "Fear",
    "Surprise",
    "Disgust",
    "Trust",
    "Anticipation"
  ];

  emotionRadarChartInstance = new Chart(ctx, {
    type: "radar",
    data: {
      labels,
      datasets: [
        {
          label: "Emotion intensity",
          data: values,
          borderColor: "#38bdf8",
          backgroundColor: "rgba(56, 189, 248, 0.15)",
          pointBackgroundColor: "#e5e7eb"
        }
      ]
    },
    options: {}
  });
}

function createForecastLineChart() {
  const canvas = document.getElementById("forecastLineChart");
  if (!canvas || typeof Chart === "undefined") return;

  const ctx = canvas.getContext("2d");
  const labels = ["Now", "+12h", "+24h", "+36h", "+48h", "+60h", "+72h"];
  const forecast = [82, 80, 78, 76, 75, 77, 79];

  if (forecastLineChartInstance) {
    forecastLineChartInstance.destroy();
  }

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
    options: {
      responsive: true,
      maintainAspectRatio: false
    }
  });
}

function createAspectBarChart() {
  const canvas = document.getElementById("aspectBarChart");
  if (!canvas || typeof Chart === "undefined") return;

  const ctx = canvas.getContext("2d");

  const labels = sampleAspects.map((a) => a.aspect);
  const scores = sampleAspects.map((a) =>
    a.sentiment.includes("Positive") ? 1 :
    a.sentiment.includes("Negative") ? -1 : 0
  );

  if (aspectBarChartInstance) {
    aspectBarChartInstance.destroy();
  }

  aspectBarChartInstance = new Chart(ctx, {
    type: "bar",
    data: {
      labels,
      datasets: [
        {
          label: "Aspect sentiment score",
          data: scores,
          backgroundColor: scores.map((v) =>
            v > 0 ? "rgba(74, 222, 128, 0.7)" :
            v < 0 ? "rgba(248, 113, 113, 0.7)" :
                    "rgba(148, 163, 184, 0.7)"
          ),
          borderRadius: 6
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false
    }
  });
}

// Manual History Pie Chart
function createManualHistoryPie() {
  const canvas = document.getElementById("manualHistoryPie");
  if (!canvas || typeof Chart === "undefined") return;

  const ctx = canvas.getContext("2d");

  const positiveCount = analysisHistory.filter(r => r.label === "POSITIVE").length;
  const negativeCount = analysisHistory.filter(r => r.label === "NEGATIVE").length;
  const neutralCount = analysisHistory.filter(r => r.label === "NEUTRAL").length;
  const total = analysisHistory.length;

  if (manualHistoryPieInstance) {
    manualHistoryPieInstance.destroy();
  }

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
      datasets: [{
        data: [positiveCount, negativeCount, neutralCount],
        backgroundColor: ["#4ade80", "#fb7185", "#a1a1aa"],
        borderWidth: 0
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "70%"
    }
  });
}

// ---------- REFRESH DASHBOARD ON DROPDOWN CHANGE ----------
async function refreshDashboard() {
  const config = await updateTopCards();
  createSentimentTrendChart(config);
  createLanguagePieChart(config);
  createEmotionRadarChart(config);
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

// history filter dropdown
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
      headers: {
        "Content-Type": "application/json"
      },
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
    resultDiv.textContent =
      `Cleaned: "${cleaned}" → Sentiment: ${label} (${scorePct}% confidence)`;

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

// ---------- AUTH EVENT HANDLERS ----------
const loginButton = document.getElementById("loginButton");
if (loginButton) {
  loginButton.addEventListener("click", () => {
    const nameInput = document.getElementById("loginName");
    const emailInput = document.getElementById("loginEmail");
    const name = nameInput ? nameInput.value.trim() : "";
    const email = emailInput ? emailInput.value.trim() : "";
    if (!name || !email) {
      alert("Please enter name and email.");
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

// ---------- INITIAL RENDER ----------
loadUser();
applyUserToUI();
renderRecentPosts();
renderAspects();
renderEmotions();
renderForecast();
renderAlerts();
renderHistoryTable();
refreshDashboard();
