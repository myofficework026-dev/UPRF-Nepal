import type {
  CaseStage,
  CoercedInstrument,
  CollateralAssetType,
  DocumentCategory,
  EncumbranceStatus,
  Language,
  LenderType,
  PermissionKey,
  RiskLevel,
  TransactionType,
  UserRole,
} from '../types';

export const NEPAL_DISTRICTS = [
  'Sarlahi',
  'Mahottari',
  'Rautahat',
  'Dhanusha',
  'Siraha',
  'Saptari',
  'Bara',
  'Parsa',
  'Nawalparasi West',
  'Rupandehi',
  'Kapilvastu',
  'Dang',
  'Banke',
  'Bardiya',
  'Kailali',
  'Kathmandu',
  'Lalitpur',
  'Morang',
  'Sunsari',
  'Jhapa',
];

export const STAGE_LABELS: Record<CaseStage, { en: string; ne: string }> = {
  intake: { en: 'Intake & Triage', ne: 'दर्ता तथा प्रारम्भिक जाँच' },
  investigation: { en: 'Investigation', ne: 'अनुसन्धान प्रक्रिया' },
  mediation: { en: 'Mediation', ne: 'मेलमिलाप चरण' },
  legal_action: { en: 'Legal Action', ne: 'कानुनी कारबाही' },
  resolved: { en: 'Resolved', ne: 'समाधान भएको' },
};

export const RISK_LABELS: Record<RiskLevel, { en: string; ne: string }> = {
  critical: { en: 'Critical Risk', ne: 'अति संवेदनशील' },
  high: { en: 'High Risk', ne: 'उच्च जोखिम' },
  moderate: { en: 'Moderate', ne: 'मध्यम जोखिम' },
  low: { en: 'Standard', ne: 'सामान्य' },
};

export const ROLE_LABELS: Record<UserRole, { en: string; ne: string }> = {
  super_admin: { en: 'Super Admin', ne: 'सुपर प्रशासक' },
  data_entry_officer: { en: 'Data Entry Officer', ne: 'डाटा प्रविष्टि अधिकृत' },
  investigation_officer: { en: 'Investigation Officer', ne: 'अनुसन्धान अधिकृत' },
  viewer: { en: 'Viewer', ne: 'अवलोकनकर्ता' },
};

export const LENDER_TYPE_LABELS: Record<LenderType, { en: string; ne: string }> = {
  individual: { en: 'Individual Moneylender', ne: 'व्यक्तिगत साहु' },
  informal_group: { en: 'Informal Lending Group', ne: 'अनौपचारिक समूह' },
  shopkeeper: { en: 'Trader / Merchant', ne: 'व्यापारी / पसल' },
  broker: { en: 'Land / Loan Broker', ne: 'दलाल / मध्यस्थकर्ता' },
};

export const INSTRUMENT_LABELS: Record<CoercedInstrument, { en: string; ne: string }> = {
  tamasuk: { en: 'Inflated Tamasuk Deed', ne: 'बढाइएको तमसुक' },
  blank_cheque: { en: 'Signed Blank Cheque', ne: 'हस्ताक्षरित खाली चेक' },
  land_deed: { en: 'Transferred Land Deed (Rajinama)', ne: 'राजीनामा / जग्गा पास' },
  verbal: { en: 'Verbal / Witnessed Threat', ne: 'मौखिक / धम्कीपूर्ण सहमति' },
  other: { en: 'Other Instrument', ne: 'अन्य कागजात' },
};

export const TX_TYPE_LABELS: Record<TransactionType, { en: string; ne: string }> = {
  loan_disbursement: { en: 'Original Loan Principal', ne: 'सुरुवाती साँवा रकम' },
  interest_demand: { en: 'Additional Interest Demand', ne: 'थप ब्याज दाबी' },
  penalty_charge: { en: 'Penalty / Compounding', ne: 'हर्जाना / चक्रवृद्धि' },
  repayment: { en: 'Victim Repayment', ne: 'पीडितद्वारा भुक्तानी' },
  settlement_payment: { en: 'Mediated Settlement', ne: 'मेलमिलाप भुक्तानी' },
};

export const ASSET_TYPE_LABELS: Record<CollateralAssetType, { en: string; ne: string }> = {
  agricultural_land: { en: 'Agricultural Land', ne: 'कृषि जग्गा' },
  residential_plot: { en: 'Residential Plot (Ghaderi)', ne: 'घडेरी जग्गा' },
  house_building: { en: 'House / Homestead', ne: 'घर तथा कम्पाउन्ड' },
  livestock_gold: { en: 'Gold / Movable Asset', ne: 'सुनचाँदी / चल सम्पत्ति' },
  other: { en: 'Other Property', ne: 'अन्य सम्पत्ति' },
};

