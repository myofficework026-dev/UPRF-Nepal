import type {
  OrganizationPortalRecord,
  PortalArchiveItem,
  PortalArticle,
  PortalCustomNavItem,
  PortalGalleryItem,
  PortalPublication,
  SolidarityCampaign,
} from '../types/multiTenant';
import orgMeterByajMovementImg from '../assets/images/org_meter_byaj_movement_1794928743867.jpg';
import orgFinancialJusticeMovementImg from '../assets/images/org_financial_justice_movement_1794928743805.jpg';
import orgLandRightsMovementImg from '../assets/images/org_land_rights_movement_1794928744715.jpg';
import orgPeoplesForceNepalImg from '../assets/images/org_peoples_force_nepal_1794928745688.jpg';
import logoMeterByajAndolanImg from '../assets/images/logo_meterbyaj_andolan_1797852939913.jpg';
import logoBittiyaShoshanAndolanImg from '../assets/images/logo_bittiya_shoshan_1797852940530.jpg';
import logoBhumiAdhikarAndolanImg from '../assets/images/logo_bhumi_adhikar_1797852940852.jpg';
import logoPeoplesForceNepalImg from '../assets/images/logo_peoples_force_1797852939744.jpg';
import heroNepalSolidarityImg from '../assets/images/hero_nepal_solidarity_1794927851887.jpg';
import aboutDialogueAssemblyImg from '../assets/images/about_dialogue_assembly_1794927853001.jpg';
import activitiesFieldOutreachImg from '../assets/images/activities_field_outreach_1794927853187.jpg';

export const HUB_ORG_ID = 'uprf-hub';

export const DEFAULT_ORG_LOGO_MAP: Record<string, string> = {
  'meter-byaj-andolan': logoMeterByajAndolanImg,
  'bittiya-shoshan-andolan': logoBittiyaShoshanAndolanImg,
  'bhumi-adhikar-andolan': logoBhumiAdhikarAndolanImg,
  'peoples-force-nepal': logoPeoplesForceNepalImg,
};

export const DEFAULT_PORTAL_NAV: PortalCustomNavItem[] = [
  { id: 'home', labelNe: 'गृहपृष्ठ', labelEn: 'Home', enabled: true },
  { id: 'about', labelNe: 'परिचय र उद्देश्य', labelEn: 'About & Goals', enabled: true },
  { id: 'news', labelNe: 'समाचार तथा गतिविधि', labelEn: 'News & Updates', enabled: true },
  { id: 'archive', labelNe: 'ऐतिहासिक अभिलेख', labelEn: 'Archive', enabled: true },
  { id: 'publications', labelNe: 'प्रकाशन', labelEn: 'Publications', enabled: true },
  { id: 'gallery', labelNe: 'ग्यालरी', labelEn: 'Gallery', enabled: true },
  { id: 'contact', labelNe: 'सम्पर्क', labelEn: 'Contact', enabled: true },
];

