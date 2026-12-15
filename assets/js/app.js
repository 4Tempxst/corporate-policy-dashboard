/*
 * Corporate Policy dashboard — behaviour.
 *
 * Renders everything from window.CP_DATA (assets/js/data.js) in the reader's
 * language (assets/js/lang/*.js). Three views share one page:
 *   #overview, #reports, #pillar-…   the dashboard (plain anchors)
 *   #/register?q=…&type=…            the full policy register
 *   #/policy/<id>                    one document
 * Also wires the sidebar, search (Ctrl K), filters, the new-request form,
 * exports, the HR / Employee view switch, light and dark mode, the language
 * menu and the entrance motion. No dependencies, no build step.
 */
(function () {
  "use strict";

  var D = window.CP_DATA;
  var LANGS = window.CP_LANG || {};
  if (!D) return;

  var root = document.documentElement;
  root.classList.add("js");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var STORE = "cp-dashboard-v1";
  var PREFS = "cp-prefs";
  var PAGE_SIZE = 10;
  var TYPES = ["Policy", "SOP", "WI", "Guideline", "Memo", "SK"];
  var DEPTS = ["HR", "Finance", "GA", "IT"];

  /* ------------------------------------------------------------------ */
  /* Helpers                                                             */
  /* ------------------------------------------------------------------ */
  function $(sel, rootEl) { return (rootEl || document).querySelector(sel); }
  function $$(sel, rootEl) { return Array.prototype.slice.call((rootEl || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function icon(name, cls) { return '<svg class="ic ' + (cls || "") + '" aria-hidden="true"><use href="#i-' + name + '"/></svg>'; }
  function sum(arr) { return arr.reduce(function (a, b) { return a + b; }, 0); }
  function readJSON(key) {
    try { return JSON.parse(localStorage.getItem(key)) || {}; } catch (e) { return {}; }
  }
  function writeJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage blocked */ }
  }
  function todayISO() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function isoToUTC(iso) {
    var p = String(iso).split("-");
    return Date.UTC(Number(p[0]), Number(p[1] || 1) - 1, Number(p[2] || 1));
  }
  function daysFromToday(iso) { return Math.round((isoToUTC(iso) - isoToUTC(todayISO())) / 864e5); }
  function policyHref(id) { return "#/policy/" + encodeURIComponent(id); }
  // Change the address without adding a history step. Some browsers refuse
  // replaceState on pages opened from disk; fall back to a plain hash change.
  function setHash(url, push) {
    if (location.hash === url) return;
    try { history[push ? "pushState" : "replaceState"](null, "", url); }
    catch (e) { if (push) location.hash = url; else location.replace(url); }
  }
  function cssEsc(s) { return window.CSS && CSS.escape ? CSS.escape(s) : String(s).replace(/["\\]/g, "\\$&"); }

  /* ------------------------------------------------------------------ */
  /* Preferences: language and theme (shared with the inline head script) */
  /* ------------------------------------------------------------------ */
  var prefs = readJSON(PREFS);
  if (prefs.theme !== "light" && prefs.theme !== "dark") prefs.theme = "system";
  function savePrefs() { writeJSON(PREFS, prefs); }

  /* ------------------------------------------------------------------ */
  /* Translation                                                         */
  /*   t("key", {n: 2})      plain text                                  */
  /*   th("key", {n: 2})     HTML-safe text, *{n}* becomes bold          */
  /*   tx(value)             a data value: "text" or {en: "…", id: "…"}  */
  /* ------------------------------------------------------------------ */
  function pickLang() {
    if (prefs.lang && LANGS[prefs.lang]) return prefs.lang;
    var wanted = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || "en"];
    for (var i = 0; i < wanted.length; i++) {
      var code = String(wanted[i]).toLowerCase().split("-")[0];
      if (LANGS[code]) return code;
    }
    return LANGS.en ? "en" : Object.keys(LANGS)[0] || "en";
  }
  var lang, locale, plural, fmt = {};
  function setLocale(code) {
    lang = code;
    locale = (LANGS[code] && LANGS[code]._locale) || code;
    try { plural = new Intl.PluralRules(locale); } catch (e) { plural = null; }
    fmt = {};
    root.lang = code;
  }
  setLocale(pickLang());

  function raw(key) {
    var d = LANGS[lang];
    if (d && Object.prototype.hasOwnProperty.call(d, key)) return d[key];
    if (LANGS.en && Object.prototype.hasOwnProperty.call(LANGS.en, key)) return LANGS.en[key];
    return null;
  }
  function choose(v, n) {
    if (v && typeof v === "object") {
      var cat = "other";
      if (plural && typeof n === "number") cat = plural.select(n);
      return v[cat] != null ? v[cat] : v.other;
    }
    return v;
  }
  // Fills {name} with values; text between *stars* is bold in HTML and plain
  // otherwise. Stars are read before values go in, so a value can't add bold.
  function render(key, vars, html) {
    var s = choose(raw(key), vars && vars.n);
    s = String(s == null ? key : s);
    return s.split(/\*([^*]+)\*/).map(function (part, i) {
      var out = part.replace(/\{(\w+)\}/g, function (all, name) {
        return vars && vars[name] != null ? String(vars[name]) : "";
      });
      if (!html) return out;
      return i % 2 ? "<strong>" + esc(out) + "</strong>" : esc(out);
    }).join("");
  }
  function t(key, vars) { return render(key, vars, false); }
  function th(key, vars) { return render(key, vars, true); }
  // A label for a data code (a status, type or department); unknown codes show as-is.
  function lbl(prefix, code) {
    var v = raw(prefix + "." + code);
    return v == null ? String(code == null ? "" : code) : String(choose(v, 1));
  }
  function tx(v) {
    if (v == null) return "";
    if (typeof v !== "object") return String(v);
    if (v[lang] != null) return String(v[lang]);
    if (v.en != null) return String(v.en);
    for (var k in v) if (Object.prototype.hasOwnProperty.call(v, k)) return String(v[k]);
    return "";
  }
  // Every language variant, for search.
  function allText(v) {
    if (v == null) return "";
    if (typeof v !== "object") return String(v);
    return Object.keys(v).map(function (k) { return v[k]; }).join(" ");
  }
  // The language a data value is actually shown in, when it isn't the page's (for the lang attribute).
  function txLang(v) {
    if (!v || typeof v !== "object" || v[lang] != null) return null;
    return v.en != null ? "en" : Object.keys(v)[0];
  }
  function langAttr(v) { var l = txLang(v); return l ? ' lang="' + esc(l) + '"' : ""; }

  function formatter(key, opts) {
    if (!fmt[key]) {
      try { fmt[key] = new Intl.DateTimeFormat(locale, opts); } catch (e) { fmt[key] = new Intl.DateTimeFormat("en-GB", opts); }
    }
    return fmt[key];
  }
  function fmtDate(iso) {
    if (!iso) return "";
    return formatter("date", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(isoToUTC(iso)));
  }
  function monthShort(ym) { return formatter("mshort", { month: "short", timeZone: "UTC" }).format(new Date(isoToUTC(ym + "-01"))); }
  function monthLong(ym) { return formatter("mlong", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(isoToUTC(ym + "-01"))); }
  function pctLabel(n, total) {
    var v = total ? n / total : 0;
    try { return new Intl.NumberFormat(locale, { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(v); } catch (e) { return (v * 100).toFixed(1) + "%"; }
  }
  function compare(a, b) { return String(a).localeCompare(String(b), locale, { sensitivity: "base", numeric: true }); }

  /* ------------------------------------------------------------------ */
  /* Shared bits of markup                                               */
  /* ------------------------------------------------------------------ */
  var STATUS_TONE = {
    "Approved": "good", "Fulfilled": "good", "Published": "good",
    "Pending": "warn", "In progress": "warn", "Under review": "warn",
    "Declined": "bad",
    "Monitoring": "neutral", "Draft": "neutral"
  };
  function badge(status) { return '<span class="badge s-' + (STATUS_TONE[status] || "neutral") + '">' + esc(lbl("status", status)) + "</span>"; }
  function typeBadge(type) { return '<span class="badge badge-type" title="' + esc(lbl("typeName", type)) + '">' + esc(lbl("type", type)) + "</span>"; }
  function initials(name) {
    return String(name).trim().split(/\s+/).map(function (p) { return p.charAt(0); }).join("").slice(0, 2).toUpperCase();
  }
  function picCell(name) {
    if (!name) return '<span class="pic-none">' + esc(t("common.unassigned")) + "</span>";
    return '<span class="pic"><span class="avatar" aria-hidden="true">' + esc(initials(name)) + "</span>" + esc(name) + "</span>";
  }
  // Pillars are stored by key; requests saved before languages existed hold the English name.
  function pillarOf(key) {
    if (!key) return null;
    return D.pillars.filter(function (p) {
      return p.key === key || (p.name && typeof p.name === "object" ? p.name.en === key || p.name.id === key : p.name === key);
    })[0] || null;
  }
  function stageName(i) { return tx(D.stages[i]); }
  function notSet() { return '<span class="muted" aria-hidden="true">—</span><span class="sr-only">' + esc(t("common.notSet")) + "</span>"; }

  /* ------------------------------------------------------------------ */
  /* State (demo requests, view role and "read" marks persist)           */
  /* ------------------------------------------------------------------ */
  var saved = readJSON(STORE);
  var state = {
    user: null, // set below from the saved demo account
    role: "hr",
    requests: Array.isArray(saved.requests) ? saved.requests : [],
    acks: saved.acks && typeof saved.acks === "object" ? saved.acks : {},
    devFn: "all", devQ: "",
    extGroup: "all",
    intDept: "all", intQ: "", intType: null,
    reg: null
  };
  function persist() { writeJSON(STORE, { user: state.user, requests: state.requests, acks: state.acks }); }

  /* Demo accounts: the profile menu switches between them; each has a role. */
  var USERS = (D.demoUsers && D.demoUsers.length) ? D.demoUsers
    : [{ id: "hr-admin", initials: "HA", role: "hr", name: "HR Admin", title: "HR" }];
  function userById(id) { return USERS.filter(function (u) { return u.id === id; })[0]; }
  function firstWithRole(role) { return USERS.filter(function (u) { return u.role === role; })[0]; }
  function currentUser() { return userById(state.user) || USERS[0]; }
  function setUser(u) { state.user = u.id; state.role = u.role === "employee" ? "employee" : "hr"; }
  // Older saves kept only a role; map it to the first account with that role.
  setUser(userById(saved.user) || (saved.role && firstWithRole(saved.role)) || USERS[0]);

  function allPolicies() { return state.requests.concat(D.policies); }
  function stageCounts() {
    var c = D.stageCounts.slice();
    c[0] += state.requests.length; // every new request starts at Drafted
    return c;
  }
  function isHR() { return state.role === "hr"; }
  var YEAR = D.meta.asOf.slice(0, 4);

  /* One list of every document: internal regulations and policies in development. */
  function lifecycleOf(kind, r) {
    if (kind === "internal") return r.status === "Approved" ? "published" : "progress";
    if (r.status === "Declined") return "declined";
    return r.stage === 4 && r.status === "Approved" ? "published" : "progress";
  }
  function docs() {
    var internal = D.internal.map(function (r) {
      return { id: r.id, kind: "internal", type: r.type, title: r.title, dept: r.dept, status: r.status, life: lifecycleOf("internal", r),
        pic: r.pic, date: r.issued, version: r.version || null, reviewDue: r.reviewDue || null, raw: r };
    });
    var dev = allPolicies().map(function (p) {
      return { id: p.id, kind: "development", type: p.type, title: p.title, dept: p.fn, status: p.status, life: lifecycleOf("development", p),
        stage: p.stage, pic: p.pic, date: p.updated, version: p.version || null, reviewDue: p.reviewDue || null, raw: p };
    });
    return internal.concat(dev);
  }
  function findDoc(id) { return docs().filter(function (d) { return d.id === id; })[0] || null; }
  function findRegulation(id) { return D.regulations.filter(function (r) { return r.id === id; })[0] || null; }
  function canOpen(doc) { return isHR() || doc.life === "published"; }
  function docLink(doc, cls) {
    var title = esc(tx(doc.title));
    if (!canOpen(doc)) return '<span class="' + (cls || "t-title") + '"' + langAttr(doc.title) + ">" + title + "</span>";
    return '<a class="' + (cls || "t-title") + ' t-link" href="' + policyHref(doc.id) + '"' + langAttr(doc.title) + ">" + title + "</a>";
  }

  /* Which animated blocks have already played their entrance. */
  var revealed = {};
  function animPending(key) { return !reduceMotion && !revealed[key]; }

  /* ------------------------------------------------------------------ */
  /* Static text, dropdowns and menus                                    */
  /* ------------------------------------------------------------------ */
  function applyStatic() {
    $$("[data-i18n]").forEach(function (el) { el.textContent = t(el.getAttribute("data-i18n")); });
    ["aria-label", "placeholder", "title"].forEach(function (attr) {
      $$("[data-i18n-" + attr + "]").forEach(function (el) { el.setAttribute(attr, t(el.getAttribute("data-i18n-" + attr))); });
    });
    $$("[data-pillar-name]").forEach(function (el) {
      var p = pillarOf(el.getAttribute("data-pillar-name"));
      if (p) el.textContent = tx(p.name);
    });
    $("#brand-sub").textContent = D.meta.org;
    $("#foot-org").textContent = D.meta.org;
    $("#period-label").textContent = tx(D.meta.period);
    var asof = $("#asof");
    asof.setAttribute("datetime", D.meta.asOf);
    asof.textContent = fmtDate(D.meta.asOf);
    $("#req-sub").textContent = t("req.sub", { stage: stageName(0) });
    renderAccount();
    $("#lang-code").textContent = lang.toUpperCase();
    fillSelects();
    renderLangMenu();
  }

  function options(kind) {
    var all = [{ v: "all", l: t("common.all") }];
    switch (kind) {
      case "dept": return all.concat(DEPTS.map(function (d) { return { v: d, l: lbl("dept", d) }; }));
      case "dept-form": return DEPTS.map(function (d) { return { v: d, l: lbl("dept", d) }; });
      case "type": return all.concat(TYPES.map(function (x) { return { v: x, l: lbl("typeName", x) }; }));
      case "type-form": return TYPES.map(function (x) { return { v: x, l: lbl("typeName", x) }; });
      case "lifecycle": return all.concat(["published", "progress", "declined"].map(function (x) { return { v: x, l: t("lifecycle." + x) }; }));
      case "pillar": return D.pillars.map(function (p) { return { v: p.key, l: tx(p.name) }; });
    }
    return all;
  }
  var SELECT_DEFAULT = { "type-form": "SOP", "dept-form": "HR" };
  function fillSelects() {
    $$("select[data-options]").forEach(function (sel) {
      var kind = sel.getAttribute("data-options");
      var keep = sel.value || SELECT_DEFAULT[kind] || "";
      sel.innerHTML = options(kind).map(function (o) { return '<option value="' + esc(o.v) + '">' + esc(o.l) + "</option>"; }).join("");
      if ($$("option", sel).some(function (o) { return o.value === keep; })) sel.value = keep;
    });
  }

  function renderLangMenu() {
    $("#lang-list").innerHTML = Object.keys(LANGS).map(function (code) {
      var on = code === lang;
      return '<li><button class="choice" type="button" data-lang="' + esc(code) + '" lang="' + esc(code) + '" aria-pressed="' + on + '">' +
        '<span class="choice-code" aria-hidden="true">' + esc(code.toUpperCase()) + "</span><span>" + esc(LANGS[code]._name || code) + "</span>" +
        icon("check", "ic-sm choice-check") + "</button></li>";
    }).join("");
  }

  function renderAccount() {
    var u = currentUser(), name = tx(u.name);
    $("#side-avatar").textContent = u.initials;
    $("#side-name").textContent = name;
    $("#role-label").textContent = tx(u.title);
    $("#top-avatar").textContent = u.initials;
    $("#profile-btn-label").textContent = t("acct.button", { name: name });
    $("#profile-btn").setAttribute("title", name);
    $("#pm-avatar").textContent = u.initials;
    $("#pm-name").textContent = name;
    $("#pm-title").textContent = tx(u.title);
    $("#pm-access").innerHTML = icon(u.role === "employee" ? "book" : "shield", "ic-sm") +
      "<span>" + esc(t(u.role === "employee" ? "acct.access.employee" : "acct.access.hr")) + "</span>";
    $("#acct-list").innerHTML = USERS.map(function (x) {
      var on = x.id === u.id;
      return '<li><button class="choice choice-acct" type="button" data-user="' + esc(x.id) + '" aria-pressed="' + on + '">' +
        '<span class="avatar avatar-sm" aria-hidden="true">' + esc(x.initials) + "</span>" +
        '<span class="choice-text"><span class="choice-name">' + esc(tx(x.name)) + "</span>" +
        '<span class="choice-sub">' + esc(tx(x.title)) + "</span></span>" +
        icon("check", "ic-sm choice-check") + "</button></li>";
    }).join("");
  }
  function switchUser(id) {
    var u = userById(id);
    if (!u) return;
    if (u.id === state.user) return;
    setUser(u);
    persist();
    applyRole();
    toast(t("acct.switched", { name: tx(u.name) }));
  }

  function setLang(code) {
    if (!LANGS[code] || code === lang) return;
    setLocale(code);
    prefs.lang = code;
    savePrefs();
    applyStatic();
    renderEverything();
    toast(t("lang.changed"));
  }

  /* Theme: system / light / dark. Charts read colours from CSS, so nothing redraws. */
  var mqDark = window.matchMedia("(prefers-color-scheme: dark)");
  var printing = false;
  function effectiveTheme() { return prefs.theme === "system" ? (mqDark.matches ? "dark" : "light") : prefs.theme; }
  function applyTheme() {
    if (!printing) root.setAttribute("data-theme", effectiveTheme());
    $$("[data-theme-choice]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-theme-choice") === prefs.theme)); });
    var use = $("#theme-icon");
    if (use) use.setAttribute("href", prefs.theme === "system" ? "#i-monitor" : prefs.theme === "dark" ? "#i-moon" : "#i-sun");
  }
  function setTheme(choice) {
    prefs.theme = choice === "light" || choice === "dark" ? choice : "system";
    savePrefs();
    applyTheme();
  }
  if (mqDark.addEventListener) mqDark.addEventListener("change", applyTheme);
  else if (mqDark.addListener) mqDark.addListener(applyTheme);
  // Paper is white: print in the light theme with every chart in its final state.
  window.addEventListener("beforeprint", function () {
    printing = true;
    root.setAttribute("data-theme", "light");
    $$(".reveal").forEach(revealEl);
  });
  window.addEventListener("afterprint", function () { printing = false; applyTheme(); });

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

  function deltaText(diff) {
    var sign = diff < 0 ? "−" : diff > 0 ? "+" : "±";
    return icon(diff <= 0 ? "arrow-down" : "arrow-up") + sign + esc(t("common.days", { n: Math.abs(diff) }));
  }
  function deltaBadge(diff, prevMonth) {
    return '<span class="delta ' + (diff <= 0 ? "delta-good" : "delta-bad") + '">' + deltaText(diff) + "</span> " + esc(t("kpi.vs", { month: monthShort(prevMonth) }));
  }

  function renderKPIs() {
    var counts = stageCounts();
    var total = sum(counts);
    var ttc = D.timeToClose, last = ttc[ttc.length - 1], prev = ttc[ttc.length - 2];
    var regs = D.regulations;
    var inProgress = regs.filter(function (r) { return r.status === "In progress"; }).length;
    var published = sum(D.publishedByType.map(function (x) { return x.count; }));

    var kpis = [
      { label: t("kpi.pending"), value: counts[3], icon: "hourglass", foot: th("kpi.pendingFoot", { stage: stageName(3) }) },
      { label: t("kpi.dev"), value: total - counts[4], icon: "pen", foot: th("kpi.devFoot", { n: total, year: YEAR }) },
      { label: t("kpi.ttc"), value: last.days, unit: t("common.daysUnit"), icon: "clock", foot: deltaBadge(last.days - prev.days, prev.month), spark: true },
      { label: t("kpi.ext"), value: regs.length, icon: "scale", foot: th("kpi.extFoot", { n: inProgress }), hrOnly: true },
      { label: t("kpi.int"), value: published, icon: "book", foot: th("kpi.intFoot", { n: D.publishedThisQuarter }) }
    ];

    var shown = revealed.kpis;
    $("#kpis").innerHTML = kpis.map(function (k, i) {
      var locked = k.hrOnly && !isHR();
      var value = locked
        ? '<span class="kpi-num">' + icon("lock", "ic-sm") + esc(t("common.hrOnly")) + "</span>"
        : '<span class="kpi-num" data-count="' + k.value + '">' + k.value + "</span>" + (k.unit ? '<span class="kpi-unit">' + esc(k.unit) + "</span>" : "");
      return '<article class="kpi' + (locked ? " is-locked" : "") + (shown ? " is-in" : "") + '" style="--d:' + i * 70 + 'ms">' +
        '<div class="kpi-top"><span class="kpi-label">' + esc(k.label) + '</span><span class="kpi-icon" aria-hidden="true">' + icon(k.icon) + "</span></div>" +
        '<div class="kpi-value">' + value + "</div>" +
        (k.spark && !locked ? sparkSVG(ttc.map(function (x) { return x.days; })) : "") +
        '<div class="kpi-foot">' + (locked ? esc(t("kpi.hrOnlyFoot")) : k.foot) + "</div></article>";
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
    var d = D.timeToClose, last = d[d.length - 1], prev = d[d.length - 2];
    var el = $("#trend-delta");
    var diff = last.days - prev.days;
    el.innerHTML = deltaText(diff) + " " + esc(t("kpi.vs", { month: monthShort(prev.month) }));
    el.className = "delta " + (diff <= 0 ? "delta-good" : "delta-bad");
  }

  function renderLifecycle() {
    var counts = stageCounts(), total = sum(counts);
    var pre = animPending("lifecycle") ? "pre" : "";
    $("#lifecycle-total").textContent = t("common.documents", { n: total });
    $("#lifecycle-sub").textContent = t("a.lifecycleSub", { year: YEAR });
    var bar = $("#stagebar");
    bar.setAttribute("aria-label", t("a.stagebar", { list: D.stages.map(function (s, i) { return tx(s) + " " + counts[i]; }).join(", ") }));
    bar.innerHTML = counts.map(function (c, i) {
      if (!c) return "";
      return '<span class="' + pre + '" style="flex:' + c + ' 1 0;background:var(--stage-' + (i + 1) + ')" title="' + esc(stageName(i)) + ": " + c + '"></span>';
    }).join("");
    $("#stages").innerHTML = D.stages.map(function (s, i) {
      return '<li class="stage' + (i === 3 ? " is-focus" : "") + '">' +
        '<span class="stage-name"><i class="stage-swatch" style="background:var(--stage-' + (i + 1) + ')" aria-hidden="true"></i>' + esc(tx(s)) + "</span>" +
        '<span class="stage-count">' + counts[i] + "</span>" +
        '<span class="stage-share">' + pctLabel(counts[i], total) + "</span></li>";
    }).join("");

    // Next up: the documents waiting for sign-off, one click from their page.
    var waiting = allPolicies().filter(function (p) { return p.stage === 3 && p.status !== "Declined"; });
    $("#next-up").innerHTML = waiting.length
      ? '<p class="next-up-head">' + icon("hourglass") + esc(t("a.awaiting")) + " <span>· " + esc(t("common.documents", { n: waiting.length })) + "</span></p>" +
        "<ul>" + waiting.map(function (p) {
          var meta = '<span class="nu-meta">' + esc(p.pic || t("common.unassigned")) + " · " + esc(t("a.updatedOn", { date: fmtDate(p.updated) })) + "</span>";
          var body = '<span class="nu-title"' + langAttr(p.title) + ">" + esc(tx(p.title)) + "</span>" + meta + icon("chevron-right", "ic-sm");
          return "<li>" + (isHR()
            ? '<a href="' + policyHref(p.id) + '">' + body + "</a>"
            : '<button type="button" data-goto="dev" data-id="' + esc(p.id) + '">' + body + "</button>") + "</li>";
        }).join("") + "</ul>"
      : '<p class="next-up-head">' + icon("check") + esc(t("a.nothingWaiting")) + "</p>";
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
    for (var v = 0; v <= maxV; v += tickStep) ticks.push(v);
    function X(i) { return m.l + (n === 1 ? iw / 2 : (i * iw) / (n - 1)); }
    function Y(val) { return m.t + ih - (val / maxV) * ih; }

    var line = data.map(function (d, i) { return (i ? "L" : "M") + X(i).toFixed(1) + "," + Y(d.days).toFixed(1); }).join(" ");
    var area = line + " L" + X(n - 1).toFixed(1) + "," + Y(0) + " L" + X(0).toFixed(1) + "," + Y(0) + " Z";
    var step = n > 1 ? iw / (n - 1) : iw;
    var last = data[n - 1], first = data[0];

    var out = [];
    out.push('<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' +
      esc(t("a.trendLabel", { list: data.map(function (d) { return monthShort(d.month) + " " + d.days; }).join(", ") })) + '">');
    out.push('<defs><linearGradient id="trend-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--series-1);stop-opacity:.2"/><stop offset="1" style="stop-color:var(--series-1);stop-opacity:0"/></linearGradient></defs>');
    ticks.forEach(function (tk) {
      var y = Y(tk).toFixed(1);
      if (tk) out.push('<line class="gridline" x1="' + m.l + '" x2="' + (W - m.r + 14) + '" y1="' + y + '" y2="' + y + '"/>');
      out.push('<text class="tick" x="' + (m.l - 8) + '" y="' + (Number(y) + 4) + '" text-anchor="end">' + tk + "</text>");
    });
    out.push('<line class="baseline" x1="' + m.l + '" x2="' + (W - m.r + 14) + '" y1="' + Y(0) + '" y2="' + Y(0) + '"/>');
    out.push('<text class="axis-title" x="' + (m.l - 8) + '" y="9" text-anchor="end">' + esc(t("common.daysUnit")) + "</text>");
    out.push('<path class="area" d="' + area + '"/>');
    out.push('<path class="line" d="' + line + '" pathLength="1"/>');
    out.push('<line class="cross" x1="0" x2="0" y1="' + m.t + '" y2="' + Y(0) + '"/>');
    data.forEach(function (d, i) {
      out.push('<text class="tick" x="' + X(i).toFixed(1) + '" y="' + (H - 6) + '" text-anchor="middle">' + esc(monthShort(d.month)) + "</text>");
    });
    data.forEach(function (d, i) {
      out.push('<circle class="' + (i === n - 1 ? "pt-end" : "pt") + '" cx="' + X(i).toFixed(1) + '" cy="' + Y(d.days).toFixed(1) + '" r="' + (i === n - 1 ? 5 : 4) + '"/>');
    });
    // Selective direct labels: first and latest value.
    out.push('<text class="lbl" x="' + X(0).toFixed(1) + '" y="' + (Y(first.days) - 12).toFixed(1) + '" text-anchor="middle">' + first.days + "</text>");
    out.push('<text class="lbl" x="' + (X(n - 1) + 11).toFixed(1) + '" y="' + (Y(last.days) - 2).toFixed(1) + '">' + esc(t("common.days", { n: last.days })) + "</text>");
    out.push('<text class="lbl-sub" x="' + (X(n - 1) + 11).toFixed(1) + '" y="' + (Y(last.days) + 12).toFixed(1) + '">' + esc(monthShort(last.month)) + "</text>");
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
      tip.innerHTML = "<strong>" + esc(t("common.days", { n: d.days })) + "</strong><span>" + esc(monthLong(d.month)) + "</span>";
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
  var trendFrame = null;
  if ("ResizeObserver" in window) {
    var lastW = 0;
    new ResizeObserver(function (entries) {
      var w = Math.round(entries[0].contentRect.width);
      if (w === lastW || !w) return; // a hidden view reports 0
      lastW = w;
      cancelAnimationFrame(trendFrame);
      trendFrame = requestAnimationFrame(renderTrend);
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
      if (q && (allText(p.title) + " " + p.type + " " + lbl("type", p.type) + " " + (p.pic || "") + " " + p.id).toLowerCase().indexOf(q) === -1) return false;
      return true;
    });
    var tbody = $("#dev-table tbody");
    tbody.innerHTML = rows.length ? rows.map(function (p) {
      var doc = { id: p.id, title: p.title, life: lifecycleOf("development", p) };
      var pips = [0, 1, 2, 3, 4].map(function (i) { return '<i class="' + (i <= p.stage ? "on" : "") + '"></i>'; }).join("");
      return '<tr data-id="' + esc(p.id) + '"' + (p.isNew ? ' class="is-new"' : "") + ">" +
        "<td>" + typeBadge(p.type) + "</td>" +
        "<td>" + docLink(doc) + '<span class="t-sub">' + esc(p.id) + (p.isNew ? " · " + esc(t("a.newRequest")) : "") + "</span></td>" +
        "<td>" + esc(lbl("dept", p.fn)) + "</td>" +
        '<td><div class="stage-cell"><span>' + esc(stageName(p.stage)) + '<span class="sr-only"> ' + esc(t("a.stepOf", { n: p.stage + 1 })) + "</span></span>" +
        '<span class="pips' + (p.status === "Declined" ? " is-declined" : "") + '" aria-hidden="true">' + pips + "</span></div></td>" +
        "<td>" + badge(p.status) + "</td>" +
        "<td>" + picCell(p.pic) + "</td>" +
        '<td class="num">' + fmtDate(p.updated) + "</td></tr>";
    }).join("") : '<tr class="empty-row"><td colspan="7">' + esc(t("a.noMatch")) + "</td></tr>";
    $("#dev-count").innerHTML = th("a.count", { shown: rows.length, total: all.length, docs: sum(stageCounts()), year: YEAR });
  }

  /* ------------------------------------------------------------------ */
  /* B · External regulation                                             */
  /* ------------------------------------------------------------------ */
  var GROUPS = ["OJK", "BI", "Kementerian", "Other"];
  var EXT_STATUS = [
    { key: "Fulfilled", color: "var(--good)" },
    { key: "In progress", color: "var(--warn)" },
    { key: "Monitoring", color: "var(--neutral)" }
  ];
  function groupChip(g) { var v = raw("groupChip." + g); return v == null ? g : String(v); }

  function renderExternal() {
    var hr = isHR();
    $("#ext-card").hidden = !hr;
    $("#ext-locked").hidden = hr;
    $("#export-regulations").disabled = !hr;
    if (!hr) return;

    var regs = D.regulations;
    var pre = animPending("ext") ? "pre" : "";

    var sc = EXT_STATUS.map(function (s) { return regs.filter(function (r) { return r.status === s.key; }).length; });
    var pct = regs.length ? Math.round((sc[0] / regs.length) * 100) : 0;
    $("#ext-hero").innerHTML = "<strong>" + pct + "%</strong><span>" + esc(t("b.hero", { n: sc[0], total: regs.length })) + "</span>";
    var split = $("#ext-split");
    split.setAttribute("aria-label", t("b.split", { list: EXT_STATUS.map(function (s, i) { return lbl("status", s.key) + " " + sc[i]; }).join(", ") }));
    split.innerHTML = EXT_STATUS.map(function (s, i) {
      return sc[i] ? '<span class="' + pre + '" style="flex:' + sc[i] + ' 1 0;background:' + s.color + '" title="' + esc(lbl("status", s.key)) + ": " + sc[i] + '"></span>' : "";
    }).join("");
    $("#ext-split-legend").innerHTML = EXT_STATUS.map(function (s, i) {
      return '<li><i class="sw" style="background:' + s.color + '" aria-hidden="true"></i>' + esc(lbl("status", s.key)) + " <strong>" + sc[i] + "</strong></li>";
    }).join("");

    var gc = GROUPS.map(function (g) { return regs.filter(function (r) { return r.group === g; }).length; });
    var max = Math.max.apply(null, gc) || 1;
    $("#ext-barlist").innerHTML = GROUPS.map(function (g, i) {
      return '<li><div class="bar"><i class="' + pre + '" style="width:' + ((gc[i] / max) * 100).toFixed(1) + '%"></i><b>' + esc(lbl("group", g)) + "</b></div>" +
        '<span class="v">' + gc[i] + "</span></li>";
    }).join("");

    $("#ext-chips").innerHTML = [{ key: "all", label: t("common.all"), n: regs.length }].concat(GROUPS.map(function (g, i) {
      return { key: g, label: groupChip(g), n: gc[i] };
    })).map(function (c) {
      return '<button class="chip" type="button" data-group="' + esc(c.key) + '" aria-pressed="' + (state.extGroup === c.key) + '">' +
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
        '<span class="reg-title"' + langAttr(r.title) + ">" + esc(tx(r.title)) + '</span><span class="reg-eff">' + esc(t("b.effective", { date: fmtDate(r.effective) })) + "</span></td>" +
        "<td" + langAttr(r.requirement) + ">" + esc(tx(r.requirement)) + "</td>" +
        "<td" + langAttr(r.concern) + ">" + esc(tx(r.concern)) + "</td>" +
        "<td" + langAttr(r.fulfillment) + ">" + esc(tx(r.fulfillment)) + "</td>" +
        "<td>" + badge(r.status) + "</td></tr>";
    }).join("") || '<tr class="empty-row"><td colspan="5">' + esc(t("b.noRows")) + "</td></tr>";
    $("#ext-count").innerHTML = th("b.count", { shown: rows.length, total: regs.length });
  }

  /* ------------------------------------------------------------------ */
  /* C · Internal regulation                                             */
  /* ------------------------------------------------------------------ */
  function renderIntTable() {
    var q = state.intQ;
    var rows = D.internal.filter(function (r) {
      if (state.intDept !== "all" && r.dept !== state.intDept) return false;
      if (state.intType && r.type !== state.intType) return false;
      if (q && (allText(r.title) + " " + r.id + " " + r.type + " " + lbl("type", r.type) + " " + r.pic).toLowerCase().indexOf(q) === -1) return false;
      return true;
    });
    $("#int-table tbody").innerHTML = rows.length ? rows.map(function (r) {
      var doc = { id: r.id, title: r.title, life: lifecycleOf("internal", r) };
      return '<tr data-id="' + esc(r.id) + '">' +
        '<td><div class="doc-top"><span class="t-id">' + esc(r.id) + "</span>" + typeBadge(r.type) + "</div>" + docLink(doc) + "</td>" +
        "<td>" + esc(lbl("dept", r.dept)) + "</td>" +
        '<td class="num">' + fmtDate(r.issued) + "</td>" +
        "<td>" + badge(r.status) + "</td>" +
        "<td>" + picCell(r.pic) + "</td></tr>";
    }).join("") : '<tr class="empty-row"><td colspan="5">' +
      esc(state.intType ? t("c.noMatchType", { type: lbl("typeName", state.intType) }) : t("c.noMatch")) + "</td></tr>";

    var published = sum(D.publishedByType.map(function (x) { return x.count; }));
    $("#int-count").innerHTML = th("c.count", { shown: rows.length, total: D.internal.length, published: published });

    var tf = $("#int-type-filter");
    if (state.intType) {
      tf.hidden = false;
      tf.innerHTML = esc(t("c.filteredBy")) + ' <button class="chip" type="button" data-action="clear-type" aria-pressed="true">' + esc(lbl("type", state.intType)) + " " +
        icon("x", "ic-sm") + '<span class="sr-only">' + esc(t("c.clearType")) + "</span></button>";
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
        "<title>" + esc(lbl("typeName", d.type)) + ": " + d.count + " (" + pctLabel(d.count, total) + ")</title></circle>";
      acc += len;
      return s;
    }).join("");
    $("#donut").innerHTML = '<svg viewBox="0 0 200 200" role="img" aria-label="' +
      esc(t("c.donut", { list: data.map(function (d) { return lbl("type", d.type) + " " + d.count; }).join(", ") })) + '">' + segs + "</svg>" +
      '<div class="donut-center" aria-hidden="true"><strong>' + total + "</strong><span>" + esc(t("c.published")) + "</span></div>";

    $("#donut-legend").innerHTML = data.map(function (d, i) {
      return '<li><button type="button" data-type="' + esc(d.type) + '" aria-pressed="' + (state.intType === d.type) + '" title="' + esc(lbl("typeName", d.type)) + '">' +
        '<i class="sw" style="background:var(--cat-' + (i + 1) + ')" aria-hidden="true"></i>' +
        '<span class="lb">' + esc(lbl("type", d.type)) + '</span><span class="ct">' + d.count + '</span><span class="pc">' + pctLabel(d.count, total) + "</span></button></li>";
    }).join("");
    syncDonutFocus(state.intType);
  }

  function syncDonutFocus(type, hover) {
    var data = D.publishedByType;
    var total = sum(data.map(function (d) { return d.count; }));
    $$("#donut .seg").forEach(function (s) {
      var x = s.getAttribute("data-type");
      s.classList.toggle("is-dim", !!type && x !== type);
      s.classList.toggle("is-hot", !!type && x === type);
    });
    var center = $("#donut .donut-center");
    if (!center) return;
    var hit = type && data.filter(function (d) { return d.type === type; })[0];
    center.innerHTML = hit
      ? "<strong>" + hit.count + "</strong><span>" + esc(lbl("type", hit.type)) + " · " + pctLabel(hit.count, total) + "</span>"
      : "<strong>" + total + "</strong><span>" + esc(t("c.published")) + "</span>";
    if (!hover) $$("#donut-legend button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-type") === state.intType)); });
  }

  /* ------------------------------------------------------------------ */
  /* Pillars                                                             */
  /* ------------------------------------------------------------------ */
  function renderPillars() {
    var pre = animPending("pillars") ? "pre" : "";
    var shown = $$(".pillar.is-in").map(function (el) { return el.id; });
    $("#pillar-grid").innerHTML = D.pillars.map(function (p, i) {
      var name = tx(p.name);
      var extra = p.key === "governance-strategy"
        ? '<a class="link-btn" href="#policy-development">' + esc(t("p.sections")) + " " + icon("arrow-right", "ic-sm") + "</a>"
        : "";
      var isIn = shown.indexOf("pillar-" + p.key) !== -1;
      return '<article class="card pillar reveal' + (isIn ? " is-in" : "") + '" id="pillar-' + p.key + '" data-anim="pillars" style="--d:' + i * 90 + 'ms" aria-labelledby="pillar-' + p.key + '-t">' +
        '<div class="pillar-top"><span class="pillar-icon" aria-hidden="true">' + icon(p.icon) + '</span><h3 id="pillar-' + p.key + '-t">' + esc(name) + '</h3><span class="pillar-pct">' + p.progress + "%</span></div>" +
        '<div class="progress" role="progressbar" aria-valuenow="' + p.progress + '" aria-valuemin="0" aria-valuemax="100" aria-label="' + esc(t("p.progress", { name: name })) + '"><i class="' + (isIn ? "" : pre) + '" style="width:' + p.progress + '%"></i></div>' +
        '<p class="ws-title">' + esc(t("p.workstreams")) + '</p><ul class="ws">' + p.workstreams.map(function (w) { return "<li>" + esc(tx(w)) + "</li>"; }).join("") + "</ul>" +
        extra + "</article>";
    }).join("");
  }

  /* ------------------------------------------------------------------ */
  /* Notifications                                                       */
  /* ------------------------------------------------------------------ */
  var notifActions = [];
  function reviewSoon(list) {
    return list.filter(function (d) { return d.reviewDue && d.life === "published" && daysFromToday(d.reviewDue) <= 30; });
  }
  function renderNotifications() {
    var pending = allPolicies().filter(function (p) { return p.stage === 3 && p.status === "Pending"; });
    var approved = D.internal.filter(function (r) { return r.status === "Approved"; })
      .sort(function (a, b) { return a.issued < b.issued ? 1 : -1; })[0];
    var inProg = D.regulations.filter(function (r) { return r.status === "In progress"; });
    var due = reviewSoon(docs());

    var items = [];
    if (pending.length) items.push({
      tone: "warn", icon: "hourglass",
      text: t("notif.waiting", { n: pending.length }),
      sub: pending.map(function (p) { return tx(p.title); }).join(" · "),
      go: function () { goToRow("dev", pending[0].id); }
    });
    if (isHR() && due.length) items.push({
      tone: "bad", icon: "calendar",
      text: t("notif.review", { n: due.length }),
      sub: due.map(function (d) { return d.id; }).join(" · "),
      go: function () { location.hash = "#/register?status=published&sort=review"; }
    });
    if (approved) items.push({
      tone: "good", icon: "check",
      text: t("notif.approved", { id: approved.id }),
      sub: tx(approved.title) + " · " + fmtDate(approved.issued),
      go: function () { location.hash = policyHref(approved.id); }
    });
    if (isHR() && inProg.length) items.push({
      tone: "info", icon: "scale",
      text: t("notif.ext", { n: inProg.length }),
      sub: inProg.map(function (r) { return r.number; }).join(" · "),
      go: function () { goToRow("ext", inProg[0].id); }
    });
    notifActions = items.map(function (it) { return it.go; });
    $("#notif-list").innerHTML = items.length ? items.map(function (it, i) {
      return '<li><button class="notif" type="button" data-notif="' + i + '"><span class="n-ic tone-' + it.tone + '" aria-hidden="true">' + icon(it.icon) + "</span>" +
        "<span><p>" + esc(it.text) + "</p><small>" + esc(it.sub) + "</small></span></button></li>";
    }).join("") : '<li class="notif-empty">' + esc(t("notif.none")) + "</li>";
    var dot = $("#bell-btn .dot");
    if (dot) dot.hidden = !items.length;
  }

  /* ------------------------------------------------------------------ */
  /* Policy register  (#/register)                                       */
  /* ------------------------------------------------------------------ */
  var REG_DEFAULT = { q: "", type: "all", dept: "all", status: "all", sort: "date", dir: "desc", page: 1 };
  var SORT_DIR = { title: "asc", date: "desc", review: "asc" };
  state.reg = Object.assign({}, REG_DEFAULT);

  function regFromQuery(qs) {
    var p = new URLSearchParams(qs || "");
    var r = {};
    Object.keys(REG_DEFAULT).forEach(function (k) { r[k] = p.has(k) ? p.get(k) : REG_DEFAULT[k]; });
    if (TYPES.indexOf(r.type) === -1) r.type = "all";
    if (DEPTS.indexOf(r.dept) === -1) r.dept = "all";
    if (["published", "progress", "declined"].indexOf(r.status) === -1) r.status = "all";
    if (!SORT_DIR[r.sort]) r.sort = "date";
    if (!p.has("dir") || (r.dir !== "asc" && r.dir !== "desc")) r.dir = SORT_DIR[r.sort];
    r.page = Math.max(1, parseInt(r.page, 10) || 1);
    return r;
  }
  function regToQuery(r) {
    var p = new URLSearchParams();
    Object.keys(REG_DEFAULT).forEach(function (k) {
      if (k === "dir" ? r.dir !== SORT_DIR[r.sort] : String(r[k]) !== String(REG_DEFAULT[k])) p.set(k, r[k]);
    });
    var s = p.toString();
    return "#/register" + (s ? "?" + s : "");
  }
  function regSync() {
    var url = regToQuery(state.reg);
    current.qs = url.split("?")[1] || "";
    setHash(url);
  }

  function regFiltered() {
    var r = state.reg;
    var terms = r.q.toLowerCase().split(/\s+/).filter(Boolean);
    var list = docs().filter(function (d) {
      if (!isHR() && d.life !== "published") return false;
      if (r.type !== "all" && d.type !== r.type) return false;
      if (r.dept !== "all" && d.dept !== r.dept) return false;
      if (isHR() && r.status !== "all" && d.life !== r.status) return false;
      if (terms.length) {
        var hay = [d.id, allText(d.title), d.type, lbl("type", d.type), lbl("typeName", d.type), d.dept, lbl("dept", d.dept), d.pic || "", lbl("status", d.status)].join(" ").toLowerCase();
        if (!terms.every(function (x) { return hay.indexOf(x) !== -1; })) return false;
      }
      return true;
    });
    var dir = r.dir === "asc" ? 1 : -1;
    list.sort(function (a, b) {
      if (r.sort === "title") return dir * compare(tx(a.title), tx(b.title));
      if (r.sort === "review") {
        if (!a.reviewDue !== !b.reviewDue) return a.reviewDue ? -1 : 1; // undated always last
        if (a.reviewDue !== b.reviewDue) return dir * (a.reviewDue < b.reviewDue ? -1 : 1);
        return compare(tx(a.title), tx(b.title));
      }
      if (a.date !== b.date) return dir * (a.date < b.date ? -1 : 1);
      return compare(a.id, b.id);
    });
    return list;
  }

  function dueCell(iso) {
    if (!iso) return notSet();
    var days = daysFromToday(iso), note = "";
    if (days < 0) note = '<span class="due due-bad">' + icon("alert", "ic-xs") + esc(t("review.overdue", { n: -days })) + "</span>";
    else if (days === 0) note = '<span class="due due-warn">' + esc(t("review.today")) + "</span>";
    else if (days <= 30) note = '<span class="due due-warn">' + esc(t("review.inDays", { n: days })) + "</span>";
    return "<span>" + fmtDate(iso) + "</span>" + note;
  }

  function renderRegStats() {
    var box = $("#reg-stats");
    box.hidden = !isHR();
    if (!isHR()) return;
    var all = docs();
    var published = all.filter(function (d) { return d.life === "published"; }).length;
    var progress = all.filter(function (d) { return d.life === "progress"; }).length;
    var withDue = all.filter(function (d) { return d.reviewDue && d.life === "published"; });
    var soon = withDue.filter(function (d) { return daysFromToday(d.reviewDue) <= 90; }).length;
    var overdue = withDue.filter(function (d) { return daysFromToday(d.reviewDue) < 0; }).length;
    var r = state.reg;
    var stats = [
      { preset: "all", label: t("reg.statTotal"), value: all.length, icon: "book", on: r.status === "all" && r.sort !== "review" },
      { preset: "published", label: t("reg.statPublished"), value: published, icon: "check-circle", on: r.status === "published" && r.sort !== "review" },
      { preset: "progress", label: t("reg.statProgress"), value: progress, icon: "pen", on: r.status === "progress" },
      { preset: "review", label: t("reg.statReview"), value: soon, icon: "calendar", on: r.sort === "review",
        sub: overdue ? '<span class="due due-bad">' + icon("alert", "ic-xs") + esc(t("reg.statOverdue", { n: overdue })) + "</span>" : '<span class="muted">' + esc(t("reg.statNone")) + "</span>" }
    ];
    box.innerHTML = stats.map(function (s) {
      return '<button class="stat" type="button" data-reg-preset="' + s.preset + '" aria-pressed="' + !!s.on + '">' +
        '<span class="stat-top"><span class="stat-label">' + esc(s.label) + '</span><span class="stat-icon" aria-hidden="true">' + icon(s.icon) + "</span></span>" +
        '<span class="stat-value">' + s.value + "</span>" + (s.sub ? '<span class="stat-sub">' + s.sub + "</span>" : "") + "</button>";
    }).join("");
  }

  function regHasFilters() {
    var r = state.reg;
    return !!r.q || r.type !== "all" || r.dept !== "all" || (isHR() && r.status !== "all");
  }

  function renderRegister() {
    var r = state.reg;
    $("#reg-lede").textContent = isHR() ? t("reg.lede") : t("reg.ledeEmployee");
    $("#reg-employee-note").hidden = isHR();
    var qInput = $("#reg-q");
    if (qInput.value.trim() !== r.q) qInput.value = r.q;
    $("#reg-type").value = r.type;
    $("#reg-dept").value = r.dept;
    $("#reg-status").value = r.status;
    renderRegStats();

    var list = regFiltered();
    var pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
    if (r.page > pages) r.page = pages;
    var start = (r.page - 1) * PAGE_SIZE;
    var rows = list.slice(start, start + PAGE_SIZE);

    $("#reg-table tbody").innerHTML = rows.length ? rows.map(function (d) {
      var status = d.life === "published" ? badge("Published") : badge(d.status);
      var stage = d.kind === "development" && d.life !== "published" ? '<span class="t-sub">' + esc(t("reg.stageNow", { stage: stageName(d.stage) })) + "</span>" : "";
      return '<tr data-id="' + esc(d.id) + '">' +
        '<td><div class="doc-top"><span class="t-id">' + esc(d.id) + "</span>" + typeBadge(d.type) + "</div>" + docLink(d) + "</td>" +
        "<td>" + esc(lbl("dept", d.dept)) + "</td>" +
        "<td>" + status + stage + "</td>" +
        "<td>" + (d.version ? esc(d.version) : notSet()) + "</td>" +
        '<td class="num">' + fmtDate(d.date) + "</td>" +
        '<td class="num due-cell">' + dueCell(d.reviewDue) + "</td>" +
        "<td>" + picCell(d.pic) + "</td></tr>";
    }).join("") : '<tr class="empty-row"><td colspan="7"><p>' + esc(t("reg.empty")) + "</p>" +
      (regHasFilters() ? '<button class="btn btn-ghost btn-sm" type="button" data-action="reg-clear">' + icon("filter-x") + "<span>" + esc(t("reg.clear")) + "</span></button>" : "") + "</td></tr>";

    $("#reg-count").innerHTML = list.length
      ? th("reg.count", { from: start + 1, to: start + rows.length, total: list.length })
      : esc(t("reg.countNone"));

    // Sortable headers
    $$("#reg-table th[data-sort]").forEach(function (thEl) {
      var key = thEl.getAttribute("data-sort"), on = key === r.sort;
      thEl.setAttribute("aria-sort", on ? (r.dir === "asc" ? "ascending" : "descending") : "none");
      var use = thEl.querySelector("use");
      if (use) use.setAttribute("href", on ? (r.dir === "asc" ? "#i-arrow-up" : "#i-arrow-down") : "#i-chevrons-up-down");
    });

    // Pagination
    var pager = $("#reg-pager");
    if (pages < 2) { pager.innerHTML = ""; pager.hidden = true; }
    else {
      pager.hidden = false;
      var html = '<button class="icon-btn pager-btn" type="button" data-page="' + (r.page - 1) + '"' + (r.page === 1 ? " disabled" : "") + ' aria-label="' + esc(t("reg.prev")) + '">' + icon("chevron-left") + "</button>";
      for (var i = 1; i <= pages; i++) {
        html += '<button class="pager-num" type="button" data-page="' + i + '" aria-label="' + esc(t("reg.page", { n: i })) + '"' + (i === r.page ? ' aria-current="page"' : "") + ">" + i + "</button>";
      }
      html += '<button class="icon-btn pager-btn" type="button" data-page="' + (r.page + 1) + '"' + (r.page === pages ? " disabled" : "") + ' aria-label="' + esc(t("reg.next")) + '">' + icon("chevron-right") + "</button>";
      pager.innerHTML = html;
    }

    // Active filter chips
    var chips = [];
    if (r.q) chips.push({ key: "q", label: t("reg.searchChip", { q: r.q }) });
    if (r.type !== "all") chips.push({ key: "type", label: lbl("type", r.type) });
    if (r.dept !== "all") chips.push({ key: "dept", label: lbl("dept", r.dept) });
    if (isHR() && r.status !== "all") chips.push({ key: "status", label: t("lifecycle." + r.status) });
    var act = $("#reg-active");
    act.hidden = !chips.length;
    act.innerHTML = chips.map(function (c) {
      return '<button class="chip" type="button" data-reg-remove="' + c.key + '" aria-label="' + esc(t("reg.remove", { label: c.label })) + '">' +
        esc(c.label) + " " + icon("x", "ic-sm") + "</button>";
    }).join("") + (chips.length ? '<button class="link-btn" type="button" data-action="reg-clear">' + esc(t("reg.clear")) + "</button>" : "");
  }

  function regUpdate(change, keepPage) {
    Object.keys(change).forEach(function (k) { state.reg[k] = change[k]; });
    if (!keepPage) state.reg.page = 1;
    regSync();
    renderRegister();
  }

  function exportRegister() {
    var list = regFiltered();
    downloadCSV("policy-register.csv",
      [t("csv.id"), t("csv.type"), t("csv.title"), t("csv.officialTitle"), t("csv.department"), t("csv.status"), t("csv.stage"), t("csv.version"), t("csv.updated"), t("csv.reviewDue"), t("csv.pic")],
      list.map(function (d) {
        var official = d.title && typeof d.title === "object" && d.title.id ? d.title.id : tx(d.title);
        return [d.id, lbl("typeName", d.type), tx(d.title), official, lbl("dept", d.dept),
          d.life === "published" ? lbl("status", "Published") : lbl("status", d.status),
          d.kind === "development" ? stageName(d.stage) : "", d.version || "", d.date, d.reviewDue || "", d.pic || ""];
      }));
  }

  /* ------------------------------------------------------------------ */
  /* One document  (#/policy/<id>)                                        */
  /* ------------------------------------------------------------------ */
  function card(title, body) {
    return '<section class="card"><header class="card-head"><h2>' + esc(title) + "</h2></header>" +
      '<div class="card-body">' + body + "</div></section>";
  }
  function stateCard(iconName, title, text) {
    return '<div class="card locked state-card"><span class="locked-icon" aria-hidden="true">' + icon(iconName) + "</span><div>" +
      '<h1 id="pol-title" tabindex="-1" class="state-title">' + esc(title) + "</h1><p>" + esc(text) + "</p>" +
      '<a class="btn btn-ghost btn-sm" href="#/register">' + icon("book") + "<span>" + esc(t("pol.openRegister")) + "</span></a></div></div>";
  }

  function renderPolicy(id) {
    var view = $("#view-policy");
    var doc = findDoc(id);
    var back = '<a class="back-link" href="#/register">' + icon("arrow-left", "ic-sm") + "<span>" + esc(t("pol.back")) + "</span></a>";
    if (!doc) { view.innerHTML = back + stateCard("search", t("pol.notFoundTitle"), t("pol.notFoundText")); return null; }
    if (!canOpen(doc)) { view.innerHTML = back + stateCard("lock", t("pol.lockedTitle"), t("pol.lockedText")); return doc; }

    var r = doc.raw, title = tx(doc.title);
    var official = doc.title && typeof doc.title === "object" && doc.title.id && doc.title.id !== title ? doc.title.id : "";
    var statusBadge = doc.life === "published" ? badge("Published") : badge(doc.status);

    var head = '<section class="page-head pol-head">' +
      '<div class="pol-head-text">' +
      '<p class="pol-meta"><span class="t-id">' + esc(doc.id) + "</span>" + typeBadge(doc.type) + statusBadge + "</p>" +
      '<h1 id="pol-title" tabindex="-1"' + langAttr(doc.title) + ">" + esc(title) + "</h1>" +
      (official ? '<p class="pol-official"><span>' + esc(t("pol.official")) + '</span> <span lang="id">' + esc(official) + "</span></p>" : "") +
      "</div>" +
      '<div class="page-actions">' +
      '<button class="btn btn-ghost" type="button" data-action="copy-link">' + icon("link") + "<span>" + esc(t("pol.copy")) + "</span></button>" +
      '<button class="btn btn-ghost" type="button" data-action="print">' + icon("printer") + "<span>" + esc(t("pol.print")) + "</span></button>" +
      "</div></section>";

    // Employees can confirm they've read a published document (kept on this device).
    var ack = "";
    if (!isHR() && doc.life === "published") {
      var on = state.acks[doc.id];
      ack = on
        ? '<div class="ack is-done" role="status">' + icon("check-circle") + "<p>" + esc(t("pol.acked", { date: fmtDate(on) })) + " <span>" + esc(t("pol.ackNote")) + "</span></p></div>"
        : '<div class="ack"><p>' + icon("info") + "<span>" + esc(t("pol.ackNote")) + '</span></p><button class="btn btn-primary" type="button" data-action="ack" data-id="' + esc(doc.id) + '">' +
          icon("check") + "<span>" + esc(t("pol.ack")) + "</span></button></div>";
    }

    // Summary
    var summary = r.summary ? '<p class="pol-summary"' + langAttr(r.summary) + ">" + esc(tx(r.summary)) + "</p>" : '<p class="muted">' + esc(t("pol.noSummary")) + "</p>";
    if (r.reason) summary += '<h3 class="pol-sub">' + esc(t("pol.reason")) + "</h3><p>" + esc(r.reason) + "</p>";
    var main = card(t("pol.summary"), summary);

    // Approval progress (documents in development)
    var hist = (r.history || []).slice();
    if (doc.kind === "development") {
      if (!hist.length) hist = [{ date: r.updated, stage: r.stage, by: r.pic || "" }];
      var when = {};
      hist.forEach(function (h) { if (typeof h.stage === "number") when[h.stage] = h.date; });
      var published = doc.life === "published", declined = r.status === "Declined";
      var steps = D.stages.map(function (s, i) {
        var st = i < r.stage || (published && i === r.stage) ? "done" : i === r.stage ? (declined ? "declined" : "now") : "next";
        var label = { done: "pol.stepDone", now: "pol.stepNow", declined: "pol.stepDeclined", next: "pol.stepNext" }[st];
        return '<li class="step is-' + st + '"' + (st === "now" || st === "declined" ? ' aria-current="step"' : "") + ">" +
          '<span class="step-mark" aria-hidden="true">' + (st === "done" ? icon("check", "ic-xs") : st === "declined" ? icon("x", "ic-xs") : i + 1) + "</span>" +
          '<span class="step-text"><strong>' + esc(tx(s)) + "</strong><small>" + esc(t(label)) + (when[i] && st !== "next" ? " · " + fmtDate(when[i]) : "") + "</small></span></li>";
      }).join("");
      main += card(t("pol.progress"), '<ol class="stepper">' + steps + "</ol>");
    }

    // History, newest first
    var events = hist.slice().sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; }).map(function (h) {
      var what = h.event ? lbl("event", h.event) : h.declined ? t("pol.declinedAt", { stage: stageName(h.stage) }) : t("pol.reached", { stage: stageName(h.stage) });
      return '<li class="' + (h.declined ? "is-bad" : "") + '"><span class="tl-dot" aria-hidden="true"></span><div><p><strong>' + esc(what) + "</strong>" +
        (h.by ? " " + esc(t("pol.by", { name: h.by })) : "") + '</p><time datetime="' + esc(h.date) + '">' + fmtDate(h.date) + "</time></div></li>";
    }).join("");
    main += card(t("pol.history"), events ? '<ol class="timeline">' + events + "</ol>" : '<p class="muted">' + esc(t("pol.noHistory")) + "</p>");

    // Related documents
    var related = (r.related || []).map(function (rid) {
      var d = findDoc(rid);
      if (d) {
        return '<li><span class="rel-top"><span class="t-id">' + esc(d.id) + "</span>" + typeBadge(d.type) + "</span>" + docLink(d, "rel-title") + "</li>";
      }
      var reg = findRegulation(rid);
      if (reg && isHR()) {
        return '<li><span class="rel-top"><span class="t-id">' + esc(reg.number) + '</span><span class="badge badge-hr">' + icon("lock", "ic-xs") + esc(t("pol.relatedExt")) + "</span></span>" +
          '<button class="rel-title t-link link-plain" type="button" data-goto="ext" data-id="' + esc(reg.id) + '"' + langAttr(reg.title) + ">" + esc(tx(reg.title)) + "</button></li>";
      }
      return "";
    }).join("");
    if (related) main += card(t("pol.related"), '<ul class="related">' + related + "</ul>");

    // Details
    var pillar = pillarOf(r.pillar);
    var rows = [
      [t("pol.d.id"), '<span class="t-id">' + esc(doc.id) + "</span>"],
      [t("pol.d.type"), esc(lbl("typeName", doc.type))],
      [doc.kind === "development" ? t("pol.d.function") : t("pol.d.dept"), esc(lbl("dept", doc.dept))],
      [t("pol.d.pic"), picCell(doc.pic)],
      [t("pol.d.version"), doc.version ? esc(doc.version) : notSet()]
    ];
    if (doc.kind === "development") rows.push([t("pol.d.stage"), esc(stageName(r.stage))]);
    if (doc.kind === "internal") rows.push([t("pol.d.issued"), fmtDate(r.issued)]);
    rows.push([t("pol.d.effective"), r.effective ? fmtDate(r.effective) : notSet()]);
    if (doc.kind === "development") rows.push([t("pol.d.updated"), fmtDate(r.updated)]);
    rows.push([t("pol.d.review"), r.reviewDue ? '<span class="due-cell">' + dueCell(r.reviewDue) + "</span>" : notSet()]);
    if (pillar) rows.push([t("pol.d.pillar"), '<a class="t-link" href="#pillar-' + esc(pillar.key) + '">' + esc(tx(pillar.name)) + "</a>"]);
    else if (r.pillar) rows.push([t("pol.d.pillar"), esc(r.pillar)]);
    var details = '<dl class="details">' + rows.map(function (x) { return "<div><dt>" + esc(x[0]) + "</dt><dd>" + x[1] + "</dd></div>"; }).join("") + "</dl>";

    view.innerHTML = back + head + ack +
      '<div class="pol-grid"><div class="pol-main">' + main + '</div><aside class="pol-side" aria-label="' + esc(t("pol.details")) + '">' + card(t("pol.details"), details) + "</aside></div>";
    return doc;
  }

  /* ------------------------------------------------------------------ */
  /* Routing                                                             */
  /* ------------------------------------------------------------------ */
  var current = { view: null };
  var overviewScroll = 0;

  function parseRoute() {
    var h = location.hash || "";
    if (h.indexOf("#/") !== 0) return { view: "overview", anchor: h.slice(1) };
    var path = h.slice(2), qs = "", i = path.indexOf("?");
    if (i !== -1) { qs = path.slice(i + 1); path = path.slice(0, i); }
    var parts = path.split("/");
    if (parts[0] === "register") return { view: "register", qs: qs };
    if (parts[0] === "policy") {
      var id = parts.slice(1).join("/");
      try { id = decodeURIComponent(id); } catch (e) { /* leave as typed */ }
      return { view: "policy", id: id };
    }
    return { view: "overview", anchor: "" };
  }

  function renderCrumbs() {
    var sep = icon("chevron-right", "ic-sm");
    var brand = esc(t("brand.name"));
    var parts;
    if (current.view === "register") {
      parts = ['<a href="#overview">' + brand + "</a>", '<span aria-current="page">' + esc(t("nav.register")) + "</span>"];
    } else if (current.view === "policy") {
      parts = ['<a href="#overview">' + brand + "</a>", '<a href="#/register">' + esc(t("nav.register")) + "</a>", '<span aria-current="page">' + esc(current.id || "") + "</span>"];
    } else {
      parts = ["<span>" + brand + "</span>", '<span aria-current="page">' + esc(t("nav.overview")) + "</span>"];
    }
    $("#crumbs").innerHTML = parts.join(sep);
  }

  function updateTitle(doc) {
    var page = current.view === "register" ? t("nav.register")
      : current.view === "policy" ? (doc ? (canOpen(doc) ? tx(doc.title) : doc.id) : t("pol.notFoundTitle"))
      : t("nav.overview");
    document.title = t("doc.title", { page: page });
  }

  function handleAnchor(anchor, smooth) {
    if (!anchor) return;
    if (anchor.indexOf("pillar-") === 0) { var key = anchor.slice(7); setActive(key); focusPillar(key); return; }
    if (anchor === "policy-request") { if (isHR()) openRequest(); return; }
    var el = document.getElementById(anchor);
    if (!el || el.closest("[hidden]")) return;
    if (anchor === "overview") window.scrollTo({ top: 0, behavior: smooth ? "smooth" : "auto" });
    else el.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
    if (spyMap[anchor]) setActive(spyMap[anchor]);
  }

  function focusHeading(sel) {
    var h = $(sel);
    if (!h) return;
    try { h.focus({ preventScroll: true }); } catch (e) { h.focus(); }
  }

  function route(opts) {
    opts = opts || {};
    var r = parseRoute();
    var prev = current.view;
    if (prev === "overview" && r.view !== "overview") overviewScroll = window.scrollY;
    current = r;
    $$(".view").forEach(function (v) { v.hidden = v.getAttribute("data-view") !== r.view; });
    document.body.setAttribute("data-route", r.view);

    var doc = null;
    if (r.view === "register") { state.reg = regFromQuery(r.qs); renderRegister(); }
    if (r.view === "policy") doc = renderPolicy(r.id);
    renderCrumbs();
    updateTitle(doc);
    setActive(r.view === "overview" ? "overview" : "policy-register");
    if (mqMobile.matches) closeSidebar(false);
    if (opts.noScroll) return;

    var changed = prev !== null && prev !== r.view;
    if (r.view === "overview") {
      if (r.anchor && r.anchor !== "overview") {
        // Wait a frame so the overview has its height before scrolling to a section.
        requestAnimationFrame(function () { handleAnchor(r.anchor, !changed && !reduceMotion); });
      } else if (changed) {
        window.scrollTo(0, r.anchor === "overview" ? 0 : overviewScroll);
        focusHeading("#page-title");
      } else if (r.anchor === "overview") {
        window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
      }
      if (changed) requestAnimationFrame(sweepReveal);
    } else if (changed || r.view === "policy") {
      window.scrollTo(0, 0);
      focusHeading(r.view === "register" ? "#reg-title" : "#pol-title");
    }
  }
  function showOverview() {
    if (current.view === "overview") return;
    setHash("#overview", true);
    if (parseRoute().view === "overview") route({ noScroll: true });
  }
  function sameRoute(a, b) { return a.view === b.view && a.anchor === b.anchor && a.qs === b.qs && a.id === b.id; }
  // Ignore address changes this page made itself (they are already shown).
  window.addEventListener("hashchange", function () { if (!sameRoute(parseRoute(), current)) route(); });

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
    var cardEl = $("#pillar-" + key);
    if (!cardEl) return;
    if (!cardEl.classList.contains("is-in")) revealEl(cardEl);
    scrollToEl(cardEl, "center");
    $$(".pillar").forEach(function (p) { p.classList.remove("is-focus"); });
    cardEl.classList.add("is-focus");
    clearTimeout(focusPillar.t);
    focusPillar.t = setTimeout(function () { cardEl.classList.remove("is-focus"); }, 2600);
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
      if (mqMobile.matches) closeSidebar(false);
      if (a.getAttribute("data-action") === "open-request") {
        e.preventDefault();
        openRequest();
        return;
      }
      if (key === "policy-register") return; // a plain link to #/register
      // From another view, the hash change routes back to the overview and scrolls there.
      if (current.view !== "overview") return;
      var target = pillar ? "pillar-" + pillar : key;
      e.preventDefault();
      setActive(key);
      if (pillar) focusPillar(pillar);
      else if (key === "overview") window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
      else handleAnchor(target, !reduceMotion);
      setHash("#" + target);
    });
  });

  // Scroll spy: the nav follows the section in view (overview only).
  var spyMap = { "overview": "overview", "policy-development": "overview", "external-regulation": "overview", "internal-regulation": "overview", "pillars": "overview", "reports": "reports" };
  var spyLock = 0;
  if ("IntersectionObserver" in window) {
    var spy = new IntersectionObserver(function (entries) {
      if (Date.now() < spyLock || current.view !== "overview") return;
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var key = spyMap[en.target.id];
        if (key) setActive(key);
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    Object.keys(spyMap).forEach(function (id) {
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
    return $$(".nav-item").filter(function (a) { return !a.closest("[hidden]"); }).map(function (a) {
      var useEl = a.querySelector("use");
      var name = a.querySelector("span").textContent;
      return {
        group: t("search.pages"), title: name, sub: t("search.goTo", { page: name }), hay: name,
        icon: useEl ? useEl.getAttribute("href").replace("#i-", "") : "arrow-right",
        run: function () { a.click(); }
      };
    });
  }

  function buildIndex() {
    var items = navItemsForSearch();
    allPolicies().forEach(function (p) {
      var open = isHR() || lifecycleOf("development", p) === "published";
      items.push({
        group: t("search.dev"), title: tx(p.title), sub: lbl("type", p.type) + " · " + stageName(p.stage) + " · " + lbl("status", p.status),
        hay: allText(p.title) + " " + p.id + " " + p.type, icon: "file-text",
        run: open ? function () { location.hash = policyHref(p.id); } : function () { goToRow("dev", p.id); }
      });
    });
    if (isHR()) D.regulations.forEach(function (r) {
      items.push({ group: t("search.ext"), title: r.number, sub: tx(r.title), hay: allText(r.title) + " " + r.institution, icon: "scale", run: function () { goToRow("ext", r.id); } });
    });
    D.internal.forEach(function (r) {
      var open = isHR() || r.status === "Approved";
      items.push({
        group: t("search.int"), title: tx(r.title), sub: r.id + " · " + lbl("type", r.type) + " · " + lbl("dept", r.dept),
        hay: allText(r.title) + " " + r.type + " " + r.dept + " " + (r.pic || ""), icon: "book",
        run: open ? function () { location.hash = policyHref(r.id); } : function () { goToRow("int", r.id); }
      });
    });
    return items;
  }

  function renderCmdk() {
    var q = cmdkInput.value.trim().toLowerCase();
    var terms = q.split(/\s+/).filter(Boolean);
    cmdkItems = buildIndex().filter(function (it) {
      var hay = (it.title + " " + it.sub + " " + it.group + " " + (it.hay || "")).toLowerCase();
      return terms.every(function (x) { return hay.indexOf(x) !== -1; });
    });
    if (cmdkSel >= cmdkItems.length) cmdkSel = Math.max(0, cmdkItems.length - 1);
    if (!cmdkItems.length) {
      cmdkList.innerHTML = '<li class="cmdk-empty">' + esc(t("search.noResults", { q: cmdkInput.value.trim() })) + "</li>";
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
    closeMenus();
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

  /* Jump to a row on the overview (resetting filters that would hide it) and flash it. */
  function goToRow(table, id) {
    if (table === "ext" && !isHR()) return;
    showOverview();
    if (table === "dev") {
      state.devFn = "all"; state.devQ = ""; $("#dev-fn").value = "all"; $("#dev-search").value = "";
      renderDevTable();
    } else if (table === "ext") {
      state.extGroup = "all"; renderExternal();
    } else if (table === "int") {
      state.intDept = "all"; state.intQ = ""; state.intType = null;
      $("#int-dept").value = "all"; $("#int-search").value = "";
      renderIntTable(); syncDonutFocus(null);
    }
    var row = document.querySelector("#" + table + "-table tr[data-id=\"" + cssEsc(id) + "\"]");
    if (!row) return;
    // Make sure its card is visible even if it has not scrolled into view yet.
    var cardEl = row.closest(".reveal");
    if (cardEl && !cardEl.classList.contains("is-in")) revealEl(cardEl);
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
    if (!isHR()) return;
    var cur = $(".nav-item.is-active");
    navBeforeRequest = cur && cur.getAttribute("data-nav") !== "policy-request" ? cur.getAttribute("data-nav") : navBeforeRequest || "overview";
    setActive("policy-request");
    closeMenus();
    form.reset();
    fillSelects();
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
    var nextNo = sum(D.stageCounts) + state.requests.length + 1;
    var row = {
      id: "PD-" + YEAR + "-" + String(nextNo).padStart(3, "0"),
      type: String(data.get("type")), title: title, fn: String(data.get("fn")),
      stage: 0, status: "Pending", pic: String(data.get("pic") || "").trim(),
      pillar: String(data.get("pillar")), reason: String(data.get("reason") || "").trim(),
      updated: todayISO(), isNew: true
    };
    state.requests.unshift(row);
    persist();
    drawer.close();
    renderAllData();
    if (current.view === "register") renderRegister();
    toast(t("req.done", { title: title, stage: stageName(0) }));
    setTimeout(function () { goToRow("dev", row.id); }, 80);
  });

  /* ------------------------------------------------------------------ */
  /* Exports & copying a link                                            */
  /* ------------------------------------------------------------------ */
  function downloadCSV(name, header, rows) {
    var csv = [header].concat(rows).map(function (r) {
      return r.map(function (v) {
        var s = String(v == null ? "" : v);
        return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      }).join(",");
    }).join("\r\n");
    var blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    toast(t("toast.downloaded", { name: name }));
  }
  var EXPORTS = {
    policies: function () {
      downloadCSV("policy-development.csv", [t("csv.id"), t("csv.type"), t("csv.title"), t("csv.function"), t("csv.stage"), t("csv.status"), t("csv.pic"), t("csv.updated")],
        allPolicies().map(function (p) { return [p.id, lbl("type", p.type), tx(p.title), lbl("dept", p.fn), stageName(p.stage), lbl("status", p.status), p.pic, p.updated]; }));
    },
    regulations: function () {
      if (!isHR()) return;
      downloadCSV("external-regulations.csv", [t("csv.institution"), t("csv.regulation"), t("csv.title"), t("csv.effective"), t("csv.requirement"), t("csv.concern"), t("csv.fulfilment"), t("csv.status")],
        D.regulations.map(function (r) { return [r.institution, r.number, tx(r.title), r.effective, tx(r.requirement), tx(r.concern), tx(r.fulfillment), lbl("status", r.status)]; }));
    },
    internal: function () {
      downloadCSV("internal-regulations.csv", [t("csv.id"), t("csv.type"), t("csv.title"), t("csv.department"), t("csv.issued"), t("csv.status"), t("csv.pic")],
        D.internal.map(function (r) { return [r.id, lbl("type", r.type), tx(r.title), lbl("dept", r.dept), r.issued, lbl("status", r.status), r.pic]; }));
    }
  };

  function copyLink() {
    var url = location.href;
    function fail() { toast(t("toast.copyFailed"), "info"); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () { toast(t("toast.copied")); }, fail);
    } else fail();
  }

  /* ------------------------------------------------------------------ */
  /* Popover menus (language, appearance, notifications), toast          */
  /* ------------------------------------------------------------------ */
  function closeMenus(except, returnFocus) {
    $$("[data-menu]").forEach(function (btn) {
      var panel = document.getElementById(btn.getAttribute("data-menu"));
      if (!panel || panel === except || panel.hidden) return;
      panel.hidden = true;
      btn.setAttribute("aria-expanded", "false");
      if (returnFocus) btn.focus();
    });
  }
  function toggleMenu(btn) {
    var panel = document.getElementById(btn.getAttribute("data-menu"));
    var open = panel.hidden;
    closeMenus(panel);
    panel.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
    if (open) {
      var f = $('[aria-pressed="true"]', panel) || $("button", panel);
      if (f) f.focus();
    }
  }
  function anyMenuOpen() {
    return $$("[data-menu]").some(function (b) { var p = document.getElementById(b.getAttribute("data-menu")); return p && !p.hidden; });
  }

  var toastEl = $("#toast"), toastT = null;
  function toast(msg, kind) {
    toastEl.innerHTML = icon(kind === "info" ? "info" : "check") + "<span>" + esc(msg) + "</span>";
    toastEl.classList.add("is-on");
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove("is-on"); }, 3200);
  }

  /* ------------------------------------------------------------------ */
  /* Role switch (HR / Employee view)                                    */
  /* ------------------------------------------------------------------ */
  function applyRole() {
    renderAccount();
    $$("[data-hr-only]").forEach(function (el) {
      var target = el.classList.contains("nav-item") ? el.closest("li") || el : el;
      target.hidden = !isHR();
    });
    if (!isHR() && drawer.open) drawer.close();
    renderKPIs();
    renderExternal();
    renderLifecycle();
    renderDevTable();
    renderIntTable();
    renderNotifications();
    if (revealed.extSeen) $$("#external-regulation .reveal").forEach(revealEl);
    if (current.view === "register") renderRegister();
    if (current.view === "policy") updateTitle(renderPolicy(current.id));
  }

  /* ------------------------------------------------------------------ */
  /* Global events                                                       */
  /* ------------------------------------------------------------------ */
  document.addEventListener("click", function (e) {
    var el = e.target.closest("[data-action],[data-export],[data-group],[data-notif],[data-goto],[data-menu],[data-lang],[data-user],[data-theme-choice],[data-page],[data-reg-preset],[data-reg-remove],#reg-table th[data-sort] button,#donut-legend button,#donut .seg");
    if (!e.target.closest(".menu-wrap")) closeMenus();
    if (!el) return;
    if (el.hasAttribute("data-menu")) { toggleMenu(el); return; }
    if (el.hasAttribute("data-lang")) { closeMenus(null, true); setLang(el.getAttribute("data-lang")); return; }
    if (el.hasAttribute("data-user")) { closeMenus(null, true); switchUser(el.getAttribute("data-user")); return; }
    if (el.hasAttribute("data-theme-choice")) { setTheme(el.getAttribute("data-theme-choice")); return; }
    if (el.hasAttribute("data-export")) { EXPORTS[el.getAttribute("data-export")](); return; }
    if (el.hasAttribute("data-goto")) { goToRow(el.getAttribute("data-goto"), el.getAttribute("data-id")); return; }
    if (el.hasAttribute("data-page")) {
      regUpdate({ page: Number(el.getAttribute("data-page")) }, true);
      var tbl = $("#reg-table");
      if (tbl.getBoundingClientRect().top < 0) scrollToEl(tbl.closest(".card"));
      return;
    }
    if (el.hasAttribute("data-reg-preset")) {
      var preset = el.getAttribute("data-reg-preset");
      if (preset === "review") regUpdate({ q: "", type: "all", dept: "all", status: "published", sort: "review", dir: "asc" });
      else regUpdate({ q: "", type: "all", dept: "all", status: preset, sort: "date", dir: "desc" });
      return;
    }
    if (el.hasAttribute("data-reg-remove")) {
      var k = el.getAttribute("data-reg-remove"), ch = {};
      ch[k] = REG_DEFAULT[k];
      regUpdate(ch);
      $("#reg-q").focus();
      return;
    }
    if (el.matches("#reg-table th[data-sort] button")) {
      var key = el.closest("th").getAttribute("data-sort");
      regUpdate({ sort: key, dir: state.reg.sort === key ? (state.reg.dir === "asc" ? "desc" : "asc") : SORT_DIR[key] });
      return;
    }
    if (el.hasAttribute("data-group")) {
      state.extGroup = el.getAttribute("data-group");
      $$("#ext-chips .chip").forEach(function (c) { c.setAttribute("aria-pressed", String(c === el)); });
      renderExtTable();
      return;
    }
    if (el.hasAttribute("data-notif")) {
      closeMenus();
      var fn = notifActions[Number(el.getAttribute("data-notif"))];
      if (fn) fn();
      return;
    }
    if (el.matches("#donut-legend button, #donut .seg")) {
      var type = el.getAttribute("data-type");
      state.intType = state.intType === type ? null : type;
      renderIntTable();
      syncDonutFocus(state.intType);
      return;
    }
    switch (el.getAttribute("data-action")) {
      case "open-request": if (!el.classList.contains("nav-item")) { e.preventDefault(); openRequest(); } break;
      case "close-request": drawer.close(); break;
      case "open-search": openSearch(); break;
      case "open-sidebar": openSidebar(); break;
      case "close-sidebar": closeSidebar(true); break;
      case "open-profile": {
        // The sidebar's user block opens the same account menu as the top bar.
        closeSidebar(false);
        var pb = $("#profile-btn");
        if ($("#profile-menu").hidden) toggleMenu(pb);
        break;
      }
      case "print": window.print(); break;
      case "copy-link": copyLink(); break;
      case "export-register": exportRegister(); break;
      case "reg-clear": regUpdate({ q: "", type: "all", dept: "all", status: "all" }); $("#reg-q").focus(); break;
      case "ack":
        state.acks[el.getAttribute("data-id")] = todayISO();
        persist();
        renderPolicy(current.id);
        toast(t("toast.acked"));
        break;
      case "clear-type": state.intType = null; renderIntTable(); syncDonutFocus(null); break;
      case "reset":
        state.requests = []; setUser(USERS[0]); state.acks = {}; persist();
        renderAllData(); applyRole();
        toast(t("toast.reset"));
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
      if (anyMenuOpen()) { closeMenus(null, true); return; }
      closeSidebar(true);
    }
  });

  $("#dev-search").addEventListener("input", function (e) { state.devQ = e.target.value.trim().toLowerCase(); renderDevTable(); });
  $("#dev-fn").addEventListener("change", function (e) { state.devFn = e.target.value; renderDevTable(); });
  $("#int-search").addEventListener("input", function (e) { state.intQ = e.target.value.trim().toLowerCase(); renderIntTable(); });
  $("#int-dept").addEventListener("change", function (e) { state.intDept = e.target.value; renderIntTable(); });

  // Register filters update the list as you type or choose.
  $("#reg-filters").addEventListener("submit", function (e) { e.preventDefault(); });
  $("#reg-q").addEventListener("input", function (e) { regUpdate({ q: e.target.value.trim() }); });
  ["type", "dept", "status"].forEach(function (k) {
    $("#reg-" + k).addEventListener("change", function (e) { var ch = {}; ch[k] = e.target.value; regUpdate(ch); });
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

  var revealIO = null;
  function observeReveal(cards) {
    cards.forEach(function (c) {
      if (c.classList.contains("is-in")) return;
      if (revealIO) revealIO.observe(c); else revealEl(c);
    });
  }
  // Reveal anything already above or inside the viewport (after a big jump or a view change).
  function sweepReveal() {
    $$(".reveal").forEach(function (c) {
      if (c.classList.contains("is-in")) return;
      var r = c.getBoundingClientRect();
      if (r.height && r.top < window.innerHeight) {
        if (revealIO) revealIO.unobserve(c);
        revealEl(c);
      }
    });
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
    revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        revealIO.unobserve(en.target);
        revealEl(en.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    observeReveal(cards);

    var sweepQueued = false;
    window.addEventListener("scroll", function () {
      if (sweepQueued) return;
      sweepQueued = true;
      setTimeout(function () { sweepQueued = false; sweepReveal(); }, 150);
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
  // Everything that holds words: used when the language changes.
  function renderEverything() {
    renderPillars();
    observeReveal($$(".pillar"));
    renderDonut();
    renderTrend();
    renderTrendDelta();
    applyRole(); // re-renders the data sections and the current view
    renderCrumbs();
    updateTitle(current.view === "policy" ? findDoc(current.id) : null);
  }

  function markAnimTargets() {
    $("#lifecycle-title").closest(".card").setAttribute("data-anim", "lifecycle");
    trendCard.setAttribute("data-anim", "trend");
    $("#ext-card").setAttribute("data-anim", "ext");
    $("#type-title").closest(".card").setAttribute("data-anim", "donut");
  }

  applyTheme();
  applyStatic();
  markAnimTargets();
  renderPillars();
  renderDonut();
  route({ noScroll: true });
  renderTrend();
  renderTrendDelta();
  applyRole();
  setupReveal();

  // Open the right place when the page loads with a link (e.g. one someone shared).
  if (current.view === "overview" && current.anchor && current.anchor !== "overview") {
    setTimeout(function () { handleAnchor(current.anchor, false); }, 300);
  } else if (current.view !== "overview") {
    focusHeading(current.view === "register" ? "#reg-title" : "#pol-title");
  }
})();