export const ENCUMBRANCE_LABELS: Record<EncumbranceStatus, { en: string; ne: string }> = {
  seized_by_lender: { en: 'Seized / Occupied by Lender', ne: 'साहुको कब्जामा' },
  rokkha_hold: { en: 'Land Office Hold (Rokka)', ne: 'मालपोत रोक्का' },
  under_dispute: { en: 'Under Investigation', ne: 'विवाद / छानबिनमा' },
  released: { en: 'Released to Victim', ne: 'पीडितलाई फिर्ता' },
};

export const DOC_CATEGORY_LABELS: Record<DocumentCategory, { en: string; ne: string }> = {
  tamasuk_deed: { en: 'Tamasuk / Loan Paper', ne: 'तमसुक कागज' },
  citizenship_copy: { en: 'Citizenship (Masked Copy)', ne: 'नागरिकता (सुरक्षित प्रति)' },
  land_lalpurja: { en: 'Land Ownership (Lalpurja)', ne: 'जग्गाधनी लालपुर्जा' },
  bank_receipt: { en: 'Bank / Payment Receipt', ne: 'बैंक / भुक्तानी रसिद' },
  police_complaint: { en: 'Police / DAO Petition', ne: 'प्रहरी / प्रशासन निवेदन' },
  court_order: { en: 'Court / Commission Order', ne: 'अदालत / आयोग आदेश' },
  other: { en: 'Supporting Evidence', ne: 'अन्य प्रमाण कागजात' },
};

export const PERMISSION_LABELS: Record<PermissionKey, { en: string; ne: string }> = {
  canRegisterVictim: { en: 'Register victims', ne: 'पीडित दर्ता गर्नुहोस्' },
  canViewVictims: { en: 'View victim records', ne: 'पीडित अभिलेख हेर्नुहोस्' },
  canEditCases: { en: 'Edit victim profiles', ne: 'पीडित विवरण सम्पादन' },
  canManageLenders: { en: 'Add and edit lenders', ne: 'साहु थप्नुहोस् र सम्पादन गर्नुहोस्' },
  canRecordTransactions: { en: 'Record financial transactions', ne: 'वित्तीय कारोबार अभिलेख' },
  canVerifyFinancialDocs: { en: 'Verify financial documents', ne: 'वित्तीय कागजात प्रमाणित गर्नुहोस्' },
  canManageCollateral: { en: 'Manage land and collateral records', ne: 'जग्गा र धितो व्यवस्थापन' },
  canUploadDocuments: { en: 'Upload and view documents', ne: 'कागजात अपलोड र अवलोकन' },
  canUpdateInvestigation: { en: 'Update investigation progress', ne: 'अनुसन्धान प्रगति अद्यावधिक' },
  canExportReports: { en: 'Generate and export reports', ne: 'प्रतिवेदन निर्माण र निर्यात' },
  canViewAuditLogs: { en: 'View audit logs', ne: 'अडिट लग हेर्नुहोस्' },
  canManageUsers: { en: 'Manage staff accounts', ne: 'कर्मचारी खाता व्यवस्थापन' },
};