export const DEFAULT_ORGANIZATIONS: OrganizationPortalRecord[] = [
  {
    id: 'meter-byaj-andolan',
    slug: 'meter-byaj-andolan',
    subdomain: 'meterbyaj',
    status: 'active',
    sortOrder: 1,
    nameNe: 'मिटरब्याज विरुद्ध किसान मजदुर आन्दोलन, नेपाल',
    nameEn: 'Peasants & Workers Movement Against Usury, Nepal',
    shortTag: 'मिटरब्याज विरुद्ध संघर्ष',
    taglineNe: 'अनुचित लेनदेन, जाली तमसुक र चक्रवृद्धि ब्याजविरुद्ध किसान–मजदुरको न्याय अभियान',
    taglineEn: 'Organized struggle against usury, predatory lending, and forced dispossession.',
    descriptionNe:
      'अनुचित लेनदेन, चक्रवृद्धि ब्याज, जाली तमसुक र जबर्जस्ती सम्पत्ति कब्जाबाट पीडित किसान तथा मजदुरहरूको अधिकार, न्याय र आर्थिक मुक्तिका लागि संगठित जनआन्दोलन।',
    descriptionDetails: [
      'यस आन्दोलनले ग्रामीण तथा सहरी क्षेत्रका श्रमजीवी किसान र मजदुरमाथि हुने मिटरब्याज शोषणविरुद्ध सामूहिक आवाज बुलन्द गर्दै पीडितहरूको न्यायिक अधिकार सुरक्षित गर्ने लक्ष्य राख्दछ।',
      'संगठनका समिति नामावली, ऐतिहासिक सहमति, प्रतिवेदन र आगामी कार्यक्रम तालिकाहरू केन्द्रीय CMS बाट प्रत्यक्ष अद्यावधिक हुन्छन्।',
    ],
    branding: {
      logoUrl: logoMeterByajAndolanImg,
      coverUrl: orgMeterByajMovementImg,
      primaryColor: '#991b1b',
      accentColor: '#d97706',
      surfaceColor: '#faf6f4',
      darkHero: true,
      initials: 'मि',
      fontFamily: 'mukta',
    },
    portalLayout: {
      templateId: 'campaign_urgency',
      heroHeadlineNe: 'मिटरब्याज र जाली तमसुकको अन्त्य, किसान–मजदुरको न्याय',
      heroSubheadlineNe:
        'हडपिएको जमिन र लालपुर्जा फिर्ता, अन्यायपूर्ण ऋण खारेजी र पीडितको मर्यादित जीवनका लागि निरन्तर जनसंघर्ष।',
      primaryCtaLabelNe: 'ताजा गतिविधि हेर्नुहोस्',
      secondaryCtaLabelNe: 'आन्दोलनको अभिलेख',
      customNav: DEFAULT_PORTAL_NAV.map((n) =>
        n.id === 'news' ? { ...n, labelNe: 'संघर्ष तथा समाचार' } : n
      ),
    },
    objectives: [
      {
        number: '०१',
        title: 'मिटरब्याज र अनुचित तमसुकको अन्त्य',
        description:
          'गैरकानुनी र अमानवीय ब्याज असुली तथा जाली कागजातका आधारमा गरिने शोषणविरुद्ध किसान–मजदुर एकता सुदृढ गर्नु।',
      },
      {
        number: '०२',
        title: 'जग्गा, घर र जीविकोपार्जनको रक्षा',
        description:
          'ऋणको नाममा हडपिएको खेतीयोग्य जमिन, लालपुर्जा र आवासीय सम्पत्ति पीडित परिवारलाई न्यायपूर्वक फिर्ता दिलाउन पहल गर्नु।',
      },
      {
        number: '०३',
        title: 'न्यायिक समन्वय र जनचेतना',
        description:
          'पीडित किसान–मजदुरलाई कानुनी प्रक्रिया, उजुरी समन्वय र सामुदायिक संरक्षणसम्बन्धी स्पष्ट जानकारी उपलब्ध गराउनु।',
      },
    ],
    contact: {
      office: 'केन्द्रीय समन्वय कार्यालय, काठमाडौं',
      coordinator: 'आन्दोलन संयोजन सचिवालय',
      phone: '',
      email: '',
      facebookUrl: 'https://www.facebook.com/profile.php?id=100083062643987',
    },
  },
  {
    id: 'bittiya-shoshan-andolan',
    slug: 'bittiya-shoshan-andolan',
    subdomain: 'bittiya',
    status: 'active',
    sortOrder: 2,
    nameNe: 'वित्तीय शोषण विरुद्ध किसान मजदुर आन्दोलन, नेपाल',
    nameEn: 'Peasants & Workers Movement Against Financial Exploitation, Nepal',
    shortTag: 'वित्तीय न्याय र संरक्षण',
    taglineNe: 'चर्को ब्याज, लुकेका शुल्क र संस्थागत वित्तीय शोषणविरुद्ध जनपक्षीय नीति वकालत',
    taglineEn: 'Policy advocacy and community solidarity against unfair financial exploitation.',
    descriptionNe:
      'अनौपचारिक तथा संस्थागत वित्तीय असमानता, चर्को ब्याज, लुकेका शुल्क र आर्थिक दबाबबाट प्रभावित श्रमजीवी किसान र मजदुरहरूको हकहित रक्षा गर्ने जनअभियान।',
    descriptionDetails: [
      'ऋणको चक्रमा फसेका न्यून आय भएका परिवार र श्रमिक वर्गलाई आर्थिक शोषणबाट जोगाउँदै न्यायपूर्ण वित्तीय नीति र पारदर्शी ऋण प्रणालीको पक्षमा संगठनले आवाज उठाउँदछ।',
      'यस पोर्टलमा विशेष प्रतिवेदन, वित्तीय सचेतना सामग्री, दस्तावेज र स्थानीय कार्यक्रमका सूचनाहरू अलग रूपमा व्यवस्थित गरिन्छन्।',
    ],
    branding: {
      logoUrl: logoBittiyaShoshanAndolanImg,
      coverUrl: orgFinancialJusticeMovementImg,
      primaryColor: '#1e3a5f',
      accentColor: '#d97706',
      surfaceColor: '#f5f7fa',
      darkHero: false,
      initials: 'वि',
      fontFamily: 'noto_sans',
    },
    portalLayout: {
      templateId: 'research_advocacy',
      heroHeadlineNe: 'पारदर्शी ऋण प्रणाली र वित्तीय न्यायको पक्षमा संगठित आवाज',
      heroSubheadlineNe:
        'तथ्यगत अध्ययन, नीतिगत ध्यानाकर्षण र श्रमिक–किसानको आर्थिक सुरक्षाका लागि समर्पित डिजिटल पोर्टल।',
      primaryCtaLabelNe: 'दस्तावेज तथा प्रतिवेदन',
      secondaryCtaLabelNe: 'समुदाय संवाद',
      customNav: DEFAULT_PORTAL_NAV.map((n) =>
        n.id === 'publications' ? { ...n, labelNe: 'अध्ययन तथा प्रतिवेदन' } : n
      ),
    },
    objectives: [
      {
        number: '०१',
        title: 'वित्तीय शोषणविरुद्ध सामूहिक प्रतिरोध',
        description:
          'श्रमजीवी जनतामाथि थोपरिने अनुचित ऋण, चक्रवृद्धि शुल्क र आर्थिक दबावको अन्त्यका लागि संगठित पहल गर्नु।',
      },
      {
        number: '०२',
        title: 'पारदर्शी र जनपक्षीय वित्तीय व्यवस्था',
        description:
          'किसान र मजदुरको वास्तविक आय र उत्पादन क्षमताअनुकूल सुलभ तथा न्यायपूर्ण ऋण संरचनाको माग र वकालत गर्नु।',
      },
      {
        number: '०३',
        title: 'सामाजिक सुरक्षा र आर्थिक स्वावलम्बन',
        description:
          'वित्तीय संकटमा परेका परिवारलाई सामाजिक संरक्षण, परामर्श र सामूहिक ऐक्यबद्धताको माध्यमबाट मर्यादित जीवन सुनिश्चित गर्नु।',
      },
    ],
    contact: {
      office: 'केन्द्रीय / क्षेत्रीय समन्वय कार्यालय, नेपाल',
      coordinator: 'संगठन सम्पर्क सचिवालय',
      phone: '',
      email: '',
      facebookUrl: 'https://www.facebook.com/profile.php?id=61586713504764',
    },
  },
  {
    id: 'bhumi-adhikar-andolan',
    slug: 'bhumi-adhikar-andolan',
    subdomain: 'bhumi',
    status: 'active',
    sortOrder: 3,
    nameNe: 'भूमि अधिकार आन्दोलन नेपाल',
    nameEn: 'Land Rights Movement Nepal',
    shortTag: 'भूमि तथा आवास अधिकार',
    taglineNe: 'भूमिहीन, सुकुम्बासी, मोही तथा जोताहा किसानको सुरक्षित आवास र भूमि स्वामित्व अभियान',
    taglineEn: 'Defending secure housing, land tenure, and agrarian justice for working families.',
    descriptionNe:
      'भूमिहीन, सुकुम्बासी, मोही तथा जोताहा किसानहरूको सुरक्षित बसोबास, भूमि स्वामित्व र कृषि न्याय सुनिश्चित गर्न समर्पित संगठित जनआन्दोलन।',
    descriptionDetails: [
      'जमिन जोत्ने र उत्पादनमा रगत–पसिना बगाउने श्रमजीवी समुदायको भूमिमाथिको वैधानिक अधिकार, लालपुर्जा प्राप्ति र विस्थापनविरुद्ध सुरक्षाका लागि संगठनले काम गर्दछ।',
      'यस पोर्टलले भूमि संघर्षको इतिहास, स्थानीय समुदायका कथा, फोटो अभिलेख र आगामी भेलाहरूको आधिकारिक विवरण सुरक्षित राख्छ।',
    ],
    branding: {
      logoUrl: logoBhumiAdhikarAndolanImg,
      coverUrl: orgLandRightsMovementImg,
      primaryColor: '#14532d',
      accentColor: '#a16207',
      surfaceColor: '#fbf9f5',
      darkHero: false,
      initials: 'भू',
      fontFamily: 'noto_serif',
    },
    portalLayout: {
      templateId: 'editorial_story',
      heroHeadlineNe: 'जमिन जोत्नेको अधिकार, सुरक्षित बसोबास र कृषि न्याय',
      heroSubheadlineNe:
        'पुस्तौँदेखि बसोबास गर्दै आएका भूमिहीन परिवार, मोही र साना किसानको सम्मान र स्वामित्वको अभिलेख पोर्टल।',
      primaryCtaLabelNe: 'समुदायका कथा र अभिलेख',
      secondaryCtaLabelNe: 'फोटो ग्यालरी',
      customNav: DEFAULT_PORTAL_NAV.map((n) =>
        n.id === 'archive' ? { ...n, labelNe: 'भूमि अभिलेख' } : n
      ),
    },
    objectives: [
      {
        number: '०१',
        title: 'भूमिहीन तथा जोताहा किसानको भूमि स्वामित्व',
        description:
          'वास्तविक भूमिहीन, सुकुम्बासी र कृषि श्रमिक परिवारलाई सुरक्षित जग्गाधनी प्रमाणपुर्जा र कृषि भूमिमा पहुँच दिलाउनु।',
      },
      {
        number: '०२',
        title: 'जबर्जस्ती उठीबास र भू–अतिक्रमणविरुद्ध संरक्षण',
        description:
          'कुनै पनि बहानामा श्रमजीवी बस्ती र सामुदायिक कृषि भूमिबाट हुने अन्यायपूर्ण विस्थापन रोक्न संगठित आवाज उठाउनु।',
      },
      {
        number: '०३',
        title: 'वैज्ञानिक भूमिसुधार र कृषि न्याय',
        description:
          'उत्पादनशील भूमिको न्यायपूर्ण वितरण र साना किसानमुखी कृषि प्रणालीका लागि निरन्तर जनदबाब र संवाद सञ्चालन गर्नु।',
      },
    ],
    contact: {
      office: 'भूमि अधिकार समन्वय कार्यालय, नेपाल',
      coordinator: 'आन्दोलन सम्पर्क समिति',
      phone: '',
      email: '',
      facebookUrl: 'https://www.facebook.com/profile.php?id=61562326557782',
    },
  },
  {
    id: 'peoples-force-nepal',
    slug: 'peoples-force-nepal',
    subdomain: 'peoplesforce',
    status: 'active',
    sortOrder: 4,
    nameNe: 'Peoples Force Nepal',
    nameEn: 'Peoples Force Nepal',
    shortTag: 'जनएकता र नागरिक अभियान',
    taglineNe: 'युवा, महिला, श्रमिक र सचेत नागरिकहरूको सामाजिक न्याय तथा ऐक्यबद्धता शक्ति',
    taglineEn: 'Youth, women, workers, and civic solidarity mobilized for social justice.',
    descriptionNe:
      'युवा, महिला, श्रमिक र सचेत नागरिकहरूको सामूहिक ऊर्जा परिचालन गर्दै सामाजिक न्याय, नागरिक स्वतन्त्रता र जनअधिकारको रक्षामा सक्रिय संगठित शक्ति।',
    descriptionDetails: [
      'Peoples Force Nepal ले अनुशासित जनसंगठन, सामुदायिक ऐक्यबद्धता र नागरिक निगरानीमार्फत सामाजिक तथा आर्थिक रूपान्तरणका अभियानमा सक्रिय सहभागिता जनाउँदछ।',
      'यस पोर्टलमार्फत युवा अभियान, स्वयंसेवी कार्यक्रम, गतिविधि ग्यालरी र संयुक्त मोर्चाका सहकार्य विवरणहरू प्रत्यक्ष प्रकाशित गरिन्छन्।',
    ],
    branding: {
      logoUrl: logoPeoplesForceNepalImg,
      coverUrl: orgPeoplesForceNepalImg,
      primaryColor: '#111827',
      accentColor: '#dc2626',
      surfaceColor: '#f8f8f9',
      darkHero: true,
      initials: 'PF',
      fontFamily: 'mukta',
    },
    portalLayout: {
      templateId: 'youth_action',
      heroHeadlineNe: 'सचेत युवा, संगठित नागरिक र साझा सामाजिक न्याय',
      heroSubheadlineNe:
        'किसान, मजदुर र भूमि अधिकार आन्दोलनहरूसँग ऐक्यबद्ध भई अन्यायविरुद्ध उभिने नागरिक तथा युवा शक्ति।',
      primaryCtaLabelNe: 'अभियान र गतिविधि',
      secondaryCtaLabelNe: 'ऐक्यबद्धतामा जोडिनुहोस्',
      customNav: DEFAULT_PORTAL_NAV.map((n) =>
        n.id === 'news' ? { ...n, labelNe: 'अभियान तथा अपडेट' } : n
      ),
    },
    objectives: [
      {
        number: '०१',
        title: 'नागरिक सचेतना र जनसंगठन',
        description:
          'युवा तथा श्रमजीवी समुदायलाई संवैधानिक अधिकार, सामाजिक उत्तरदायित्व र नागरिक एकतामा संगठित गर्नु।',
      },
      {
        number: '०२',
        title: 'विभेद र अन्यायविरुद्ध शान्तिपूर्ण पहल',
        description:
          'सबैखाले सामाजिक असमानता, भ्रष्टाचार र श्रम शोषणविरुद्ध जनमुखी अभियान र नागरिक निगरानी प्रवर्द्धन गर्नु।',
      },
      {
        number: '०३',
        title: 'मोर्चागत सहकार्य र ऐक्यबद्धता',
        description:
          'UPRF Nepal सँग आबद्ध किसान, मजदुर र भूमि अधिकार आन्दोलनहरूसँग काँधमा काँध मिलाई साझा अभियान सञ्चालन गर्नु।',
      },
    ],
    contact: {
      office: 'केन्द्रीय सम्पर्क सचिवालय, काठमाडौं',
      coordinator: 'जनसम्पर्क इकाइ',
      phone: '',
      email: '',
      facebookUrl: 'https://www.facebook.com/profile.php?id=61584017043031',
    },
  },
];

