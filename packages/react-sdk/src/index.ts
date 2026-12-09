/**
 * @formrelay/react — Zero-dependency React & Next.js SDK for FormRelay.
 *
 * Features:
 *  - Drop-in replacement for `@formspree/react` (`useFormRelay` hook)
 *  - Supports Formspree-compatible control fields (`_replyto`, `_subject`, `_gotcha`, `_next`)
 *  - Optional partial-submission abandonment beacon (`captureAbandonment: true`)
 *  - Clean TypeScript state machine (`submitting`, `succeeded`, `errors`, `submissionId`)
 */

import { useState, useCallback, useEffect, useRef } from "react";

export type FormRelayOptions = {
  /** Base URL of your FormRelay deployment, e.g. "https://forms.yourdomain.com". */
  endpoint: string;
  /** Send an abandonment beacon if the user types an email and leaves without submitting. */
  captureAbandonment?: boolean;
  /** Optional extra metadata merged into every submission (e.g., UTM params, plan). */
  extraData?: Record<string, string>;
  /** Custom headers (e.g., Idempotency-Key). */
  headers?: Record<string, string>;
};

export type FormRelayState = {
  submitting: boolean;
  succeeded: boolean;
  errors: string[];
  submissionId: number | null;
  status: "idle" | "submitting" | "succeeded" | "error";
};

export function useFormRelay(formId: string, options: FormRelayOptions) {
  const [state, setState] = useState<FormRelayState>({
    submitting: false,
    succeeded: false,
    errors: [],
    submissionId: null,
    status: "idle",
  });

  const draftRef = useRef<Record<string, string>>({});
  const submittedRef = useRef(false);
  const beaconSentRef = useRef(false);

  const base = options.endpoint.replace(/\/+$/, "");
  const submitUrl = `${base}/f/${encodeURIComponent(formId)}`;
  const abandonUrl = `${base}/f/${encodeURIComponent(formId)}/abandon`;

  /** Call on input change/blur to feed optional abandonment capture. */
  const trackField = useCallback((name: string, value: string) => {
    if (!name.startsWith("_") && !/pass|card|cvv|ssn/i.test(name)) {
      draftRef.current[name] = value.slice(0, 500);
    }
  }, []);

  useEffect(() => {
    if (!options.captureAbandonment || typeof window === "undefined" || !navigator.sendBeacon) return;
    const sendBeaconIfLead = () => {
      if (submittedRef.current || beaconSentRef.current) return;
      const email = draftRef.current.email || draftRef.current.work_email || "";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return;
      beaconSentRef.current = true;
      const blob = new Blob([JSON.stringify({ ...options.extraData, ...draftRef.current })], {
        type: "application/json",
      });
      navigator.sendBeacon(abandonUrl, blob);
    };
    window.addEventListener("pagehide", sendBeaconIfLead);
    return () => window.removeEventListener("pagehide", sendBeaconIfLead);
  }, [abandonUrl, options.captureAbandonment, options.extraData]);

  const handleSubmit = useCallback(
    async (eventOrPayload: { preventDefault?: () => void; currentTarget?: HTMLFormElement } | Record<string, string>) => {
      let body: Record<string, string>;
      if ("preventDefault" in eventOrPayload && typeof eventOrPayload.preventDefault === "function") {
        eventOrPayload.preventDefault();
        const formEl = eventOrPayload.currentTarget;
        const fd = formEl ? new FormData(formEl) : new FormData();
        body = { ...(options.extraData ?? {}) };
        fd.forEach((v, k) => {
          if (typeof v === "string") body[k] = v;
        });
      } else {
        body = { ...(options.extraData ?? {}), ...(eventOrPayload as Record<string, string>) };
      }

      setState({ submitting: true, succeeded: false, errors: [], submissionId: null, status: "submitting" });
      try {
        const res = await fetch(submitUrl, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            Accept: "application/json",
            ...(options.headers ?? {}),
          },
          body: JSON.stringify(body),
        });
        const payload = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          id?: number;
          error?: string;
          errors?: string[];
        };
        if (!res.ok || payload.ok === false) {
          const errs = payload.errors ?? [payload.error || `Submission failed (HTTP ${res.status})`];
          setState({ submitting: false, succeeded: false, errors: errs, submissionId: null, status: "error" });
          return { ok: false, errors: errs };
        }
        submittedRef.current = true;
        const submissionId = typeof payload.id === "number" ? payload.id : null;
        setState({ submitting: false, succeeded: true, errors: [], submissionId, status: "succeeded" });
        return { ok: true, submissionId };
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Network error";
        setState({ submitting: false, succeeded: false, errors: [msg], submissionId: null, status: "error" });
        return { ok: false, errors: [msg] };
      }
    },
    [options.extraData, options.headers, submitUrl]
  );

  const reset = useCallback(() => {
    submittedRef.current = false;
    beaconSentRef.current = false;
    draftRef.current = {};
    setState({ submitting: false, succeeded: false, errors: [], submissionId: null, status: "idle" });
  }, []);

  return { state, handleSubmit, trackField, reset };
}
