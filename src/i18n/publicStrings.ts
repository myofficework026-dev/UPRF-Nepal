/**
 * Nepali/English UI strings for the PUBLIC website only (header, nav,
 * section headings, shared buttons, forms). The internal staff portal keeps
 * its own `src/i18n/translations.ts` system and is untouched by this file.
 */

export type PublicLang = 'ne' | 'en';

type StringKey =
  | 'slogan'
  | 'staffAccess'
  | 'navHome'
  | 'navAbout'
  | 'navLeadership'
  | 'navObjectives'
  | 'navIdeology'
  | 'navNews'
  | 'navPublications'
  | 'navOrgs'
  | 'navOrgsHint'
  | 'navCampaigns'
  | 'navGallery'
  | 'navDirectory'
  | 'navEvents'
  | 'navDocuments'
  | 'navArchive'
  | 'navSolidarity'
  | 'navContact'
  | 'navMembership'
  | 'searchPlaceholder'
  | 'searchButton'
  | 'menuOpen'
  | 'menuClose'
  | 'drawerTitle'
  | 'drawerKicker'
  | 'drawerFooter'
  | 'footerLine'
  | 'langToggleLabel'
  | 'sectionKickerAbout'
  | 'sectionTitleNews'
  | 'sectionKickerNews'
  | 'newsSearchLabel'
  | 'newsAll'
  | 'newsTotalLabel'
  | 'newsRecentHeading'
  | 'newsPopularHeading'
  | 'newsEmptyRecent'
  | 'newsEmptyFeed'
  | 'newsReadMore'
  | 'newsCollapse'
  | 'newsBackToList'
  | 'newsReadingTime'
  | 'newsPublishedLabel'
  | 'newsTextSize'
  | 'newsPrint'
  | 'newsSourceLabel'
  | 'newsMoreStories'
  | 'newsPrevArticle'
  | 'newsNextArticle'
  | 'newsCopyLink'
  | 'newsLinkCopied'
  | 'newsLinkCopyFailed'
  | 'newsPrev'
  | 'newsNext'
  | 'newsPageOf'
  | 'newsFeatured'
  | 'catNews'
  | 'catNotice'
  | 'catPressRelease'
  | 'catEvent'
  | 'pubKicker'
  | 'pubHeading'
  | 'pubLead'
  | 'pubReadOnSite'
  | 'pubDownload'
  | 'pubAskOffice'
  | 'pubEmpty'
  | 'galleryKicker'
  | 'galleryHeading'
  | 'galleryLead'
  | 'galleryFilterAll'
  | 'galleryFilterPhoto'
  | 'galleryFilterVideo'
  | 'galleryEmpty'
  | 'campaignKicker'
  | 'campaignHeading'
  | 'campaignLead'
  | 'campaignViewOrg'
  | 'campaignOrgPage'
  | 'directoryKicker'
  | 'directoryHeading'
  | 'directoryLead'
  | 'directorySearchLabel'
  | 'directoryAllProvinces'
  | 'directoryProvince'
  | 'directoryDistrict'
  | 'directoryNoteHeading'
  | 'directoryCentralNote'
  | 'directoryEmpty'
  | 'leadershipKicker'
  | 'leadershipHeading'
  | 'leadershipLead'
  | 'leadershipSearchPlaceholder'
  | 'leadershipAllCommittees'
  | 'leadershipAllProvinces'
  | 'leadershipFeaturedOnly'
  | 'leadershipCountLabel'
  | 'leadershipEmpty'
  | 'leadershipNoMatches'
  | 'leadershipResetFilters'
  | 'leadershipViewProfile'
  | 'leadershipCloseProfile'
  | 'leadershipContactHeading'
  | 'leadershipSocialLink'
  | 'leadershipFeaturedLabel'
  | 'leadershipPrevLeader'
  | 'leadershipNextLeader'
  | 'leadershipBiographyHeading'
  | 'leadershipCommitteeLabel'
  | 'leadershipLocationLabel'
  | 'leadershipRoleLabel'
  | 'leadershipCopyPhone'
  | 'leadershipCopied'
  | 'leadershipNoBio'
  | 'eventsKicker'
  | 'eventsHeading'
  | 'eventsLead'
  | 'eventsUpcoming'
  | 'eventsPast'
  | 'eventsEmptyUpcoming'
  | 'eventsEmptyPast'
  | 'eventsDateLabel'
  | 'membershipKicker'
  | 'membershipHeading'
  | 'membershipLead'
  | 'membershipName'
  | 'membershipContact'
  | 'membershipDistrict'
  | 'membershipProvince'
  | 'membershipProvinceNone'
  | 'membershipInterest'
  | 'membershipInterestGeneral'
  | 'membershipInterestMeterByaj'
  | 'membershipInterestLand'
  | 'membershipInterestFinancial'
  | 'membershipInterestYouth'
  | 'membershipMessage'
  | 'membershipSubmit'
  | 'membershipSubmitting'
  | 'membershipSuccessTitle'
  | 'membershipSuccessBody'
  | 'membershipSuccessOffline'
  | 'membershipAnother'
  | 'membershipPrivacyNote'
  | 'membershipOfflineNote'
  | 'navCalendar'
  | 'statsKicker'
  | 'statsHeading'
  | 'statsLead'
  | 'statOrgs'
  | 'statDistricts'
  | 'statProvinces'
  | 'statPublications'
  | 'valRights'
  | 'valJustice'
  | 'valUnity'
  | 'valStruggle'
  | 'valLiberation'
  | 'ctaKicker'
  | 'ctaHeading'
  | 'ctaBody'
  | 'ctaJoin'
  | 'ctaContact'
  | 'calHeading'
  | 'calLead'
  | 'calToday'
  | 'calPrevMonth'
  | 'calNextMonth'
  | 'calMonthEvents'
  | 'calNoMonthEvents'
  | 'calSelectedHeading'
  | 'calHint'
  | 'scrollCue'
  | 'backToTop';

