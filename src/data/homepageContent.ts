import activitiesFieldOutreachImg from '../assets/images/activities_field_outreach_1794927853187.jpg';

export type ActivityCategory = 'all' | 'campaign' | 'program' | 'legal_aid';

export interface OrganizationalObjective {
  number: string;
  title: string;
  subtitle: string;
  description: string;
}

export interface ActivityItem {
  id: string;
  category: Exclude<ActivityCategory, 'all'>;
  categoryLabel: string;
  title: string;
  summary: string;
  schedulePlaceholder: string;
  locationPlaceholder: string;
  editableNote: string;
}

export interface ContactPlaceholderItem {
  id: string;
  label: string;
  value: string;
  placeholderNote: string;
  href?: string;
}

export interface HomepageContentConfig {
  organization: {
    nameNe: string;
    nameEn: string;
    shortMark: string;
    heroHeadline: string;
    introLead: string;
    introSecondary: string;
    logoSrc: string;
    heroImageSrc: string;
    heroImageAlt: string;
    aboutImageSrc: string;
    aboutImageAlt: string;
    activitiesImageSrc: string;
    activitiesImageAlt: string;
  };
  navigation: {
    about: string;
    objectives: string;
    activities: string;
    contact: string;
    staffLogin: string;
    openDashboard: string;
  };
  hero: {
    kicker: string;
    primaryCta: string;
    secondaryCta: string;
  };
  about: {
    kicker: string;
    heading: string;
    paragraphs: string[];
    pillars: {
      title: string;
      detail: string;
    }[];
  };
  objectives: {
    kicker: string;
    heading: string;
    lead: string;
    items: OrganizationalObjective[];
  };
  activities: {
    kicker: string;
    heading: string;
    lead: string;
    editableBanner: string;
    categories: {
      id: ActivityCategory;
      label: string;
    }[];
    items: ActivityItem[];
  };
  contact: {
    kicker: string;
    heading: string;
    lead: string;
    infoItems: ContactPlaceholderItem[];
    socialHeading: string;
    socialLinks: ContactPlaceholderItem[];
    formHeading: string;
    formNote: string;
  };
  footer: {
    tagline: string;
    portalLinkLabel: string;
    copyright: string;
  };
}

/**
 * Editable homepage content for संयुक्त जनअधिकार मोर्चा, नेपाल (UPRF Nepal).
 * Update text, schedule placeholders, official addresses, and links here
 * without altering the internal victim record management system or security rules.
 */
