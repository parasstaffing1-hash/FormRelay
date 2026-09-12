declare global {
  interface Window {
    frToast?: (msg: string, icon?: string) => void;
    frOpenPal?: () => void;
  }
}

/**
 * Delegated replacements for what used to be inline `on*=` attributes. Keeping these
 * out of the markup is what lets the CSP drop `'unsafe-inline'` from script-src.
 *
 * Markup contract:
 *   <form data-confirm="Message">          confirm() before submitting
 *   <select data-autosubmit>               submit the owning form on change
 *   <input data-check-all="<selector>">    mirror this checkbox onto every match
 *   <form data-require-checked="<sel>" data-require-message="...">
 *                                          block submit unless one match is checked
 *   <button data-print>                    open the browser print dialog
 *   <button data-copy-link="<url>">        copy a URL to the clipboard (public pages)
 */
export const GUARDS_JS = String.raw`
(function () {
  "use strict";

  document.addEventListener("submit", function (e) {
    var form = e.target;
    if (!form || form.nodeName !== "FORM") return;

    var message = form.getAttribute("data-confirm");
    if (message && !confirm(message)) { e.preventDefault(); return; }

    var requireSel = form.getAttribute("data-require-checked");
    if (requireSel && document.querySelectorAll(requireSel + ":checked").length === 0) {
      e.preventDefault();
      alert(form.getAttribute("data-require-message") || "Select at least one item.");
    }
  });

  document.addEventListener("change", function (e) {
    var el = e.target;
    if (!el || !el.getAttribute) return;

    if (el.hasAttribute("data-autosubmit") && el.form) { el.form.submit(); return; }

    var checkAll = el.getAttribute("data-check-all");
    if (checkAll) {
      document.querySelectorAll(checkAll).forEach(function (box) { box.checked = el.checked; });
    }
  });

  document.addEventListener("click", function (e) {
    if (!e.target || !e.target.closest) return;

    if (e.target.closest("[data-print]")) { e.preventDefault(); window.print(); }

    /* Deliberately not [data-copy]: that one belongs to the admin client, and the two
       scripts are concatenated on admin pages. */
    var copy = e.target.closest("[data-copy-link]");
    if (copy) {
      e.preventDefault();
      var text = copy.getAttribute("data-copy-link") || "";

      /* execCommand is the fallback, not the afterthought: navigator.clipboard is
         undefined outside a secure context, and a self-hosted FormRelay reached over
         plain HTTP on a LAN address is exactly that. */
      function legacyCopy() {
        try {
          var ta = document.createElement("textarea");
          ta.value = text;
          ta.setAttribute("readonly", "");
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.select();
          var ok = document.execCommand("copy");
          document.body.removeChild(ta);
          return ok;
        } catch (err) { return false; }
      }

      function report(ok) {
        var was = copy.getAttribute("data-copy-label") || copy.textContent;
        copy.setAttribute("data-copy-label", was);
        /* On failure the link is selected instead, so the user can still copy it. */
        if (!ok) {
          var link = document.querySelector(".pub-receipt-link");
          if (link && window.getSelection) {
            var range = document.createRange();
            range.selectNodeContents(link);
            var sel = window.getSelection();
            sel.removeAllRanges();
            sel.addRange(range);
          }
        }
        copy.textContent = ok ? "Copied" : "Press Ctrl+C";
        setTimeout(function () { copy.textContent = was; }, 2000);
      }

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(
          function () { report(true); },
          function () { report(legacyCopy()); }
        );
      } else {
        report(legacyCopy());
      }
    }
  });
})();
`;

