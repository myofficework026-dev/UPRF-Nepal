/**
 * Default public-facing content for the UPRF Nepal website sections that go
 * beyond the homepage config: ideology, publications, gallery, campaigns and
 * the district/local committee directory.
 *
 * Everything here is CMS-overridable at runtime through
 * `publicSiteContent/published` (fields `publications`, `gallery`,
 * `directory`, `ideology`, `siteMeta`) — these defaults are the fallback and
 * the starting point shown in the Website CMS editor.
 *
 * No fabricated facts: campaigns and ideology statements are derived from the
 * existing organization data (`organizationsContent.ts`), and the district
 * list mirrors `NEPAL_DISTRICTS` used across the internal system. Committee
 * contacts are shown as "coordinated via the central office" until the CMS
 * supplies verified per-district details.
 */

import heroNepalSolidarityImg from '../assets/images/hero_nepal_solidarity_1794927851887.jpg';
import aboutDialogueAssemblyImg from '../assets/images/about_dialogue_assembly_1794927853001.jpg';
import activitiesFieldOutreachImg from '../assets/images/activities_field_outreach_1794927853187.jpg';
import orgMeterByajMovementImg from '../assets/images/org_meter_byaj_movement_1794928743867.jpg';
import orgLandRightsMovementImg from '../assets/images/org_land_rights_movement_1794928744715.jpg';
import orgFinancialJusticeMovementImg from '../assets/images/org_financial_justice_movement_1794928743805.jpg';
import orgPeoplesForceNepalImg from '../assets/images/org_peoples_force_nepal_1794928745688.jpg';

export type PublicationType = 'manifesto' | 'report' | 'pamphlet' | 'statement';

export interface PublicationItem {
  id: string;
  title: string;
  type: PublicationType;
  description: string;
  /** Optional direct file URL; empty means "read on site / ask the office". */
  fileUrl: string;
  /** Optional in-site target such as `#page/ideology`. */
  readUrl: string;
  year: string;
}

export interface GalleryItem {
  id: string;
  kind: 'photo' | 'video';
  src: string;
  title: string;
  caption: string;
}

export type NepalProvince =
  | 'कोशी'
  | 'मधेश'
  | 'बागमती'
  | 'गण्डकी'
  | 'लुम्बिनी'
  | 'कर्णाली'
  | 'सुदूरपश्चिम';

export interface DistrictDirectoryEntry {
  id: string;
  districtNe: string;
  districtEn: string;
  province: NepalProvince;
  /** Human-readable coordination note; CMS-overridable per district. */
  coordinationNote: string;
  /** Optional direct contact supplied (and verified) via the CMS. */
  contact: string;
}

export interface IdeologyPrinciple {
  id: string;
  title: string;
  detail: string;
}

export interface IdeologyStatement {
  id: string;
  heading: string;
  body: string;
}

export interface IdeologyContent {
  kicker: string;
  heading: string;
  lead: string;
  manifestoTitle: string;
  manifestoParagraphs: string[];
  principlesHeading: string;
  principles: IdeologyPrinciple[];
  statementsHeading: string;
  statements: IdeologyStatement[];
}

export interface SocialChannel {
  id: string;
  label: string;
  url: string;
}

export interface SiteMeta {
  socialChannels: SocialChannel[];
}

export interface LeaderProfile {
  id: string;
  name: string;
  nameEn: string;
  role: string;
  committee: string;
  district: string;
  province: NepalProvince | '';
  bio: string;
  photoUrl: string;
  phone: string;
  email: string;
  socialUrl: string;
  featured: boolean;
  order: number;
}

export const DEFAULT_LEADERS: LeaderProfile[] = [];

/* ------------------------------------------------------------------ */
/* Ideology (विचार र सिद्धान्त)                                        */
/* ------------------------------------------------------------------ */