export const DEFAULT_PORTAL_ARTICLES: PortalArticle[] = [
  {
    id: 'art-hub-launch',
    ownerOrgId: HUB_ORG_ID,
    sharedToHub: true,
    type: 'notice',
    titleNe: 'संयुक्त जनअधिकार मोर्चा, नेपालको साझा बहु-पोर्टल डिजिटल मञ्च',
    titleEn: 'Shared Multi-Portal Digital Platform of UPRF Nepal',
    slug: 'uprf-shared-platform',
    summaryNe:
      'विभिन्न जनआन्दोलन र चार आबद्ध जनसंगठनका अलग डिजिटल पोर्टल, ऐतिहासिक अभिलेख र ऐक्यबद्धता समन्वय एउटै साझा प्रणालीमा।',
    bodyNe:
      'संयुक्त जनअधिकार मोर्चा, नेपाल कुनै राजनीतिक पार्टी होइन; यो विभिन्न सामाजिक, आर्थिक, राजनीतिक तथा जनअधिकारका मुद्दामा संघर्षरत संगठनहरूलाई जोड्ने साझा प्लेटफर्म हो। आबद्ध प्रत्येक जनसंगठनको आफ्नै रंग, लोगो, समाचार, अभिलेख र ग्यालरी अलग रूपमा व्यवस्थापन हुन्छ र भविष्यमा थप संगठन सहजै आबद्ध गर्न सकिन्छ।',
    coverUrl: heroNepalSolidarityImg,
    author: 'UPRF नेपाल सचिवालय',
    tags: ['साझा मञ्च', 'अभिलेख', 'ऐक्यबद्धता'],
    status: 'published',
    publishedAt: '2026-03-15',
  },
  {
    id: 'art-mb-1',
    ownerOrgId: 'meter-byaj-andolan',
    sharedToHub: true,
    type: 'news',
    titleNe: 'मिटरब्याज पीडित अधिकार तथा न्याय समन्वय अभियान',
    titleEn: 'Meter Byaj Victim Rights and Justice Coordination Campaign',
    slug: 'meterbyaj-justice-campaign',
    summaryNe:
      'जिल्ला तथा स्थानीय तहमा अनुचित लेनदेनबाट पीडित किसान र मजदुरहरूको आवाज संकलन तथा सचेतना संवाद।',
    bodyNe:
      'ग्रामीण तथा सहरी क्षेत्रका श्रमजीवी किसान–मजदुरमाथि हुने अनुचित ब्याज असुली र जाली तमसुकविरुद्ध सामूहिक समन्वय, कागजात सचेतना र न्यायिक पहुँच विस्तार गर्न नियमित संवाद कार्यक्रम सञ्चालन गरिन्छ।',
    coverUrl: orgMeterByajMovementImg,
    author: 'मिटरब्याज आन्दोलन सचिवालय',
    tags: ['मिटरब्याज', 'किसान मजदुर', 'न्याय'],
    status: 'published',
    publishedAt: '2026-03-10',
  },
  {
    id: 'art-bs-1',
    ownerOrgId: 'bittiya-shoshan-andolan',
    sharedToHub: true,
    type: 'opinion',
    titleNe: 'वित्तीय साक्षरता, रसिद अभिलेख र न्यायपूर्ण ऋण प्रणालीको माग',
    titleEn: 'Financial Literacy, Receipt Records and Fair Credit Demands',
    slug: 'bittiya-fair-credit-advocacy',
    summaryNe:
      'ऋण सम्झौता पारदर्शिता र किसान–श्रमिकको वास्तविक उत्पादन क्षमताअनुकूल वित्तीय संरक्षणसम्बन्धी अवधारणा।',
    bodyNe:
      'चर्को ब्याज, लुकेका शुल्क र असमान ऋण शर्तका कारण श्रमजीवी परिवारको जीविकोपार्जन संकटमा पर्ने अवस्थाको अन्त्यका लागि तथ्यमा आधारित संवाद र नीतिगत ध्यानाकर्षण आवश्यक छ।',
    coverUrl: orgFinancialJusticeMovementImg,
    author: 'वित्तीय शोषण विरुद्ध आन्दोलन',
    tags: ['वित्तीय न्याय', 'अध्ययन', 'सचेतना'],
    status: 'published',
    publishedAt: '2026-03-08',
  },
  {
    id: 'art-ba-1',
    ownerOrgId: 'bhumi-adhikar-andolan',
    sharedToHub: true,
    type: 'news',
    titleNe: 'सुरक्षित आवास, मोही हक र लालपुर्जा अधिकार संवाद सभा',
    titleEn: 'Secure Housing, Tenant Rights and Land Ownership Dialogue',
    slug: 'bhumi-housing-dialogue',
    summaryNe:
      'भूमिहीन तथा कृषि श्रमिक समुदायको भूमि स्वामित्व र उठीबासविरुद्ध सामुदायिक ऐक्यबद्धता कार्यक्रम।',
    bodyNe:
      'वास्तविक भूमिहीन, सुकुम्बासी र जोताहा किसानको सुरक्षित बसोबास र जग्गाधनी प्रमाणपुर्जा सुनिश्चितताका लागि प्रदेश र स्थानीय स्तरमा संवाद तथा अभिलेख संकलन जारी छ।',
    coverUrl: orgLandRightsMovementImg,
    author: 'भूमि अधिकार आन्दोलन नेपाल',
    tags: ['भूमि अधिकार', 'आवास', 'कृषि न्याय'],
    status: 'published',
    publishedAt: '2026-03-05',
  },
  {
    id: 'art-pf-1',
    ownerOrgId: 'peoples-force-nepal',
    sharedToHub: true,
    type: 'event',
    titleNe: 'युवा तथा नागरिक अधिकार ऐक्यबद्धता संवाद कार्यक्रम',
    titleEn: 'Youth and Civic Rights Solidarity Dialogue',
    slug: 'peoplesforce-youth-solidarity',
    summaryNe:
      'सामाजिक न्याय, नागरिक निगरानी र जनआन्दोलनबीचको सहकार्य सुदृढ बनाउन युवा संवाद तथा स्वयंसेवी समन्वय।',
    bodyNe:
      'Peoples Force Nepal ले विभिन्न सामाजिक र आर्थिक न्यायका आन्दोलनहरूसँग ऐक्यबद्धता जनाउँदै सचेत युवा तथा नागरिकहरूको सहभागिता अभिवृद्धि गर्न खुला संवाद कार्यक्रम आयोजना गर्दछ।',
    coverUrl: orgPeoplesForceNepalImg,
    author: 'Peoples Force Nepal',
    tags: ['युवा', 'नागरिक अभियान', 'ऐक्यबद्धता'],
    status: 'published',
    publishedAt: '2026-03-01',
  },
];