const STRINGS: Record<StringKey, Record<PublicLang, string>> = {
  slogan: {
    ne: 'जनअधिकार, सामाजिक न्याय र श्रमजीवी वर्गको मुक्ति।',
    en: "People's rights, social justice and the liberation of the working class.",
  },
  staffAccess: {
    ne: 'CMS लगइन',
    en: 'CMS Login',
  },
  navHome: { ne: 'गृहपृष्ठ', en: 'Home' },
  navAbout: { ne: 'हाम्रो परिचय', en: 'About Us' },
  navLeadership: { ne: 'नेतृत्व', en: 'Leadership' },
  navObjectives: { ne: 'उद्देश्य र कार्यदिशा', en: 'Objectives' },
  navIdeology: { ne: 'विचार तथा दस्तावेज', en: 'Ideas & Documents' },
  navNews: { ne: 'समाचार तथा गतिविधि', en: 'News & Activities' },
  navPublications: { ne: 'प्रकाशन तथा प्रतिवेदन', en: 'Publications' },
  navOrgs: { ne: 'जनसंगठनहरू', en: 'Organizations' },
  navOrgsHint: { ne: 'आबद्ध जनसंगठनका अलग डिजिटल पोर्टलहरू', en: 'Affiliated organization portals' },
  navCampaigns: { ne: 'अभियान', en: 'Campaigns' },
  navGallery: { ne: 'फोटो तथा भिडियो ग्यालरी', en: 'Gallery' },
  navDirectory: { ne: 'कमिटी निर्देशिका', en: 'Committees' },
  navEvents: { ne: 'कार्यक्रम', en: 'Events' },
  navDocuments: { ne: 'दस्तावेज', en: 'Documents' },
  navArchive: { ne: 'आन्दोलनहरूको इतिहास तथा अभिलेख', en: 'History & Archive' },
  navSolidarity: { ne: 'ऐक्यबद्धता तथा सहकार्य', en: 'Solidarity' },
  navContact: { ne: 'सम्पर्क', en: 'Contact' },
  navMembership: { ne: 'सदस्यता', en: 'Membership' },
  searchPlaceholder: {
    ne: 'समाचार वा दस्तावेज खोज्नुहोस्...',
    en: 'Search news or documents...',
  },
  searchButton: { ne: 'खोज्नुहोस्', en: 'Search' },
  menuOpen: { ne: 'मेनु खोल्नुहोस्', en: 'Open menu' },
  menuClose: { ne: 'मेनु बन्द गर्नुहोस्', en: 'Close menu' },
  drawerTitle: { ne: 'मुख्य मेनु', en: 'Main Menu' },
  drawerKicker: { ne: 'UPRF नेपाल', en: 'UPRF NEPAL' },
  drawerFooter: { ne: 'जनअधिकार · एकता · मुक्ति', en: 'Rights · Unity · Liberation' },
  footerLine: {
    ne: 'संयुक्त जनअधिकार मोर्चा, नेपाल — जनअधिकार · एकता · मुक्ति',
    en: "United People's Rights Front, Nepal — Rights · Unity · Liberation",
  },
  langToggleLabel: { ne: 'भाषा', en: 'Language' },
  sectionKickerAbout: { ne: 'मोर्चा परिचय', en: 'About the Front' },
  sectionTitleNews: { ne: 'समाचार, सूचना तथा कार्यक्रम', en: 'News, Notices & Programs' },
  sectionKickerNews: { ne: 'ताजा जानकारी', en: 'Latest Updates' },
  newsSearchLabel: { ne: 'समाचार खोज्नुहोस्', en: 'Search news' },
  newsAll: { ne: 'सबै सामग्री', en: 'All' },
  newsTotalLabel: { ne: 'जम्मा {n} सामग्री', en: '{n} item(s)' },
  newsRecentHeading: { ne: 'ताजा समाचार', en: 'Latest News' },
  newsPopularHeading: { ne: 'लोकप्रिय समाचार', en: 'Popular News' },
  newsEmptyRecent: {
    ne: 'नयाँ समाचार प्रकाशित भएपछि यहाँ देखिनेछ।',
    en: 'New stories will appear here once published.',
  },
  newsEmptyFeed: {
    ne: 'हाल कुनै नयाँ सामग्री प्रकाशित गरिएको छैन।',
    en: 'No published content right now.',
  },
  newsReadMore: { ne: 'पूरा समाचार पढ्नुहोस्', en: 'Read full story' },
  newsCollapse: { ne: 'संक्षिप्त गर्नुहोस्', en: 'Collapse' },
  newsBackToList: { ne: 'समाचारमा फर्कनुहोस्', en: 'Back to news' },
  newsReadingTime: { ne: '{n} मिनेट पठन', en: '{n} min read' },
  newsPublishedLabel: { ne: 'प्रकाशित', en: 'Published' },
  newsTextSize: { ne: 'अक्षर आकार', en: 'Text size' },
  newsPrint: { ne: 'प्रिन्ट', en: 'Print' },
  newsSourceLabel: { ne: 'स्रोत', en: 'Source' },
  newsMoreStories: { ne: 'थप ताजा समाचार', en: 'More news & updates' },
  newsPrevArticle: { ne: 'अघिल्लो समाचार', en: 'Previous story' },
  newsNextArticle: { ne: 'अर्को समाचार', en: 'Next story' },
  newsCopyLink: { ne: 'लिंक प्रतिलिपि गर्नुहोस्', en: 'Copy link' },
  newsLinkCopied: {
    ne: 'समाचारको लिंक प्रतिलिपि भयो।',
    en: 'Article link copied.',
  },
  newsLinkCopyFailed: {
    ne: 'लिंक प्रतिलिपि हुन सकेन।',
    en: 'Could not copy the link.',
  },
  newsPrev: { ne: '← अघिल्लो', en: '← Prev' },
  newsNext: { ne: 'पछिल्लो →', en: 'Next →' },
  newsPageOf: { ne: 'पृष्ठ {a} / {b}', en: 'Page {a} / {b}' },
  newsFeatured: { ne: 'मुख्य समाचार', en: 'Featured Story' },
  catNews: { ne: 'समाचार', en: 'News' },
  catNotice: { ne: 'सूचना', en: 'Notice' },
  catPressRelease: { ne: 'प्रेस विज्ञप्ति', en: 'Press Release' },
  catEvent: { ne: 'कार्यक्रम', en: 'Event' },
  pubKicker: { ne: 'प्रकाशन', en: 'Publications' },
  pubHeading: {
    ne: 'घोषणापत्र, प्रतिवेदन तथा पुस्तिका',
    en: 'Manifestos, Reports & Pamphlets',
  },
  pubLead: {
    ne: 'मोर्चाका आधिकारिक वैचारिक दस्तावेज, प्रतिवेदन र जनसामग्री — वर्गीकृत रूपमा पढ्न र संकलन गर्न मिल्ने।',
    en: 'Official ideological documents, reports and public materials of the Front, organised for reading and reference.',
  },
  pubReadOnSite: { ne: 'साइटमै पढ्नुहोस्', en: 'Read on site' },
  pubDownload: { ne: 'फाइल खोल्नुहोस्', en: 'Open file' },
  pubAskOffice: {
    ne: 'प्रतिलिपि केन्द्रीय कार्यालयबाट लिन सकिन्छ।',
    en: 'Copies available from the central office.',
  },
  pubEmpty: {
    ne: 'प्रकाशन अपलोड भएपछि यहाँ देखिनेछ।',
    en: 'Publications will appear here once uploaded.',
  },
  galleryKicker: { ne: 'फोटो तथा भिडियो', en: 'Photos & Videos' },
  galleryHeading: {
    ne: 'आन्दोलनका दृश्य अभिलेख',
    en: 'Visual Records of the Movement',
  },
  galleryLead: {
    ne: 'जनसभा, संवाद कार्यक्रम, फिल्ड आउटरिच र अभियानका आधिकारिक तस्बिर तथा भिडियो अभिलेख।',
    en: 'Official photographs and videos from assemblies, dialogues, field outreach and campaigns.',
  },
  galleryFilterAll: { ne: 'सबै', en: 'All' },
  galleryFilterPhoto: { ne: 'फोटो', en: 'Photos' },
  galleryFilterVideo: { ne: 'भिडियो', en: 'Videos' },
  galleryEmpty: {
    ne: 'सामग्री थपिएपछि यहाँ देखिनेछ।',
    en: 'Items will appear here once added.',
  },
  campaignKicker: { ne: 'अभियान र आन्दोलन', en: 'Campaigns & Movements' },
  campaignHeading: {
    ne: 'चालु संघर्ष र अभियानहरू',
    en: 'Active Struggles & Campaigns',
  },
  campaignLead: {
    ne: 'सम्बद्ध चार जनसंगठनका आधिकारिक अभियान तथा जनकार्यक्रमहरू — संगठनगत विवरणसहित।',
    en: 'Official campaigns and public programs of the four constituent fronts, with organization details.',
  },
  campaignViewOrg: { ne: 'संगठन पृष्ठ', en: 'Org page' },
  campaignOrgPage: {
    ne: 'संगठनको पूरा परिचय पढ्नुहोस्',
    en: 'Read the full organization profile',
  },
  directoryKicker: { ne: 'जिल्ला तथा स्थानीय कमिटी', en: 'District & Local Committees' },
  directoryHeading: {
    ne: 'संगठनात्मक निर्देशिका',
    en: 'Organizational Directory',
  },
  directoryLead: {
    ne: 'प्रदेश र जिल्लागत समन्वय निर्देशिका — खोज तथा छनोटसहित। समितिगत विवरण CMS मार्फत अद्यावधिक गरिन्छ।',
    en: 'Province and district coordination directory with search and filters. Committee details are maintained via the CMS.',
  },
  directorySearchLabel: { ne: 'जिल्ला खोज्नुहोस्', en: 'Search district' },
  directoryAllProvinces: { ne: 'सबै प्रदेश', en: 'All provinces' },
  directoryProvince: { ne: 'प्रदेश', en: 'Province' },
  directoryDistrict: { ne: 'जिल्ला', en: 'District' },
  directoryNoteHeading: { ne: 'समन्वय', en: 'Coordination' },
  directoryCentralNote: {
    ne: 'सम्पर्क विवरण केन्द्रीय कार्यालय मार्फत',
    en: 'Contact via the central office',
  },
  directoryEmpty: {
    ne: 'खोजसँग मिल्ने जिल्ला भेटिएन।',
    en: 'No districts match the search.',
  },
  leadershipKicker: {
    ne: 'नेतृत्व र पदाधिकारी',
    en: 'Leadership & Representatives',
  },
  leadershipHeading: {
    ne: 'हाम्रा नेता तथा जिम्मेवार पदाधिकारीहरू',
    en: 'Our Leaders & Office Bearers',
  },
  leadershipLead: {
    ne: 'नाम, पद, समिति वा जिल्ला/प्रदेशका आधारमा मोर्चाका नेता तथा प्रतिनिधिहरूलाई सजिलै खोज्नुहोस् र सम्पर्क गर्नुहोस्।',
    en: 'Search and filter UPRF Nepal leaders and office bearers by name, role, committee, province, or district.',
  },
  leadershipSearchPlaceholder: {
    ne: 'नाम, पद, समिति वा जिल्ला खोज्नुहोस्...',
    en: 'Search by name, role, committee or district...',
  },
  leadershipAllCommittees: { ne: 'सबै समिति', en: 'All committees' },
  leadershipAllProvinces: { ne: 'सबै प्रदेश', en: 'All provinces' },
  leadershipFeaturedOnly: { ne: 'मुख्य नेतृत्व मात्र', en: 'Key leadership' },
  leadershipCountLabel: { ne: '{n} जना नेतृत्व', en: '{n} leader(s)' },
  leadershipEmpty: {
    ne: 'नेतृत्व तथा पदाधिकारी विवरण Website CMS मार्फत प्रकाशित भएपछि यहाँ देखिनेछ।',
    en: 'Leadership profiles will appear here once published via the Website CMS.',
  },
  leadershipNoMatches: {
    ne: 'तपाईंको खोज वा छनोटसँग मिल्ने नेता भेटिएन।',
    en: 'No leaders match your current search or filters.',
  },
  leadershipResetFilters: { ne: 'खोज रिसेट गर्नुहोस्', en: 'Reset filters' },
  leadershipViewProfile: { ne: 'पूरा परिचय हेर्नुहोस्', en: 'View full profile' },
  leadershipCloseProfile: { ne: 'बन्द गर्नुहोस्', en: 'Close' },
  leadershipContactHeading: { ne: 'प्रत्यक्ष सम्पर्क', en: 'Direct Contact' },
  leadershipSocialLink: { ne: 'सामाजिक सञ्जाल', en: 'Social profile' },
  leadershipFeaturedLabel: { ne: 'शीर्ष नेतृत्व', en: 'Key Leadership' },
  leadershipPrevLeader: { ne: 'अघिल्लो', en: 'Previous' },
  leadershipNextLeader: { ne: 'अर्को', en: 'Next' },
  leadershipBiographyHeading: { ne: 'परिचय तथा भूमिका', en: 'Biography & Role' },
  leadershipCommitteeLabel: { ne: 'समिति / विभाग', en: 'Committee' },
  leadershipLocationLabel: { ne: 'कार्यक्षेत्र', en: 'Jurisdiction' },
  leadershipRoleLabel: { ne: 'पद / जिम्मेवारी', en: 'Position' },
  leadershipCopyPhone: { ne: 'नम्बर कपी गर्नुहोस्', en: 'Copy number' },
  leadershipCopied: { ne: 'कपी भयो', en: 'Copied' },
  leadershipNoBio: {
    ne: 'विस्तृत परिचय विवरण अद्यावधिक गरिँदैछ। प्रत्यक्ष समन्वयका लागि तलका सम्पर्क माध्यम प्रयोग गर्न सक्नुहुन्छ।',
    en: 'Detailed biography is being updated. You may reach out using the direct contact options below.',
  },
  eventsKicker: { ne: 'कार्यक्रम तालिका', en: 'Event Calendar' },
  eventsHeading: {
    ne: 'आगामी तथा नसकिएका कार्यक्रमहरू',
    en: 'Upcoming & Recent Programs',
  },
  eventsLead: {
    ne: '‘कार्यक्रम’ वर्गका प्रकाशित सामग्रीबाट स्वतः तयार हुने कार्यक्रम तालिका।',
    en: 'Automatically built from published posts in the “Event” category.',
  },
  eventsUpcoming: { ne: 'आगामी कार्यक्रम', en: 'Upcoming' },
  eventsPast: { ne: 'विगत कार्यक्रम', en: 'Past' },
  eventsEmptyUpcoming: {
    ne: 'आगामी कार्यक्रम घोषणा भएपछि यहाँ देखिनेछ।',
    en: 'No upcoming events announced yet.',
  },
  eventsEmptyPast: {
    ne: 'विगत कार्यक्रम अभिलेख यहाँ देखिनेछ।',
    en: 'Past event records will appear here.',
  },
  eventsDateLabel: { ne: 'मिति', en: 'Date' },
  membershipKicker: { ne: 'सदस्यता र ऐक्यबद्धता', en: 'Membership & Solidarity' },
  membershipHeading: {
    ne: 'सार्वजनिक सदस्यता / ऐक्यबद्धता दर्ता',
    en: 'Public Membership / Solidarity Registration',
  },
  membershipLead: {
    ne: 'मोर्चाका गतिविधि, अभियान र सहयोगमा जोडिन चाहने नागरिकहरूका लागि सार्वजनिक दर्ता फाराम। यो विवरण पीडित अभिलेख (cases) प्रणालीसँग जोडिँदैन।',
    en: 'Open registration for citizens who want to join Front activities, campaigns and solidarity work. This form is never linked to the internal victim-record (cases) system.',
  },
  membershipName: { ne: 'पूरा नाम *', en: 'Full name *' },
  membershipContact: {
    ne: 'फोन नम्बर वा इमेल *',
    en: 'Phone number or email *',
  },
  membershipDistrict: { ne: 'जिल्ला / स्थानीय तह', en: 'District / local level' },
  membershipProvince: { ne: 'प्रदेश', en: 'Province' },
  membershipProvinceNone: { ne: 'छान्नुहोस्...', en: 'Select...' },
  membershipInterest: { ne: 'रुचिको क्षेत्र', en: 'Area of interest' },
  membershipInterestGeneral: { ne: 'सामान्य सदस्यता', en: 'General membership' },
  membershipInterestMeterByaj: { ne: 'मिटरब्याज पीडित सहयोग', en: 'Usury-victim support' },
  membershipInterestLand: { ne: 'भूमि अधिकार', en: 'Land rights' },
  membershipInterestFinancial: { ne: 'वित्तीय साक्षरता', en: 'Financial literacy' },
  membershipInterestYouth: { ne: 'युवा तथा नागरिक अधिकार', en: 'Youth & civic rights' },
  membershipMessage: { ne: 'छोटो परिचय / सन्देश', en: 'Short introduction / message' },
  membershipSubmit: { ne: 'दर्ता गर्नुहोस्', en: 'Register' },
  membershipSubmitting: { ne: 'दर्ता हुँदैछ...', en: 'Registering...' },
  membershipSuccessTitle: {
    ne: 'दर्ता सफल भयो',
    en: 'Registration received',
  },
  membershipSuccessBody: {
    ne: 'धन्यवाद {name}! तपाईंको दर्ता सन्दर्भ नम्बर {ref} हो। सम्बन्धित टोलीले सम्पर्क गर्नेछ।',
    en: 'Thank you, {name}! Your reference number is {ref}. Our team will contact you.',
  },
  membershipSuccessOffline: {
    ne: '(अफलाइन: विवरण तपाईंको उपकरणमा सुरक्षित छ, अनलाइन भएपछि पठाइनेछ।)',
    en: '(Offline: your details are saved on this device and will be sent once online.)',
  },
  membershipAnother: { ne: 'अर्को दर्ता गर्नुहोस्', en: 'Register another' },
  membershipPrivacyNote: {
    ne: 'दर्ता विवरण केवल सदस्यता समन्वयका लागि प्रयोग हुन्छ र सार्वजनिक गरिँदैन।',
    en: 'Registration details are used only for membership coordination and are never published.',
  },
  membershipOfflineNote: {
    ne: 'अहिले अफलाइन हुनुहुन्छ — विवरण अनलाइन भएपछि स्वतः पठाइनेछ।',
    en: 'You are offline — details will be sent automatically once online.',
  },
  backToTop: { ne: 'माथि जानुहोस्', en: 'Back to top' },
  navCalendar: { ne: 'पात्रो', en: 'Calendar' },
  statsKicker: { ne: 'संख्यामा मोर्चा', en: 'The Front in Numbers' },
  statsHeading: {
    ne: 'एकीकृत जनशक्तिको आधार',
    en: "The Foundation of United People's Power",
  },
  statsLead: {
    ne: 'चार सम्बद्ध जनसंगठन र जिल्लागत समन्वय सञ्जाल — संगठित जनशक्ति नै परिवर्तनको मूल शक्ति हो।',
    en: 'Four constituent fronts and a district-level coordination network — organized people power is the engine of change.',
  },
  statOrgs: { ne: 'सम्बद्ध जनसंगठन', en: 'Constituent fronts' },
  statDistricts: { ne: 'समन्वय जिल्लाहरू', en: 'Districts in coordination' },
  statProvinces: { ne: 'समेटिएका प्रदेशहरू', en: 'Provinces covered' },
  statPublications: { ne: 'आधिकारिक प्रकाशन', en: 'Official publications' },
  valRights: { ne: 'जनअधिकार', en: "People's Rights" },
  valJustice: { ne: 'सामाजिक न्याय', en: 'Social Justice' },
  valUnity: { ne: 'वर्ग एकता', en: 'Class Unity' },
  valStruggle: { ne: 'संगठित संघर्ष', en: 'Organized Struggle' },
  valLiberation: { ne: 'आर्थिक मुक्ति', en: 'Economic Liberation' },
  ctaKicker: { ne: 'सहभागी हुनुहोस्', en: 'Get Involved' },
  ctaHeading: {
    ne: 'अधिकारको संघर्षमा तपाईंको साथ आवश्यक छ',
    en: 'The struggle for rights needs you',
  },
  ctaBody: {
    ne: 'सदस्य बनी अभियानमा जोडिनुहोस्, ऐक्यबद्धता जनाउनुहोस्, वा पीडितका लागि सहयोगको हात बढाउनुहोस् — हरेक साथले आन्दोलनलाई बल दिन्छ।',
    en: 'Join the campaigns as a member, express solidarity, or extend a helping hand to victims — every hand strengthens the movement.',
  },
  ctaJoin: { ne: 'सदस्यता दर्ता गर्नुहोस्', en: 'Register membership' },
  ctaContact: { ne: 'सम्पर्क गर्नुहोस्', en: 'Contact us' },
  calHeading: { ne: 'कार्यक्रम पात्रो', en: 'Programme Calendar' },
  calLead: {
    ne: '‘कार्यक्रम’ वर्गका प्रकाशित सामग्री मितिअनुसार पात्रोमा — महिना परिवर्तन गर्नुहोस् र मिति थिचेर विवरण हेर्नुहोस्।',
    en: 'Published “Event” posts mapped by date — switch months and tap a date for details.',
  },
  calToday: { ne: 'आज', en: 'Today' },
  calPrevMonth: { ne: 'अघिल्लो महिना', en: 'Previous month' },
  calNextMonth: { ne: 'अर्को महिना', en: 'Next month' },
  calMonthEvents: { ne: 'यस महिनाका कार्यक्रम', en: "This month's programmes" },
  calNoMonthEvents: {
    ne: 'यस महिनामा कार्यक्रम घोषणा भएको छैन।',
    en: 'No programmes announced for this month.',
  },
  calSelectedHeading: {
    ne: 'छानिएको मितिका कार्यक्रम',
    en: 'Programmes on the selected date',
  },
  calHint: {
    ne: 'कार्यक्रम भएका मितिमा रातो बिन्दु देखिन्छ — मिति थिच्नुहोस्।',
    en: 'Red dots mark dates with programmes — tap a date.',
  },
  scrollCue: { ne: 'तल स्क्रोल गर्नुहोस्', en: 'Scroll down' },
};

