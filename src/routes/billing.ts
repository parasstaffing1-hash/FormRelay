import { Hono } from "hono";
import { Bindings } from "../types";
import {
  PLAN_CATALOG,
  PlanId,
  applyStripeEvent,
  checkWorkspaceQuota,
  createStripeCheckoutSession,
  createStripePortalSession,
  verifyStripeSignature,
  StripeWebhookEvent,
} from "../billing";

/**
 * Modular Hono sub-router for Stripe SaaS billing, plan catalog, and webhooks.
 * Mounted at `/billing` in `src/index.tsx`.
 */
export const billingRoutes = new Hono<{ Bindings: Bindings }>();

/** Public plan catalog for pricing pages and client SDKs. */
billingRoutes.get("/plans", (c) => {
  return c.json({ plans: Object.values(PLAN_CATALOG) });
});

/** Workspace quota & billing status (requires Bearer API key or admin session upstream). */
billingRoutes.get("/quota/:workspaceId", async (c) => {
  const workspaceId = c.req.param("workspaceId");
  const decision = await checkWorkspaceQuota(c.env.DB, workspaceId);
  return c.json(decision);
});

/** Creates a Stripe Checkout session for upgrading a workspace. */
billingRoutes.post("/checkout", async (c) => {
  if (!c.env.STRIPE_SECRET_KEY) {
    return c.json({ error: "Stripe is not configured on this deployment" }, 503);
  }
  const body = (await c.req.json().catch(() => ({}))) as {
    workspaceId?: string;
    priceId?: string;
    planId?: PlanId;
    customerEmail?: string;
    successUrl?: string;
    cancelUrl?: string;
  };
  if (!body.workspaceId || !body.priceId || !body.successUrl || !body.cancelUrl) {
    return c.json({ error: "workspaceId, priceId, successUrl, and cancelUrl are required" }, 400);
  }
  try {
    const session = await createStripeCheckoutSession({
      stripeSecretKey: c.env.STRIPE_SECRET_KEY,
      priceId: body.priceId,
      workspaceId: body.workspaceId,
      customerEmail: body.customerEmail,
      successUrl: body.successUrl,
      cancelUrl: body.cancelUrl,
    });
    return c.json(session);
  } catch (err) {
    return c.json({ error: err instanceof Error ? err.message : "checkout failed" }, 502);
  }
});

/** Creates a Stripe Billing Portal session for self-serve subscription management. */
billingRoutes.post("/portal", async (c) => {
  if (!c.env.STRIPE_SECRET_KEY) {
    return c.json({ error: "Stripe is not configured on this deployment" }, 503);
  }
  const body = (await c.req.json().catch(() => ({}))) as {
    customerId?: string;
    returnUrl?: string;
  };
  if (!body.customerId || !body.returnUrl) {
    return c.json({ error: "customerId and returnUrl are required" }, 400);
  }
  try {
    const portal = await createStripePortalSession({
      stripeSecretKey: c.env.STRIPE_SECRET_KEY,
      customerId: body.customerId,
      returnUrl: body.returnUrl,
    });
    return c.json(portal);
  } catch (err) {
    return c.json({ error: err instanceof Error ? err.message : "portal failed" }, 502);
  }
});

/** Verified Stripe webhook receiver. */
billingRoutes.post("/webhook", async (c) => {
  if (!c.env.STRIPE_WEBHOOK_SECRET) {
    return c.json({ error: "STRIPE_WEBHOOK_SECRET is not configured" }, 503);
  }
  const rawBody = await c.req.text();
  const sig = c.req.header("stripe-signature") ?? null;
  const valid = await verifyStripeSignature(rawBody, sig, c.env.STRIPE_WEBHOOK_SECRET);
  if (!valid) {
    return c.json({ error: "Invalid Stripe signature" }, 400);
  }
  const event = JSON.parse(rawBody) as StripeWebhookEvent;
  const outcome = await applyStripeEvent(c.env.DB, event);
  return c.json({ received: true, ...outcome });
});