export const DEFAULT_PORTAL_ARCHIVES: PortalArchiveItem[] = [
  {
    id: 'arc-mb-1',
    ownerOrgId: 'meter-byaj-andolan',
    sharedToHub: true,
    year: '2080',
    eventDateBs: '२०८० चैत / २०८१',
    eventDateAd: '2024',
    district: 'काठमाडौं',
    province: 'बागमती',
    milestoneType: 'movement',
    titleNe: 'मेची–चितवन–काठमाडौं न्याय मार्च र मिटरब्याज विरुद्ध संघर्ष अभिलेख',
    descriptionNe:
      'देशका विभिन्न जिल्लाबाट पीडित किसान तथा मजदुरहरू सहभागी भई अनुचित लेनदेन र जाली तमसुकविरुद्ध शान्तिपूर्ण न्याय मार्च तथा ध्यानाकर्षण कार्यक्रम सम्पन्न। आधिकारिक दस्तावेज तथा सहमतिहरू यस अभिलेखमा क्रमशः थपिनेछन्।',
    documentUrl: '',
    mediaUrl: orgMeterByajMovementImg,
    createdAt: '2026-03-01',
  },
  {
    id: 'arc-bs-1',
    ownerOrgId: 'bittiya-shoshan-andolan',
    sharedToHub: true,
    year: '2081',
    eventDateBs: '२०८१',
    eventDateAd: '2024',
    district: 'काठमाडौं',
    province: 'बागमती',
    milestoneType: 'memorandum',
    titleNe: 'वित्तीय शोषणविरुद्ध सामुदायिक समस्या संकलन तथा ध्यानाकर्षण',
    descriptionNe:
      'अनौपचारिक तथा संस्थागत वित्तीय शोषणबाट प्रभावित परिवारका अनुभव, कागजात सचेतना र न्यायिक सुधारका मागहरू अभिलेखबद्ध गर्ने क्रम सुरु।',
    documentUrl: '',
    mediaUrl: orgFinancialJusticeMovementImg,
    createdAt: '2026-03-02',
  },
  {
    id: 'arc-ba-1',
    ownerOrgId: 'bhumi-adhikar-andolan',
    sharedToHub: true,
    year: '2081',
    eventDateBs: '२०८१',
    eventDateAd: '2024',
    district: 'विभिन्न जिल्ला',
    province: 'मधेश',
    milestoneType: 'assembly',
    titleNe: 'भूमिहीन तथा जोताहा किसानको भूमि अधिकार संवाद श्रृंखला',
    descriptionNe:
      'सुरक्षित बसोबास, मोही हक र लालपुर्जा अधिकारका विषयमा स्थानीय समुदायस्तरका भेला र सुझावहरूको संग्रह।',
    documentUrl: '',
    mediaUrl: orgLandRightsMovementImg,
    createdAt: '2026-03-03',
  },
  {
    id: 'arc-pf-1',
    ownerOrgId: 'peoples-force-nepal',
    sharedToHub: true,
    year: '2082',
    eventDateBs: '२०८२',
    eventDateAd: '2025',
    district: 'काठमाडौं',
    province: 'बागमती',
    milestoneType: 'rally',
    titleNe: 'युवा, महिला र नागरिक एकता तथा साझा मोर्चा ऐक्यबद्धता',
    descriptionNe:
      'विभिन्न जनअधिकार आन्दोलनबीच साझा डिजिटल मञ्च, ऐक्यबद्धता संवाद र नागरिक सचेतना पहलहरूको दस्तावेजीकरण।',
    documentUrl: '',
    mediaUrl: orgPeoplesForceNepalImg,
    createdAt: '2026-03-04',
  },
];

