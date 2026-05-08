/* ── THEME TOGGLE ─────────────────────────────────────────── */
(function () {
  const html  = document.documentElement;
  const saved = localStorage.getItem("nw-theme") || "light";
  html.setAttribute("data-bs-theme", saved);
  updateThemeIcon(saved);
})();

function updateThemeIcon(theme) {
  const icon = document.getElementById("themeIcon");
  if (!icon) return;
  icon.className = theme === "dark" ? "bi bi-sun-fill" : "bi bi-moon-fill";
}

document.addEventListener("DOMContentLoaded", () => {
  const btn = document.getElementById("themeToggle");
  if (!btn) return;
  btn.addEventListener("click", () => {
    const html    = document.documentElement;
    const current = html.getAttribute("data-bs-theme");
    const next    = current === "dark" ? "light" : "dark";
    html.setAttribute("data-bs-theme", next);
    localStorage.setItem("nw-theme", next);
    updateThemeIcon(next);
  });
});

/* ── SEQUENCE COUNTERS ────────────────────────────────────── */
function updateCounters() {
  ["1", "2"].forEach(n => {
    const ta = document.getElementById("seq" + n);
    const ct = document.getElementById("counter" + n);
    if (ta && ct) {
      const len = ta.value.trim().replace(/\s/g, "").length;
      const type = document.getElementById("seqType")?.value || "dna";
      const unit = type === "protein" ? "aa" : "bp";
      ct.textContent = `${len} ${unit}`;
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  ["seq1", "seq2"].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener("input", () => {
        el.value = el.value.toUpperCase();
        updateCounters();
      });
    }
  });
  const st = document.getElementById("seqType");
  if (st) st.addEventListener("change", updateCounters);
});

/* ── FORM VALIDATION ──────────────────────────────────────── */
function clientValidate() {
  const s1 = document.getElementById("seq1").value.trim();
  const s2 = document.getElementById("seq2").value.trim();
  if (!s1 || !s2) return "Please enter both sequences.";
  if (s1.length > 500 || s2.length > 500) return "Sequences must be 500 characters or fewer.";
  const match    = parseInt(document.getElementById("matchScore").value);
  const mismatch = parseInt(document.getElementById("mismatchScore").value);
  const gap      = parseInt(document.getElementById("gapScore").value);
  if (isNaN(match) || isNaN(mismatch) || isNaN(gap)) return "Scoring parameters must be integers.";
  if (mismatch > 0) return "Mismatch penalty should be 0 or negative.";
  if (gap > 0)      return "Gap penalty should be 0 or negative.";
  return null;
}

/* ── SHOW / HIDE ALERT ────────────────────────────────────── */
function showAlert(msg, type = "danger") {
  const box = document.getElementById("alertBox");
  if (!box) return;
  box.className = `alert alert-${type} d-flex align-items-center gap-2`;
  box.innerHTML = `<i class="bi bi-exclamation-triangle-fill"></i><span>${msg}</span>`;
}
function hideAlert() {
  const box = document.getElementById("alertBox");
  if (box) box.className = "alert d-none";
}

/* ── SPINNER ──────────────────────────────────────────────── */
function setLoading(on) {
  const txt = document.getElementById("btnText");
  const spn = document.getElementById("btnSpinner");
  const btn = document.getElementById("analyzeBtn");
  if (!txt || !spn || !btn) return;
  if (on) {
    txt.classList.add("d-none");
    spn.classList.remove("d-none");
    btn.disabled = true;
  } else {
    txt.classList.remove("d-none");
    spn.classList.add("d-none");
    btn.disabled = false;
  }
}

/* ── RUN ANALYSIS ─────────────────────────────────────────── */
async function runAnalysis() {
  hideAlert();
  const err = clientValidate();
  if (err) { showAlert(err); return; }

  setLoading(true);
  document.getElementById("resultsContainer").innerHTML = "";

  const payload = {
    sequence1: document.getElementById("seq1").value.trim(),
    sequence2: document.getElementById("seq2").value.trim(),
    seq_type:  document.getElementById("seqType").value,
    match:     parseInt(document.getElementById("matchScore").value),
    mismatch:  parseInt(document.getElementById("mismatchScore").value),
    gap:       parseInt(document.getElementById("gapScore").value),
  };

  try {
    const resp = await fetch("/analyze", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify(payload),
    });
    const data = await resp.json();
    if (!resp.ok) { showAlert(data.error || "Server error."); return; }
    renderResults(data);
    document.getElementById("resultsContainer").scrollIntoView({ behavior: "smooth" });
  } catch (e) {
    showAlert("Network error. Is the Flask server running?");
  } finally {
    setLoading(false);
  }
}

