export type OrganizationSlug =
  | 'meter-byaj-andolan'
  | 'bittiya-shoshan-andolan'
  | 'bhumi-adhikar-andolan'
  | 'peoples-force-nepal';

export interface OrganizationObjectiveItem {
  number: string;
  title: string;
  description: string;
}

export interface OrganizationCampaignItem {
  id: string;
  categoryLabel: string;
  title: string;
  summary: string;
  schedulePlaceholder: string;
  locationPlaceholder: string;
}

export interface ConstituentOrganization {
  slug: OrganizationSlug;
  name: string;
  englishSubtitle: string;
  shortTag: string;
  facebookUrl: string;
  bannerImageSrc: string;
  bannerImageAlt: string;
  introLead: string;
  introDetails: string[];
  editableStatusNote: string;
  objectives: OrganizationObjectiveItem[];
  campaigns: OrganizationCampaignItem[];
  contactPlaceholder: {
    office: string;
    coordinator: string;
    emailOrPhone: string;
  };
}

export const CONSTITUENT_ORGANIZATIONS: ConstituentOrganization[] = [
  {
    slug: 'meter-byaj-andolan',
    name: 'मिटरब्याज विरुद्ध किसान मजदुर आन्दोलन, नेपाल',
    englishSubtitle: 'Peasants & Workers Movement Against Usury, Nepal',
    shortTag: 'मिटरब्याज विरुद्ध संघर्ष',
    facebookUrl: 'https://www.facebook.com/profile.php?id=100083062643987',
    bannerImageSrc:
      '/images/organizations/meterbyaj.jpg',
    bannerImageAlt:
      'मिटरब्याज विरुद्ध किसान मजदुर आन्दोलन, नेपालको सामुदायिक ऐक्यबद्धता यात्रा',
    introLead:
      'अनुचित लेनदेन, चक्रवृद्धि ब्याज, जाली तमसुक र जबर्जस्ती सम्पत्ति कब्जाबाट पीडित किसान तथा मजदुरहरूको अधिकार, न्याय र आर्थिक मुक्तिका लागि संगठित जनआन्दोलन।',
    introDetails: [
      'यस संगठनले ग्रामीण तथा सहरी क्षेत्रका श्रमजीवी किसान र मजदुरमाथि हुने मिटरब्याज शोषणविरुद्ध सामूहिक आवाज बुलन्द गर्दै पीडितहरूको न्यायिक अधिकार सुरक्षित गर्ने लक्ष्य राख्दछ।',
      'यस पृष्ठका विस्तृत दस्तावेज, समिति नामावली तथा आगामी कार्यक्रम तालिकाहरू संगठनको आधिकारिक अद्यावधिक अनुसार सहजै सम्पादन गर्न मिल्ने गरी राखिएका छन्।',
    ],
    editableStatusNote:
      'सम्पादनयोग्य संगठन प्रोफाइल · अपुष्ट घटना वा काल्पनिक तथ्याङ्क बिना वास्तविक विवरण अद्यावधिक गर्न मिल्ने संरचना।',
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
    campaigns: [
      {
        id: 'mb-campaign-1',
        categoryLabel: 'अभियान',
        title: 'मिटरब्याज पीडित अधिकार तथा न्याय अभियान',
        summary:
          'जिल्ला तथा स्थानीय तहमा पीडित किसान र मजदुरहरूको संगठित आवाज निर्माण तथा शान्तिपूर्ण ध्यानाकर्षण कार्यक्रम।',
        schedulePlaceholder: 'मिति: संगठनको आगामी तालिका अनुसार अद्यावधिक गरिने',
        locationPlaceholder: 'स्थान: सम्बन्धित जिल्ला समिति अनुसार',
      },
      {
        id: 'mb-campaign-2',
        categoryLabel: 'समुदाय संवाद',
        title: 'पीडित सहायता तथा कागजात सचेतना कार्यक्रम',
        summary:
          'अनुचित लेनदेनसम्बन्धी कानुनी व्यवस्था र अधिकारबारे स्थानीय समुदायमा जनसंवाद तथा परामर्श सत्र।',
        schedulePlaceholder: 'समय: नियमित समन्वय तालिका अनुसार अद्यावधिक गरिने',
        locationPlaceholder: 'स्थान: स्थानीय समुदाय र वडा स्तरमा',
      },
    ],
    contactPlaceholder: {
      office: 'सम्बन्धित प्रदेश / जिल्ला समन्वय कार्यालय (अद्यावधिक गर्न मिल्ने)',
      coordinator: 'आन्दोलन संयोजन सचिवालय (नाम थप्न मिल्ने)',
      emailOrPhone: 'आधिकारिक Facebook पेज वा अद्यावधिक फोन नम्बर मार्फत सम्पर्क',
    },
  },
  {
    slug: 'bittiya-shoshan-andolan',
    name: 'वित्तीय शोषण विरुद्ध किसान मजदुर आन्दोलन, नेपाल',
    englishSubtitle: 'Peasants & Workers Movement Against Financial Exploitation, Nepal',
    shortTag: 'वित्तीय न्याय र संरक्षण',
    facebookUrl: 'https://www.facebook.com/profile.php?id=61586713504764',
    bannerImageSrc:
      '/images/organizations/financial-exploitation.jpg',
    bannerImageAlt:
      'वित्तीय शोषण विरुद्ध किसान मजदुर आन्दोलन, नेपालको सामुदायिक कागजात समीक्षा सभा',
    introLead:
      'अनौपचारिक तथा संस्थागत वित्तीय असमानता, चर्को ब्याज, लुकेका शुल्क र आर्थिक दबाबबाट प्रभावित श्रमजीवी किसान र मजदुरहरूको हकहित रक्षा गर्ने जनअभियान।',
    introDetails: [
      'ऋणको चक्रमा फसेका न्यून आय भएका परिवार र श्रमिक वर्गलाई आर्थिक शोषणबाट जोगाउँदै न्यायपूर्ण वित्तीय नीति र पारदर्शी ऋण प्रणालीको पक्षमा संगठनले आवाज उठाउँदछ।',
      'यस संगठनका विशेष प्रतिवेदन, स्थानीय समिति र आगामी कार्यक्रमका मितिहरू आधिकारिक सूचना अनुसार अद्यावधिक गर्न सकिन्छ।',
    ],
    editableStatusNote:
      'सम्पादनयोग्य संगठन प्रोफाइल · काल्पनिक आँकडा वा अपुष्ट दाबी बिना वास्तविक विवरण अद्यावधिक गर्न मिल्ने संरचना।',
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
    campaigns: [
      {
        id: 'bs-campaign-1',
        categoryLabel: 'अभियान',
        title: 'वित्तीय शोषणविरुद्ध जनअधिकार अभियान',
        summary:
          'पीडित बचतकर्ता, ऋणी किसान तथा श्रमिकहरूको समस्या संकलन र न्यायिक समाधानका लागि नीतिगत ध्यानाकर्षण कार्यक्रम।',
        schedulePlaceholder: 'मिति: आगामी सार्वजनिक सूचना अनुसार अद्यावधिक गरिने',
        locationPlaceholder: 'स्थान: क्षेत्रीय तथा जिल्ला समन्वय केन्द्र',
      },
      {
        id: 'bs-campaign-2',
        categoryLabel: 'जनकार्यक्रम',
        title: 'वित्तीय साक्षरता तथा अधिकार अन्तरक्रिया',
        summary:
          'ऋण सम्झौता, रसिद अभिलेख र नागरिक अधिकारबारे स्थानीय समुदायस्तरमा खुला संवाद तथा प्रशिक्षण।',
        schedulePlaceholder: 'समय: तालिका अनुसार अद्यावधिक गरिने',
        locationPlaceholder: 'स्थान: स्थानीय समुदाय हल / समिति',
      },
    ],
    contactPlaceholder: {
      office: 'केन्द्रीय / क्षेत्रीय समन्वय कार्यालय (पूर्ण ठेगाना थप्न मिल्ने)',
      coordinator: 'संगठन सम्पर्क सचिवालय (नाम थप्न मिल्ने)',
      emailOrPhone: 'आधिकारिक Facebook पेज वा अद्यावधिक सम्पर्क नम्बर',
    },
  },
  {
    slug: 'bhumi-adhikar-andolan',
    name: 'भूमि अधिकार आन्दोलन, नेपाल',
    englishSubtitle: 'Land Rights Movement, Nepal',
    shortTag: 'भूमि तथा आवास अधिकार',
    facebookUrl: 'https://www.facebook.com/profile.php?id=61562326557782',
    bannerImageSrc:
      '/images/organizations/land-rights.jpg',
    bannerImageAlt:
      'भूमि अधिकार आन्दोलन, नेपालका किसान र ग्रामीण समुदायको खेतीयोग्य भूमि परिसर दृश्य',
    introLead:
      'भूमिहीन, सुकुम्बासी, मोही तथा जोताहा किसानहरूको सुरक्षित बसोबास, भूमि स्वामित्व र कृषि न्याय सुनिश्चित गर्न समर्पित संगठित जनआन्दोलन।',
    introDetails: [
      'जमिन जोत्ने र उत्पादनमा रगत–पसिना बगाउने श्रमजीवी समुदायको भूमिमाथिको वैधानिक अधिकार, लालपुर्जा प्राप्ति र विस्थापनविरुद्ध सुरक्षाका लागि संगठनले काम गर्दछ।',
      'यस पृष्ठमा भूमि अभियानसम्बन्धी स्थानीय कार्यक्रम, समिति विवरण र आगामी कार्यतालिका सजिलै सम्पादन गर्न सकिन्छ।',
    ],
    editableStatusNote:
      'सम्पादनयोग्य संगठन प्रोफाइल · अपुष्ट घटना वा काल्पनिक तथ्याङ्क बिना वास्तविक विवरण अद्यावधिक गर्न मिल्ने संरचना।',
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
    campaigns: [
      {
        id: 'ba-campaign-1',
        categoryLabel: 'अभियान',
        title: 'सुरक्षित आवास तथा लालपुर्जा अधिकार अभियान',
        summary:
          'भूमिहीन र अव्यवस्थित बसोबासी परिवारहरूको हकअधिकार सुनिश्चित गर्न सामुदायिक भेला र स्थानीय समन्वय कार्यक्रम।',
        schedulePlaceholder: 'मिति: आगामी कार्यतालिका अनुसार अद्यावधिक गरिने',
        locationPlaceholder: 'स्थान: सम्बन्धित जिल्ला तथा पालिका स्तरमा',
      },
      {
        id: 'ba-campaign-2',
        categoryLabel: 'जनकार्यक्रम',
        title: 'कृषि श्रमिक तथा भूमि अधिकार संवाद सभा',
        summary:
          'मोही हक, जग्गा दर्ता प्रक्रिया र सामुदायिक भूमि संरक्षणका विषयमा किसान सहभागितामूलक गोष्ठी।',
        schedulePlaceholder: 'समय: स्थानीय समिति तालिका अनुसार अद्यावधिक गरिने',
        locationPlaceholder: 'स्थान: प्रदेश तथा स्थानीय सभा स्थल',
      },
    ],
    contactPlaceholder: {
      office: 'भूमि अधिकार समन्वय कार्यालय (ठेगाना थप्न मिल्ने)',
      coordinator: 'आन्दोलन सम्पर्क समिति (विवरण थप्न मिल्ने)',
      emailOrPhone: 'आधिकारिक Facebook पेज वा अद्यावधिक फोन सम्पर्क',
    },
  },
  {
    slug: 'peoples-force-nepal',
    name: 'Peoples Force, Nepal',
    englishSubtitle: 'जनशक्ति, नेपाल · Civic & Working-Class Solidarity Front',
    shortTag: 'जनएकता र नागरिक अभियान',
    facebookUrl: 'https://www.facebook.com/profile.php?id=61584017043031',
    bannerImageSrc:
      '/images/organizations/peoples-force.jpg',
    bannerImageAlt:
      'Peoples Force, Nepal का युवा, महिला तथा श्रमजीवी नागरिकहरूको सामुदायिक ऐक्यबद्धता दृश्य',
    introLead:
      'युवा, महिला, श्रमिक र सचेत नागरिकहरूको सामूहिक ऊर्जा परिचालन गर्दै सामाजिक न्याय, नागरिक स्वतन्त्रता र जनअधिकारको रक्षामा सक्रिय संगठित शक्ति।',
    introDetails: [
      'Peoples Force, Nepal ले वैचारिक स्पष्टता, अनुशासित जनसंगठन र सामुदायिक ऐक्यबद्धतामार्फत आर्थिक, सामाजिक तथा राजनीतिक रूपान्तरणका अभियानमा सक्रिय सहभागिता जनाउँदछ।',
      'यस संगठनका सदस्यता, स्वयंसेवक पहल र सार्वजनिक कार्यक्रमसम्बन्धी विवरणहरू आधिकारिक सूचनाअनुसार अद्यावधिक गर्न मिल्ने गरी राखिएका छन्।',
    ],
    editableStatusNote:
      'सम्पादनयोग्य संगठन प्रोफाइल · काल्पनिक उपलब्धि वा अपुष्ट संख्या बिना वास्तविक विवरण अद्यावधिक गर्न मिल्ने संरचना।',
    objectives: [
      {
        number: '०१',
        title: 'नागरिक सचेतना र जनसंगठन',
        description:
          'युवा तथा श्रमजीवी समुदायलाई संवैधानिक अधिकार, सामाजिक उत्तरदायित्व र वर्गीय एकतामा संगठित गर्नु।',
      },
      {
        number: '०२',
        title: 'विभेद र अन्यायविरुद्ध शान्तिपूर्ण पहल',
        description:
          'सबैखाले सामाजिक असमानता, भ्रष्टाचार र श्रम शोषणविरुद्ध जनमुखी अभियान र नागरिक निगरानी प्रवर्द्धन गर्नु।',
      },
      {
        number: '०३',
        title: 'मोर्चागत सहकार्य र वैचारिक नेतृत्व',
        description:
          'संयुक्त जनअधिकार मोर्चा, नेपालअन्तर्गतका किसान, मजदुर र भूमि अधिकार अभियानहरूसँग काँधमा काँध मिलाई अघि बढ्नु।',
      },
    ],
    campaigns: [
      {
        id: 'pf-campaign-1',
        categoryLabel: 'अभियान',
        title: 'युवा तथा नागरिक अधिकार सचेतना अभियान',
        summary:
          'सहरी तथा ग्रामीण क्षेत्रका युवा र श्रमिक समुदायबीच अधिकार, समानता र सामूहिक नेतृत्वसम्बन्धी जनकार्यक्रम।',
        schedulePlaceholder: 'मिति: आगामी सूचना अनुसार अद्यावधिक गरिने',
        locationPlaceholder: 'स्थान: नगर तथा जिल्ला इकाइ अनुसार',
      },
      {
        id: 'pf-campaign-2',
        categoryLabel: 'जनकार्यक्रम',
        title: 'सार्वजनिक संवाद तथा स्वयंसेवी समन्वय',
        summary:
          'समुदायस्तरीय समस्या पहिचान, पीडित सहयोग र सामाजिक ऐक्यबद्धताका खुला कार्यक्रमहरू।',
        schedulePlaceholder: 'समय: नियमित इकाइ तालिका अनुसार अद्यावधिक गरिने',
        locationPlaceholder: 'स्थान: काठमाडौं तथा क्षेत्रीय सम्पर्क केन्द्र',
      },
    ],
    contactPlaceholder: {
      office: 'केन्द्रीय सम्पर्क सचिवालय, नेपाल (पूर्ण ठेगाना थप्न मिल्ने)',
      coordinator: 'जनसम्पर्क इकाइ (सम्पर्क व्यक्ति थप्न मिल्ने)',
      emailOrPhone: 'आधिकारिक Facebook पेज वा अद्यावधिक इमेल / फोन',
    },
  },
];

export function getOrganizationBySlug(
  slug: string | null | undefined
): ConstituentOrganization | null {
  if (!slug) return null;
  return CONSTITUENT_ORGANIZATIONS.find((org) => org.slug === slug) ?? null;
}
