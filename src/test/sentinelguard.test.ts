import { describe, expect, it } from 'vitest';
import { computeBatchSummary, runWithConcurrency } from '../api';
import { computeOptimizerResult, scoreOrderOffline } from '../offline-engine';
import type { OrderInput } from '../types';

const BASE_ORDER: OrderInput = {
  cart_value: 1200,
  order_hour: 15,
  is_new_customer: false,
  order_count_history: 8,
  pincode: '560001',
  pincode_tier: 1,
  category: 'fashion',
  payment_method_chosen: 'UPI',
  discount_applied: false,
  delivery_address: '12 MG Road, Indiranagar, near Metro Station, Bengaluru',
};

describe('scoreOrderOffline', () => {
  it('scores safe metro orders as low risk', () => {
    const res = scoreOrderOffline(BASE_ORDER);
    expect(res.risk_level).toBe('LOW');
    expect(res.action).toBe('ALLOW_COD');
    expect(res.model_version).toBe('offline-sample-v1');
  });

  it('applies rural_fallback_applied for tier-3 landmark addresses', () => {
    const res = scoreOrderOffline({
      ...BASE_ORDER,
      cart_value: 2499,
      order_hour: 23,
      is_new_customer: true,
      order_count_history: 0,
      pincode: '800001',
      pincode_tier: 3,
      payment_method_chosen: 'COD',
      delivery_address: 'Village Rampur, near Badi Masjid, Chowk',
    });
    expect(res.address_reason).toBe('rural_fallback_applied');
    expect(res.address_score).toBeGreaterThanOrEqual(70);
    expect(res.risk_level).toBe('MEDIUM');
    expect(res.action).toBe('OFFER_PREPAY_DISCOUNT');
  });

  it('flags gibberish addresses as critical risk', () => {
    const res = scoreOrderOffline({
      ...BASE_ORDER,
      cart_value: 4999,
      order_hour: 2,
      is_new_customer: true,
      order_count_history: 0,
      pincode: '110001',
      category: 'electronics',
      payment_method_chosen: 'COD',
      discount_applied: true,
      delivery_address: 'xxxxx',
    });
    expect(res.address_reason).toBe('low_entropy_or_gibberish');
    expect(res.risk_level).toBe('CRITICAL');
    expect(res.action).toBe('BLOCK_COD');
  });
});

describe('computeOptimizerResult', () => {
  it('calculates monthly losses, savings, and ROI accurately', () => {
    const out = computeOptimizerResult({
      label: 'Test',
      monthly_transactions: 10000,
      avg_ticket_size: 1000,
      current_rto_rate: 5,
      sentinelguard_rto_rate: 2,
      fee_per_transaction: 1,
    });
    expect(out.current_loss).toBe(500000);
    expect(out.projected_loss).toBe(200000);
    expect(out.savings).toBe(300000);
    expect(out.roi).toBeCloseTo(2900, 1);
  });
});

describe('runWithConcurrency and computeBatchSummary', () => {
  it('caps in-flight workers and keeps successful items on partial failure', async () => {
    let active = 0;
    let peak = 0;
    const { results, failedCount } = await runWithConcurrency(
      [1, 2, 3, 4, 5, 6, 7, 8],
      3,
      async (n) => {
        active++;
        peak = Math.max(peak, active);
        await new Promise((r) => setTimeout(r, 10));
        active--;
        if (n === 4) throw new Error('boom');
        return n * 10;
      },
    );
    expect(peak).toBeLessThanOrEqual(3);
    expect(failedCount).toBe(1);
    expect(results).toEqual([10, 20, 30, 50, 60, 70, 80]);
  });

  it('aggregates batch summaries accurately', () => {
    const a = scoreOrderOffline(BASE_ORDER);
    const b = scoreOrderOffline({ ...BASE_ORDER, delivery_address: 'xxxxx', payment_method_chosen: 'COD' });
    const summary = computeBatchSummary([
      { input: BASE_ORDER, assessment: a },
      { input: BASE_ORDER, assessment: b },
    ]);
    expect(summary.total).toBe(2);
    expect(summary.allowed).toBe(1);
    expect(summary.blocked).toBe(1);
    expect(summary.high_risk_count).toBe(1);
  });
});