export const UI_COPY = {
  en: {
    brandTitle: 'UPRF Victim Records',
    brandSubtitle: 'Meter Byaj Case & Relief System',
    navDashboard: 'Dashboard',
    navCases: 'Victim Cases',
    navReports: 'Reports',
    navAdmin: 'Users & Audit',
    registerVictim: 'Register Victim',
    searchPlaceholder: 'Search case no., code, district...',
    allStages: 'All Stages',
    allDistricts: 'All Districts',
    allRisks: 'All Risk Levels',
    installApp: 'Install App',
    onlineLabel: 'Online',
    offlineLabel: 'Offline Mode',
    pendingSync: 'Pending Sync',
    syncNow: 'Sync Now',
    syncing: 'Syncing...',
    allSynced: 'All Changes Synced',
    simulateOffline: 'Offline Sim',
    firebaseBannerTitle: 'Firebase Authentication & Firestore Access Control',
    firebaseBannerDesc:
      'Sign in with Google to verify your staff account, enforce role & district permissions in Cloud Firestore, and record live cases.',
    signInGoogle: 'Sign in with Google',
    signOut: 'Sign Out',
    cloudLive: 'Cloud Firestore Connected',
    activeOperator: 'Authenticated Staff Account',
    notSignedIn: 'Not Signed In',
    criticalAlertsTitle: 'Critical Alerts Requiring Action',
    recentActivityTitle: 'Recent Case & Audit Activity',
    kpiTotalCases: 'Active Victim Cases',
    kpiPredatoryClaimed: 'Total Claimed vs Principal',
    kpiCollateralAtRisk: 'Land / Assets at Risk',
    kpiPendingSync: 'Offline Sync Queue',
    backToCases: 'Back to Cases',
    overviewTab: 'Overview & Progress',
    lendersTab: 'Lenders & Loans',
    collateralTab: 'Land & Collateral',
    documentsTab: 'PDF & Image Docs',
    auditTab: 'Case Audit Log',
    noCasesTitle: 'No matching victim records',
    noCasesDesc: 'Adjust your search filters or check your assigned district access.',
    addLender: 'Add Lender',
    addTransaction: 'Add Transaction',
    addCollateral: 'Add Collateral',
    uploadDocument: 'Attach Document',
    addInvestigationStep: 'Log Investigation Step',
    exportCsv: 'Export CSV Report',
    printSummary: 'Print Case Summary',
    permissionDenied: 'Access restricted for your authenticated account permissions',
    syntheticNotice: 'SYNTHETIC PREVIEW DATA — SIGN IN FOR LIVE FIRESTORE',
  },
  ne: {
    brandTitle: 'UPRF पीडित अभिलेख',
    brandSubtitle: 'मिटरब्याज पीडित व्यवस्थापन प्रणाली',
    navDashboard: 'ड्यासबोर्ड',
    navCases: 'पीडित मुद्दाहरू',
    navReports: 'प्रतिवेदन',
    navAdmin: 'प्रयोगकर्ता र अडिट',
    registerVictim: 'नयाँ पीडित दर्ता',
    searchPlaceholder: 'मुद्दा नं., कोड वा जिल्ला खोज्नुहोस्...',
    allStages: 'सबै चरणहरू',
    allDistricts: 'सबै जिल्लाहरू',
    allRisks: 'सबै जोखिम स्तर',
    installApp: 'एप इन्स्टल',
    onlineLabel: 'अनलाइन',
    offlineLabel: 'अफलाइन मोड',
    pendingSync: 'सिंक बाँकी',
    syncNow: 'सिंक गर्नुहोस्',
    syncing: 'सिंक हुँदै...',
    allSynced: 'सबै विवरण सुरक्षित',
    simulateOffline: 'अफलाइन परीक्षण',
    firebaseBannerTitle: 'Firebase प्रमाणीकरण तथा Firestore पहुँच नियन्त्रण',
    firebaseBannerDesc:
      'आफ्नो कर्मचारी खाता प्रमाणित गर्न, भूमिका र जिल्ला पहुँच लागू गर्न तथा प्रत्यक्ष मुद्दा अभिलेख राख्न Google बाट साइन इन गर्नुहोस्।',
    signInGoogle: 'Google साइन इन',
    signOut: 'साइन आउट',
    cloudLive: 'Cloud Firestore जडित',
    activeOperator: 'प्रमाणित कर्मचारी खाता',
    notSignedIn: 'साइन इन भएको छैन',
    criticalAlertsTitle: 'तत्काल ध्यान दिनुपर्ने संवेदनशील सूचना',
    recentActivityTitle: 'हालका गतिविधि तथा अडिट अभिलेख',
    kpiTotalCases: 'सक्रिय पीडित मुद्दाहरू',
    kpiPredatoryClaimed: 'दाबी रकम र साँवा तुलना',
    kpiCollateralAtRisk: 'जोखिममा रहेको जग्गा / सम्पत्ति',
    kpiPendingSync: 'अफलाइन सिंक सूची',
    backToCases: 'मुद्दा सूचीमा फर्कनुहोस्',
    overviewTab: 'अवलोकन र प्रगति',
    lendersTab: 'साहु र ऋण विवरण',
    collateralTab: 'जग्गा र धितो',
    documentsTab: 'PDF र तस्बिर कागजात',
    auditTab: 'मुद्दा अडिट लग',
    noCasesTitle: 'मिल्दो मुद्दा अभिलेख फेला परेन',
    noCasesDesc: 'खोजी फिल्टर वा तपाईंलाई तोकिएको जिल्ला पहुँच जाँच गर्नुहोस्।',
    addLender: 'साहु थप्नुहोस्',
    addTransaction: 'कारोबार थप्नुहोस्',
    addCollateral: 'धितो थप्नुहोस्',
    uploadDocument: 'कागजात संलग्न गर्नुहोस्',
    addInvestigationStep: 'अनुसन्धान प्रगति थप्नुहोस्',
    exportCsv: 'CSV प्रतिवेदन डाउनलोड',
    printSummary: 'मुद्दा सारांश प्रिन्ट',
    permissionDenied: 'तपाईंको प्रमाणित खातामा यो अधिकार सीमित छ',
    syntheticNotice: 'नमुना पूर्वावलोकन — प्रत्यक्ष अभिलेखका लागि साइन इन गर्नुहोस्',
  },
} as const;

export function t(lang: Language) {
  return UI_COPY[lang];
}
