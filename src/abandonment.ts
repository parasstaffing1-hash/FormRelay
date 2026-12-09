/**
 * Lightweight (~1.5 KB) embeddable partial-submission / abandonment recovery script.
 *
 * Usage on any custom HTML, Next.js, or Webflow site:
 *   <script defer src="https://forms.yourdomain.com/assets/abandon.js"></script>
 *   <form action="https://forms.yourdomain.com/f/YOUR_FORM_ID" data-formrelay-abandon="YOUR_FORM_ID">
 *
 * If a visitor types a work email and closes or navigates away without submitting,
 * the script sends a single `navigator.sendBeacon` to `/f/:id/abandon` so the lead
 * is captured as `status = 'abandoned'` and can trigger a recovery workflow.
 */
export const ABANDON_CLIENT_JS = `(function(){
  if (typeof window === "undefined" || !navigator.sendBeacon) return;
  function attach(form) {
    var formId = form.getAttribute("data-formrelay-abandon");
    if (!formId || form.__frAbandonBound) return;
    form.__frAbandonBound = true;
    var submitted = false;
    var sent = false;
    var action = form.getAttribute("action") || "";
    var base = action ? action.replace(/\\/f\\/[^/]+.*$/, "") : "";
    var endpoint = base + "/f/" + encodeURIComponent(formId) + "/abandon";

    form.addEventListener("submit", function(){ submitted = true; });

    function collect() {
      var fd = new FormData(form);
      var out = {};
      fd.forEach(function(v, k){
        if (typeof v === "string" && !k.startsWith("_") && !/pass|card|cvv|ssn/i.test(k)) {
          if (v.trim()) out[k] = v.trim().slice(0, 500);
        }
      });
      return out;
    }

    function sendIfLead() {
      if (submitted || sent) return;
      var data = collect();
      var email = data.email || data.work_email || data.Email || "";
      if (!email || !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) return;
      sent = true;
      try {
        var blob = new Blob([JSON.stringify(data)], { type: "application/json" });
        navigator.sendBeacon(endpoint, blob);
      } catch (_) {}
    }

    window.addEventListener("pagehide", sendIfLead);
    document.addEventListener("visibilitychange", function(){
      if (document.visibilityState === "hidden") sendIfLead();
    });
  }

  function scan() {
    document.querySelectorAll("form[data-formrelay-abandon]").forEach(attach);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", scan);
  else scan();
})();`;