export const HOMEPAGE_CONTENT: HomepageContentConfig = {
  organization: {
    nameNe: 'संयुक्त जनअधिकार मोर्चा, नेपाल',
    nameEn: 'UPRF Nepal',
    shortMark: 'संयुक्त जनअधिकार मोर्चा, नेपाल (UPRF Nepal)',
    heroHeadline: 'जनअधिकार, सामाजिक न्याय र साझा आन्दोलनहरूको एकीकृत डिजिटल मञ्च',
    introLead:
      'नेपालका राजनीतिक, सामाजिक, आर्थिक तथा जनअधिकारका मुद्दाहरूमा संघर्षरत संगठन र आन्दोलनहरूलाई एकताबद्ध गर्ने, उनीहरूको आवाज प्रस्तुत गर्ने र इतिहास अभिलेख सुरक्षित गर्ने साझा प्लेटफर्म।',
    introSecondary:
      'यो कुनै राजनीतिक पार्टीको वेबसाइट होइन; आवश्यकताअनुसार ऐक्यबद्धता, संवाद तथा सहकार्यलाई सुदृढ बनाउने खुला र विस्तारयोग्य जनअधिकार मञ्च हो।',
    // Official emblem only: transparent yellow fist/gear/wheat PNG.
    // (`/uprf_logo.png` never existed on disk — it rendered a broken <img>.)
    logoSrc: '/images/uprf-nepal-logo.png',
    heroImageSrc: '/assets/aistudio/_DSC0097_1859ab61.JPG',
    heroImageAlt:
      'मिटरब्याज तथा ठगीविरुद्ध किसान मजदुर संघर्ष समिति, नेपालको मेची–चितवन–काठमाडौं न्याय मार्च',
    aboutImageSrc: '/assets/aistudio/Untitled_Design_fcf2a95c.png',
    aboutImageAlt:
      'संयुक्त जनअधिकार मोर्चा, नेपाल र चार सम्बद्ध जनसंगठनहरूको आधिकारिक प्रतीक चिन्ह',
    activitiesImageSrc: activitiesFieldOutreachImg,
    activitiesImageAlt:
      'जनअधिकार तथा सचेतना कार्यक्रममा सहभागी नागरिक तथा स्थानीय समुदाय',
  },
  navigation: {
    about: 'हाम्रो परिचय',
    objectives: 'हाम्रो उद्देश्य',
    activities: 'गतिविधिहरू',
    contact: 'सम्पर्क',
    staffLogin: 'कर्मचारी लगइन',
    openDashboard: 'ड्यासबोर्ड खोल्नुहोस्',
  },
  hero: {
    kicker: 'संयुक्त जनअधिकार मोर्चा, नेपाल · UPRF Nepal',
    primaryCta: 'हाम्रो बारेमा',
    secondaryCta: 'सम्पर्क गर्नुहोस्',
  },
  about: {
    kicker: 'हाम्रो परिचय',
    heading: 'आर्थिक, सामाजिक र राजनीतिक संघर्षको एकीकृत मोर्चा',
    paragraphs: [
      'संयुक्त जनअधिकार मोर्चा, नेपाल (UPRF Nepal) देशभर सञ्चालित आर्थिक, सामाजिक तथा राजनीतिक संघर्षहरूलाई एकीकृत गर्दै श्रमजीवी, किसान, मजदुर र उत्पीडित जनताको अधिकार, सामाजिक न्याय तथा वर्गीय मुक्ति सुनिश्चित गर्ने उद्देश्यले स्थापित एक साझा जनमोर्चा हो।',
      'समाजमा विद्यमान वर्गीय शोषण, अन्यायपूर्ण ऋण तथा भूमिहीनताजस्ता समस्याहरूलाई छुट्टाछुट्टै नभई साझा वर्गीय मुद्दाका रूपमा सम्बोधन गर्दै मोर्चाले वैचारिक र संगठनात्मक नेतृत्व प्रदान गर्ने लक्ष्य राखेको छ।',
      'यो आधिकारिक वेबसाइट संगठनका नीति, उद्देश्य, अभियान, प्रकाशन, सम्बद्ध जनसंगठनहरू तथा जनसम्पर्कसम्बन्धी प्रमाणित जानकारी सर्वसाधारणसमक्ष पुर्‍याउने औपचारिक डिजिटल माध्यम हो।',
    ],
    pillars: [
      {
        title: 'आर्थिक संघर्षको एकीकरण',
        detail:
          'किसान, मजदुर र ऋणी पीडितमाथि हुने आर्थिक शोषणविरुद्ध सामूहिक आवाज निर्माण।',
      },
      {
        title: 'सामाजिक न्याय र मर्यादा',
        detail:
          'सबै प्रकारका सामाजिक विभेद, उत्पीडन र असमानताको अन्त्यका लागि जनपक्षीय पहल।',
      },
      {
        title: 'राजनीतिक र वैचारिक नेतृत्व',
        detail:
          'श्रमजीवी वर्गको अधिकार स्थापित गर्न संगठित, स्पष्ट र उत्तरदायी राजनीतिक दिशा।',
      },
    ],
  },
  objectives: {
    kicker: 'हाम्रो उद्देश्य',
    heading: 'श्रमजीवी जनताको न्याय र मुक्तिका तीन आधारस्तम्भ',
    lead: 'संगठनका सम्पूर्ण कार्यक्रम र नीतिहरू श्रमजीवी वर्गको वास्तविक जीवन रूपान्तरण र अधिकारको रक्षामा केन्द्रित छन्।',
    items: [
      {
        number: '०१',
        title: 'श्रमजीवी जनताको अधिकार र मुक्ति',
        subtitle: 'वर्गीय राजनीति र संगठनात्मक नेतृत्व',
        description:
          'देशको उत्पादन र निर्माणमा संलग्न किसान, मजदुर तथा सम्पूर्ण श्रमजीवी जनताको आधारभूत अधिकार, मर्यादित जीवन र वर्गीय मुक्ति सुनिश्चित गर्न वैचारिक तथा संगठनात्मक नेतृत्व प्रदान गर्नु।',
      },
      {
        number: '०२',
        title: 'सामाजिक तथा आर्थिक न्याय',
        subtitle: 'समतामूलक र न्यायपूर्ण समाज',
        description:
          'स्रोत, साधन र अवसरमा श्रमजीवी वर्गको न्यायोचित पहुँच स्थापित गर्दै आर्थिक परनिर्भरता, ऋणको पासो र भूमि सम्बन्धी अन्यायबाट मुक्त समतामूलक सामाजिक संरचनाको निर्माण गर्नु।',
      },
      {
        number: '०३',
        title: 'शोषण, अन्याय र विभेदविरुद्ध संघर्ष',
        subtitle: 'जनताको पक्षमा निरन्तर अभियान',
        description:
          'मिटरब्याज, जाली तमसुक, श्रम शोषण, जातीय तथा लैङ्गिक विभेद र राज्य–संरचनाबाट हुने अन्यायविरुद्ध शान्तिपूर्ण, संगठित र दृढ जनसंघर्ष तथा अभिलेखीकरण सञ्चालन गर्नु।',
      },
    ],
  },
  activities: {
    kicker: 'हाम्रा गतिविधिहरू',
    heading: 'अभियान, जनकार्यक्रम र न्यायिक सहजीकरण',
    lead: 'संगठनद्वारा सञ्चालन गरिने नियमित कार्यक्रम, अभियान र जनसंवादका क्षेत्रहरू। तलका विवरणहरू संगठनको वास्तविक कार्यतालिका अनुसार सहजै अद्यावधिक गर्न मिल्ने ढाँचामा राखिएका छन्।',
    editableBanner:
      'सम्पादनयोग्य सूचना क्षेत्र · कुनै पनि अपुष्ट घटना वा काल्पनिक तथ्याङ्क बिना वास्तविक कार्यक्रम तालिका अद्यावधिक गर्न मिल्ने संरचना।',
    categories: [
      { id: 'all', label: 'सबै क्षेत्र' },
      { id: 'campaign', label: 'अभियान' },
      { id: 'program', label: 'जनकार्यक्रम' },
      { id: 'legal_aid', label: 'न्यायिक सहजीकरण' },
    ],
    items: [
      {
        id: 'act-organization',
        category: 'campaign',
        categoryLabel: 'अभियान',
        title: 'जनअधिकार तथा वर्गीय संगठन विस्तार अभियान',
        summary:
          'स्थानीय तह, समुदाय र श्रमिक बस्तीहरूमा अधिकार सचेतना, सदस्यता संवाद तथा जनसंगठन निर्माणका नियमित कार्यक्रमहरू।',
        schedulePlaceholder: 'मिति: आगामी कार्यतालिका अनुसार अद्यावधिक गरिने',
        locationPlaceholder: 'स्थान: सम्बन्धित जिल्ला तथा स्थानीय समिति',
        editableNote: 'कार्यक्रम विवरण अद्यावधिक गर्न मिल्ने',
      },
      {
        id: 'act-justice-desk',
        category: 'legal_aid',
        categoryLabel: 'न्यायिक सहजीकरण',
        title: 'शोषण तथा मिटरब्याज पीडित सहजीकरण कार्यक्रम',
        summary:
          'अनुचित लेनदेन, जाली कागजात र सम्पत्ति कब्जाबाट पीडित नागरिकहरूको विवरण सुरक्षित अभिलेखीकरण तथा कानुनी परामर्श समन्वय।',
        schedulePlaceholder: 'समय: नियमित कार्यालय समन्वय तालिका अनुसार',
        locationPlaceholder: 'स्थान: क्षेत्रीय सहायता तथा अभिलेख डेस्क',
        editableNote: 'अभिलेख र समन्वय तालिका अद्यावधिक गर्न मिल्ने',
      },
      {
        id: 'act-public-dialogue',
        category: 'program',
        categoryLabel: 'जनकार्यक्रम',
        title: 'वैचारिक गोष्ठी, जनसंवाद तथा सार्वजनिक सभा',
        summary:
          'आर्थिक न्याय, भूमि अधिकार र श्रमजीवी जनताका समसामयिक मुद्दाहरूमा खुला सामुदायिक अन्तरक्रिया तथा विचार विमर्श।',
        schedulePlaceholder: 'मिति: आगामी सार्वजनिक सूचना अनुसार तय गरिने',
        locationPlaceholder: 'स्थान: प्रदेश तथा जिल्ला स्तरका सभा स्थल',
        editableNote: 'आगामी कार्यक्रम र वक्ता सूची थप्न मिल्ने',
      },
    ],
  },
  contact: {
    kicker: 'सम्पर्क तथा सूचना',
    heading: 'केन्द्रीय सम्पर्क विवरण तथा आधिकारिक माध्यम',
    lead: 'संगठनका कार्यक्रम, सदस्यता समन्वय वा जनअधिकार सम्बन्धी सूचनाका लागि तलका माध्यमबाट सम्पर्क गर्न सक्नुहुन्छ। अपूर्ण विवरणहरू आधिकारिक प्रमाणीकरण पछि अद्यावधिक गर्न सकिन्छ।',
    infoItems: [
      {
        id: 'address',
        label: 'कार्यालय ठेगाना',
        value: 'काठमाडौं, नेपाल',
        placeholderNote: 'पूर्ण सडक तथा वडा ठेगाना पछि अद्यावधिक गर्न मिल्ने',
      },
      {
        id: 'phone',
        label: 'सम्पर्क टेलिफोन',
        value: '+९७७-०१-XXXXXXX',
        placeholderNote: 'आधिकारिक कार्यालय नम्बर थप्न मिल्ने स्थान',
      },
      {
        id: 'email',
        label: 'आधिकारिक इमेल',
        value: '[आधिकारिक इमेल ठेगाना थप्न मिल्ने]',
        placeholderNote: 'संगठनको औपचारिक इमेल यहाँ राख्न सकिन्छ',
      },
      {
        id: 'hours',
        label: 'कार्यालय समय',
        value: 'आइतबार – शुक्रबार · बिहान १०:०० – बेलुका ५:००',
        placeholderNote: 'स्थानीय कार्यालय समय अनुसार अद्यावधिक गर्न मिल्ने',
      },
    ],
    socialHeading: 'आधिकारिक वेबसाइट तथा सामाजिक सञ्जाल',
    socialLinks: [
      {
        id: 'website',
        label: 'आधिकारिक वेबसाइट',
        value: 'https://uprfnepal.org (लिङ्क अद्यावधिक गर्न मिल्ने)',
        placeholderNote: 'प्रकाशनका लागि वास्तविक डोमेन लिङ्क यहाँ थप्नुहोस्',
      },
      {
        id: 'facebook',
        label: 'फेसबुक पृष्ठ',
        value: '@UPRFNepalOfficial (पृष्ठ लिङ्क अद्यावधिक गर्न मिल्ने)',
        placeholderNote: 'आधिकारिक फेसबुक पेज URL थप्न मिल्ने',
      },
      {
        id: 'youtube',
        label: 'भिडियो / सूचना च्यानल',
        value: '[आधिकारिक युट्युब वा सामाजिक च्यानल थप्न मिल्ने]',
        placeholderNote: 'सार्वजनिक कार्यक्रम तथा सम्बोधन च्यानल',
      },
    ],
    formHeading: 'सम्पर्क तथा सुझाव सन्देश पठाउनुहोस्',
    formNote:
      'तपाईंको विषय, सुझाव वा सम्पर्क विवरण पठाउन तलको फारम प्रयोग गर्नुहोस्। संगठनका आधिकारिक कार्यक्रम र समन्वयबारे जानकारीका लागि सम्पर्क गर्न सक्नुहुन्छ।',
  },
  footer: {
    tagline:
      'आर्थिक, सामाजिक तथा राजनीतिक संघर्षको एकीकरण — श्रमजीवी जनताको अधिकार, न्याय र मुक्ति।',
    portalLinkLabel: 'अधिकृत कर्मचारी व्यवस्थापन पोर्टल',
    copyright: '© २०८३ संयुक्त जनअधिकार मोर्चा, नेपाल (UPRF Nepal). सर्वाधिकार सुरक्षित।',
  },
};