/* ── RENDER RESULTS ───────────────────────────────────────── */
function renderResults(d) {
  const rc = document.getElementById("resultsContainer");

  // Build coloured alignment display
  let aln1 = "", alnM = "", aln2 = "";
  for (let i = 0; i < d.aligned1.length; i++) {
    const a = d.aligned1[i], b = d.aligned2[i], m = d.match_line[i];
    const cls1 = a === "-" ? "al-gap" : "al-seq1";
    const cls2 = b === "-" ? "al-gap" : "al-seq2";
    const clsM = m === "|" ? "al-match" : m === "." ? "al-mismatch" : "al-gap";
    aln1 += `<span class="${cls1}">${a}</span>`;
    alnM += `<span class="${clsM}">${m}</span>`;
    aln2 += `<span class="${cls2}">${b}</span>`;
  }

  // Build matrix HTML
  const mx   = d.matrix;
  const hdr1 = ["", ""].concat(d.seq2_header);
  const hdr2 = d.seq1_header;

  let matrixHTML = `<table class="matrix-table table-bordered mb-0"><thead><tr>`;
  hdr1.forEach(ch => { matrixHTML += `<th>${ch}</th>`; });
  matrixHTML += `</tr></thead><tbody>`;

  for (let i = 0; i < mx.length; i++) {
    matrixHTML += `<tr>`;
    const rowLabel = i === 0 ? "" : hdr2[i - 1];
    matrixHTML += `<th>${rowLabel}</th>`;
    for (let j = 0; j < mx[i].length; j++) {
      const cell = mx[i][j];
      let cls = "";
      if (cell.is_final) cls = "is-final";
      else if (cell.in_path) cls = "in-path";
      matrixHTML += `<td class="${cls}">${cell.value}</td>`;
    }
    matrixHTML += `</tr>`;
  }
  matrixHTML += `</tbody></table>`;

  // Identity colour
  const idColor = d.identity >= 70 ? "#16a34a" : d.identity >= 40 ? "#d97706" : "#dc2626";

  rc.innerHTML = `
  <!-- Score + Alignment -->
  <div class="card analysis-card shadow-lg mb-4">
    <div class="card-header d-flex align-items-center gap-2">
      <i class="bi bi-check2-circle fs-5 text-accent"></i>
      <span class="fw-semibold fs-5">Alignment Results</span>
      <span class="ms-auto badge bg-primary rounded-pill">Score: ${d.score}</span>
    </div>
    <div class="card-body p-4">
      <div class="row align-items-center mb-4">
        <div class="col-md-3 text-center mb-3 mb-md-0">
          <div class="result-score-badge">${d.score}</div>
          <div class="text-muted small">Alignment Score</div>
        </div>
        <div class="col-md-9">
          <div class="alignment-block">
            <div class="alignment-line al-seq1">SEQ1: ${aln1}</div>
            <div class="alignment-line al-match">      ${alnM}</div>
            <div class="alignment-line al-seq2">SEQ2: ${aln2}</div>
          </div>
          <div class="mt-2 d-flex gap-3 flex-wrap small text-muted">
            <span><span class="score-dot match-dot"></span>Match (|)</span>
            <span><span class="score-dot mismatch-dot"></span>Mismatch (.)</span>
            <span><span class="score-dot gap-dot"></span>Gap (-)</span>
          </div>
        </div>
      </div>
      <div class="d-flex gap-2 flex-wrap">
        <button class="btn btn-sm btn-outline-primary" onclick="copyAlignment()">
          <i class="bi bi-clipboard me-1"></i>Copy Alignment
        </button>
        <button class="btn btn-sm btn-outline-success" onclick="downloadResult()">
          <i class="bi bi-download me-1"></i>Download TXT
        </button>
      </div>
    </div>
  </div>

  <!-- Metrics -->
  <div class="row g-3 mb-4">
    <div class="col-6 col-md-3">
      <div class="metric-card metric-match">
        <div class="metric-val">${d.matches}</div>
        <div class="metric-label">Matches</div>
      </div>
    </div>
    <div class="col-6 col-md-3">
      <div class="metric-card metric-mismatch">
        <div class="metric-val">${d.mismatches}</div>
        <div class="metric-label">Mismatches</div>
      </div>
    </div>
    <div class="col-6 col-md-3">
      <div class="metric-card metric-gap">
        <div class="metric-val">${d.gaps}</div>
        <div class="metric-label">Gaps</div>
      </div>
    </div>
    <div class="col-6 col-md-3">
      <div class="metric-card metric-identity">
        <div class="metric-val" style="color:${idColor}">${d.identity}%</div>
        <div class="metric-label">Identity</div>
      </div>
    </div>
  </div>

  <!-- Matrix -->
  <div class="card analysis-card shadow mb-5">
    <div class="card-header d-flex align-items-center gap-2">
      <i class="bi bi-grid-3x3-gap fs-5 text-accent"></i>
      <span class="fw-semibold fs-5">Scoring Matrix</span>
      <span class="ms-auto small text-muted">
        <span class="badge" style="background:var(--path-bg);color:var(--accent-dark)">Path</span>
        <span class="badge ms-1" style="background:var(--path-final);color:#fff">Optimal</span>
      </span>
    </div>
    <div class="card-body p-3">
      <div class="matrix-scroll">${matrixHTML}</div>
    </div>
  </div>
  `;

  // Store result data globally for copy/download
  window._lastResult = d;
}

