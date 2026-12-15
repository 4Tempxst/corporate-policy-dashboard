/*
 * Corporate Policy dashboard — behaviour.
 * Renders everything from window.CP_DATA (assets/js/data.js), wires the
 * sidebar, search (Ctrl K), filters, new-request form, exports, the HR /
 * Employee view switch, and the entrance motion. No dependencies.
 */
(function () {
  "use strict";

  var D = window.CP_DATA;
  if (!D) return;

  document.documentElement.classList.add("js");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var STORE = "cp-dashboard-v1";

  /* ------------------------------------------------------------------ */
  /* Helpers                                                             */
  /* ------------------------------------------------------------------ */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function icon(name, cls) { return '<svg class="ic ' + (cls || "") + '" aria-hidden="true"><use href="#i-' + name + '"/></svg>'; }
  function sum(arr) { return arr.reduce(function (a, b) { return a + b; }, 0); }

  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function fmtDate(iso) {
    var p = String(iso).split("-");
    return Number(p[2]) + " " + MONTHS[Number(p[1]) - 1] + " " + p[0];
  }
  function pctLabel(n, total) {
    if (!total) return "0%";
    return ((n / total) * 100).toFixed(1) + "%";
  }
  function todayISO() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  var STATUS_TONE = {
    "Approved": "good", "Fulfilled": "good",
    "Pending": "warn", "In progress": "warn", "Under review": "warn",
    "Declined": "bad",
    "Monitoring": "neutral", "Draft": "neutral"
  };
  function badge(status) { return '<span class="badge s-' + (STATUS_TONE[status] || "neutral") + '">' + esc(status) + "</span>"; }
  function initials(name) {
    return name.trim().split(/\s+/).map(function (p) { return p.charAt(0); }).join("").slice(0, 2).toUpperCase();
  }
  function picCell(name) {
    if (!name) return '<span class="pic-none">Unassigned</span>';
    return '<span class="pic"><span class="avatar" aria-hidden="true">' + esc(initials(name)) + "</span>" + esc(name) + "</span>";
  }

  /* ------------------------------------------------------------------ */
  /* State (demo requests and the view role persist in localStorage)     */
  /* ------------------------------------------------------------------ */
  function load() {
    try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch (e) { return {}; }
  }
  var saved = load();
  var state = {
    role: saved.role === "employee" ? "employee" : "hr",
    requests: Array.isArray(saved.requests) ? saved.requests : [],
    devFn: "all", devQ: "",
    extGroup: "all",
    intDept: "all", intQ: "", intType: null
  };
  function persist() {
    try { localStorage.setItem(STORE, JSON.stringify({ role: state.role, requests: state.requests })); } catch (e) { /* storage blocked */ }
  }

  function allPolicies() { return state.requests.concat(D.policies); }
  function stageCounts() {
    var c = D.stageCounts.slice();
    c[0] += state.requests.length; // every new request starts at Drafted
    return c;
  }
  function isHR() { return state.role === "hr"; }

  /* Which animated blocks have already played their entrance. */
  var revealed = {};
  function animPending(key) { return !reduceMotion && !revealed[key]; }

  /* ------------------------------------------------------------------ */
  /* KPI strip                                                           */
  /* ------------------------------------------------------------------ */
  function sparkSVG(values) {
    var w = 84, h = 34, min = Math.min.apply(null, values), max = Math.max.apply(null, values);
    var pts = values.map(function (v, i) {
      var x = (i * w) / (values.length - 1);
      var y = 4 + (1 - (v - min) / (max - min || 1)) * (h - 8);
      return [x, y];
    });
    var d = pts.map(function (p, i) { return (i ? "L" : "M") + p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" ");
    var last = pts[pts.length - 1];
    return '<svg class="spark" viewBox="0 0 ' + w + " " + h + '" aria-hidden="true">' +
      '<path d="' + d + '" fill="none" stroke="var(--series-1)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<circle cx="' + last[0].toFixed(1) + '" cy="' + last[1].toFixed(1) + '" r="3.5" fill="var(--series-1)" stroke="var(--surface)" stroke-width="1.5"/></svg>';
  }

  function deltaBadge(diff, prevMonth) {
    var better = diff <= 0; // lower time to close is better
    var sign = diff < 0 ? "−" : diff > 0 ? "+" : "±";
    return '<span class="delta ' + (better ? "delta-good" : "delta-bad") + '">' +
      icon(diff <= 0 ? "arrow-down" : "arrow-up") + sign + Math.abs(diff) + " days</span> vs " + esc(prevMonth);
  }

  function renderKPIs() {
    var counts = stageCounts();
    var total = sum(counts);
    var ttc = D.timeToClose, last = ttc[ttc.length - 1], prev = ttc[ttc.length - 2];
    var regs = D.regulations;
    var inProgress = regs.filter(function (r) { return r.status === "In progress"; }).length;
    var published = sum(D.publishedByType.map(function (t) { return t.count; }));

    var kpis = [
      { key: "pending", label: "Pending approval", value: counts[3], icon: "hourglass", foot: "In <strong>Final Approval</strong> stage", go: "#policy-request" },
      { key: "dev", label: "In development", value: total - counts[4], icon: "pen", foot: "Of <strong>" + total + "</strong> documents in 2026", go: "#policy-development" },
      { key: "ttc", label: "Avg. time to close", value: last.days, unit: "days", icon: "clock", foot: deltaBadge(last.days - prev.days, prev.month), spark: true },
      { key: "ext", label: "External regulations", value: regs.length, icon: "scale", foot: "<strong>" + inProgress + "</strong> in progress", hrOnly: true },
      { key: "int", label: "Internal regulations", value: published, icon: "book", foot: "Published · <strong>+" + D.publishedThisQuarter + "</strong> this quarter" }
    ];

    var shown = revealed.kpis;
    $("#kpis").innerHTML = kpis.map(function (k, i) {
      var locked = k.hrOnly && !isHR();
      var value = locked
        ? '<span class="kpi-num">' + icon("lock", "ic-sm") + "HR only</span>"
        : '<span class="kpi-num" data-count="' + k.value + '">' + k.value + "</span>" + (k.unit ? '<span class="kpi-unit">' + k.unit + "</span>" : "");
      return '<article class="kpi' + (locked ? " is-locked" : "") + (shown ? " is-in" : "") + '" style="--d:' + i * 70 + 'ms">' +
        '<div class="kpi-top"><span class="kpi-label">' + esc(k.label) + '</span><span class="kpi-icon" aria-hidden="true">' + icon(k.icon) + "</span></div>" +
        '<div class="kpi-value">' + value + "</div>" +
        (k.spark && !locked ? sparkSVG(ttc.map(function (t) { return t.days; })) : "") +
        '<div class="kpi-foot">' + (locked ? "Visible to HR only" : k.foot) + "</div></article>";
    }).join("");
  }

  function countUp(el) {
    var target = Number(el.getAttribute("data-count"));
    if (reduceMotion || !target) { el.textContent = target; return; }
    var t0 = performance.now(), dur = 900;
    el.textContent = "0";
    (function step(now) {
      var p = Math.min(1, (now - t0) / dur);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }

  /* ------------------------------------------------------------------ */
  /* A · Lifecycle                                                       */
  /* ------------------------------------------------------------------ */
  function renderTrendDelta() {
    var t = D.timeToClose, last = t[t.length - 1], prev = t[t.length - 2];
    var el = $("#trend-delta");
    el.innerHTML = deltaBadge(last.days - prev.days, prev.month).replace(/^<span class="delta [^"]+">/, "").replace("</span> vs ", " vs ");
    el.className = "delta " + (last.days <= prev.days ? "delta-good" : "delta-bad");
  }

  function renderLifecycle() {
    var counts = stageCounts(), total = sum(counts);
    var pre = animPending("lifecycle") ? " pre" : "";
    $("#lifecycle-total").textContent = total + " documents";
    var bar = $("#stagebar");
    bar.setAttribute("aria-label", "Documents by stage: " + D.stages.map(function (s, i) { return s + " " + counts[i]; }).join(", "));
    bar.innerHTML = counts.map(function (c, i) {
      if (!c) return "";
      return '<span class="' + pre.trim() + '" style="flex:' + c + ' 1 0;background:var(--stage-' + (i + 1) + ')" title="' + esc(D.stages[i]) + ": " + c + '"></span>';
    }).join("");
    $("#stages").innerHTML = D.stages.map(function (s, i) {
      return '<li class="stage' + (i === 3 ? " is-focus" : "") + '">' +
        '<span class="stage-name"><i class="stage-swatch" style="background:var(--stage-' + (i + 1) + ')" aria-hidden="true"></i>' + esc(s) + "</span>" +
        '<span class="stage-count">' + counts[i] + "</span>" +
        '<span class="stage-share">' + pctLabel(counts[i], total) + "</span></li>";
    }).join("");

    // Next up: the documents waiting for sign-off, one click from their row.
    var waiting = allPolicies().filter(function (p) { return p.stage === 3 && p.status !== "Declined"; });
    $("#next-up").innerHTML = waiting.length
      ? '<p class="next-up-head">' + icon("hourglass") + "Awaiting final approval <span>· " + waiting.length + (waiting.length === 1 ? " document" : " documents") + "</span></p>" +
        "<ul>" + waiting.map(function (p) {
          return '<li><button type="button" data-goto="dev" data-id="' + esc(p.id) + '"><span class="nu-title">' + esc(p.title) + "</span>" +
            '<span class="nu-meta">' + esc(p.pic || "Unassigned") + " · updated " + fmtDate(p.updated) + "</span>" + icon("chevron-right", "ic-sm") + "</button></li>";
        }).join("") + "</ul>"
      : '<p class="next-up-head">' + icon("check") + "Nothing is waiting for final approval</p>";
  }

  /* ------------------------------------------------------------------ */
  /* A · Time to close (line + area, hover crosshair)                    */
  /* ------------------------------------------------------------------ */
  function renderTrend() {
    var host = $("#trend");
    var data = D.timeToClose, n = data.length;
    var W = Math.max(280, Math.round(host.clientWidth)), H = Math.round(host.clientHeight) || 248;
    var m = { t: 22, r: 62, b: 28, l: 34 };
    var iw = W - m.l - m.r, ih = H - m.t - m.b;
    // Axis grows with the data: 0–40 days by default, in round steps above that.
    var peak = Math.max.apply(null, data.map(function (d) { return d.days; }));
    var tickStep = peak <= 40 ? 10 : peak <= 100 ? 20 : 50;
    var maxV = Math.max(40, Math.ceil(peak / tickStep) * tickStep), ticks = [];
    for (var t = 0; t <= maxV; t += tickStep) ticks.push(t);
    function X(i) { return m.l + (n === 1 ? iw / 2 : (i * iw) / (n - 1)); }
    function Y(v) { return m.t + ih - (v / maxV) * ih; }

    var line = data.map(function (d, i) { return (i ? "L" : "M") + X(i).toFixed(1) + "," + Y(d.days).toFixed(1); }).join(" ");
    var area = line + " L" + X(n - 1).toFixed(1) + "," + Y(0) + " L" + X(0).toFixed(1) + "," + Y(0) + " Z";
    var step = n > 1 ? iw / (n - 1) : iw;
    var last = data[n - 1], first = data[0];

    var out = [];
    out.push('<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Average days to close per month: ' +
      data.map(function (d) { return d.month + " " + d.days; }).join(", ") + '">');
    out.push('<defs><linearGradient id="trend-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--series-1);stop-opacity:.2"/><stop offset="1" style="stop-color:var(--series-1);stop-opacity:0"/></linearGradient></defs>');
    ticks.forEach(function (t) {
      var y = Y(t).toFixed(1);
      if (t) out.push('<line class="gridline" x1="' + m.l + '" x2="' + (W - m.r + 14) + '" y1="' + y + '" y2="' + y + '"/>');
      out.push('<text class="tick" x="' + (m.l - 8) + '" y="' + (Number(y) + 4) + '" text-anchor="end">' + t + "</text>");
    });
    out.push('<line class="baseline" x1="' + m.l + '" x2="' + (W - m.r + 14) + '" y1="' + Y(0) + '" y2="' + Y(0) + '"/>');
    out.push('<text class="axis-title" x="' + (m.l - 8) + '" y="9" text-anchor="end">days</text>');
    out.push('<path class="area" d="' + area + '"/>');
    out.push('<path class="line" d="' + line + '" pathLength="1"/>');
    out.push('<line class="cross" x1="0" x2="0" y1="' + m.t + '" y2="' + Y(0) + '"/>');
    data.forEach(function (d, i) {
      out.push('<text class="tick" x="' + X(i).toFixed(1) + '" y="' + (H - 6) + '" text-anchor="middle">' + esc(d.month) + "</text>");
    });
    data.forEach(function (d, i) {
      out.push('<circle class="' + (i === n - 1 ? "pt-end" : "pt") + '" cx="' + X(i).toFixed(1) + '" cy="' + Y(d.days).toFixed(1) + '" r="' + (i === n - 1 ? 5 : 4) + '"/>');
    });
    // Selective direct labels: first and latest value.
    out.push('<text class="lbl" x="' + X(0).toFixed(1) + '" y="' + (Y(first.days) - 12).toFixed(1) + '" text-anchor="middle">' + first.days + "</text>");
    out.push('<text class="lbl" x="' + (X(n - 1) + 11).toFixed(1) + '" y="' + (Y(last.days) - 2).toFixed(1) + '">' + last.days + " days</text>");
    out.push('<text class="lbl-sub" x="' + (X(n - 1) + 11).toFixed(1) + '" y="' + (Y(last.days) + 12).toFixed(1) + '">' + esc(last.month) + "</text>");
    data.forEach(function (d, i) {
      out.push('<rect class="hit" data-i="' + i + '" x="' + (X(i) - step / 2).toFixed(1) + '" y="' + m.t + '" width="' + step.toFixed(1) + '" height="' + ih + '"/>');
    });
    out.push("</svg>");
    out.push('<div class="tip" aria-hidden="true"></div>');

    if (animPending("trend")) host.classList.add("is-anim");
    host.innerHTML = out.join("");

    var svg = host.querySelector("svg"), tip = host.querySelector(".tip"), cross = host.querySelector(".cross");
    function show(i) {
      var d = data[i];
      cross.setAttribute("x1", X(i)); cross.setAttribute("x2", X(i)); cross.style.opacity = 1;
      tip.innerHTML = "<strong>" + d.days + " days</strong><span>" + esc(d.month) + " " + D.meta.asOf.slice(0, 4) + "</span>";
      tip.style.left = X(i) + "px"; tip.style.top = Y(d.days) + "px";
      tip.classList.add("is-on");
    }
    function hide() { cross.style.opacity = 0; tip.classList.remove("is-on"); }
    $$(".hit", svg).forEach(function (r) {
      r.addEventListener("pointerenter", function () { show(Number(r.getAttribute("data-i"))); });
    });
    svg.addEventListener("pointerleave", hide);
  }

  var trendCard = $("#trend").closest(".card");
  var trendTimer = null;
  if ("ResizeObserver" in window) {
    var lastW = 0;
    new ResizeObserver(function (entries) {
      var w = Math.round(entries[0].contentRect.width);
      if (w === lastW) return;
      lastW = w;
      cancelAnimationFrame(trendTimer);
      trendTimer = requestAnimationFrame(renderTrend);
    }).observe($("#trend"));
  }

  /* ------------------------------------------------------------------ */
  /* A · Policies in development                                         */
  /* ------------------------------------------------------------------ */
  function renderDevTable() {
    var q = state.devQ;
    var all = allPolicies();
    var rows = all.filter(function (p) {
      if (state.devFn !== "all" && p.fn !== state.devFn) return false;
      if (q && (p.title + " " + p.type + " " + (p.pic || "") + " " + p.id).toLowerCase().indexOf(q) === -1) return false;
      return true;
    });
    var tbody = $("#dev-table tbody");
    tbody.innerHTML = rows.length ? rows.map(function (p) {
      var pips = [0, 1, 2, 3, 4].map(function (i) { return '<i class="' + (i <= p.stage ? "on" : "") + '"></i>'; }).join("");
      return '<tr data-id="' + esc(p.id) + '"' + (p.isNew ? ' class="is-new"' : "") + ">" +
        '<td><span class="badge badge-type">' + esc(p.type) + "</span></td>" +
        '<td><span class="t-title">' + esc(p.title) + '</span><span class="t-sub">' + esc(p.id) + (p.isNew ? " · New request" : "") + "</span></td>" +
        "<td>" + esc(p.fn) + "</td>" +
        '<td><div class="stage-cell"><span>' + esc(D.stages[p.stage]) + '<span class="sr-only"> (step ' + (p.stage + 1) + " of 5)</span></span>" +
        '<span class="pips' + (p.status === "Declined" ? " is-declined" : "") + '" aria-hidden="true">' + pips + "</span></div></td>" +
        "<td>" + badge(p.status) + "</td>" +
        "<td>" + picCell(p.pic) + "</td>" +
        '<td class="num">' + fmtDate(p.updated) + "</td></tr>";
    }).join("") : '<tr class="empty-row"><td colspan="7">No policies match these filters.</td></tr>';
    $("#dev-count").innerHTML = "Showing <strong>" + rows.length + "</strong> of " + all.length + " recent updates · " + sum(stageCounts()) + " documents in 2026";
  }

  /* ------------------------------------------------------------------ */
  /* B · External regulation                                             */
  /* ------------------------------------------------------------------ */
  var GROUPS = [
    { key: "OJK", label: "OJK" },
    { key: "BI", label: "Bank Indonesia (BI)" },
    { key: "Kementerian", label: "Kementerian" },
    { key: "Other", label: "Other · UU & PP" }
  ];
  var EXT_STATUS = [
    { key: "Fulfilled", color: "var(--good)" },
    { key: "In progress", color: "var(--warn)" },
    { key: "Monitoring", color: "var(--neutral)" }
  ];

  function renderExternal() {
    var hr = isHR();
    $("#ext-card").hidden = !hr;
    $("#ext-locked").hidden = hr;
    $("#export-regulations").disabled = !hr;
    if (!hr) return;

    var regs = D.regulations;
    var pre = animPending("ext") ? "pre" : "";

    var sc = EXT_STATUS.map(function (s) { return regs.filter(function (r) { return r.status === s.key; }).length; });
    $("#ext-hero").innerHTML = "<strong>" + (regs.length ? Math.round((sc[0] / regs.length) * 100) : 0) + "%</strong><span>fully met · " + sc[0] + " of " + regs.length + " regulations</span>";
    var split = $("#ext-split");
    split.setAttribute("aria-label", "Fulfillment status: " + EXT_STATUS.map(function (s, i) { return s.key + " " + sc[i]; }).join(", "));
    split.innerHTML = EXT_STATUS.map(function (s, i) {
      return sc[i] ? '<span class="' + pre + '" style="flex:' + sc[i] + ' 1 0;background:' + s.color + '" title="' + s.key + ": " + sc[i] + '"></span>' : "";
    }).join("");
    $("#ext-split-legend").innerHTML = EXT_STATUS.map(function (s, i) {
      return '<li><i class="sw" style="background:' + s.color + '" aria-hidden="true"></i>' + s.key + " <strong>" + sc[i] + "</strong></li>";
    }).join("");

    var gc = GROUPS.map(function (g) { return regs.filter(function (r) { return r.group === g.key; }).length; });
    var max = Math.max.apply(null, gc) || 1;
    $("#ext-barlist").innerHTML = GROUPS.map(function (g, i) {
      return '<li><div class="bar"><i class="' + pre + '" style="width:' + ((gc[i] / max) * 100).toFixed(1) + '%"></i><b>' + esc(g.label) + "</b></div>" +
        '<span class="v">' + gc[i] + "</span></li>";
    }).join("");

    $("#ext-chips").innerHTML = [{ key: "all", label: "All", n: regs.length }].concat(GROUPS.map(function (g, i) {
      return { key: g.key, label: g.key, n: gc[i] };
    })).map(function (c) {
      return '<button class="chip" type="button" data-group="' + c.key + '" aria-pressed="' + (state.extGroup === c.key) + '">' +
        esc(c.label) + '<span class="n">' + c.n + "</span></button>";
    }).join("");

    renderExtTable();
  }

  function renderExtTable() {
    var regs = D.regulations;
    var rows = regs.filter(function (r) { return state.extGroup === "all" || r.group === state.extGroup; });
    $("#ext-table tbody").innerHTML = rows.map(function (r) {
      return '<tr data-id="' + esc(r.id) + '">' +
        '<td><div class="reg-top"><span class="inst">' + esc(r.institution) + '</span><span class="reg-no">' + esc(r.number) + "</span></div>" +
        '<span class="reg-title">' + esc(r.title) + '</span><span class="reg-eff">Effective ' + fmtDate(r.effective) + "</span></td>" +
        "<td>" + esc(r.requirement) + "</td>" +
        "<td>" + esc(r.concern) + "</td>" +
        "<td>" + esc(r.fulfillment) + "</td>" +
        "<td>" + badge(r.status) + "</td></tr>";
    }).join("") || '<tr class="empty-row"><td colspan="5">No regulations to show.</td></tr>';
    $("#ext-count").innerHTML = "Showing <strong>" + rows.length + "</strong> of " + regs.length + " regulations";
  }

  /* ------------------------------------------------------------------ */
  /* C · Internal regulation                                             */
  /* ------------------------------------------------------------------ */
  function renderIntTable() {
    var q = state.intQ;
    var rows = D.internal.filter(function (r) {
      if (state.intDept !== "all" && r.dept !== state.intDept) return false;
      if (state.intType && r.type !== state.intType) return false;
      if (q && (r.title + " " + r.id + " " + r.type + " " + r.pic).toLowerCase().indexOf(q) === -1) return false;
      return true;
    });
    $("#int-table tbody").innerHTML = rows.length ? rows.map(function (r) {
      return '<tr data-id="' + esc(r.id) + '">' +
        '<td><div class="doc-top"><span class="t-id">' + esc(r.id) + '</span><span class="badge badge-type">' + esc(r.type) + "</span></div>" +
        '<span class="t-title">' + esc(r.title) + "</span></td>" +
        "<td>" + esc(r.dept) + "</td>" +
        '<td class="num">' + fmtDate(r.issued) + "</td>" +
        "<td>" + badge(r.status) + "</td>" +
        "<td>" + picCell(r.pic) + "</td></tr>";
    }).join("") : '<tr class="empty-row"><td colspan="5">No entries match these filters' + (state.intType ? " — none of the latest entries is a " + esc(state.intType) : "") + ".</td></tr>";

    var published = sum(D.publishedByType.map(function (t) { return t.count; }));
    $("#int-count").innerHTML = "Showing <strong>" + rows.length + "</strong> of " + D.internal.length + " latest entries · " + published + " published in total";

    var tf = $("#int-type-filter");
    if (state.intType) {
      tf.hidden = false;
      tf.innerHTML = 'Filtered by type <button class="chip" type="button" data-action="clear-type" aria-pressed="true">' + esc(state.intType) + " " + icon("x", "ic-sm") + '<span class="sr-only">Clear type filter</span></button>';
    } else {
      tf.hidden = true;
      tf.innerHTML = "";
    }
  }

  function renderDonut() {
    var data = D.publishedByType;
    var total = sum(data.map(function (d) { return d.count; }));
    var r = 80, C = 2 * Math.PI * r, gap = 2.5, acc = 0;
    var pending = animPending("donut");
    var segs = data.map(function (d, i) {
      var len = (C * d.count) / total;
      var dash = Math.max(0, len - gap);
      var final = dash.toFixed(2) + " " + (C - dash).toFixed(2);
      var s = '<circle class="seg" data-type="' + esc(d.type) + '" cx="100" cy="100" r="' + r + '" stroke="var(--cat-' + (i + 1) + ')"' +
        ' stroke-dasharray="' + (pending ? "0 " + C.toFixed(2) : final) + '" data-dash="' + final + '" stroke-dashoffset="' + (-acc).toFixed(2) + '">' +
        "<title>" + esc(d.type) + ": " + d.count + " (" + pctLabel(d.count, total) + ")</title></circle>";
      acc += len;
      return s;
    }).join("");
    $("#donut").innerHTML = '<svg viewBox="0 0 200 200" role="img" aria-label="Published internal regulations by type: ' +
      data.map(function (d) { return d.type + " " + d.count; }).join(", ") + '">' + segs + "</svg>" +
      '<div class="donut-center" aria-hidden="true"><strong>' + total + "</strong><span>published</span></div>";

    $("#donut-legend").innerHTML = data.map(function (d, i) {
      return '<li><button type="button" data-type="' + esc(d.type) + '" aria-pressed="' + (state.intType === d.type) + '">' +
        '<i class="sw" style="background:var(--cat-' + (i + 1) + ')" aria-hidden="true"></i>' +
        '<span class="lb">' + esc(d.type) + '</span><span class="ct">' + d.count + '</span><span class="pc">' + pctLabel(d.count, total) + "</span></button></li>";
    }).join("");
    syncDonutFocus(state.intType);
  }

  function syncDonutFocus(type, hover) {
    var data = D.publishedByType;
    var total = sum(data.map(function (d) { return d.count; }));
    $$("#donut .seg").forEach(function (s) {
      var t = s.getAttribute("data-type");
      s.classList.toggle("is-dim", !!type && t !== type);
      s.classList.toggle("is-hot", !!type && t === type);
    });
    var center = $("#donut .donut-center");
    if (!center) return;
    var hit = type && data.filter(function (d) { return d.type === type; })[0];
    center.innerHTML = hit
      ? "<strong>" + hit.count + "</strong><span>" + esc(hit.type) + " · " + pctLabel(hit.count, total) + "</span>"
      : "<strong>" + total + "</strong><span>published</span>";
    if (!hover) $$("#donut-legend button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-type") === state.intType)); });
  }

  /* ------------------------------------------------------------------ */
  /* Pillars                                                             */
  /* ------------------------------------------------------------------ */
  function renderPillars() {
    var pre = animPending("pillars") ? "pre" : "";
    $("#pillar-grid").innerHTML = D.pillars.map(function (p, i) {
      var extra = p.key === "governance-strategy"
        ? '<a class="link-btn" href="#policy-development">Sections A–C on this page ' + icon("arrow-right", "ic-sm") + "</a>"
        : "";
      return '<article class="card pillar reveal" id="pillar-' + p.key + '" data-anim="pillars" style="--d:' + i * 90 + 'ms" aria-labelledby="pillar-' + p.key + '-t">' +
        '<div class="pillar-top"><span class="pillar-icon" aria-hidden="true">' + icon(p.icon) + '</span><h3 id="pillar-' + p.key + '-t">' + esc(p.name) + '</h3><span class="pillar-pct">' + p.progress + "%</span></div>" +
        '<div class="progress" role="progressbar" aria-valuenow="' + p.progress + '" aria-valuemin="0" aria-valuemax="100" aria-label="' + esc(p.name) + ' progress"><i class="' + pre + '" style="width:' + p.progress + '%"></i></div>' +
        '<p class="ws-title">Workstreams</p><ul class="ws">' + p.workstreams.map(function (w) { return "<li>" + esc(w) + "</li>"; }).join("") + "</ul>" +
        extra + "</article>";
    }).join("");
  }

  /* ------------------------------------------------------------------ */
  /* Notifications                                                       */
  /* ------------------------------------------------------------------ */
  var notifActions = [];
  function renderNotifications() {
    var pending = allPolicies().filter(function (p) { return p.stage === 3 && p.status === "Pending"; });
    var approved = D.internal.filter(function (r) { return r.status === "Approved"; })
      .sort(function (a, b) { return a.issued < b.issued ? 1 : -1; })[0];
    var inProg = D.regulations.filter(function (r) { return r.status === "In progress"; });

    var items = [];
    if (pending.length) items.push({
      tone: "warn", icon: "hourglass",
      text: pending.length + (pending.length === 1 ? " policy is" : " policies are") + " waiting for Final Approval",
      sub: pending.map(function (p) { return p.title; }).join(" · "),
      go: function () { goToRow("dev", pending[0].id); }
    });
    if (approved) items.push({
      tone: "good", icon: "check",
      text: approved.id + " was approved",
      sub: approved.title + " · " + fmtDate(approved.issued),
      go: function () { goToRow("int", approved.id); }
    });
    if (isHR() && inProg.length) items.push({
      tone: "info", icon: "scale",
      text: inProg.length + " external regulations are still in progress",
      sub: inProg.map(function (r) { return r.number; }).join(" · "),
      go: function () { goToRow("ext", inProg[0].id); }
    });
    notifActions = items.map(function (it) { return it.go; });
    $("#notif-list").innerHTML = items.map(function (it, i) {
      return '<li><button class="notif" type="button" data-notif="' + i + '"><span class="n-ic tone-' + it.tone + '" aria-hidden="true">' + icon(it.icon) + "</span>" +
        "<span><p>" + esc(it.text) + "</p><small>" + esc(it.sub) + "</small></span></button></li>";
    }).join("");
  }

  /* ------------------------------------------------------------------ */
  /* Navigation, sidebar, scroll spy                                     */
  /* ------------------------------------------------------------------ */
  function setActive(key) {
    $$(".nav-item").forEach(function (a) {
      var on = a.getAttribute("data-nav") === key;
      a.classList.toggle("is-active", on);
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
  }

  function scrollToEl(el, block) {
    el.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: block || "start" });
  }

  function focusPillar(key) {
    var card = $("#pillar-" + key);
    if (!card) return;
    scrollToEl(card, "center");
    $$(".pillar").forEach(function (p) { p.classList.remove("is-focus"); });
    card.classList.add("is-focus");
    clearTimeout(focusPillar.t);
    focusPillar.t = setTimeout(function () { card.classList.remove("is-focus"); }, 2600);
  }

  var sidebar = $("#sidebar"), scrim = $(".scrim"), menuBtn = $(".menu-btn");
  var mqMobile = window.matchMedia("(max-width: 1023px)");
  function openSidebar() {
    sidebar.classList.add("is-open");
    scrim.hidden = false;
    menuBtn.setAttribute("aria-expanded", "true");
    var first = $(".nav-item.is-active") || $(".nav-item");
    if (first) first.focus();
  }
  function closeSidebar(returnFocus) {
    if (!sidebar.classList.contains("is-open")) return;
    sidebar.classList.remove("is-open");
    scrim.hidden = true;
    menuBtn.setAttribute("aria-expanded", "false");
    if (returnFocus) menuBtn.focus();
  }

  $$(".nav-item").forEach(function (a) {
    a.addEventListener("click", function (e) {
      var key = a.getAttribute("data-nav");
      var pillar = a.getAttribute("data-pillar");
      setActive(key);
      if (mqMobile.matches) closeSidebar(false);
      if (a.getAttribute("data-action") === "open-request") {
        e.preventDefault();
        openRequest();
      } else if (pillar) {
        e.preventDefault();
        focusPillar(pillar);
        history.replaceState(null, "", "#pillar-" + pillar);
      } else if (key === "overview") {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
        history.replaceState(null, "", "#overview");
      }
    });
  });

  // Scroll spy: the nav follows the section in view.
  var spyMap = { "overview": "overview", "policy-development": "overview", "external-regulation": "overview", "internal-regulation": "policy-register", "reports": "reports" };
  var spyLock = 0;
  if ("IntersectionObserver" in window) {
    var spy = new IntersectionObserver(function (entries) {
      if (Date.now() < spyLock) return;
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var key = spyMap[en.target.id];
        if (key) setActive(key);
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    ["overview", "policy-development", "external-regulation", "internal-regulation", "reports"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) spy.observe(el);
    });
  }
  // A click wins over the spy while its smooth scroll runs.
  document.addEventListener("click", function (e) { if (e.target.closest(".nav-item")) spyLock = Date.now() + 1200; }, true);

  /* ------------------------------------------------------------------ */
  /* Search / command palette                                            */
  /* ------------------------------------------------------------------ */
  var cmdk = $("#cmdk"), cmdkInput = $("#cmdk-input"), cmdkList = $("#cmdk-list");
  var cmdkItems = [], cmdkSel = 0;

  function navItemsForSearch() {
    return $$(".nav-item").map(function (a) {
      var useEl = a.querySelector("use");
      return {
        group: "Pages", title: a.querySelector("span").textContent, sub: "Go to " + a.querySelector("span").textContent,
        icon: useEl ? useEl.getAttribute("href").replace("#i-", "") : "arrow-right",
        run: function () { a.click(); }
      };
    });
  }

  function buildIndex() {
    var items = navItemsForSearch();
    allPolicies().forEach(function (p) {
      items.push({ group: "Policy development", title: p.title, sub: p.type + " · " + D.stages[p.stage] + " · " + p.status, icon: "file-text", run: function () { goToRow("dev", p.id); } });
    });
    if (isHR()) D.regulations.forEach(function (r) {
      items.push({ group: "External regulations", title: r.number, sub: r.title, icon: "scale", run: function () { goToRow("ext", r.id); } });
    });
    D.internal.forEach(function (r) {
      items.push({ group: "Internal regulations", title: r.title, sub: r.id + " · " + r.type + " · " + r.dept, icon: "book", run: function () { goToRow("int", r.id); } });
    });
    return items;
  }

  function renderCmdk() {
    var q = cmdkInput.value.trim().toLowerCase();
    var terms = q.split(/\s+/).filter(Boolean);
    cmdkItems = buildIndex().filter(function (it) {
      var hay = (it.title + " " + it.sub + " " + it.group).toLowerCase();
      return terms.every(function (t) { return hay.indexOf(t) !== -1; });
    });
    if (cmdkSel >= cmdkItems.length) cmdkSel = Math.max(0, cmdkItems.length - 1);
    if (!cmdkItems.length) {
      cmdkList.innerHTML = '<li class="cmdk-empty">No results for “' + esc(cmdkInput.value.trim()) + "”</li>";
      cmdkInput.removeAttribute("aria-activedescendant");
      return;
    }
    var html = [], group = null;
    cmdkItems.forEach(function (it, i) {
      if (it.group !== group) { group = it.group; html.push('<li class="cmdk-group" role="presentation">' + esc(group) + "</li>"); }
      html.push('<li class="cmdk-item" role="option" id="cmdk-opt-' + i + '" data-i="' + i + '" aria-selected="' + (i === cmdkSel) + '">' + icon(it.icon) +
        '<span class="ci-main"><span class="ci-title">' + esc(it.title) + '</span><span class="ci-sub">' + esc(it.sub) + "</span></span></li>");
    });
    cmdkList.innerHTML = html.join("");
    cmdkInput.setAttribute("aria-activedescendant", "cmdk-opt-" + cmdkSel);
  }
  function moveSel(delta) {
    if (!cmdkItems.length) return;
    cmdkSel = (cmdkSel + delta + cmdkItems.length) % cmdkItems.length;
    $$(".cmdk-item", cmdkList).forEach(function (li) { li.setAttribute("aria-selected", String(Number(li.getAttribute("data-i")) === cmdkSel)); });
    cmdkInput.setAttribute("aria-activedescendant", "cmdk-opt-" + cmdkSel);
    var cur = $("#cmdk-opt-" + cmdkSel);
    if (cur) cur.scrollIntoView({ block: "nearest" });
  }
  function runSel(i) {
    var it = cmdkItems[i];
    if (!it) return;
    cmdk.close();
    it.run();
  }
  function openSearch() {
    closeNotifications();
    cmdkInput.value = "";
    cmdkSel = 0;
    renderCmdk();
    if (!cmdk.open) cmdk.showModal();
    cmdkInput.focus();
  }

  cmdkInput.addEventListener("input", function () { cmdkSel = 0; renderCmdk(); });
  cmdkInput.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown") { e.preventDefault(); moveSel(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); moveSel(-1); }
    else if (e.key === "Enter") { e.preventDefault(); runSel(cmdkSel); }
  });
  cmdkList.addEventListener("mousemove", function (e) {
    var li = e.target.closest(".cmdk-item");
    if (!li) return;
    var i = Number(li.getAttribute("data-i"));
    if (i !== cmdkSel) { cmdkSel = i; moveSel(0); }
  });
  cmdkList.addEventListener("click", function (e) {
    var li = e.target.closest(".cmdk-item");
    if (li) runSel(Number(li.getAttribute("data-i")));
  });
  cmdk.addEventListener("click", function (e) { if (e.target === cmdk) cmdk.close(); });

  /* Jump to a row (resetting filters that would hide it) and flash it. */
  function goToRow(table, id) {
    if (table === "dev") {
      state.devFn = "all"; state.devQ = ""; $("#dev-fn").value = "all"; $("#dev-search").value = "";
      renderDevTable();
    } else if (table === "ext") {
      if (!isHR()) return;
      state.extGroup = "all"; renderExternal();
    } else if (table === "int") {
      state.intDept = "all"; state.intQ = ""; state.intType = null;
      $("#int-dept").value = "all"; $("#int-search").value = "";
      renderIntTable(); syncDonutFocus(null);
    }
    var row = document.querySelector("#" + table + "-table tr[data-id=\"" + (window.CSS && CSS.escape ? CSS.escape(id) : id) + "\"]");
    if (!row) return;
    // Make sure its card is visible even if it has not scrolled into view yet.
    var card = row.closest(".reveal");
    if (card && !card.classList.contains("is-in")) revealEl(card);
    scrollToEl(row, "center");
    row.classList.remove("flash");
    void row.offsetWidth;
    row.classList.add("flash");
  }

  /* ------------------------------------------------------------------ */
  /* New policy request (drawer)                                         */
  /* ------------------------------------------------------------------ */
  var drawer = $("#request-drawer"), form = $("#request-form");
  var titleInput = $("#req-titlefield"), titleErr = $("#req-title-err");

  var navBeforeRequest = null;
  function openRequest() {
    var cur = $(".nav-item.is-active");
    navBeforeRequest = cur && cur.getAttribute("data-nav") !== "policy-request" ? cur.getAttribute("data-nav") : navBeforeRequest || "overview";
    setActive("policy-request");
    closeNotifications();
    form.reset();
    titleInput.removeAttribute("aria-invalid");
    titleErr.hidden = true;
    if (!drawer.open) drawer.showModal();
    titleInput.focus();
  }
  drawer.addEventListener("click", function (e) { if (e.target === drawer) drawer.close(); });
  // When the drawer closes, the sidebar goes back to the page the person was on.
  drawer.addEventListener("close", function () { setActive(navBeforeRequest || "overview"); });
  titleInput.addEventListener("input", function () {
    if (titleInput.value.trim()) { titleInput.removeAttribute("aria-invalid"); titleErr.hidden = true; }
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var data = new FormData(form);
    var title = String(data.get("title") || "").trim();
    if (!title) {
      titleInput.setAttribute("aria-invalid", "true");
      titleErr.hidden = false;
      titleInput.focus();
      return;
    }
    var nextNo = D.stageCounts.reduce(function (a, b) { return a + b; }, 0) + state.requests.length + 1;
    var row = {
      id: "PD-" + D.meta.asOf.slice(0, 4) + "-" + String(nextNo).padStart(3, "0"),
      type: String(data.get("type")), title: title, fn: String(data.get("fn")),
      stage: 0, status: "Pending", pic: String(data.get("pic") || "").trim(),
      pillar: String(data.get("pillar")), reason: String(data.get("reason") || "").trim(),
      updated: todayISO(), isNew: true
    };
    state.requests.unshift(row);
    persist();
    drawer.close();
    renderAllData();
    toast("Request submitted. “" + title + "” is now at the Drafted stage.");
    setTimeout(function () { goToRow("dev", row.id); }, 80);
  });

  /* ------------------------------------------------------------------ */
  /* Exports & print                                                     */
  /* ------------------------------------------------------------------ */
  function downloadCSV(name, header, rows) {
    var csv = [header].concat(rows).map(function (r) {
      return r.map(function (v) {
        var s = String(v == null ? "" : v);
        return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      }).join(",");
    }).join("\r\n");
    var blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    toast("Downloaded " + name);
  }
  var EXPORTS = {
    policies: function () {
      downloadCSV("policy-development.csv", ["ID", "Type", "Title", "Function", "Stage", "Status", "PIC", "Updated"],
        allPolicies().map(function (p) { return [p.id, p.type, p.title, p.fn, D.stages[p.stage], p.status, p.pic, p.updated]; }));
    },
    regulations: function () {
      if (!isHR()) return;
      downloadCSV("external-regulations.csv", ["Institution", "Regulation", "Title", "Effective", "Requirement", "Concern", "Fulfillment", "Status"],
        D.regulations.map(function (r) { return [r.institution, r.number, r.title, r.effective, r.requirement, r.concern, r.fulfillment, r.status]; }));
    },
    internal: function () {
      downloadCSV("internal-regulations.csv", ["Policy ID", "Type", "Title", "Department", "Issued", "Status", "PIC"],
        D.internal.map(function (r) { return [r.id, r.type, r.title, r.dept, r.issued, r.status, r.pic]; }));
    }
  };

  /* ------------------------------------------------------------------ */
  /* Notifications popover, toast                                        */
  /* ------------------------------------------------------------------ */
  var bell = $("#bell-btn"), notifPanel = $("#notif-panel");
  function closeNotifications() {
    if (notifPanel.hidden) return;
    notifPanel.hidden = true;
    bell.setAttribute("aria-expanded", "false");
  }
  function toggleNotifications() {
    var open = notifPanel.hidden;
    notifPanel.hidden = !open;
    bell.setAttribute("aria-expanded", String(open));
    if (open) { var f = $(".notif", notifPanel); if (f) f.focus(); }
  }

  var toastEl = $("#toast"), toastT = null;
  function toast(msg) {
    toastEl.innerHTML = icon("check") + "<span>" + esc(msg) + "</span>";
    toastEl.classList.add("is-on");
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove("is-on"); }, 3200);
  }

  /* ------------------------------------------------------------------ */
  /* Role switch (HR / Employee view)                                    */
  /* ------------------------------------------------------------------ */
  function applyRole() {
    $$('input[name="role"]').forEach(function (r) { r.checked = r.value === state.role; });
    $("#role-label").textContent = isHR() ? "HR department" : "Employee view";
    renderKPIs();
    renderExternal();
    renderNotifications();
    var extSection = $("#external-regulation");
    $$(".reveal", extSection).forEach(function (el) { if (revealed.extSeen) revealEl(el); });
  }

  /* ------------------------------------------------------------------ */
  /* Global events                                                       */
  /* ------------------------------------------------------------------ */
  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-action],[data-export],[data-group],[data-notif],[data-goto],#donut-legend button,#donut .seg");
    if (!t) {
      if (!e.target.closest(".menu-wrap")) closeNotifications();
      return;
    }
    if (t.hasAttribute("data-export")) { EXPORTS[t.getAttribute("data-export")](); return; }
    if (t.hasAttribute("data-goto")) { goToRow(t.getAttribute("data-goto"), t.getAttribute("data-id")); return; }
    if (t.hasAttribute("data-group")) {
      state.extGroup = t.getAttribute("data-group");
      $$("#ext-chips .chip").forEach(function (c) { c.setAttribute("aria-pressed", String(c === t)); });
      renderExtTable();
      return;
    }
    if (t.hasAttribute("data-notif")) {
      closeNotifications();
      var fn = notifActions[Number(t.getAttribute("data-notif"))];
      if (fn) fn();
      return;
    }
    if (t.matches("#donut-legend button, #donut .seg")) {
      var type = t.getAttribute("data-type");
      state.intType = state.intType === type ? null : type;
      renderIntTable();
      syncDonutFocus(state.intType);
      return;
    }
    switch (t.getAttribute("data-action")) {
      case "open-request": if (!t.classList.contains("nav-item")) { e.preventDefault(); openRequest(); } break;
      case "close-request": drawer.close(); break;
      case "open-search": openSearch(); break;
      case "toggle-notifications": toggleNotifications(); break;
      case "open-sidebar": openSidebar(); break;
      case "close-sidebar": closeSidebar(true); break;
      case "print": window.print(); break;
      case "clear-type": state.intType = null; renderIntTable(); syncDonutFocus(null); break;
      case "reset":
        state.requests = []; state.role = "hr"; persist();
        renderAllData(); applyRole();
        toast("Demo data reset.");
        break;
    }
  });

  document.addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && (e.key === "k" || e.key === "K")) {
      e.preventDefault();
      if (cmdk.open) cmdk.close(); else if (!drawer.open) openSearch();
      return;
    }
    if (e.key === "Escape") {
      if (!notifPanel.hidden) { closeNotifications(); bell.focus(); }
      closeSidebar(true);
    }
  });

  $("#dev-search").addEventListener("input", function (e) { state.devQ = e.target.value.trim().toLowerCase(); renderDevTable(); });
  $("#dev-fn").addEventListener("change", function (e) { state.devFn = e.target.value; renderDevTable(); });
  $("#int-search").addEventListener("input", function (e) { state.intQ = e.target.value.trim().toLowerCase(); renderIntTable(); });
  $("#int-dept").addEventListener("change", function (e) { state.intDept = e.target.value; renderIntTable(); });
  $$('input[name="role"]').forEach(function (r) {
    r.addEventListener("change", function () { state.role = r.value; persist(); applyRole(); });
  });

  // Donut hover preview (does not change the filter).
  $("#donut").addEventListener("pointerover", function (e) {
    var s = e.target.closest(".seg");
    if (s) syncDonutFocus(s.getAttribute("data-type"), true);
  });
  $("#donut").addEventListener("pointerleave", function () { syncDonutFocus(state.intType, true); });
  $("#donut-legend").addEventListener("pointerover", function (e) {
    var b = e.target.closest("button");
    if (b) syncDonutFocus(b.getAttribute("data-type"), true);
  });
  $("#donut-legend").addEventListener("pointerleave", function () { syncDonutFocus(state.intType, true); });

  /* ------------------------------------------------------------------ */
  /* Entrance motion                                                     */
  /*  - cards rise 14px and fade in, staggered within each row           */
  /*  - KPI numbers count up; the lifecycle and status bars grow from    */
  /*    the left; the trend line draws itself; donut arcs sweep in;      */
  /*    pillar progress bars fill. Reduced-motion users get the final    */
  /*    state immediately.                                               */
  /* ------------------------------------------------------------------ */
  var ANIM = {
    lifecycle: function () {
      $$("#stagebar span.pre").forEach(function (s, i) { s.style.transitionDelay = 150 + i * 90 + "ms"; s.classList.remove("pre"); });
    },
    trend: function () { $("#trend").classList.add("is-in"); },
    ext: function () {
      $$("#ext-split span.pre").forEach(function (s, i) { s.style.transitionDelay = 150 + i * 90 + "ms"; s.classList.remove("pre"); });
      $$("#ext-barlist i.pre").forEach(function (s, i) { s.style.transitionDelay = 200 + i * 80 + "ms"; s.classList.remove("pre"); });
    },
    donut: function () {
      $$("#donut .seg").forEach(function (s, i) {
        s.style.transitionDelay = 120 + i * 70 + "ms";
        s.setAttribute("stroke-dasharray", s.getAttribute("data-dash"));
      });
    },
    pillars: function (el) {
      var bar = el && el.querySelector(".progress i.pre");
      if (bar) { bar.style.transitionDelay = "200ms"; bar.classList.remove("pre"); }
    }
  };

  function revealEl(el) {
    if (el.classList.contains("is-in")) return;
    el.classList.add("is-in");
    var key = el.getAttribute("data-anim");
    if (key) {
      if (key !== "pillars") revealed[key] = true;
      if (ANIM[key]) ANIM[key](el);
    }
    if (el.closest("#external-regulation")) revealed.extSeen = true;
  }

  function setupReveal() {
    // Stagger cards that share a grid row.
    $$(".grid").forEach(function (g) {
      $$(":scope > .reveal", g).forEach(function (c, i) { if (!c.style.getPropertyValue("--d")) c.style.setProperty("--d", i * 90 + "ms"); });
    });
    var cards = $$(".reveal");
    if (reduceMotion || !("IntersectionObserver" in window)) {
      cards.forEach(revealEl);
      revealed.kpis = true;
      $$(".kpi").forEach(function (k) { k.classList.add("is-in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        revealEl(en.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    cards.forEach(function (c) { io.observe(c); });

    // Safety net: a big jump (End key, a link, a search result) can skip cards
    // without them ever crossing the viewport. Reveal anything already above
    // or inside the viewport once scrolling settles.
    var sweepQueued = false;
    function sweep() {
      sweepQueued = false;
      cards.forEach(function (c) {
        if (c.classList.contains("is-in")) return;
        var r = c.getBoundingClientRect();
        if (r.height && r.top < window.innerHeight) { io.unobserve(c); revealEl(c); }
      });
    }
    window.addEventListener("scroll", function () {
      if (sweepQueued) return;
      sweepQueued = true;
      setTimeout(sweep, 150);
    }, { passive: true });

    // KPIs are above the fold: play them right away.
    requestAnimationFrame(function () {
      revealed.kpis = true;
      $$(".kpi").forEach(function (k) {
        k.classList.add("is-in");
        var num = k.querySelector("[data-count]");
        if (num) setTimeout(function () { countUp(num); }, parseInt(k.style.getPropertyValue("--d"), 10) || 0);
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Boot                                                                */
  /* ------------------------------------------------------------------ */
  function renderAllData() {
    renderKPIs();
    renderLifecycle();
    renderDevTable();
    renderExternal();
    renderIntTable();
    renderNotifications();
  }

  function markAnimTargets() {
    $("#lifecycle-title").closest(".card").setAttribute("data-anim", "lifecycle");
    trendCard.setAttribute("data-anim", "trend");
    $("#ext-card").setAttribute("data-anim", "ext");
    $("#type-title").closest(".card").setAttribute("data-anim", "donut");
  }

  var asof = $("#asof");
  asof.setAttribute("datetime", D.meta.asOf);
  asof.textContent = fmtDate(D.meta.asOf);
  $("#period-label").textContent = D.meta.period;

  // Printing shows every chart in its final state.
  window.addEventListener("beforeprint", function () { $$(".reveal").forEach(revealEl); });

  markAnimTargets();
  renderPillars();
  renderDonut();
  renderAllData();
  renderTrend();
  renderTrendDelta();
  applyRole();
  setupReveal();

  // Open the right place when the page loads with a hash (e.g. a shared link).
  if (location.hash) {
    var h = location.hash.slice(1);
    if (h.indexOf("pillar-") === 0) setTimeout(function () { focusPillar(h.slice(7)); setActive(h.slice(7)); }, 300);
    else if (h === "policy-request") setTimeout(function () { setActive("policy-request"); openRequest(); }, 300);
  }
})();
