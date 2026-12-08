const GRADE_ORDER = ["م", "A-", "B+", "جج", "B-", "C+", "ج", "C", "C-"];
const GRADE_COLORS = {
  "م": "#2d6a56",
  "A-": "#3d7a64",
  "B+": "#2b4159",
  "جج": "#426182",
  "B-": "#b8862d",
  "C+": "#c9973b",
  "ج": "#b54534",
  "C": "#c95b49",
  "C-": "#8c3224",
};

let STUDENTS = [];
let MISSING = [];

const state = {
  query: "",
  grade: "ALL",
  sort: "gpa",
  view: "table",
};

function normAr(s) {
  return String(s || "")
    .trim()
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/[ىی]/g, "ي")
    .replace(/عبد\s+/g, "عبد")
    .replace(/\s+/g, " ")
    .toLowerCase();
}

function gradeClass(g) {
  if (g === "م" || g === "A-") return "g-high";
  if (g === "B+" || g === "جج") return "g-good";
  if (g === "B-" || g === "C+") return "g-mid";
  return "g-low";
}

function renderMetrics() {
  const total = STUDENTS.length;
  const avgGpa = STUDENTS.reduce((a, s) => a + s.gpa, 0) / total;
  const topGpa = STUDENTS[0].gpa;
  const honor = STUDENTS.filter((s) => s.gpa >= 3.0).length;

  document.getElementById("stampCount").textContent = total;
  document.getElementById("metrics").innerHTML = `
    <div class="metric"><span class="metric-val">${total}</span><span class="metric-lbl">إجمالي الطلاب المصنفين</span></div>
    <div class="metric"><span class="metric-val">${topGpa.toFixed(3)}</span><span class="metric-lbl">أعلى معدل تراكمي</span></div>
    <div class="metric"><span class="metric-val">${avgGpa.toFixed(3)}</span><span class="metric-lbl">المتوسط العام للقسم</span></div>
    <div class="metric"><span class="metric-val">${honor}</span><span class="metric-lbl">طالب بمعدل 3.000 فأكثر</span></div>
  `;
}

function renderPodium() {
  const top3 = STUDENTS.slice(0, 3);
  const labels = ["المركز الأول", "المركز الثاني", "المركز الثالث"];
  const medals = ["🥇", "🥈", "🥉"];

  document.getElementById("podium").innerHTML = top3
    .map(
      (s, idx) => `
    <article class="podium-card rank-${s.rank}" data-code="${s.code}">
      <div class="ribbon">${medals[idx]} ${labels[idx]}</div>
      <div class="podium-name">${s.name}</div>
      <div class="podium-code">كود الطالب: ${s.code} • ${s.hours} ساعة مجتازة</div>
      <div class="podium-nums">
        <div>
          <div class="podium-gpa-lbl">المعدل التراكمي</div>
          <div class="podium-gpa">${s.gpa.toFixed(3)}</div>
        </div>
        <div class="podium-sub">
          <div>المجموع: <strong>${s.total.toFixed(1)}</strong></div>
          <div>النسبة: <strong>${s.pct.toFixed(2)}%</strong> (<span dir="ltr">${s.grade}</span>)</div>
        </div>
      </div>
    </article>
  `
    )
    .join("");
}

function renderDistribution() {
  const counts = {};
  STUDENTS.forEach((s) => {
    counts[s.grade] = (counts[s.grade] || 0) + 1;
  });
  const present = GRADE_ORDER.filter((g) => counts[g]);

  document.getElementById("distBar").innerHTML = present
    .map((g) => {
      const w = (counts[g] / STUDENTS.length) * 100;
      return `<div class="dist-seg" style="width:${w}%;background:${GRADE_COLORS[g] || "#64748b"}" title="${g}: ${counts[g]} طالب" data-grade="${g}"></div>`;
    })
    .join("");

  const pills = [
    `<button class="pill ${state.grade === "ALL" ? "active" : ""}" data-grade="ALL">الكل <span class="cnt">(${STUDENTS.length})</span></button>`,
  ];
  present.forEach((g) => {
    pills.push(
      `<button class="pill ${state.grade === g ? "active" : ""}" data-grade="${g}"><span dir="ltr">${g}</span> <span class="cnt">(${counts[g]})</span></button>`
    );
  });
  document.getElementById("gradePills").innerHTML = pills.join("");
}

