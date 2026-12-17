import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeTransactionSummaryDelta,
  getCaseSummaryCollateral,
  getCaseSummaryFinancials,
} from './finance';
import type { CollateralRecord, LoanTransaction, VictimCase } from '../types';

function makeCase(overrides: Partial<VictimCase> = {}): VictimCase {
  return {
    id: 'case-1',
    caseNumber: 'UPRF-2083-001',
    pseudonymCode: 'C-001',
    fullName: 'Test Applicant',
    fullNameNe: 'परीक्षण आवेदक',
    citizenshipRefMasked: '12-34-56-****',
    phoneMasked: '98********',
    district: 'Sarlahi',
    municipality: 'Lalbandi',
    wardNo: '4',
    age: 40,
    gender: 'female',
    registeredDateAd: '2026-11-17',
    stage: 'intake',
    riskLevel: 'high',
    primaryIssueSummary: 'Summary',
    primaryIssueSummaryNe: 'सारांश',
    assignedOfficerId: 'uid-1',
    assignedOfficerName: 'Officer',
    createdAt: '2026-11-17T00:00:00Z',
    updatedAt: '2026-11-17T00:00:00Z',
    syncStatus: 'synced',
    ...overrides,
  };
}

describe('finance summary helpers', () => {
  it('computes deltas for disbursement, demand, and repayment', () => {
    assert.deepEqual(
      computeTransactionSummaryDelta({
        transactionType: 'loan_disbursement',
        principalNpr: 100000,
        claimedAmountNpr: 250000,
        paidAmountNpr: 0,
      }),
      { principalDelta: 100000, claimedDelta: 250000, repaidDelta: 0 }
    );

    assert.deepEqual(
      computeTransactionSummaryDelta({
        transactionType: 'interest_demand',
        principalNpr: 0,
        claimedAmountNpr: 50000,
        paidAmountNpr: 0,
      }),
      { principalDelta: 0, claimedDelta: 50000, repaidDelta: 0 }
    );

    assert.deepEqual(
      computeTransactionSummaryDelta({
        transactionType: 'repayment',
        principalNpr: 0,
        claimedAmountNpr: 0,
        paidAmountNpr: 40000,
      }),
      { principalDelta: 0, claimedDelta: 0, repaidDelta: 40000 }
    );
  });

  it('uses denormalized parent case counters when subcollection transactions are not loaded', () => {
    const vc = makeCase({
      totalPrincipalNpr: 200000,
      totalClaimedNpr: 550000,
      totalRepaidNpr: 50000,
    });
    const summary = getCaseSummaryFinancials(vc, []);
    assert.equal(summary.totalPrincipalNpr, 200000);
    assert.equal(summary.totalClaimedNpr, 550000);
    assert.equal(summary.totalRepaidNpr, 50000);
    assert.equal(summary.statutoryCapNpr, 220000);
    assert.equal(summary.predatoryExcessNpr, 330000);
    assert.equal(summary.hasPredatoryRate, true);
  });

  it('prefers loaded subcollection transactions when available', () => {
    const vc = makeCase({
      totalPrincipalNpr: 999999,
      totalClaimedNpr: 999999,
    });
    const loadedTxs: LoanTransaction[] = [
      {
        id: 'tx-1',
        caseId: 'case-1',
        lenderId: 'lnd-1',
        transactionType: 'loan_disbursement',
        principalNpr: 100000,
        claimedAmountNpr: 150000,
        claimedAnnualRatePct: 36,
        statutoryAnnualRatePct: 10,
        paidAmountNpr: 0,
        transactionDateAd: '2026-11-17',
        receiptRef: 'R-1',
        notes: '',
        createdAt: '2026-11-17T00:00:00Z',
        syncStatus: 'synced',
      },
    ];
    const summary = getCaseSummaryFinancials(vc, loadedTxs);
    assert.equal(summary.totalPrincipalNpr, 100000);
    assert.equal(summary.totalClaimedNpr, 150000);
    assert.equal(summary.avgClaimedRatePct, 36);
  });

  it('uses denormalized collateral counters when collateral subcollection is not loaded', () => {
    const vc = makeCase({
      totalCollateralValueNpr: 1500000,
      seizedCollateralCount: 1,
      deedTransferredCount: 1,
    });
    const colSummary = getCaseSummaryCollateral(vc, []);
    assert.equal(colSummary.totalEstimatedValueNpr, 1500000);
    assert.equal(colSummary.seizedCount, 1);
    assert.equal(colSummary.deedTransferredCount, 1);

    const loadedCols: CollateralRecord[] = [
      {
        id: 'col-1',
        caseId: 'case-1',
        lenderId: 'lnd-1',
        assetType: 'agricultural_land',
        provinceDistrict: 'Sarlahi',
        parcelKittaNo: 'K-10',
        areaDisplay: '2 Katha',
        areaUnit: 'bigha_kattha_dhur',
        estimatedValueNpr: 800000,
        encumbranceStatus: 'rokkha_hold',
        deedTransferred: false,
        notes: '',
        createdAt: '2026-11-17T00:00:00Z',
        syncStatus: 'synced',
      },
    ];
    const loadedSummary = getCaseSummaryCollateral(vc, loadedCols);
    assert.equal(loadedSummary.totalEstimatedValueNpr, 800000);
    assert.equal(loadedSummary.seizedCount, 0);
    assert.equal(loadedSummary.rokkhaCount, 1);
  });
});
