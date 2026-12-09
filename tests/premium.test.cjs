const test = require("node:test");
const assert = require("node:assert/strict");

const encryption = require("../.test-build/encryption.js");
const enrichment = require("../.test-build/enrichment.js");
const billing = require("../.test-build/billing.js");
const integrations = require("../.test-build/integrations.js");
const email = require("../.test-build/email.js");
const queue = require("../.test-build/queue.js");
const synthetic = require("../.test-build/synthetic.js");

/* ---------- 1. Field-level AES-256-GCM envelope encryption ---------- */

test("wraps and unwraps a workspace DEK and rejects wrong workspace or secret", async () => {
  const dek = encryption.generateWorkspaceDek();
  assert.equal(dek.byteLength, 32);
  const master = "super-secret-master-key-for-tests-2026";
  const wrapped = await encryption.wrapWorkspaceDek(dek, master, "ws_alpha");
  assert.ok(wrapped.startsWith("enc:v1:"));

  const unwrapped = await encryption.unwrapWorkspaceDek(wrapped, master, "ws_alpha");
  assert.deepEqual(Array.from(unwrapped), Array.from(dek));

  await assert.rejects(() => encryption.unwrapWorkspaceDek(wrapped, master, "ws_other"));
  await assert.rejects(() => encryption.unwrapWorkspaceDek(wrapped, "different-master-secret-key", "ws_alpha"));
});

test("encrypts selected PII fields while leaving non-sensitive fields readable", async () => {
  const dek = encryption.generateWorkspaceDek();
  const payload = { email: "patient@clinic.org", ssn: "123-45-6789", topic: "Appointment", _replyto: "patient@clinic.org" };
  const encrypted = await encryption.encryptSubmissionFields(payload, ["ssn", "email"], dek, "frm_hipaa");

  assert.ok(encryption.isEncryptedValue(encrypted.ssn));
  assert.ok(encryption.isEncryptedValue(encrypted.email));
  assert.equal(encrypted.topic, "Appointment");
  assert.equal(encrypted._replyto, "patient@clinic.org");

  const decrypted = await encryption.decryptSubmissionFields(encrypted, dek, "frm_hipaa");
  assert.deepEqual(decrypted, payload);

  // AAD mismatch (different formId) must fail decryption
  await assert.rejects(() => encryption.decryptSubmissionFields(encrypted, dek, "frm_other"));
});

/* ---------- 2. Zero-PII Email Mode ---------- */

test("zero-PII email mode withholds all field values and links to secure view", async () => {
  let captured = null;
  const origFetch = globalThis.fetch;
  globalThis.fetch = async (_url, init) => {
    captured = JSON.parse(init.body);
    return new Response(JSON.stringify({ id: "msg_zero_pii" }), { status: 200 });
  };
  try {
    const outcome = await email.sendNotification(
      { RESEND_API_KEY: "re_test", MAIL_FROM: "FormRelay <forms@example.com>" },
      { id: "frm_1", name: "Patient Intake", notify_email: "ops@clinic.org", zero_pii_email: 1 },
      { email: "alice@example.com", diagnosis: "Sensitive PHI value" },
      42,
      { viewUrl: "https://forms.example.com/admin/submissions/42" }
    );
    assert.equal(outcome.sent, true);
    assert.ok(captured.html.includes("View encrypted submission securely"));
    assert.ok(!captured.html.includes("Sensitive PHI value"));
    assert.ok(!captured.text.includes("Sensitive PHI value"));
    assert.equal(captured.reply_to, undefined);
  } finally {
    globalThis.fetch = origFetch;
  }
});

/* ---------- 3. B2B Enrichment, AI Qualification & Native CRM Mappers ---------- */

test("extractBusinessDomain ignores free and disposable emails", () => {
  assert.equal(enrichment.extractBusinessDomain("ceo@acme.io"), "acme.io");
  assert.equal(enrichment.extractBusinessDomain("user@gmail.com"), null);
  assert.equal(enrichment.extractBusinessDomain("spam@mailinator.com"), null);
  assert.equal(enrichment.extractBusinessDomain("not-an-email"), null);
});

test("heuristicQualify scores enterprise intent high and flags spam", async () => {
  const enterprise = await enrichment.enrichAndQualifySubmission(
    {},
    "Demo Request",
    { email: "vp@acme.io", message: "Looking for enterprise HIPAA BAA and SSO pricing for 100 seats" }
  );
  assert.equal(enterprise.domain, "acme.io");
  assert.equal(enterprise.qualification.intent, "enterprise");
  assert.ok(enterprise.qualification.icpScore >= 70);
  assert.equal(enterprise.qualification.isSpam, false);

  const spam = await enrichment.enrichAndQualifySubmission(
    {},
    "Contact",
    { email: "bot@gmail.com", message: "Buy cheap SEO backlinks and crypto airdrop now" }
  );
  assert.equal(spam.qualification.isSpam, true);
  assert.equal(spam.qualification.icpScore, 0);
});

