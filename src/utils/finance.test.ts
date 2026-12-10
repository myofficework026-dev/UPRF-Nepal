import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCaseFinancials,
  calculateCollateralSummary,
  formatNepaliNumberGrouping,
  formatNpr,
} from './finance';
import type { CollateralRecord, LoanTransaction } from '../types';

test('calculateCaseFinancials separates statutory cap from predatory excess', () => {
  const txs: LoanTransaction[] = [
    {
      id: 'tx-1',
      caseId: 'c-1',
      lenderId: 'l-1',
      transactionType: 'loan_disbursement',
      principalNpr: 100000,
      claimedAmountNpr: 280000,
      claimedAnnualRatePct: 48,
      statutoryAnnualRatePct: 10,
      paidAmountNpr: 0,
      transactionDateAd: '2025-05-01',
      receiptRef: 'T-01',
      notes: '',
      createdAt: '2025-05-01T00:00:00Z',
      syncStatus: 'synced',
    },
    {
      id: 'tx-2',
      caseId: 'c-1',
      lenderId: 'l-1',
      transactionType: 'repayment',
      principalNpr: 0,
      claimedAmountNpr: 0,
      claimedAnnualRatePct: 0,
      statutoryAnnualRatePct: 10,
      paidAmountNpr: 60000,
      transactionDateAd: '2026-01-10',
      receiptRef: 'R-01',
      notes: '',
      createdAt: '2026-01-10T00:00:00Z',
      syncStatus: 'synced',
    },
  ];

  const summary = calculateCaseFinancials(txs);
  assert.equal(summary.totalPrincipalNpr, 100000);
  assert.equal(summary.statutoryCapNpr, 110000);
  assert.equal(summary.totalClaimedNpr, 280000);
  assert.equal(summary.predatoryExcessNpr, 170000);
  assert.equal(summary.totalRepaidNpr, 60000);
  assert.equal(summary.fairRemainingBalanceNpr, 50000);
  assert.equal(summary.hasPredatoryRate, true);
});

test('calculateCollateralSummary counts seized and deed-transferred assets', () => {
  const items: CollateralRecord[] = [
    {
      id: 'col-1',
      caseId: 'c-1',
      lenderId: 'l-1',
      assetType: 'agricultural_land',
      provinceDistrict: 'Sarlahi',
      parcelKittaNo: 'K-104',
      areaDisplay: '0-5-0',
      areaUnit: 'bigha_kattha_dhur',
      estimatedValueNpr: 1500000,
      encumbranceStatus: 'seized_by_lender',
      deedTransferred: true,
      notes: '',
      createdAt: '2026-01-01T00:00:00Z',
      syncStatus: 'synced',
    },
    {
      id: 'col-2',
      caseId: 'c-1',
      lenderId: 'l-2',
      assetType: 'residential_plot',
      provinceDistrict: 'Sarlahi',
      parcelKittaNo: 'K-209',
      areaDisplay: '0-2-0',
      areaUnit: 'bigha_kattha_dhur',
      estimatedValueNpr: 900000,
      encumbranceStatus: 'rokkha_hold',
      deedTransferred: false,
      notes: '',
      createdAt: '2026-02-01T00:00:00Z',
      syncStatus: 'synced',
    },
  ];

  const summary = calculateCollateralSummary(items);
  assert.equal(summary.totalEstimatedValueNpr, 2400000);
  assert.equal(summary.seizedCount, 1);
  assert.equal(summary.deedTransferredCount, 1);
  assert.equal(summary.rokkhaCount, 1);
});

test('formatNepaliNumberGrouping and formatNpr format South Asian grouping', () => {
  assert.equal(formatNepaliNumberGrouping(1234567), '12,34,567');
  assert.equal(formatNpr(250000, 'en'), 'NPR 2,50,000');
  assert.equal(formatNpr(250000, 'ne'), 'रू २,५०,०००');
});