export const IDEOLOGY_CONTENT: IdeologyContent = {
  kicker: 'विचार · सिद्धान्त · कार्यदिशा',
  heading: 'संयुक्त जनअधिकार मोर्चाको वैचारिक आधार',
  lead:
    'मोर्चा श्रमजीवी जनताको अधिकार, सामाजिक न्याय र मुक्तिका लागि संगठित वर्गीय राजनीतिको पक्षमा हो। यी आधारहरू संगठनका निर्णय, अभियान र दैनिक अभ्यासको मापदण्ड हुन्।',
  manifestoTitle: 'जनअधिकार र मुक्तिको घोषणापत्र',
  manifestoParagraphs: [
    'संयुक्त जनअधिकार मोर्चा, नेपाल नेपालका आर्थिक, सामाजिक तथा राजनीतिक संघर्षहरूलाई एकीकृत गर्दै श्रमजीवी जनताको अधिकार, न्याय र मुक्ति सुनिश्चित गर्ने उद्देश्यले गठित एकीकृत मोर्चा हो।',
    'हामी वर्गीय राजनीति र श्रमजीवी जनताको मुक्तिका लागि वैचारिक तथा संगठनात्मक नेतृत्व गर्ने लक्ष्य राख्दछौँ। किसान, मजदुर, भूमिहीन, महिला र सीमान्तकृत समुदायको संगठित शक्ति नै समाज परिवर्तनको आधार हो भन्नेमा हाम्रो दृढ विश्वास छ।',
    'शोषण, दमन र अन्यायका विरुद्ध संघर्ष संगठित जनशक्तिबिना सम्भव छैन। त्यसैले मोर्चाले जनतालाई सचेत, संगठित र संघर्षशील बनाउने कार्यलाई केन्द्रीय प्राथमिकता दिन्छ।',
    'हाम्रो संघर्षको अन्तिम लक्ष्य शोषणरहित, समतामूलक र न्यायप्रिय समाज हो, जसमा हरेक नागरिकले गरिमामय जीवनको हक सुनिश्चित गर्न सकून्।',
  ],
  principlesHeading: 'पाँच आधारभूत सिद्धान्त',
  principles: [
    {
      id: 'janadhikar',
      title: 'जनअधिकार',
      detail:
        'श्रमजीवी जनताको राजनीतिक, आर्थिक र सामाजिक अधिकारको संरक्षण र विस्तार नै मोर्चाको पहिलो कर्तव्य हो।',
    },
    {
      id: 'samajik-nyay',
      title: 'सामाजिक न्याय',
      detail:
        'वर्ग, लिङ्ग, क्षेत्र र समुदायका आधारमा हुने भेदभावको अन्त्य गरी सबैमा समान पहुँच र समान अवसर सुनिश्चित गर्नु।',
    },
    {
      id: 'barg-ekata',
      title: 'वर्ग एकता',
      detail:
        'किसान, मजदुर, भूमिहीन र सीमान्तकृत वर्गबीचको ऐक्यबद्धतालाई संगठित शक्तिमा रूपान्तरण गर्नु नै जनमुक्तिको आधार हो।',
    },
    {
      id: 'sangharsha',
      title: 'संगठित संघर्ष',
      detail:
        'शोषण र अन्यायविरुद्ध शान्तिपूर्ण, संगठित र अनुशासित जनसंघर्षलाई अधिकार प्राप्तिको प्रमुख माध्यम मान्नु।',
    },
    {
      id: 'aarthik-mukti',
      title: 'आर्थिक मुक्ति',
      detail:
        'मिटरब्याज, भूमि शोषण र वित्तीय दोहनजस्ता आर्थिक शोषणका मूल कारणहरूविरुद्ध प्रत्यक्ष हस्तक्षेप गर्नु।',
    },
  ],
  statementsHeading: 'साझा मञ्चको दृष्टिकोण',
  statements: [
    {
      id: 'ekikrit-abhiyan',
      heading: 'एकीकृत साझा मञ्चको आवश्यकता',
      body:
        'छुट्टाछुट्टै आन्दोलनले शक्ति बाँड्छ; साझा डिजिटल मञ्चले आवाज र ऐक्यबद्धता जोड्छ। मिटरब्याज विरुद्धको संघर्ष, वित्तीय शोषणविरुद्धको अभियान, भूमि अधिकारको लडाइँ र Peoples Force Nepal एउटै जनअधिकार संघर्षका सहकार्यशील मोर्चाहरू हुन्।',
    },
    {
      id: 'janata-nai-master',
      heading: 'जनता र संगठित ऐक्यबद्धता नै मुख्य शक्ति',
      body:
        'कानुन, नीति र सामाजिक संरचनामा जनताको पक्ष बलियो बनाउने मुख्य आधार सचेत जनमत, तथ्यगत अभिलेख र विभिन्न जनसंगठनबीचको आपसी सहकार्य हो।',
    },
    {
      id: 'sasta-nyay',
      heading: 'इतिहास संरक्षण र न्यायको पहुँच',
      body:
        'जनआन्दोलनका तथ्य, घोषणापत्र, संघर्षका अभिलेख र पीडित समुदायको आवाज भावी पुस्ताका लागि सुरक्षित राख्नु र ऐक्यबद्धता प्रवर्द्धन गर्नु यस साझा प्लेटफर्मको मूल दायित्व हो।',
    },
  ],
};

