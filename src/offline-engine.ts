import type { OptimizerResult, OptimizerScenario, OrderInput, RiskAssessment, RiskLevel, ActionType } from './types';

function shannonEntropy(text: string): number {
  const clean = text.toLowerCase().replace(/\s+/g, '');
  if (!clean) return 0;
  const freq: Record<string, number> = {};
  for (const ch of clean) freq[ch] = (freq[ch] ?? 0) + 1;
  let h = 0;
  for (const count of Object.values(freq)) {
    const p = count / clean.length;
    h -= p * Math.log2(p);
  }
  return Number(h.toFixed(2));
}

/**
 * Deterministic client-side sample scorer used strictly as a clearly labeled
 * offline fallback when the deployed LightGBM API is unreachable.
 */
export function scoreOrderOffline(input: OrderInput): RiskAssessment {
  const addr = input.delivery_address.trim();
  const lower = addr.toLowerCase();
  const entropy = shannonEntropy(addr);
  const house_number = /\b\d+[a-z]?(?:\/\d+)?\b/.test(lower) || /\b(flat|house|plot|shop|h\.?no)\b/.test(lower);
  const landmark = /\b(near|opp|opposite|behind|beside|mandir|masjid|temple|school|station|hospital|chowk|bazaar|stand|circle|metro)\b/.test(lower);
  const street = /\b(road|rd|street|st|lane|marg|nagar|colony|sector|avenue|block|village|ward|apartments?)\b/.test(lower);

  const isGibberish =
    addr.length < 8 ||
    /(.)\1{3,}/.test(lower) ||
    entropy < 2.1 ||
    (!house_number && !landmark && !street && addr.split(/\s+/).length < 3);

  let address_score = 45;
  let address_reason = 'standard_address_checks';

  if (isGibberish) {
    address_score = 6;
    address_reason = 'low_entropy_or_gibberish';
  } else if (input.pincode_tier === 3 && landmark && !house_number) {
    address_score = 74;
    address_reason = 'rural_fallback_applied';
  } else {
    address_score = Math.min(
      96,
      38 + (house_number ? 24 : 0) + (landmark ? 18 : 0) + (street ? 16 : 0),
    );
    address_reason = house_number && (landmark || street) ? 'complete_structured_address' : 'partial_address_signals';
  }

  let ml_risk_score = 22;
  if (input.payment_method_chosen === 'COD') ml_risk_score += 20;
  else if (input.payment_method_chosen === 'UPI') ml_risk_score -= 10;
  else ml_risk_score -= 6;

  if (input.is_new_customer || input.order_count_history === 0) ml_risk_score += 18;
  else if (input.order_count_history >= 5) ml_risk_score -= 14;

  if (input.cart_value >= 4000) ml_risk_score += 14;
  else if (input.cart_value >= 2000) ml_risk_score += 6;

  if (input.order_hour >= 0 && input.order_hour <= 5) ml_risk_score += 12;
  if (input.category === 'electronics' || input.category === 'fashion') ml_risk_score += 6;
  if (input.discount_applied) ml_risk_score += 5;

  ml_risk_score = Math.max(4, Math.min(96, Math.round(ml_risk_score)));

  const addressPenalty = Math.round((100 - address_score) * 0.42);
  const final_risk_score = Math.max(
    4,
    Math.min(
      99,
      isGibberish
        ? Math.max(82, Math.round(ml_risk_score * 0.65 + addressPenalty))
        : address_reason === 'rural_fallback_applied'
          ? Math.min(62, Math.max(42, Math.round(ml_risk_score * 0.6 + addressPenalty)))
          : Math.round(ml_risk_score * 0.68 + addressPenalty * 0.6),
    ),
  );

  let risk_level: RiskLevel;
  let action: ActionType;
  let message: string;

  if (final_risk_score >= 78) {
    risk_level = 'CRITICAL';
    action = 'BLOCK_COD';
    message = 'Offline sample: high RTO likelihood with weak address signals. Require prepaid checkout.';
  } else if (final_risk_score >= 62) {
    risk_level = 'HIGH';
    action = 'FLAG_REVIEW';
    message = 'Offline sample: elevated risk score. Hold for manual verification or require OTP.';
  } else if (final_risk_score >= 38) {
    risk_level = 'MEDIUM';
    action = address_reason === 'rural_fallback_applied' ? 'OFFER_PREPAY_DISCOUNT' : 'REQUIRE_OTP';
    message =
      address_reason === 'rural_fallback_applied'
        ? 'Offline sample: rural landmark accepted (rural_fallback_applied). Offer a small prepaid nudge instead of blocking COD.'
        : 'Offline sample: moderate risk. Verify phone via OTP before dispatch.';
  } else {
    risk_level = 'LOW';
    action = 'ALLOW_COD';
    message = 'Offline sample: low risk profile and clear address. Safe to dispatch.';
  }

  return {
    ml_risk_score,
    address_score,
    address_signals: { house_number, landmark, street, entropy },
    address_reason,
    final_risk_score,
    risk_level,
    action,
    message,
    processing_time_ms: 8,
    model_version: 'offline-sample-v1',
    transaction_id: `OFF-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
  };
}

export function computeOptimizerResult(s: OptimizerScenario): OptimizerResult {
  const currentLoss = s.monthly_transactions * s.avg_ticket_size * (s.current_rto_rate / 100);
  const projectedLoss = s.monthly_transactions * s.avg_ticket_size * (s.sentinelguard_rto_rate / 100);
  const savings = currentLoss - projectedLoss;
  const monthlyCost = s.monthly_transactions * s.fee_per_transaction;
  const netMonthly = savings - monthlyCost;
  const roi = monthlyCost > 0 ? (netMonthly / monthlyCost) * 100 : 0;
  const payback_weeks = netMonthly > 0 ? (monthlyCost / netMonthly) * 4.3 : 0;
  return { current_loss: currentLoss, projected_loss: projectedLoss, savings, roi, payback_weeks };
}