export const DEFAULT_PORTAL_PUBLICATIONS: PortalPublication[] = [
  {
    id: 'ppub-hub-1',
    ownerOrgId: HUB_ORG_ID,
    sharedToHub: true,
    type: 'manifesto',
    titleNe: 'साझा जनअधिकार मञ्चको अवधारणा र सहकार्य आधार',
    summaryNe: 'विभिन्न स्वतन्त्र जनसंगठन र आन्दोलनबीच एकता, संवाद र ऐक्यबद्धताका मूल सिद्धान्त।',
    year: '२०८२',
    fileUrl: '',
    coverUrl: aboutDialogueAssemblyImg,
  },
  {
    id: 'ppub-mb-1',
    ownerOrgId: 'meter-byaj-andolan',
    sharedToHub: true,
    type: 'pamphlet',
    titleNe: 'मिटरब्याज पीडित अधिकार तथा कागजात सचेतना पुस्तिका',
    summaryNe: 'अनुचित लेनदेन र तमसुकसम्बन्धी कानुनी जानकारी र सामुदायिक समन्वय मार्गदर्शिका।',
    year: '२०८१',
    fileUrl: '',
    coverUrl: orgMeterByajMovementImg,
  },
  {
    id: 'ppub-bs-1',
    ownerOrgId: 'bittiya-shoshan-andolan',
    sharedToHub: true,
    type: 'report',
    titleNe: 'वित्तीय शोषण र पारदर्शी ऋण प्रणालीसम्बन्धी संक्षिप्त टिप्पणी',
    summaryNe: 'श्रमिक र किसानका वित्तीय चुनौती तथा जनपक्षीय सुधारका प्राथमिकता।',
    year: '२०८२',
    fileUrl: '',
    coverUrl: orgFinancialJusticeMovementImg,
  },
  {
    id: 'ppub-ba-1',
    ownerOrgId: 'bhumi-adhikar-andolan',
    sharedToHub: true,
    type: 'statement',
    titleNe: 'भूमि अधिकार, सुरक्षित आवास र कृषि न्यायसम्बन्धी मागपत्र',
    summaryNe: 'भूमिहीन तथा जोताहा किसानको अधिकार सुरक्षाका प्रमुख बुँदाहरू।',
    year: '२०८१',
    fileUrl: '',
    coverUrl: orgLandRightsMovementImg,
  },
];