/* ------------------------------------------------------------------ */
/* Publications (प्रकाशन)                                              */
/* ------------------------------------------------------------------ */

export const SITE_PUBLICATIONS: PublicationItem[] = [
  {
    id: 'pub-manifesto',
    title: 'जनअधिकार र मुक्तिको घोषणापत्र',
    type: 'manifesto',
    description:
      'मोर्चाको वैचारिक आधार, पाँच आधारभूत सिद्धान्त र राजनीतिक अभिव्यक्तिको पूर्ण पाठ — वेबसाइटको विचार खण्डमा पढ्न सकिने आधिकारिक दस्तावेज।',
    fileUrl: '',
    readUrl: '#page/ideology',
    year: '',
  },
  {
    id: 'pub-objectives',
    title: 'संगठनात्मक उद्देश्य र कार्यदिशा',
    type: 'report',
    description:
      'मोर्चाका संरचित उद्देश्यहरू, कार्यदिशा र प्राथमिकता क्षेत्रहरूको विवरण — उद्देश्य खण्डमा आधिकारिक रूपमा प्रकाशित।',
    fileUrl: '',
    readUrl: '#page/objectives',
    year: '',
  },
  {
    id: 'pub-org-booklet',
    title: 'सम्बद्ध जनसंगठन परिचय पुस्तिका',
    type: 'pamphlet',
    description:
      'चार सम्बद्ध जनसंगठनको परिचय, उद्देश्य, चालु अभियान र आधिकारिक सम्पर्क माध्यम समेटिएको परिचयात्मक सामग्री।',
    fileUrl: '',
    readUrl: '#page/organizations',
    year: '',
  },
  {
    id: 'pub-press-archive',
    title: 'आधिकारिक सूचना तथा प्रेस विज्ञप्ति संग्रह',
    type: 'statement',
    description:
      'मोर्चाद्वारा जारी सूचना, प्रेस विज्ञप्ति र कार्यक्रम घोषणाहरूको वर्गीकृत सार्वजनिक अभिलेख — समाचार खण्डमा।',
    fileUrl: '',
    readUrl: '#page/public-updates',
    year: '',
  },
];

/* ------------------------------------------------------------------ */
/* Photo & Video Gallery (फोटो तथा भिडियो ग्यालरी)                      */
/* ------------------------------------------------------------------ */

