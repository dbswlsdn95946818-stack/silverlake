/* SILVER LAKE Link Hub — renders everything from links.json. No tracking, no third-party code. */
(function () {
  "use strict";

  var params = new URLSearchParams(location.search);
  var PREVIEW = params.get("preview") === "1";
  var LANGS = ["en", "ko"];
  var STORE_KEY = "sl-lang";
  var data = null;
  var lang = pickLang();

  var ICONS = {
    wave: '<path d="M2 12h2M6 8v8M10 5v14M14 8v8M18 10v4M22 12h-2"/>',
    disc: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/>',
    frame: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r=".6" fill="currentColor"/>',
    play: '<rect x="2.5" y="5" width="19" height="14" rx="4"/><path d="M10 9.2v5.6l4.6-2.8z" fill="currentColor" stroke="none"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8.5 10.5h.01M12 10.5h.01M15.5 10.5h.01" stroke-width="2.4"/>',
    pad: '<rect x="2.5" y="7" width="19" height="10" rx="5"/><path d="M7 10.5v3M5.5 12h3M16 11h.01M18 13h.01" />',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'
  };
  var ARROW = '<svg class="arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  var PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="#d6dedb"/></svg>';
  var WAVE = '<svg viewBox="0 0 24 24" fill="none" stroke="#d6dedb" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 9v6M10 6v12M14 9v6M18 11v2"/></svg>';

  var UI = {
    en: { pending: "URL needed", preview: "Preview mode — dashed items are hidden on the live page until a URL is added.", empty: "Links are on the way.", open: "Opens in a new tab" },
    ko: { pending: "URL 입력 필요", preview: "미리보기 모드 — 점선 항목은 URL을 넣기 전까지 실제 페이지에 표시되지 않습니다.", empty: "링크를 준비 중입니다.", open: "새 탭에서 열림" }
  };

  function pickLang() {
    var q = params.get("lang");
    if (LANGS.indexOf(q) > -1) return q;
    try { var s = localStorage.getItem(STORE_KEY); if (LANGS.indexOf(s) > -1) return s; } catch (e) {}
    return "en"; // English by default
  }

  function t(v) {
    if (v == null) return "";
    if (typeof v === "string") return v;
    return v[lang] || v.en || "";
  }

  function safeUrl(u) {
    if (typeof u !== "string" || !u) return "";
    try {
      var url = new URL(u, location.href);
      return url.protocol === "https:" ? url.href : "";
    } catch (e) { return ""; }
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function byOrder(a, b) { return (a.order || 0) - (b.order || 0); }

  // live: enabled + valid https url. preview: also enabled items without url, marked pending.
  function visible(item) {
    if (item.enabled === false) return false;
    return !!safeUrl(item.url) || PREVIEW;
  }

  var idx = 1;
  function fade(el) { el.classList.add("fade"); el.style.setProperty("--i", idx++); return el; }

  function linkAttrs(item) {
    var href = safeUrl(item.url);
    if (!href) return 'role="link" aria-disabled="true" tabindex="0"';
    return 'href="' + esc(href) + '" target="_blank" rel="noopener noreferrer"';
  }

  function renderFeatured(root) {
    root.innerHTML = "";
    (data.featured || []).filter(visible).sort(byOrder).forEach(function (f) {
      var pending = !safeUrl(f.url);
      var img = safeUrl(f.image) || (f.image && !/^[a-z]+:/i.test(f.image) ? f.image : "");
      var el = document.createElement("div");
      el.innerHTML =
        '<a class="card' + (pending ? " pending" : "") + '" data-id="' + esc(f.id || "") + '" data-type="' + esc(f.type || "") + '" ' + linkAttrs(f) +
        ' aria-label="' + esc(t(f.kicker) + ": " + f.title) + '">' +
        (img ? '<img class="art" src="' + esc(img) + '" alt="" loading="lazy" decoding="async">' : '<div class="art gen"></div>') +
        '<span class="play">' + (f.type === "video" ? PLAY : WAVE) + "</span>" +
        '<div class="meta"><span class="kicker"><span class="dot"></span>' + esc(t(f.kicker)) + "</span>" +
        '<div class="title">' + esc(f.title || "") + "</div>" +
        '<div class="sub">' + esc(t(f.subtitle)) + (pending ? "<small>" + esc(UI[lang].pending) + "</small>" : "") + "</div></div></a>";
      root.appendChild(fade(el.firstChild));
    });
  }

  function renderSections(root) {
    root.innerHTML = "";
    (data.sections || []).slice().sort(byOrder).forEach(function (s) {
      var items = (s.links || []).filter(visible).sort(byOrder);
      if (!items.length) return;
      var sec = document.createElement("section");
      sec.className = "sec";
      sec.setAttribute("aria-label", t(s.title));
      var h = fade(document.createElement("h2"));
      h.textContent = t(s.title);
      var list = document.createElement("div");
      list.className = "links";
      items.forEach(function (l) {
        var pending = !safeUrl(l.url);
        var wrap = document.createElement("div");
        wrap.innerHTML =
          '<a class="btn' + (pending ? " pending" : "") + '" data-id="' + esc(l.id || "") + '" ' + linkAttrs(l) + ">" +
          '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
          (ICONS[l.icon] || ICONS.link) + "</svg>" +
          '<span class="label">' + esc(t(l.label)) + (pending ? "<small>" + esc(UI[lang].pending) + "</small>" : "") + "</span>" +
          ARROW + "</a>";
        list.appendChild(fade(wrap.firstChild));
      });
      sec.appendChild(h);
      sec.appendChild(list);
      root.appendChild(sec);
    });
  }

  var HEX = /^#[0-9a-fA-F]{6}$/;
  function applyTheme(th, site) {
    th = th || {};
    var root = document.documentElement.style;
    if (HEX.test(th.bg || "")) { root.setProperty("--bg", th.bg); }
    if (HEX.test(th.text || "")) { root.setProperty("--silver", th.text); }
    if (HEX.test(th.accent || "")) {
      root.setProperty("--emerald", th.accent);
      root.setProperty("--em-rgb", [1, 3, 5].map(function (i) { return parseInt(th.accent.substr(i, 2), 16); }).join(", "));
    }
    var img = th.bgImage ? (safeUrl(th.bgImage) || (/^assets\/[\w./-]+$/.test(th.bgImage) && th.bgImage.indexOf("..") < 0 ? th.bgImage : "")) : "";
    document.body.classList.toggle("has-bg-image", !!img);
    if (img) document.body.style.setProperty("--bg-image", 'url("' + img.replace(/["\\]/g, "") + '")');
    else document.body.style.removeProperty("--bg-image");
    document.body.classList.toggle("no-glow", th.glow === false);
    if (site && site.title) document.title = site.title;
  }

  // 선택 기능: 방문자·클릭 통계 (GoatCounter). 코드가 비어 있으면 외부 요청 0건.
  // 외부 스크립트를 불러오지 않고 이미지 요청 하나만 보냄 · 쿠키 없음 · 관리자 미리보기에서는 집계 안 함
  var counted = false;
  function gcCode() {
    var c = data && data.analytics && data.analytics.goatcounter;
    return (!PREVIEW && params.get("admin") !== "1" && /^[a-z0-9][a-z0-9-]{1,40}$/.test(c || "")) ? c : "";
  }
  function count(path, title, isEvent) {
    var c = gcCode();
    if (!c) return;
    var q = "p=" + encodeURIComponent(path) + "&t=" + encodeURIComponent(title || "") + (isEvent ? "&e=true" : "") +
            "&r=" + encodeURIComponent(document.referrer || "") + "&s=" + screen.width + "&rnd=" + Math.random().toString(36).slice(2);
    var img = new Image(); img.referrerPolicy = "strict-origin-when-cross-origin";
    img.src = "https://" + c + ".goatcounter.com/count?" + q;
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[data-id][href]");
    if (a) count("click-" + a.dataset.id, a.textContent.trim().slice(0, 60), true);
  });

  function render() {
    idx = 1;
    applyTheme(data.theme, data.site);
    document.documentElement.lang = lang;
    var p = data.profile || {};
    document.getElementById("name").textContent = p.name || "SILVER LAKE";
    document.getElementById("tagline").textContent = t(p.tagline);
    var artist = document.getElementById("artist");
    artist.textContent = p.artist || "";
    artist.hidden = !p.artist;
    if (p.avatar) document.getElementById("avatar").src = p.avatar;

    renderFeatured(document.getElementById("featured"));
    renderSections(document.getElementById("sections"));

    var any = document.querySelectorAll(".card, .btn").length > 0;
    var empty = document.getElementById("empty");
    empty.hidden = any;
    empty.textContent = UI[lang].empty;

    var foot = document.getElementById("footer");
    foot.textContent = t(data.footer);
    foot.style.setProperty("--i", idx);

    var bar = document.querySelector(".preview-bar");
    if (PREVIEW) {
      if (!bar) { bar = document.createElement("div"); bar.className = "preview-bar"; document.querySelector(".wrap").prepend(bar); }
      bar.textContent = UI[lang].preview;
    }

    document.querySelectorAll(".lang button").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.dataset.lang === lang));
    });
    if (!counted) { counted = true; count(location.pathname, document.title, false); }
  }

  function setLang(l) {
    if (LANGS.indexOf(l) < 0 || l === lang) return;
    lang = l;
    try { localStorage.setItem(STORE_KEY, l); } catch (e) {}
    render();
  }

  document.querySelectorAll(".lang button").forEach(function (b) {
    b.addEventListener("click", function () { setLang(b.dataset.lang); });
  });

  function start(json) { data = json; render(); }

  // Live preview for the LOCAL admin tool only: accepts data from a same-origin parent frame.
  // On the public site the admin is not deployed and framing is blocked (frame-ancestors 'none'),
  // so no page can ever be a same-origin parent here.
  if (params.get("admin") === "1" && window.parent !== window) {
    window.addEventListener("message", function (e) {
      if (e.origin !== location.origin || e.source !== window.parent) return;
      if (!e.data || e.data.type !== "sl-preview" || typeof e.data.data !== "object") return;
      if (e.data.lang && LANGS.indexOf(e.data.lang) > -1) lang = e.data.lang;
      start(e.data.data);
    });
    window.parent.postMessage({ type: "sl-ready" }, location.origin);
    return; // data comes from the editor, not links.json
  }

  if (window.__LINKS__) { start(window.__LINKS__); return; } // single-file preview build
  fetch("links.json", { cache: "no-cache" })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(start)
    .catch(function () {
      var e = document.getElementById("empty");
      e.hidden = false;
      e.textContent = "Could not load links.";
    });
})();