export type PublicStringKey = StringKey;

export function publicString(lang: PublicLang, key: StringKey): string {
  return STRINGS[key][lang];
}

export function formatPublicString(
  lang: PublicLang,
  key: StringKey,
  vars: Record<string, string | number>
): string {
  let text = STRINGS[key][lang];
  for (const [name, value] of Object.entries(vars)) {
    text = text.replace(`{${name}}`, String(value));
  }
  return text;
}

export const PUBLIC_POST_CATEGORY_LABELS: Record<
  string,
  Record<PublicLang, string>
> = {
  news: { ne: 'समाचार', en: 'News' },
  notice: { ne: 'सूचना', en: 'Notice' },
  press_release: { ne: 'प्रेस विज्ञप्ति', en: 'Press Release' },
  event: { ne: 'कार्यक्रम', en: 'Event' },
};

export function publicCategoryLabel(lang: PublicLang, category: string): string {
  const labels = PUBLIC_POST_CATEGORY_LABELS[category];
  if (labels) return labels[lang];
  return category.replace('_', ' ');
}

export const SEO_TITLES: Record<string, Record<PublicLang, string>> = {
  home: {
    ne: 'गृहपृष्ठ — संयुक्त जनअधिकार मोर्चा, नेपाल (UPRF Nepal)',
    en: "Home — United People's Rights Front Nepal (UPRF Nepal)",
  },
  about: {
    ne: 'हाम्रो परिचय — UPRF नेपाल',
    en: 'About Us — UPRF Nepal',
  },
  leadership: {
    ne: 'नेतृत्व र पदाधिकारी — UPRF नेपाल',
    en: 'Leadership & Representatives — UPRF Nepal',
  },
  objectives: {
    ne: 'उद्देश्य र कार्यदिशा — UPRF नेपाल',
    en: 'Objectives & Direction — UPRF Nepal',
  },
  ideology: {
    ne: 'विचार र सिद्धान्त — UPRF नेपाल',
    en: 'Ideology & Principles — UPRF Nepal',
  },
  organizations: {
    ne: 'सम्बद्ध संगठनहरू — UPRF नेपाल',
    en: 'Constituent Organizations — UPRF Nepal',
  },
  activities: {
    ne: 'गतिविधिहरू — UPRF नेपाल',
    en: 'Activities — UPRF Nepal',
  },
  campaigns: {
    ne: 'अभियान र आन्दोलन — UPRF नेपाल',
    en: 'Campaigns & Movements — UPRF Nepal',
  },
  gallery: {
    ne: 'फोटो तथा भिडियो ग्यालरी — UPRF नेपाल',
    en: 'Photo & Video Gallery — UPRF Nepal',
  },
  publications: {
    ne: 'प्रकाशन — UPRF नेपाल',
    en: 'Publications — UPRF Nepal',
  },
  'public-updates': {
    ne: 'समाचार, सूचना तथा कार्यक्रम — UPRF नेपाल',
    en: 'News, Notices & Programs — UPRF Nepal',
  },
  events: {
    ne: 'कार्यक्रम तालिका — UPRF नेपाल',
    en: 'Event Calendar — UPRF Nepal',
  },
  directory: {
    ne: 'जिल्ला तथा स्थानीय कमिटी — UPRF नेपाल',
    en: 'District & Local Committees — UPRF Nepal',
  },
  membership: {
    ne: 'सदस्यता तथा ऐक्यबद्धता दर्ता — UPRF नेपाल',
    en: 'Membership & Solidarity Registration — UPRF Nepal',
  },
  contact: {
    ne: 'सम्पर्क — UPRF नेपाल',
    en: 'Contact — UPRF Nepal',
  },
  archive: {
    ne: 'आन्दोलनहरूको इतिहास तथा अभिलेख — UPRF नेपाल',
    en: 'Movement History & Archive — UPRF Nepal',
  },
  solidarity: {
    ne: 'ऐक्यबद्धता तथा सहकार्य — UPRF नेपाल',
    en: 'Solidarity & Collaboration — UPRF Nepal',
  },
  calendar: {
    ne: 'कार्यक्रम पात्रो — UPRF नेपाल',
    en: 'Programme Calendar — UPRF Nepal',
  },
};