test("native HubSpot, Salesforce, and enriched Slack mappers format payloads cleanly", () => {
  const data = {
    name: "Sarah Connor",
    email: "sarah@acme.io",
    company: "Acme Corp",
    _icp_score: "85",
    _ai_intent: "enterprise",
    _ai_summary: "Acme Corp — enterprise HIPAA inquiry.",
  };
  const form = { id: "frm_demo", name: "Enterprise Demo" };

  const hs = integrations.mapIntegrationPayload({ provider: "hubspot", url: "https://api.hubapi.com/crm/v3/objects/contacts" }, data, form);
  assert.equal(hs.properties.email, "sarah@acme.io");
  assert.equal(hs.properties.firstname, "Sarah");
  assert.equal(hs.properties.lastname, "Connor");
  assert.equal(hs.properties.hs_lead_status, "OPEN_DEAL");

  const sf = integrations.mapIntegrationPayload({ provider: "salesforce", url: "https://example.salesforce.com/Lead" }, data, form);
  assert.equal(sf.LastName, "Connor");
  assert.equal(sf.LeadSource, "FormRelay:Enterprise Demo");

  const slack = integrations.mapIntegrationPayload({ provider: "slack", url: "https://hooks.slack.com/services/x" }, data, form);
  assert.ok(slack.text.includes("ICP 85/100"));
  assert.ok(slack.blocks[0].text.text.includes("Acme Corp — enterprise HIPAA inquiry."));
});

/* ---------- 4. Stripe Billing & Zero-Loss Overage Buffering ---------- */

test("verifyStripeSignature validates genuine HMAC-SHA256 signatures and rejects tampering", async () => {
  const secret = "whsec_test_stripe_secret";
  const body = JSON.stringify({ id: "evt_1", type: "checkout.session.completed" });
  const nowSec = Math.floor(Date.now() / 1000);
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${nowSec}.${body}`));
  const hex = Array.from(new Uint8Array(mac)).map((b) => b.toString(16).padStart(2, "0")).join("");

  const header = `t=${nowSec},v1=${hex}`;
  assert.equal(await billing.verifyStripeSignature(body, header, secret), true);
  assert.equal(await billing.verifyStripeSignature(body + " ", header, secret), false);
  assert.equal(await billing.verifyStripeSignature(body, `t=${nowSec - 999},v1=${hex}`, secret), false);
});

test("checkWorkspaceQuota buffers over-quota leads instead of dropping them", async () => {
  const mockDb = {
    prepare(sql) {
      return {
        bind() {
          return {
            async first() {
              if (sql.includes("workspace_billing")) {
                return { workspace_id: "ws_1", plan: "growth", status: "active", monthly_submission_limit: 100 };
              }
              return { n: 105 };
            },
          };
        },
      };
    },
  };
  const decision = await billing.checkWorkspaceQuota(mockDb, "ws_1");
  assert.equal(decision.allowed, true);
  assert.equal(decision.buffered, true);
  assert.equal(decision.reason, "overage_buffered");
});

/* ---------- 5. Cloudflare Queues & Synthetic Uptime Checks ---------- */

test("enqueueJob sends to DELIVERY_QUEUE when bound", async () => {
  const sent = [];
  const env = {
    DELIVERY_QUEUE: {
      async send(msg) {
        sent.push(msg);
      },
    },
  };
  const mode = await queue.enqueueJob(env, {
    kind: "lead.enrich",
    formId: "frm_1",
    formName: "Demo",
    submissionId: 7,
    contactId: null,
    data: { email: "vp@acme.io" },
  });
  assert.equal(mode, "queued");
  assert.equal(sent.length, 1);
  assert.equal(sent[0].kind, "lead.enrich");
});

test("checkFormHealth records healthy synthetic probe when no webhooks are attached", async () => {
  const inserts = [];
  const mockDb = {
    prepare(sql) {
      return {
        bind(...args) {
          return {
            async all() {
              return { results: [] };
            },
            async run() {
              inserts.push({ sql, args });
              return { meta: { changes: 1 } };
            },
          };
        },
      };
    },
  };
  const res = await synthetic.checkFormHealth(mockDb, { id: "frm_1", name: "Contact" }, 1700000000000);
  assert.equal(res.ok, true);
  assert.equal(inserts.length, 1);
  assert.ok(inserts[0].sql.includes("INSERT INTO synthetic_checks"));
});