export const GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 'gal-hero',
    kind: 'photo',
    src: heroNepalSolidarityImg,
    title: 'ऐक्यबद्धताको दृश्य',
    caption:
      'नेपालका आर्थिक, सामाजिक तथा राजनीतिक संघर्षहरूलाई एकीकृत गर्दै श्रमजीवी जनताको अधिकार, न्याय र मुक्तिको यात्रा।',
  },
  {
    id: 'gal-dialogue',
    kind: 'photo',
    src: aboutDialogueAssemblyImg,
    title: 'जनसंवाद भेला',
    caption: 'सार्वजनिक संवाद, अधिकार सचेतना र स्थानीय तहमा न्यायिक सहजीकरण कार्यक्रम।',
  },
  {
    id: 'gal-outreach',
    kind: 'photo',
    src: activitiesFieldOutreachImg,
    title: 'फिल्ड आउटरिच',
    caption: 'ग्रामीण क्षेत्रका पीडित तथा जोखिममा रहेका परिवारसँग प्रत्यक्ष समन्वय।',
  },
  {
    id: 'gal-meterbyaj',
    kind: 'photo',
    src: orgMeterByajMovementImg,
    title: 'मिटरब्याज विरुद्ध आन्दोलन',
    caption: 'अनुचित लेनदेन र चक्रवृद्धि ब्याजविरुद्ध किसान–मजदुरको संगठित आवाज।',
  },
  {
    id: 'gal-landrights',
    kind: 'photo',
    src: orgLandRightsMovementImg,
    title: 'भूमि अधिकार आन्दोलन',
    caption: 'भूमिहीन र कृषि जमिन हडपिएका परिवारको अधिकारका लागि संघर्ष।',
  },
  {
    id: 'gal-financial',
    kind: 'photo',
    src: orgFinancialJusticeMovementImg,
    title: 'वित्तीय न्याय अभियान',
    caption: 'वित्तीय शोषण र दोहनविरुद्ध जनचेतना तथा नीतिगत हस्तक्षेप।',
  },
  {
    id: 'gal-peoplesforce',
    kind: 'photo',
    src: orgPeoplesForceNepalImg,
    title: 'जनवादी शक्ति निर्माण',
    caption: 'स्थानीय तहमा संगठित जनवादी शक्तिको निर्माण र सक्रियता।',
  },
];

/* ------------------------------------------------------------------ */
/* District & Local Committee Directory (जिल्ला तथा स्थानीय कमिटी)      */
/* ------------------------------------------------------------------ */

/**
 * Mirrors `NEPAL_DISTRICTS` from `src/i18n/translations.ts` — the districts
 * where the internal victim-record system currently operates — grouped by
 * their actual provinces. Contacts default to central-office coordination
 * and become district-specific once verified details are curated in the CMS.
 */