function toggleGrade(g) {
  state.grade = state.grade === g && g !== "ALL" ? "ALL" : g;
  renderDistribution();
  renderList();
}

function getFiltered() {
  const q = normAr(state.query);
  let list = STUDENTS.filter((s) => {
    if (state.grade !== "ALL" && s.grade !== state.grade) return false;
    if (!q) return true;
    return normAr(s.name).includes(q) || s.code.includes(q);
  });

  if (state.sort === "total") {
    list = [...list].sort((a, b) => b.total - a.total || b.pct - a.pct);
  } else if (state.sort === "pct") {
    list = [...list].sort((a, b) => b.pct - a.pct || b.gpa - a.gpa);
  } else if (state.sort === "name") {
    list = [...list].sort((a, b) => a.name.localeCompare(b.name, "ar"));
  } else {
    list = [...list].sort((a, b) => a.rank - b.rank);
  }
  return list;
}

function renderList() {
  const list = getFiltered();
  const hint = document.getElementById("filterHint");
  hint.textContent =
    list.length === STUDENTS.length
      ? `عرض جميع الطلاب (${list.length})`
      : `نتائج التصفية: ${list.length} من ${STUDENTS.length} طالب`;

  const host = document.getElementById("listHost");
  if (!list.length) {
    host.innerHTML = `<div class="ledger-wrap"><div class="empty-state">لا توجد نتائج مطابقة للبحث الحالي.</div></div>`;
    return;
  }

  if (state.view === "cards") {
    host.innerHTML = `<div class="cards-grid">${list
      .map(
        (s) => `
      <div class="s-card" data-code="${s.code}">
        <div class="s-card-top">
          <span class="rank-badge">#${s.rank}</span>
          <span class="grd-tag ${gradeClass(s.grade)}" dir="ltr">${s.grade}</span>
        </div>
        <div class="s-card-name">${s.name}</div>
        <div class="s-card-code">كود: ${s.code}</div>
        <div class="s-card-stats">
          <span>GPA: <strong class="gpa-chip">${s.gpa.toFixed(3)}</strong></span>
          <span>المجموع: <strong>${s.total.toFixed(1)}</strong></span>
          <span>${s.pct.toFixed(2)}%</span>
        </div>
      </div>
    `
      )
      .join("")}</div>`;
    return;
  }

  host.innerHTML = `
    <div class="ledger-wrap">
      <div class="table-scroll">
        <table>
          <thead>
            <tr>
              <th>الترتيب</th>
              <th class="t-name">الاسم</th>
              <th>الكود</th>
              <th>GPA</th>
              <th>المجموع</th>
              <th>النسبة</th>
              <th>الساعات</th>
              <th>التقدير</th>
            </tr>
          </thead>
          <tbody>
            ${list
              .map(
                (s) => `
              <tr class="${s.rank <= 3 ? "row-top-" + s.rank : ""}" data-code="${s.code}">
                <td><span class="rank-badge">${s.rank}</span></td>
                <td class="t-name">${s.name}</td>
                <td>${s.code}</td>
                <td class="gpa-chip">${s.gpa.toFixed(3)}</td>
                <td>${s.total.toFixed(1)}</td>
                <td>${s.pct.toFixed(2)}%</td>
                <td>${s.hours}</td>
                <td><span class="grd-tag ${gradeClass(s.grade)}" dir="ltr">${s.grade}</span></td>
              </tr>
            `
              )
              .join("")}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function openModal(code) {
  const s = STUDENTS.find((x) => x.code === code);
  if (!s) return;

  document.getElementById("modalBody").innerHTML = `
    <div class="kicker" style="margin-bottom:8px;">المركز #${s.rank} على القسم</div>
    <h3 style="margin:0 0 2px;font-size:20px;">${s.name}</h3>
    <div style="font-size:13px;color:var(--ink-soft);">كود الطالب: ${s.code}</div>
    <div class="modal-grid">
      <div class="m-box"><span>المعدل التراكمي (GPA)</span><strong style="color:var(--terracotta)">${s.gpa.toFixed(3)} / 4.000</strong></div>
      <div class="m-box"><span>التقدير العام</span><strong dir="ltr">${s.grade}</strong></div>
      <div class="m-box"><span>المجموع التراكمي</span><strong>${s.total.toFixed(1)} / ${s.maxTotal}</strong></div>
      <div class="m-box"><span>الساعات المجتازة</span><strong>${s.hours} ساعة</strong></div>
    </div>
    <div>
      <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700;">
        <span>النسبة المئوية التراكمية</span>
        <span>${s.pct.toFixed(2)}%</span>
      </div>
      <div class="bar-track"><div class="bar-fill" style="width:${Math.min(100, s.pct)}%"></div></div>
    </div>
    <div style="margin-top:16px;display:flex;justify-content:flex-end;">
      <button class="btn" type="button" id="copyStudentBtn" data-code="${s.code}">نسخ الملخص</button>
    </div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
}

