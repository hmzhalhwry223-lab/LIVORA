import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set([
  "https://feature-pi-testnet-wallet.livora-6kb.pages.dev",
]);
const jsonHeaders = (origin: string | null) => ({
  "Access-Control-Allow-Origin": origin && allowedOrigins.has(origin) ? origin : "null",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
});
const reply = (status: number, body: Record<string, unknown>, origin: string | null) =>
  new Response(JSON.stringify(body), { status, headers: jsonHeaders(origin) });

type PiPayment = {
  amount?: number;
  status?: string | {
    developer_approved?: boolean;
    transaction_verified?: boolean;
    developer_completed?: boolean;
    cancelled?: boolean;
    user_cancelled?: boolean;
  };
  txid?: string | null;
  transaction?: { txid?: string | null; verified?: boolean } | null;
  user_uid?: string;
  metadata?: Record<string, unknown>;
};

async function resolveExpectedPiUid(admin: ReturnType<typeof createClient>, user: { id: string; app_metadata?: Record<string, unknown> }): Promise<string | null> {
  const directUid = user.app_metadata?.pi_uid;
  if (typeof directUid === "string" && directUid.trim()) return directUid.trim();

  // Secondary LIVORA accounts do not own a separate Pi identity. Resolve the
  // verified Pi UID through their active account_owners relationship, while
  // keeping the token intent and wallet credit scoped to the signed-in user.
  const { data: account, error: accountError } = await admin
    .from("livora_accounts")
    .select("owner_id, account_type, status")
    .eq("auth_user_id", user.id)
    .eq("status", "active")
    .maybeSingle();
  if (accountError || !account?.owner_id) return null;

  const { data: owner, error: ownerError } = await admin
    .from("account_owners")
    .select("pi_uid, primary_auth_user_id")
    .eq("id", account.owner_id)
    .maybeSingle();
  if (ownerError || typeof owner?.pi_uid !== "string" || !owner.pi_uid.trim() ||
      typeof owner.primary_auth_user_id !== "string") return null;

  const { data: primary, error: primaryError } = await admin
    .from("livora_accounts")
    .select("auth_user_id")
    .eq("owner_id", account.owner_id)
    .eq("account_type", "primary")
    .eq("status", "active")
    .maybeSingle();
  if (primaryError || !primary || primary.auth_user_id !== owner.primary_auth_user_id) return null;

  return owner.pi_uid.trim();
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: jsonHeaders(origin) });
  if (req.method !== "POST") return reply(405, { error: "Method not allowed" }, origin);
  if (!origin || !allowedOrigins.has(origin)) return reply(403, { error: "Origin not allowed" }, origin);

  try {
    const authorization = req.headers.get("authorization") || "";
    if (!authorization.startsWith("Bearer ")) return reply(401, { error: "Sign in required" }, origin);

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !anonKey || !serviceKey) {
      console.error("Token payments: required Supabase runtime configuration is missing");
      return reply(503, { error: "Payment service is temporarily unavailable" }, origin);
    }

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: auth, error: authError } = await userClient.auth.getUser();
    if (authError || !auth.user) return reply(401, { error: "Invalid session" }, origin);

    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const body = await req.json().catch(() => ({}));
    const action = String(body.action || "");

    if (action === "create_intent") {
      const packs: Record<number, number> = { 100: 0.5, 500: 2.5, 1000: 5 };
      const tokens = Number(body.tokens);
      if (!Number.isInteger(tokens) || !packs[tokens]) {
        return reply(400, { error: "Invalid token package" }, origin);
      }
      const { data, error } = await admin.from("token_payment_intents").insert({
        user_id: auth.user.id,
        token_amount: tokens,
        pi_amount: packs[tokens],
        status: "created",
      }).select("id,token_amount,pi_amount").single();
      if (error) {
        console.error("Could not create token payment intent:", error.message);
        return reply(500, { error: "Could not start the token purchase" }, origin);
      }
      return reply(200, { intent: data }, origin);
    }

    if (!["approve", "complete", "cancel", "recover"].includes(action)) {
      return reply(400, { error: "Unknown action" }, origin);
    }
    let intentId = String(body.intentId || "");
    let paymentId = String(body.paymentId || "");
    if (action === "recover") {
      const { data: pending, error: pendingError } = await admin
        .from("token_payment_intents").select("id,payment_id")
        .eq("user_id", auth.user.id).eq("status", "approved")
        .not("payment_id", "is", null).order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (pendingError || !pending?.id || !pending.payment_id) {
        return reply(404, { error: "No approved payment is waiting for recovery" }, origin);
      }
      intentId = pending.id;
      paymentId = pending.payment_id;
    }
    if (!/^[0-9a-f-]{36}$/i.test(intentId) || !paymentId || paymentId.length > 180) {
      return reply(400, { error: "Invalid payment reference" }, origin);
    }

    const { data: intent, error: intentError } = await admin
      .from("token_payment_intents").select("*")
      .eq("id", intentId).eq("user_id", auth.user.id).maybeSingle();
    if (intentError || !intent) return reply(404, { error: "Payment intent not found" }, origin);
    if (intent.payment_id && intent.payment_id !== paymentId) {
      return reply(409, { error: "This order is linked to a different Pi payment" }, origin);
    }
    if (intent.status === "cancelled" || intent.status === "failed") {
      return reply(409, { error: "This payment order is no longer active" }, origin);
    }

    if (action === "recover") {
      if (intent.status === "completed") return reply(200, { status: "completed", alreadyCredited: true }, origin);
      if (intent.status !== "approved") return reply(409, { error: "Payment is not awaiting recovery" }, origin);
      const apiKey = Deno.env.get("PI_API_KEY")?.trim();
      if (!apiKey) return reply(503, { error: "Pi verification is unavailable" }, origin);
      const expectedPiUid = await resolveExpectedPiUid(admin, auth.user);
      if (typeof expectedPiUid !== "string" || !expectedPiUid.trim()) return reply(403, { error: "Pi identity is not linked" }, origin);
      const paymentResponse = await fetch(`https://api.minepi.com/v2/payments/${encodeURIComponent(paymentId)}`, {
        headers: { Authorization: `Key ${apiKey}` },
      });
      const payment = await paymentResponse.json().catch(() => ({})) as PiPayment & { from_address?: string; to_address?: string };
      if (!paymentResponse.ok) return reply(502, { error: "Could not verify Pi payment" }, origin);
      const piCompletionVerified = typeof payment.status === "object" &&
        payment.status?.transaction_verified === true &&
        payment.status?.developer_completed === true;
      if (Number(payment.amount) !== Number(intent.pi_amount) ||
          payment.metadata?.livora_intent_id !== intent.id ||
          payment.user_uid !== expectedPiUid ||
          !piCompletionVerified) {
        return reply(422, { error: "Pi has not verified this payment for this order" }, origin);
      }
      if (typeof payment.from_address !== "string" || typeof payment.to_address !== "string") {
        return reply(422, { error: "Pi payment is missing its verified wallet addresses" }, origin);
      }
      const accountResponse = await fetch(`https://api.testnet.minepi.com/accounts/${encodeURIComponent(payment.to_address)}/transactions?order=desc&limit=200`);
      const accountData = await accountResponse.json().catch(() => ({}));
      const candidateTransactions = (accountData?._embedded?.records ?? []).filter((tx: Record<string, unknown>) =>
        tx.memo === paymentId && tx.successful === true && tx.source_account === payment.from_address
      );
      if (candidateTransactions.length !== 1) {
        return reply(422, { error: "Could not uniquely locate the matching confirmed Testnet transaction" }, origin);
      }
      const chainTx = candidateTransactions[0] as Record<string, unknown>;
      const txid = String(chainTx.hash || "");
      if (!/^[a-fA-F0-9]{64}$/.test(txid)) return reply(422, { error: "The confirmed blockchain transaction has no valid hash" }, origin);
      const operationsResponse = await fetch(`https://api.testnet.minepi.com/transactions/${txid}/operations?limit=20`);
      const operationsData = await operationsResponse.json().catch(() => ({}));
      const operations = operationsData?._embedded?.records ?? [];
      const matchingOperation = operations.some((op: Record<string, unknown>) =>
        op.type === "payment" &&
        op.asset_type === "native" &&
        op.from === payment.from_address &&
        op.to === payment.to_address &&
        Number(op.amount) === Number(intent.pi_amount)
      );
      if (!matchingOperation) return reply(422, { error: "Blockchain payment amount or destination does not match" }, origin);
      const { data: credited, error: creditError } = await admin.rpc("credit_token_purchase", {
        p_intent_id: intent.id, p_user_id: auth.user.id, p_payment_id: paymentId, p_txid: txid,
      });
      if (creditError) {
        console.error("Verified Pi recovery could not be credited:", creditError.message);
        return reply(500, { error: "Verified payment needs a safe retry" }, origin);
      }
      return reply(200, { status: "completed", result: credited }, origin);
    }

    if (action === "cancel") {
      if (intent.status === "completed") {
        return reply(409, { error: "Completed payments cannot be cancelled" }, origin);
      }
      if (intent.payment_id) {
        const apiKey = Deno.env.get("PI_API_KEY")?.trim();
        if (apiKey) {
          try {
            await fetch(`https://api.minepi.com/v2/payments/${encodeURIComponent(paymentId)}/cancel`, {
              method: "POST", headers: { Authorization: `Key ${apiKey}` },
            });
          } catch (error) {
            console.warn("Pi cancellation request failed; local order remains protected:", error);
          }
        }
      }
      const { error } = await admin.from("token_payment_intents")
        .update({ status: "cancelled", updated_at: new Date().toISOString() })
        .eq("id", intent.id).eq("user_id", auth.user.id).neq("status", "completed");
      if (error) return reply(500, { error: "Could not cancel the payment order" }, origin);
      return reply(200, { status: "cancelled" }, origin);
    }

    const apiKey = Deno.env.get("PI_API_KEY")?.trim();
    if (!apiKey) {
      console.error("Token payments: PI_API_KEY is not available in the Edge Function runtime");
      return reply(503, { error: "Pi payment verification is temporarily unavailable. No tokens were added." }, origin);
    }

    const piRequest = async (path: string, method: string, payload?: unknown): Promise<PiPayment> => {
      const response = await fetch(`https://api.minepi.com/v2${path}`, {
        method,
        headers: { Authorization: `Key ${apiKey}`, ...(payload ? { "Content-Type": "application/json" } : {}) },
        ...(payload ? { body: JSON.stringify(payload) } : {}),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        console.error("Pi API request failed:", response.status);
        throw new Error(`Pi API request failed with status ${response.status}`);
      }
      return data as PiPayment;
    };

    const expectedPiUid = await resolveExpectedPiUid(admin, auth.user);
    if (typeof expectedPiUid !== "string" || !expectedPiUid.trim()) {
      return reply(403, { error: "This LIVORA account is not linked to a verified Pi identity" }, origin);
    }

    const paymentStatus = (payment: PiPayment) => {
      if (typeof payment.status === "string") return payment.status;
      if (payment.status?.cancelled || payment.status?.user_cancelled) return "cancelled";
      if (payment.status?.developer_completed && payment.status?.transaction_verified) return "completed";
      if (payment.status?.developer_approved) return "approved";
      return "pending";
    };
    const paymentTxid = (payment: PiPayment) => payment.transaction?.txid ?? payment.txid ?? null;
    const verifyPayment = (payment: PiPayment) =>
      Number(payment.amount) === Number(intent.pi_amount) &&
      payment.metadata?.livora_intent_id === intent.id &&
      payment.user_uid === expectedPiUid;

    if (action === "approve") {
      if (intent.status === "completed") return reply(200, { status: "completed", alreadyCredited: true }, origin);
      const payment = await piRequest(`/payments/${encodeURIComponent(paymentId)}`, "GET");
      if (!verifyPayment(payment)) {
        return reply(422, { error: "Pi payment identity or amount does not match this order" }, origin);
      }
      // Persist the immutable payment association before approval, so retries cannot swap payments.
      if (!intent.payment_id) {
        const { data: linked, error: linkError } = await admin.from("token_payment_intents")
          .update({ payment_id: paymentId, updated_at: new Date().toISOString() })
          .eq("id", intent.id).eq("user_id", auth.user.id).eq("status", "created")
          .is("payment_id", null).select("id").maybeSingle();
        if (linkError) throw linkError;
        if (!linked) {
          const { data: current } = await admin.from("token_payment_intents")
            .select("payment_id,status").eq("id", intent.id).maybeSingle();
          if (current?.payment_id !== paymentId) return reply(409, { error: "Payment order was updated concurrently" }, origin);
        }
      }
      if (intent.status !== "approved" && paymentStatus(payment) !== "approved" && paymentStatus(payment) !== "completed") {
        await piRequest(`/payments/${encodeURIComponent(paymentId)}/approve`, "POST");
      }
      const { error: updateError } = await admin.from("token_payment_intents")
        .update({ payment_id: paymentId, status: "approved", updated_at: new Date().toISOString() })
        .eq("id", intent.id).eq("user_id", auth.user.id).neq("status", "completed");
      if (updateError) throw updateError;
      return reply(200, { status: "approved" }, origin);
    }

    if (action === "complete") {
      const txid = String(body.txid || "");
      if (!/^[a-fA-F0-9]{64}$/.test(txid)) return reply(400, { error: "Invalid transaction id" }, origin);
      if (intent.status === "completed") {
        const { data: existing } = await admin.from("token_wallet_transactions")
          .select("id").eq("user_id", auth.user.id).eq("pi_tx_hash", txid).maybeSingle();
        if (existing) return reply(200, { status: "completed", alreadyCredited: true }, origin);
        return reply(409, { error: "Payment is marked complete but its ledger entry needs reconciliation" }, origin);
      }
      if (intent.status !== "approved") return reply(409, { error: "Payment has not been approved" }, origin);
      const payment = await piRequest(`/payments/${encodeURIComponent(paymentId)}`, "GET");
      if (!verifyPayment(payment)) return reply(422, { error: "Pi payment does not match this order" }, origin);

      let completed = payment;
      if (paymentStatus(payment) !== "completed") {
        completed = await piRequest(`/payments/${encodeURIComponent(paymentId)}/complete`, "POST", { txid });
      }
      if (paymentStatus(completed) !== "completed" || paymentTxid(completed) !== txid || !verifyPayment(completed) || completed.transaction?.verified === false) {
        // Some Pi responses omit metadata on completion; fetch the authoritative payment once more.
        const confirmed = await piRequest(`/payments/${encodeURIComponent(paymentId)}`, "GET");
        const confirmedChecks = {
          status: paymentStatus(confirmed),
          txidPresent: typeof paymentTxid(confirmed) === "string" && paymentTxid(confirmed)!.length > 0,
          txidMatches: paymentTxid(confirmed) === txid,
          amountMatches: Number(confirmed.amount) === Number(intent.pi_amount),
          metadataMatches: confirmed.metadata?.livora_intent_id === intent.id,
          uidMatches: confirmed.user_uid === expectedPiUid,
        };
        if (paymentStatus(confirmed) !== "completed" || paymentTxid(confirmed) !== txid || !verifyPayment(confirmed) || confirmed.transaction?.verified === false) {
          console.warn("Pi completion confirmation mismatch (safe diagnostics):", confirmedChecks);
          return reply(422, { error: "Pi has not confirmed this completed payment. No tokens were added." }, origin);
        }
      }
      const { data: credited, error: creditError } = await admin.rpc("credit_token_purchase", {
        p_intent_id: intent.id, p_user_id: auth.user.id, p_payment_id: paymentId, p_txid: txid,
      });
      if (creditError) {
        console.error("Verified Pi payment could not be credited:", creditError.message);
        return reply(500, { error: "Payment was verified but wallet credit needs a safe retry" }, origin);
      }
      return reply(200, { status: "completed", result: credited }, origin);
    }
    return reply(400, { error: "Unknown action" }, origin);
  } catch (error) {
    console.error("LIVORA token payment error:", error instanceof Error ? error.message : "unknown error");
    return reply(500, { error: "Token payment could not be processed safely" }, origin);
  }
});