export const DISTRICT_DIRECTORY: DistrictDirectoryEntry[] = [
  { id: 'd01', districtNe: 'सर्लाही', districtEn: 'Sarlahi', province: 'मधेश', coordinationNote: 'जिल्ला समन्वय केन्द्रीय कार्यालयमार्फत', contact: '' },
  { id: 'd02', districtNe: 'महोत्तरी', districtEn: 'Mahottari', province: 'मधेश', coordinationNote: 'जिल्ला समन्वय केन्द्रीय कार्यालयमार्फत', contact: '' },
  { id: 'd03', districtNe: 'रौतहट', districtEn: 'Rautahat', province: 'मधेश', coordinationNote: 'जिल्ला समन्वय केन्द्रीय कार्यालयमार्फत', contact: '' },
  { id: 'd04', districtNe: 'धनुषा', districtEn: 'Dhanusha', province: 'मधेश', coordinationNote: 'जिल्ला समन्वय केन्द्रीय कार्यालयमार्फत', contact: '' },
  { id: 'd05', districtNe: 'सिराहा', districtEn: 'Siraha', province: 'मधेश', coordinationNote: 'जिल्ला समन्वय केन्द्रीय कार्यालयमार्फत', contact: '' },
  { id: 'd06', districtNe: 'सप्तरी', districtEn: 'Saptari', province: 'मधेश', coordinationNote: 'जिल्ला समन्वय केन्द्रीय कार्यालयमार्फत', contact: '' },
  { id: 'd07', districtNe: 'बारा', districtEn: 'Bara', province: 'मधेश', coordinationNote: 'जिल्ला समन्वय केन्द्रीय कार्यालयमार्फत', contact: '' },
  { id: 'd08', districtNe: 'पर्सा', districtEn: 'Parsa', province: 'मधेश', coordinationNote: 'जिल्ला समन्वय केन्द्रीय कार्यालयमार्फत', contact: '' },
  { id: 'd09', districtNe: 'नवलपरासी (बर्दघाट सुस्ता पश्चिम)', districtEn: 'Nawalparasi West', province: 'लुम्बिनी', coordinationNote: 'जिल्ला समन्वय केन्द्रीय कार्यालयमार्फत', contact: '' },
  { id: 'd10', districtNe: 'रुपन्देही', districtEn: 'Rupandehi', province: 'लुम्बिनी', coordinationNote: 'जिल्ला समन्वय केन्द्रीय कार्यालयमार्फत', contact: '' },
  { id: 'd11', districtNe: 'कपिलवस्तु', districtEn: 'Kapilvastu', province: 'लुम्बिनी', coordinationNote: 'जिल्ला समन्वय केन्द्रीय कार्यालयमार्फत', contact: '' },
  { id: 'd12', districtNe: 'दाङ', districtEn: 'Dang', province: 'लुम्बिनी', coordinationNote: 'जिल्ला समन्वय केन्द्रीय कार्यालयमार्फत', contact: '' },
  { id: 'd13', districtNe: 'बाँके', districtEn: 'Banke', province: 'लुम्बिनी', coordinationNote: 'जिल्ला समन्वय केन्द्रीय कार्यालयमार्फत', contact: '' },
  { id: 'd14', districtNe: 'बर्दिया', districtEn: 'Bardiya', province: 'लुम्बिनी', coordinationNote: 'जिल्ला समन्वय केन्द्रीय कार्यालयमार्फत', contact: '' },
  { id: 'd15', districtNe: 'कैलाली', districtEn: 'Kailali', province: 'सुदूरपश्चिम', coordinationNote: 'जिल्ला समन्वय केन्द्रीय कार्यालयमार्फत', contact: '' },
  { id: 'd16', districtNe: 'काठमाडौं', districtEn: 'Kathmandu', province: 'बागमती', coordinationNote: 'केन्द्रीय कार्यालय सहजीकरण', contact: '' },
  { id: 'd17', districtNe: 'ललितपुर', districtEn: 'Lalitpur', province: 'बागमती', coordinationNote: 'केन्द्रीय कार्यालय सहजीकरण', contact: '' },
  { id: 'd18', districtNe: 'मोरङ', districtEn: 'Morang', province: 'कोशी', coordinationNote: 'जिल्ला समन्वय केन्द्रीय कार्यालयमार्फत', contact: '' },
  { id: 'd19', districtNe: 'सुनसरी', districtEn: 'Sunsari', province: 'कोशी', coordinationNote: 'जिल्ला समन्वय केन्द्रीय कार्यालयमार्फत', contact: '' },
  { id: 'd20', districtNe: 'झापा', districtEn: 'Jhapa', province: 'कोशी', coordinationNote: 'जिल्ला समन्वय केन्द्रीय कार्यालयमार्फत', contact: '' },
];

export const PROVINCE_ORDER: NepalProvince[] = [
  'कोशी',
  'मधेश',
  'बागमती',
  'गण्डकी',
  'लुम्बिनी',
  'कर्णाली',
  'सुदूरपश्चिम',
];

/**
 * Campaign & movement pages are composed from each constituent
 * organization's own verified `campaigns` entries (`organizationsContent.ts`),
 * grouped with the organization's name and official Facebook link — no
 * duplicated or separately maintained campaign copy is kept here.
 */