function exportCsv() {
  const list = getFiltered();
  const cols = ["الترتيب", "الاسم", "الكود", "GPA", "المجموع", "النسبة", "الساعات", "التقدير"];
  const lines = [cols.join(",")].concat(
    list.map((s) =>
      [s.rank, `"${s.name}"`, s.code, s.gpa.toFixed(3), s.total.toFixed(1), s.pct.toFixed(2), s.hours, s.grade].join(",")
    )
  );
  const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "IT_GPA_Ranking.csv";
  a.click();
}

function bindEvents() {
  document.getElementById("searchInput").addEventListener("input", (e) => {
    state.query = e.target.value;
    renderList();
  });

  document.getElementById("sortSelect").addEventListener("change", (e) => {
    state.sort = e.target.value;
    renderList();
  });

  document.getElementById("viewToggle").addEventListener("click", (e) => {
    state.view = state.view === "table" ? "cards" : "table";
    e.target.textContent = state.view === "table" ? "عرض البطاقات" : "عرض الجدول";
    renderList();
  });

  document.getElementById("csvBtn").addEventListener("click", exportCsv);

  document.getElementById("podium").addEventListener("click", (e) => {
    const card = e.target.closest("[data-code]");
    if (card) openModal(card.dataset.code);
  });

  document.getElementById("listHost").addEventListener("click", (e) => {
    const row = e.target.closest("[data-code]");
    if (row) openModal(row.dataset.code);
  });

  document.getElementById("distBar").addEventListener("click", (e) => {
    const seg = e.target.closest("[data-grade]");
    if (seg) toggleGrade(seg.dataset.grade);
  });

  document.getElementById("gradePills").addEventListener("click", (e) => {
    const pill = e.target.closest("[data-grade]");
    if (pill) toggleGrade(pill.dataset.grade);
  });

  document.getElementById("modalBody").addEventListener("click", (e) => {
    const btn = e.target.closest("#copyStudentBtn");
    if (!btn) return;
    const s = STUDENTS.find((x) => x.code === btn.dataset.code);
    if (!s) return;
    const txt = `#${s.rank} | ${s.name} (${s.code}) | GPA: ${s.gpa.toFixed(3)} | المجموع: ${s.total.toFixed(1)} (${s.pct.toFixed(2)}%) | التقدير: ${s.grade}`;
    navigator.clipboard?.writeText(txt);
    btn.textContent = "تم النسخ ✓";
    setTimeout(() => {
      btn.textContent = "نسخ الملخص";
    }, 1500);
  });

  document.getElementById("modalClose").addEventListener("click", () => {
    document.getElementById("modalBackdrop").classList.remove("open");
  });

  document.getElementById("modalBackdrop").addEventListener("click", (e) => {
    if (e.target.id === "modalBackdrop") {
      e.target.classList.remove("open");
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      document.getElementById("modalBackdrop").classList.remove("open");
    }
  });
}

async function init() {
  bindEvents();
  try {
    const res = await fetch("./data/students.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const payload = await res.json();
    STUDENTS = payload.students || [];
    MISSING = payload.missing || [];
  } catch (err) {
    document.getElementById("listHost").innerHTML = `
      <div class="ledger-wrap">
        <div class="empty-state">
          تعذر تحميل بيانات <code>data/students.json</code>. افتح المشروع عبر خادم محلي (مثل <code>npx serve</code> أو GitHub Pages).
        </div>
      </div>`;
    return;
  }

  document.getElementById("missingCount").textContent = MISSING.length;
  document.getElementById("missingList").innerHTML = MISSING.map(
    (m) => `<div>• ${m.name} (${m.code})</div>`
  ).join("");

  renderMetrics();
  renderPodium();
  renderDistribution();
  renderList();
}

init();