/* ── COPY ALIGNMENT ───────────────────────────────────────── */
function copyAlignment() {
  const d = window._lastResult;
  if (!d) return;
  const text = `Needleman-Wunsch Alignment\n${"=".repeat(40)}\nScore: ${d.score}\n\nSEQ1: ${d.aligned1}\n      ${d.match_line}\nSEQ2: ${d.aligned2}\n\nMatches:    ${d.matches}\nMismatches: ${d.mismatches}\nGaps:       ${d.gaps}\nIdentity:   ${d.identity}%`;
  navigator.clipboard.writeText(text).then(() => {
    showAlert("Alignment copied to clipboard!", "success");
    setTimeout(hideAlert, 2500);
  }).catch(() => showAlert("Copy failed. Please copy manually."));
}

/* ── DOWNLOAD TXT ─────────────────────────────────────────── */
function downloadResult() {
  const d = window._lastResult;
  if (!d) return;
  const lines = [
    "Needleman-Wunsch Sequence Analyzer",
    "=".repeat(50),
    `Sequence Type : ${d.seq_type?.toUpperCase() || "DNA"}`,
    `Match Score   : ${d.params?.match ?? ""}`,
    `Mismatch      : ${d.params?.mismatch ?? ""}`,
    `Gap Penalty   : ${d.params?.gap ?? ""}`,
    "",
    "ALIGNMENT",
    "-".repeat(50),
    `SEQ1: ${d.aligned1}`,
    `      ${d.match_line}`,
    `SEQ2: ${d.aligned2}`,
    "",
    "STATISTICS",
    "-".repeat(50),
    `Alignment Score : ${d.score}`,
    `Matches         : ${d.matches}`,
    `Mismatches      : ${d.mismatches}`,
    `Gaps            : ${d.gaps}`,
    `Alignment Length: ${d.length}`,
    `Identity        : ${d.identity}%`,
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/plain" });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href     = url;
  a.download = "nw_alignment.txt";
  a.click();
  URL.revokeObjectURL(url);
}

/* ── RESET FORM ───────────────────────────────────────────── */
function resetForm() {
  ["seq1", "seq2"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });
  const match    = document.getElementById("matchScore");
  const mismatch = document.getElementById("mismatchScore");
  const gap      = document.getElementById("gapScore");
  if (match)    match.value    = "1";
  if (mismatch) mismatch.value = "-1";
  if (gap)      gap.value      = "-2";
  hideAlert();
  updateCounters();
  document.getElementById("resultsContainer").innerHTML = "";
  window._lastResult = null;
}