export const CLIENT_JS = String.raw`
(function () {
  "use strict";

  var docEl = document.documentElement;
  var rootStyle = null;

  /* ---------- motion plumbing ----------
     Durations are read back out of the token layer rather than restated here. That
     is what keeps the JS honest under prefers-reduced-motion: the media query in
     tokens.ts collapses every duration to 1ms, and every timeout below shrinks with
     it, so nothing is left waiting on an animation that is already over. */
  function ms(name, fallback) {
    try {
      if (!rootStyle) rootStyle = getComputedStyle(docEl);
      var v = (rootStyle.getPropertyValue(name) || "").trim();
      if (!v) return fallback;
      var n = parseFloat(v);
      if (isNaN(n)) return fallback;
      return v.indexOf("ms") > -1 ? n : n * 1000;
    } catch (e) { return fallback; }
  }
  /* A little slack past the animation so the class is cleared after the last frame
     has painted, never on top of it. */
  function exitMs() { return ms("--motion-fast", 120) + 40; }

  /* Restarts a CSS animation on an element whose display is already visible. */
  function reflow(el) { try { void el.offsetWidth; } catch (e) {} }

  /* ---------- entrance: opt in, never opt out ----------
     Every first-paint animation in the stylesheet hangs off this class. If this
     script fails to load or is switched off, the page renders fully visible and
     nothing below ever runs. */
  docEl.classList.add("motion-ready");

  /* The stagger delay rule lives here rather than in styles.ts because the custom
     property it reads is written by the loop further down: there is no such thing as
     a staggered entrance without this script, so the rule that needs it travels with
     it. Kept as a longhand so it is not outranked by the component rules. */
  try {
    var staggerStyle = document.createElement("style");
    staggerStyle.textContent =
      ".fr-stg { animation-delay: calc(var(--fr-i, 0) * var(--motion-stagger)); }";
    (document.head || docEl).appendChild(staggerStyle);
  } catch (e) {}

  /* Tag page content with its position in the group it belongs to. Indices restart
     per parent, so a table's rows and a grid's cards each read as their own
     sequence, and they are capped so a long list does not turn into a slow reveal. */
  var STAGGER_SEL = ".card, .list-item, .stat, .setsec, .tbl tbody tr";
  var STAGGER_MAX = 9;
  function markStagger(root) {
    try {
      if (!root) return;
      var nodes = root.querySelectorAll(STAGGER_SEL);
      for (var i = 0; i < nodes.length; i++) {
        var el = nodes[i];
        /* A card and the rows inside it must not both animate, or the rows drift
           against a parent that is still moving. First one in document order wins. */
        var anc = el.parentNode, nested = false;
        while (anc && anc !== root) {
          if (anc.classList && anc.classList.contains("fr-stg")) { nested = true; break; }
          anc = anc.parentNode;
        }
        if (nested) continue;
        var p = el.parentNode;
        if (!p) continue;
        var n = p.frStaggerN || 0;
        p.frStaggerN = n + 1;
        el.style.setProperty("--fr-i", String(n > STAGGER_MAX ? STAGGER_MAX : n));
        el.classList.add("fr-stg");
      }
    } catch (e) {}
  }
  /* Run now, not on DOMContentLoaded: this script is deferred, so the document is
     already parsed and this is the last moment before first paint. */
  markStagger(document.querySelector(".page"));

  /* ---------- toasts ---------- */
  var toastWrap = null;
  function toast(msg, icon) {
    if (!toastWrap) {
      toastWrap = document.createElement("div");
      toastWrap.className = "toasts";
      document.body.appendChild(toastWrap);
    }
    var el = document.createElement("div");
    el.className = "toast";
    el.textContent = (icon ? icon + "  " : "") + msg;
    toastWrap.appendChild(el);
    /* 2400ms is a reading duration, not a motion duration, so it stays a literal.
       The exit is the token. */
    setTimeout(function () {
      el.classList.add("is-leaving");
      setTimeout(function () { el.remove(); }, ms("--motion", 180) + 40);
    }, 2400);
  }

  /* ---------- copy buttons ---------- */
  function wireCopy(root) {
    root.querySelectorAll("[data-copy]").forEach(function (btn) {
      if (btn.__frCopy) return;
      btn.__frCopy = true;
      btn.addEventListener("click", function () {
        var text = btn.getAttribute("data-copy") || "";
        function done() {
          var prev = btn.getAttribute("data-copy-label") || btn.innerHTML;
          btn.setAttribute("data-copy-label", prev);
          btn.classList.add("copy-btn-done");
          btn.innerHTML = "&#10003; Copied";
          toast("Copied to clipboard");
          setTimeout(function () { btn.innerHTML = prev; btn.classList.remove("copy-btn-done"); }, 1400);
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done);
        } else {
          var ta = document.createElement("textarea");
          ta.value = text; document.body.appendChild(ta); ta.select();
          try { document.execCommand("copy"); } catch (e) {}
          ta.remove(); done();
        }
      });
    });
  }

  /* ---------- menus (details) ----------
     The trigger stays a <details>, so the menu still opens with this script absent.
     What the script adds is the exit: <details> hides its content the instant the
     open attribute goes, so the attribute has to survive until the closing animation
     has played. */
  function placeMenu(d) {
    try {
      d.classList.remove("menu-up");
      d.classList.remove("menu-left");
      var pop = d.querySelector(".menu-pop");
      if (!pop) return;
      var r = pop.getBoundingClientRect();
      var vh = window.innerHeight || docEl.clientHeight;
      /* Flip above the trigger only when there is actually room up there. */
      if (r.bottom > vh - 8 && r.top > r.height + 16) d.classList.add("menu-up");
      if (r.left < 8) d.classList.add("menu-left");
    } catch (e) {}
  }

  function closeMenu(d) {
    if (!d || !d.hasAttribute("open") || d.frClosing) return;
    d.frClosing = true;
    d.classList.add("is-closing");
    setTimeout(function () {
      d.classList.remove("is-closing");
      d.classList.remove("menu-up");
      d.classList.remove("menu-left");
      d.removeAttribute("open");
      d.frClosing = false;
    }, exitMs());
  }

  /* toggle does not bubble, so this listens in the capture phase. */
  document.addEventListener("toggle", function (e) {
    var d = e.target;
    if (!d || !d.classList || !d.classList.contains("menu")) return;
    if (d.hasAttribute("open")) placeMenu(d);
  }, true);

  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || !t.closest) return;

    /* Pressing the trigger of an already-open menu: take the close over from the
       browser so the exit gets its frames. */
    var summary = t.closest("details.menu > summary");
    if (summary && summary.parentNode.hasAttribute("open")) {
      e.preventDefault();
      closeMenu(summary.parentNode);
    }

    document.querySelectorAll("details.menu[open]").forEach(function (d) {
      if (!d.contains(t)) closeMenu(d);
    });
    var pop = t.closest(".menu-pop");
    if (pop && t.closest("a,button")) {
      var owner = pop.closest("details.menu");
      if (owner) closeMenu(owner);
    }
  });

  /* ---------- modals ---------- */
  function openModal(sel) {
    var m = typeof sel === "string" ? document.querySelector(sel) : sel;
    if (!m) return;
    if (m.frExit) { clearTimeout(m.frExit); m.frExit = 0; }
    /* Reopening mid-exit: drop back to display:none for a frame so the entrance
       animation actually restarts instead of snapping to its end state. */
    if (m.classList.contains("is-closing")) {
      m.classList.remove("is-closing");
      m.style.display = "none";
      reflow(m);
    }
    m.style.display = "flex";
    var focusable = m.querySelector("input, select, textarea, button.btn-primary");
    if (focusable) setTimeout(function(){ focusable.focus(); }, 30);
  }
  function closeModal(el) {
    if (!el || !el.classList || el.classList.contains("is-closing")) return;
    if (el.style.display === "none") return;
    el.classList.add("is-closing");
    el.frExit = setTimeout(function () {
      el.style.display = "none";
      el.classList.remove("is-closing");
      el.frExit = 0;
    }, exitMs());
  }
  document.addEventListener("click", function (e) {
    var opener = e.target.closest("[data-modal]");
    if (opener) { e.preventDefault(); openModal(opener.getAttribute("data-modal")); return; }
    if (e.target.classList && e.target.classList.contains("overlay")) closeModal(e.target);
    if (e.target.closest("[data-close-modal]")) closeModal(e.target.closest(".overlay"));
  });

  /* ---------- theme ---------- */
  document.addEventListener("click", function (e) {
    if (!e.target.closest("[data-toggle-theme]")) return;
    var next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try { localStorage.setItem("fr.theme", next); } catch (err) {}
  });

  /* ---------- sidebar ---------- */
  var shell = document.querySelector(".shell");
  function toggleRail() {
    if (!shell) return;
    shell.classList.toggle("rail");
    /* The rail changes the sidebar's width with no transition, so the pill is
       re-measured without one either. Sliding it while the container resizes reads
       as a glitch, not as motion. */
    resetIndicator(true);
    try { localStorage.setItem("fr.rail", shell.classList.contains("rail") ? "1" : "0"); } catch (e) {}
  }
  try { if (localStorage.getItem("fr.rail") === "1" && window.innerWidth > 900) shell && shell.classList.add("rail"); } catch (e) {}
  document.addEventListener("click", function (e) {
    if (e.target.closest("[data-toggle-rail]")) toggleRail();
    if (e.target.closest("[data-toggle-drawer]")) document.body.classList.toggle("drawer-open");
  });

  /* ---------- sidebar active indicator ----------
     One pill behind the nav rows that slides rather than being repainted in place.
     Geometry is measured and assigned (left / width / height); only transform and
     opacity are ever animated, so moving it costs nothing in layout. The active row
     keeps its own background in CSS until this runs, which is what makes the nav
     correct with the script absent. */
  var nav = document.querySelector(".sidebar .nav");
  var navInd = null;
  var navActive = null;

  function moveIndicator(item, preview, instant) {
    if (!navInd || !nav || !item) return;
    try {
      var nr = nav.getBoundingClientRect();
      var ir = item.getBoundingClientRect();
      if (!ir.height) { navInd.classList.remove("on"); return; }
      if (instant) navInd.style.transition = "none";
      navInd.style.left = (ir.left - nr.left + nav.scrollLeft) + "px";
      navInd.style.width = ir.width + "px";
      navInd.style.height = ir.height + "px";
      navInd.style.transform = "translate3d(0, " + (ir.top - nr.top + nav.scrollTop) + "px, 0)";
      if (instant) { reflow(navInd); navInd.style.transition = ""; }
      if (preview) navInd.classList.add("preview"); else navInd.classList.remove("preview");
      navInd.classList.add("on");
    } catch (e) {}
  }

  function resetIndicator(instant) {
    if (!navInd) return;
    if (navActive) moveIndicator(navActive, false, instant);
    else navInd.classList.remove("on");
  }

  function hoverIndicator(e) {
    if (!e.target || !e.target.closest) return;
    var it = e.target.closest(".sitem");
    if (it && nav.contains(it)) moveIndicator(it, it !== navActive, false);
  }

  if (nav) {
    try {
      navActive = nav.querySelector(".sitem.active");
      navInd = document.createElement("div");
      navInd.className = "nav-indicator";
      navInd.setAttribute("aria-hidden", "true");
      nav.insertBefore(navInd, nav.firstChild);
      nav.classList.add("has-indicator");
      /* Land it in place on first paint, then let opacity carry it in. Sliding down
         from the top of the nav on every page load would be motion for its own sake. */
      resetIndicator(true);

      nav.addEventListener("mouseover", hoverIndicator);
      nav.addEventListener("focusin", hoverIndicator);
      nav.addEventListener("mouseleave", function () { resetIndicator(false); });
      nav.addEventListener("focusout", function () { resetIndicator(false); });
      window.addEventListener("resize", function () { resetIndicator(true); });
      window.addEventListener("load", function () { resetIndicator(true); });
    } catch (e) { navInd = null; }
  }

  /* ---------- snippet tabs ---------- */
  document.addEventListener("click", function (e) {
    var tab = e.target.closest(".snippet-tabs .st");
    if (!tab) return;
    var group = tab.closest("[data-snippet-group]") || document;
    group.querySelectorAll(".snippet-tabs .st").forEach(function (t) { t.classList.remove("active"); });
    tab.classList.add("active");
    group.querySelectorAll("[data-snippet-pane]").forEach(function (p) {
      p.hidden = p.getAttribute("data-snippet-pane") !== tab.getAttribute("data-snippet");
    });
  });

  /* ---------- sidebar indicator ----------
     The stylesheet has the pill; this gives it its geometry. Width/height/left are
     measured and written once per move, never transitioned -- only the transform and
     opacity animate, so a move never costs a layout. Created in JS rather than shipped
     in the markup because without this script there is nothing to position it, and an
     unpositioned pill parked at 0,0 would be worse than no pill at all. */
  (function () {
    var nav = document.querySelector(".nav");
    if (!nav) return;
    var ink = document.createElement("span");
    ink.className = "nav-indicator";
    nav.insertBefore(ink, nav.firstChild);
    nav.classList.add("has-indicator");

    var navRect = null;
    function moveTo(item, preview) {
      if (!item) { ink.classList.remove("on"); return; }
      if (!navRect) navRect = nav.getBoundingClientRect();
      var r = item.getBoundingClientRect();
      ink.style.width = r.width + "px";
      ink.style.height = r.height + "px";
      ink.style.transform = "translate3d(" + (r.left - navRect.left) + "px," + (r.top - navRect.top) + "px,0)";
      ink.classList.toggle("preview", !!preview);
      ink.classList.add("on");
    }
    function activeItem() { return nav.querySelector(".sitem.active"); }
    function home() { moveTo(activeItem(), false); }

    /* First placement skips the transition, or the pill slides in from the corner
       on every page load. */
    ink.style.transition = "none";
    home();
    /* Two frames: one to paint at the target, one before transitions are allowed. */
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () { ink.style.transition = ""; });
    });

    nav.addEventListener("mouseover", function (e) {
      var item = e.target.closest ? e.target.closest(".sitem") : null;
      if (item) moveTo(item, !item.classList.contains("active"));
    });
    nav.addEventListener("mouseleave", home);
    /* Keyboard users get the same feedback as the mouse. */
    nav.addEventListener("focusin", function (e) {
      var item = e.target.closest ? e.target.closest(".sitem") : null;
      if (item) moveTo(item, !item.classList.contains("active"));
    });
    nav.addEventListener("focusout", home);

    window.addEventListener("resize", function () { navRect = null; home(); }, { passive: true });
    /* Collapsing the rail changes every row's width. */
    document.addEventListener("click", function (e) {
      if (e.target.closest && e.target.closest("[data-toggle-rail]")) {
        setTimeout(function () { navRect = null; home(); }, ms("--motion-slow", 240) + 30);
      }
    });
  })();

  /* ---------- command palette ---------- */
  var pal, palInput, palList, palItems = [], palSel = 0, palOpen = false;
  var COMMANDS = [];
  function collectCommands() {
    var data = document.getElementById("pal-commands");
    if (!data) return;
    try { COMMANDS = JSON.parse(data.textContent || "[]"); } catch (e) { COMMANDS = []; }
  }
  /* stagger is true only while the palette is opening. Re-cascading the list on every
     keystroke would make filtering feel slower than it is, which is the one thing a
     command palette is not allowed to do. */
  function renderPal(q, stagger) {
    q = (q || "").toLowerCase();
    palList.innerHTML = "";
    palItems = [];
    /* The cascade is a property of this render, not of the list, so the class is
       set per call. Left on, it would re-fire on every keystroke. */
    palList.classList.toggle("is-entering", !!stagger);
    COMMANDS.forEach(function (cmd) {
      if (q && (cmd.label + " " + (cmd.keywords || "")).toLowerCase().indexOf(q) === -1) return;
      var a = document.createElement("a");
      a.href = cmd.href;
      a.className = stagger ? "pal-it fr-stg" : "pal-it";
      if (stagger) {
        /* Capped: past the eighth row the cascade is no longer legible, it is just
           a wait before the list is usable. */
        var n = palItems.length;
        a.style.setProperty("--fr-i", String(n > 8 ? 8 : n));
      }
      a.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' + cmd.icon + '"/></svg><span>' + cmd.label + "</span>";
      a.addEventListener("click", function(){ closePal(); });
      palList.appendChild(a);
      palItems.push(a);
    });
    if (!palItems.length) {
      var empty = document.createElement("div");
      empty.className = "pal-empty";
      empty.textContent = "No results";
      palList.appendChild(empty);
    }
    palSel = 0;
    updateSel();
  }
  function updateSel() {
    palItems.forEach(function (it, i) { it.classList.toggle("sel", i === palSel); });
    if (palItems[palSel]) palItems[palSel].scrollIntoView({ block: "nearest" });
  }
  function openPal() {
    if (!pal) return;
    if (pal.frExit) { clearTimeout(pal.frExit); pal.frExit = 0; }
    /* Reopening mid-exit: drop to display:none for a frame so the entrance
       animation restarts rather than snapping to its end state. */
    if (pal.classList.contains("is-closing")) {
      pal.classList.remove("is-closing");
      pal.style.display = "none";
      reflow(pal);
    }
    pal.style.display = "flex";
    palInput.value = "";
    renderPal("", true);
    palOpen = true;
    setTimeout(function(){ palInput.focus(); }, 20);
  }
  function closePal() {
    if (!pal || !palOpen) return;
    palOpen = false;
    pal.classList.add("is-closing");
    pal.frExit = setTimeout(function () {
      pal.style.display = "none";
      pal.classList.remove("is-closing");
      pal.frExit = 0;
    }, exitMs());
  }

  document.addEventListener("DOMContentLoaded", function () {
    collectCommands();
    wireCopy(document);

    var flash = document.body.getAttribute("data-toast");
    if (flash) {
      toast(flash, "\u2713");
      try { history.replaceState(null, "", location.pathname + location.search.replace(/([?&])msg=[^&]*&?/, "$1").replace(/[?&]$/, "")); } catch (e) {}
    }

    pal = document.createElement("div");
    pal.className = "pal-overlay";
    pal.style.display = "none";
    pal.innerHTML =
      '<div class="pal" role="dialog" aria-label="Command palette">' +
      '<input class="pal-input" placeholder="Type a command or search..." aria-label="Search commands">' +
      '<div class="pal-list"></div>' +
      '<div class="pal-foot"><span><kbd>\u2191\u2193</kbd> navigate</span><span><kbd>\u21B5</kbd> open</span><span><kbd>esc</kbd> close</span></div>' +
      "</div>";
    document.body.appendChild(pal);
    palInput = pal.querySelector(".pal-input");
    palList = pal.querySelector(".pal-list");

    pal.addEventListener("mousedown", function (e) { if (e.target === pal) closePal(); });
    palInput.addEventListener("input", function () { renderPal(palInput.value); });
    palInput.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); palSel = Math.min(palSel + 1, palItems.length - 1); updateSel(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); palSel = Math.max(palSel - 1, 0); updateSel(); }
      else if (e.key === "Enter") { var it = palItems[palSel]; if (it) { closePal(); location.href = it.href; } }
    });

    document.addEventListener("keydown", function (e) {
      if ((e.metaKey || e.ctrlKey) && (e.key === "k" || e.key === "K")) {
        e.preventDefault();
        /* palOpen, not the computed display: mid-exit the element is still
           display:flex, and the shortcut should reopen rather than no-op. */
        if (palOpen) closePal(); else openPal();
      } else if (e.key === "Escape") {
        closePal();
        document.querySelectorAll(".overlay[style*='flex']").forEach(closeModal);
      }
    });
  });

  /* ---------- navigation loader ----------
     A server-rendered app has a real gap between clicking a link and the next page
     painting, and nothing on screen acknowledges the click. This fills it.

     Built and torn down per navigation rather than parked in the DOM: the smoke is
     three blurred elements on infinite animations, which is a fair price for a few
     hundred milliseconds and a silly one for an idle tab. */
  var loadingEl = null, loadingTimer = 0;

  function showLoading() {
    if (loadingEl) return;
    loadingEl = document.createElement("div");
    loadingEl.className = "fr-loading";
    loadingEl.setAttribute("role", "status");
    loadingEl.setAttribute("aria-live", "polite");
    loadingEl.innerHTML =
      '<div class="loader">' +
        '<div class="cup">' +
          '<div class="cup-handle"></div>' +
          '<div class="smoke one"></div><div class="smoke two"></div><div class="smoke three"></div>' +
        "</div>" +
        '<span class="load">loading</span>' +
      "</div>";
    document.body.appendChild(loadingEl);

    /* A navigation can be cancelled -- a beforeunload prompt, a download, a target
       the server answers with 204. Without this the overlay would sit there forever
       over a page that never went anywhere. */
    loadingTimer = window.setTimeout(hideLoading, 8000);
  }

  function hideLoading() {
    if (loadingTimer) { window.clearTimeout(loadingTimer); loadingTimer = 0; }
    if (loadingEl) { loadingEl.remove(); loadingEl = null; }
  }

  /* Only for navigations this document is actually leaving on. A new tab, a download,
     a modified click and an in-page anchor all stay put, so none of them should flash
     a loader. */
  function isPlainNavigation(a, e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;
    if (a.hasAttribute("download") || (a.target && a.target !== "_self")) return false;
    var href = a.getAttribute("href") || "";
    if (!href || href.charAt(0) === "#" || /^(mailto|tel|javascript):/i.test(href)) return false;
    var url;
    try { url = new URL(a.href, location.href); } catch (err) { return false; }
    if (url.origin !== location.origin) return false;
    /* Same page, different hash: the browser scrolls, it does not navigate. */
    return !(url.pathname === location.pathname && url.search === location.search && url.hash);
  }

  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
    if (a && isPlainNavigation(a, e)) showLoading();
  });

  document.addEventListener("submit", function (e) {
    var form = e.target;
    if (!form || form.nodeName !== "FORM" || e.defaultPrevented) return;
    if (form.getAttribute("target") && form.getAttribute("target") !== "_self") return;
    showLoading();
  });

  /* pageshow rather than load: it also fires when the browser restores this page from
     the back/forward cache, where the overlay would otherwise come back with it. */
  window.addEventListener("pageshow", hideLoading);
  window.addEventListener("pagehide", hideLoading);

  window.frToast = toast;
  window.frOpenPal = openPal;
})();
`;

export const CLIENT_JS_WITH_GUARDS = CLIENT_JS + GUARDS_JS;