export const DEFAULT_PORTAL_GALLERY: PortalGalleryItem[] = [
  {
    id: 'pgal-hub-1',
    ownerOrgId: HUB_ORG_ID,
    sharedToHub: true,
    mediaType: 'image',
    url: heroNepalSolidarityImg,
    thumbnailUrl: heroNepalSolidarityImg,
    titleNe: 'साझा जनअधिकार ऐक्यबद्धता दृश्य',
    captionNe: 'नेपालका विभिन्न सामाजिक, आर्थिक र जनअधिकार आन्दोलनहरूको एकता र सहकार्य।',
    date: '२०८२',
  },
  {
    id: 'pgal-hub-2',
    ownerOrgId: HUB_ORG_ID,
    sharedToHub: true,
    mediaType: 'image',
    url: aboutDialogueAssemblyImg,
    thumbnailUrl: aboutDialogueAssemblyImg,
    titleNe: 'सार्वजनिक संवाद तथा समन्वय भेला',
    captionNe: 'अधिकार सचेतना, साझा नीति संवाद र अभिलेख समीक्षा कार्यक्रम।',
    date: '२०८२',
  },
  {
    id: 'pgal-hub-3',
    ownerOrgId: HUB_ORG_ID,
    sharedToHub: true,
    mediaType: 'image',
    url: activitiesFieldOutreachImg,
    thumbnailUrl: activitiesFieldOutreachImg,
    titleNe: 'समुदायस्तरको प्रत्यक्ष समन्वय',
    captionNe: 'स्थानीय समुदाय र पीडित परिवारसँगको संवाद तथा जानकारी संकलन।',
    date: '२०८१',
  },
  {
    id: 'pgal-mb-1',
    ownerOrgId: 'meter-byaj-andolan',
    sharedToHub: true,
    mediaType: 'image',
    url: orgMeterByajMovementImg,
    thumbnailUrl: orgMeterByajMovementImg,
    titleNe: 'मिटरब्याज विरुद्ध किसान–मजदुर एकता',
    captionNe: 'अनुचित लेनदेनविरुद्ध संगठित आवाज र न्यायिक समन्वय।',
    date: '२०८१',
  },
  {
    id: 'pgal-bs-1',
    ownerOrgId: 'bittiya-shoshan-andolan',
    sharedToHub: true,
    mediaType: 'image',
    url: orgFinancialJusticeMovementImg,
    thumbnailUrl: orgFinancialJusticeMovementImg,
    titleNe: 'वित्तीय न्याय र सचेतना अभियान',
    captionNe: 'वित्तीय शोषणविरुद्ध सामुदायिक कागजात समीक्षा र संवाद।',
    date: '२०८१',
  },
  {
    id: 'pgal-ba-1',
    ownerOrgId: 'bhumi-adhikar-andolan',
    sharedToHub: true,
    mediaType: 'image',
    url: orgLandRightsMovementImg,
    thumbnailUrl: orgLandRightsMovementImg,
    titleNe: 'भूमि अधिकार र सुरक्षित आवास अभियान',
    captionNe: 'भूमिहीन तथा कृषि श्रमिक समुदायको हकअधिकार रक्षाका लागि संगठित पहल।',
    date: '२०८१',
  },
  {
    id: 'pgal-pf-1',
    ownerOrgId: 'peoples-force-nepal',
    sharedToHub: true,
    mediaType: 'image',
    url: orgPeoplesForceNepalImg,
    thumbnailUrl: orgPeoplesForceNepalImg,
    titleNe: 'Peoples Force Nepal — नागरिक ऐक्यबद्धता',
    captionNe: 'युवा, महिला र श्रमिकहरूको साझा ऊर्जा र सामाजिक न्याय अभियान।',
    date: '२०८२',
  },
];

