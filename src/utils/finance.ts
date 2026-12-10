import type { CollateralRecord, Language, LoanTransaction } from '../types';
import { toDevanagariDigits } from './bsDate';

export const STATUTORY_ANNUAL_RATE_PCT = 10; // Nepal Muluki Civil Code statutory cap reference (10% p.a.)

export interface FinancialSummary {
  totalPrincipalNpr: number;
  totalClaimedNpr: number;
  totalRepaidNpr: number;
  statutoryCapNpr: number;
  predatoryExcessNpr: number;
  fairRemainingBalanceNpr: number;
  avgClaimedRatePct: number;
  hasPredatoryRate: boolean;
}

export function calculateCaseFinancials(
  transactions: LoanTransaction[]
): FinancialSummary {
  let totalPrincipalNpr = 0;
  let totalClaimedNpr = 0;
  let totalRepaidNpr = 0;
  let weightedRateSum = 0;
  let rateWeight = 0;

  for (const tx of transactions) {
    if (tx.transactionType === 'loan_disbursement') {
      totalPrincipalNpr += Math.max(0, tx.principalNpr);
      totalClaimedNpr += Math.max(0, tx.claimedAmountNpr);
      if (tx.principalNpr > 0) {
        weightedRateSum += tx.claimedAnnualRatePct * tx.principalNpr;
        rateWeight += tx.principalNpr;
      }
    } else if (
      tx.transactionType === 'interest_demand' ||
      tx.transactionType === 'penalty_charge'
    ) {
      totalClaimedNpr += Math.max(0, tx.claimedAmountNpr);
    } else if (
      tx.transactionType === 'repayment' ||
      tx.transactionType === 'settlement_payment'
    ) {
      totalRepaidNpr += Math.max(0, tx.paidAmountNpr);
    }
  }

  // Statutory ceiling estimate: Principal + 10% simple annual cap (conservative 1-year baseline when duration is unspecified)
  const statutoryInterestAllowance = Math.round(
    totalPrincipalNpr * (STATUTORY_ANNUAL_RATE_PCT / 100)
  );
  const statutoryCapNpr = totalPrincipalNpr + statutoryInterestAllowance;
  const predatoryExcessNpr = Math.max(0, totalClaimedNpr - statutoryCapNpr);
  const fairRemainingBalanceNpr = Math.max(0, statutoryCapNpr - totalRepaidNpr);
  const avgClaimedRatePct =
    rateWeight > 0 ? Math.round((weightedRateSum / rateWeight) * 10) / 10 : 0;

  return {
    totalPrincipalNpr,
    totalClaimedNpr,
    totalRepaidNpr,
    statutoryCapNpr,
    predatoryExcessNpr,
    fairRemainingBalanceNpr,
    avgClaimedRatePct,
    hasPredatoryRate: avgClaimedRatePct > STATUTORY_ANNUAL_RATE_PCT || predatoryExcessNpr > 0,
  };
}

export interface CollateralSummary {
  totalEstimatedValueNpr: number;
  seizedCount: number;
  deedTransferredCount: number;
  rokkhaCount: number;
}

export function calculateCollateralSummary(
  collaterals: CollateralRecord[]
): CollateralSummary {
  let totalEstimatedValueNpr = 0;
  let seizedCount = 0;
  let deedTransferredCount = 0;
  let rokkhaCount = 0;

  for (const item of collaterals) {
    totalEstimatedValueNpr += Math.max(0, item.estimatedValueNpr);
    if (item.encumbranceStatus === 'seized_by_lender') seizedCount += 1;
    if (item.encumbranceStatus === 'rokkha_hold') rokkhaCount += 1;
    if (item.deedTransferred) deedTransferredCount += 1;
  }

  return {
    totalEstimatedValueNpr,
    seizedCount,
    deedTransferredCount,
    rokkhaCount,
  };
}

/**
 * Formats an integer amount using Nepali/South Asian digit grouping (e.g., 12,34,567).
 */
export function formatNepaliNumberGrouping(amount: number): string {
  const rounded = Math.round(Math.abs(amount));
  const str = String(rounded);
  if (str.length <= 3) return (amount < 0 ? '-' : '') + str;
  const lastThree = str.slice(-3);
  const rest = str.slice(0, -3);
  const groupedRest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return (amount < 0 ? '-' : '') + groupedRest + ',' + lastThree;
}

export function formatNpr(amount: number, lang: Language): string {
  const grouped = formatNepaliNumberGrouping(amount);
  if (lang === 'ne') {
    return `रू ${toDevanagariDigits(grouped)}`;
  }
  return `NPR ${grouped}`;
}