export const DEFAULT_SOLIDARITY_CAMPAIGNS: SolidarityCampaign[] = [
  {
    id: 'sol-economic-justice',
    titleNe: 'ऋण, ब्याज र वित्तीय शोषणविरुद्ध संयुक्त ऐक्यबद्धता अभियान',
    titleEn: 'Joint Solidarity Against Predatory Lending & Financial Exploitation',
    summaryNe:
      'मिटरब्याज र संस्थागत वित्तीय शोषणबाट पीडित परिवारको न्याय र आर्थिक संरक्षणका लागि जनसंगठनहरूबीच साझा सहकार्य।',
    bodyNe:
      'यस संयुक्त अभियानमा मिटरब्याज विरुद्ध किसान मजदुर आन्दोलन, वित्तीय शोषण विरुद्ध किसान मजदुर आन्दोलन र Peoples Force Nepal ले तथ्य संकलन, कानुनी सचेतना र जनदबाबमा आपसी समन्वय गर्दछन्।',
    participatingOrgIds: ['meter-byaj-andolan', 'bittiya-shoshan-andolan', 'peoples-force-nepal'],
    status: 'active',
    location: 'राष्ट्रव्यापी समन्वय',
    dateLabel: 'निरन्तर अभियान',
    callToActionUrl: '',
    coverUrl: orgMeterByajMovementImg,
    createdAt: '2026-03-10',
  },
  {
    id: 'sol-land-livelihood',
    titleNe: 'सुरक्षित आवास, भूमि स्वामित्व र जीविकोपार्जन रक्षा सहकार्य',
    titleEn: 'Collaboration for Secure Housing, Land Rights & Livelihood Protection',
    summaryNe:
      'विस्थापन, ऋणको नाममा जग्गा कब्जा र भूमिहीनताविरुद्ध चारवटै जनसंगठनको साझा संवाद तथा ऐक्यबद्धता अपिल।',
    bodyNe:
      'भूमि अधिकार आन्दोलन नेपाल र अन्य आबद्ध आन्दोलनहरूले स्थानीय तहमा पीडित परिवारको बसोबास संरक्षण, अभिलेखीकरण र नीतिगत वकालतका लागि सहकार्य अघि बढाएका छन्।',
    participatingOrgIds: ['bhumi-adhikar-andolan', 'meter-byaj-andolan', 'peoples-force-nepal'],
    status: 'active',
    location: 'प्रदेश तथा जिल्ला समन्वय',
    dateLabel: '२०८२ / २०२६',
    callToActionUrl: '',
    coverUrl: orgLandRightsMovementImg,
    createdAt: '2026-03-08',
  },
];

export function createEmptyOrganizationTemplate(index: number): OrganizationPortalRecord {
  const num = index + 1;
  return {
    id: `org-${Date.now().toString(36)}`,
    slug: `new-org-${num}`,
    subdomain: `org${num}`,
    status: 'draft',
    sortOrder: num,
    nameNe: '',
    nameEn: '',
    shortTag: 'जनअधिकार अभियान',
    taglineNe: '',
    taglineEn: '',
    descriptionNe: '',
    descriptionDetails: [],
    branding: {
      logoUrl: '/images/uprf-nepal-logo.png',
      coverUrl: heroNepalSolidarityImg,
      primaryColor: '#7c2d12',
      accentColor: '#d97706',
      surfaceColor: '#faf8f5',
      darkHero: true,
      initials: `स${num}`,
      fontFamily: 'mukta',
    },
    portalLayout: {
      templateId: 'editorial_story',
      heroHeadlineNe: '',
      heroSubheadlineNe: '',
      primaryCtaLabelNe: 'ताजा गतिविधि हेर्नुहोस्',
      secondaryCtaLabelNe: 'अभिलेख हेर्नुहोस्',
      customNav: DEFAULT_PORTAL_NAV.map((n) => ({ ...n })),
    },
    objectives: [
      { number: '०१', title: '', description: '' },
    ],
    contact: {
      office: '',
      coordinator: '',
      phone: '',
      email: '',
      facebookUrl: '',
    },
  };
}
