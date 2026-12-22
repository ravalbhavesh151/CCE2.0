import { buildWebSankulSearchUrl } from './sources.ts';
import type { SyllabusSection, SyllabusTopic, TextbookMapping, WritingFormat } from '../types.ts';

function slugifyId(prefix: string, idx: number): string {
  return `${prefix}-${idx + 1}`;
}

function makeTopic(
  id: string,
  sectionId: string,
  sectionTitle: string,
  paperLabel: string,
  title: string,
  subtopics: string[],
  youtubeQuery: string,
  textbookOverrides: Partial<TextbookMapping>,
  options?: {
    officialWeightage?: string;
    isSupportingPractice?: boolean;
    directVideoUrl?: string;
  }
): SyllabusTopic {
  return {
    id,
    sectionId,
    sectionTitle,
    paperLabel,
    title,
    subtopics,
    officialWeightage: options?.officialWeightage,
    isSupportingPractice: options?.isSupportingPractice,
    youtubeQuery,
    youtubeUrl: buildWebSankulSearchUrl(youtubeQuery),
    directVideoUrl: options?.directVideoUrl,
    textbook: {
      ncertClass: textbookOverrides.ncertClass || 'ધોરણ 6–12 (સંબંધિત વિષય)',
      ncertBook: textbookOverrides.ncertBook || 'NCERT સત્તાવાર પાઠ્યપુસ્તક શ્રેણી',
      ncertChapter: textbookOverrides.ncertChapter || 'ચકાસણી હેઠળ (સત્તાવાર PDF માંથી ખાતરી કરો)',
      gcertStd: textbookOverrides.gcertStd || 'ધોરણ 6–12 (ગુજરાત બોર્ડ)',
      gcertBook: textbookOverrides.gcertBook || 'GCERT સત્તાવાર પાઠ્યપુસ્તક શ્રેણી',
      gcertChapter: textbookOverrides.gcertChapter || 'ચકાસણી હેઠળ (સત્તાવાર PDF માંથી ખાતરી કરો)',
      pageNumber: textbookOverrides.pageNumber || 'ચકાસણી હેઠળ',
      sourceUrl: textbookOverrides.sourceUrl || 'https://gcert.gujarat.gov.in/',
      sourceVersion: textbookOverrides.sourceVersion || 'વર્તમાન શૈક્ષણિક આવૃત્તિ',
      verificationStatus: textbookOverrides.verificationStatus || 'ચકાસણી હેઠળ',
      supplementarySource: textbookOverrides.supplementarySource,
    },
    learningObjectives: [
      `${title} ના મૂળભૂત ખ્યાલો અને વ્યાખ્યાઓ સરળ ગુજરાતીમાં સમજવી.`,
      'NCERT અને GCERT સંદર્ભો સાથે પરીક્ષાલક્ષી તથ્યોનું જોડાણ કરવું.',
      'પ્રિલિમ્સ MCQ અને મુખ્ય પરીક્ષાના વર્ણનાત્મક ઉત્તર લેખન માટે સજ્જ થવું.',
    ],
    prerequisites: ['મૂળભૂત શાળાકીય સમજણ (GCERT/NCERT પાયાના ખ્યાલો)'],
  };
}

// ---------- SECTION 1: HISTORY OF INDIA ----------
const historyItems: Array<{ title: string; sub?: string[]; yt: string }> = [
  { title: 'સિંધુ ખીણની સંસ્કૃતિ', sub: ['લક્ષણો', 'સ્થળો', 'સમાજ', 'સાંસ્કૃતિક ઇતિહાસ', 'કલા', 'ધર્મ'], yt: 'સિંધુ ખીણની સંસ્કૃતિ WebSankul' },
  { title: 'વૈદિક યુગ', yt: 'વૈદિક યુગ ઇતિહાસ WebSankul' },
  { title: 'જૈન ધર્મ અને બૌદ્ધ ધર્મ', yt: 'જૈન ધર્મ બૌદ્ધ ધર્મ WebSankul' },
  { title: 'નંદ વંશ', yt: 'નંદ વંશ મગધ ઇતિહાસ WebSankul' },
  { title: 'મૌર્ય સામ્રાજ્ય', yt: 'મૌર્ય સામ્રાજ્ય અશોક WebSankul' },
  { title: 'ગુપ્ત સામ્રાજ્ય', yt: 'ગુપ્ત સામ્રાજ્ય ઇતિહાસ WebSankul' },
  { title: 'વિજયનગર સામ્રાજ્ય', yt: 'વિજયનગર સામ્રાજ્ય WebSankul' },
  { title: 'દક્ષિણ ભારતના મહત્ત્વના રાજવંશો', yt: 'દક્ષિણ ભારતના રાજવંશો WebSankul' },
  { title: 'ગુજરાતના મહત્ત્વના રાજવંશો', sub: ['વહીવટ', 'કલા', 'સ્થાપત્ય', 'સાહિત્ય', 'વિજ્ઞાન અને ટેકનોલોજી'], yt: 'ગુજરાતના રાજવંશો ઇતિહાસ WebSankul' },
  { title: 'તક્ષશિલા, નાલંદા અને વલ્લભી જેવી શૈક્ષણિક સંસ્થાઓ', yt: 'તક્ષશિલા નાલંદા વલ્લભી વિદ્યાપીઠ WebSankul' },
  { title: 'ભારતમાં યુરોપિયનોનું આગમન', yt: 'ભારતમાં યુરોપિયનોનું આગમન WebSankul' },
  { title: 'બ્રિટિશ શાસનનો વિસ્તાર', yt: 'બ્રિટિશ શાસનનો વિસ્તાર WebSankul' },
  { title: '1757 થી 1856 દરમિયાન બ્રિટિશ શાસન', yt: '1757 થી 1856 બ્રિટિશ શાસન WebSankul' },
  { title: 'જમીન મહેસૂલ પદ્ધતિ', sub: ['કાયમી જમાબંધી', 'રૈયતવારી', 'મહાલવારી'], yt: 'કાયમી જમાબંધી રૈયતવારી મહાલવારી WebSankul' },
  { title: 'શિક્ષણ પદ્ધતિ', yt: 'બ્રિટિશ શિક્ષણ પદ્ધતિ મેકોલે વુડનો ખરીતો WebSankul' },
  { title: '1857નો વિપ્લવ', yt: '1857 નો વિપ્લવ ગુજરાત ભારત WebSankul' },
  { title: 'ભારત અને ગુજરાતના ધાર્મિક અને સામાજિક સુધારણા આંદોલનો', yt: 'ધાર્મિક સામાજિક સુધારણા આંદોલનો WebSankul' },
  { title: 'રાષ્ટ્રવાદનો ઉદય', yt: 'ભારતમાં રાષ્ટ્રવાદનો ઉદય WebSankul' },
  { title: 'ભારતીય રાષ્ટ્રીય કોંગ્રેસ', yt: 'ભારતીય રાષ્ટ્રીય કોંગ્રેસ અધિવેશન WebSankul' },
  { title: 'મહાત્મા ગાંધીનો રાષ્ટ્રીય ફલક પર ઉદય', yt: 'મહાત્મા ગાંધી યુગ WebSankul' },
  { title: 'ગાંધીજીના વિચારો અને સિદ્ધાંતોની અસર', yt: 'ગાંધીજીના વિચારો સત્યાગ્રહ WebSankul' },
  { title: 'સરદાર પટેલની સ્વાતંત્ર્ય ચળવળમાં ભૂમિકા', yt: 'સરદાર વલ્લભભાઈ પટેલ WebSankul' },
  { title: 'સ્વતંત્રતા પછીના ભારતનું એકીકરણ', yt: 'દેશી રજવાડાઓનું એકીકરણ સરદાર પટેલ WebSankul' },
  { title: 'ક્રાંતિકારીઓ', yt: 'ભારત ગુજરાતના ક્રાંતિકારીઓ WebSankul' },
  { title: 'આઝાદ હિંદ ફોજ', yt: 'આઝાદ હિંદ ફોજ WebSankul' },
  { title: 'સુભાષચંદ્ર બોઝ', yt: 'સુભાષચંદ્ર બોઝ WebSankul' },
  { title: 'સ્વતંત્રતા પછી રાજ્યોનું પુનર્ગઠન', yt: 'રાજ્યોનું પુનર્ગઠન 1956 WebSankul' },
  { title: 'મહાગુજરાત આંદોલન', yt: 'મહાગુજરાત આંદોલન ઇન્દુલાલ યાજ્ઞિક WebSankul' },
  { title: 'સ્વતંત્રતા પછીની મહત્ત્વની ઘટનાઓ', yt: 'સ્વતંત્રતા પછીનું ભારત WebSankul' },
];

// ---------- SECTION 2: CULTURAL HERITAGE ----------
const cultureItems: Array<{ title: string; yt: string }> = [
  { title: 'ભારતીય સંસ્કૃતિનાં મુખ્ય લક્ષણો', yt: 'ભારતીય સંસ્કૃતિ લક્ષણો WebSankul' },
  { title: 'ભારતીય કલા સ્વરૂપો', yt: 'ભારતીય કલા અને સંસ્કૃતિ WebSankul' },
  { title: 'ભારતીય સાહિત્ય', yt: 'ભારતીય સાહિત્ય સંસ્કૃતિ WebSankul' },
  { title: 'શિલ્પકલા', yt: 'ભારતીય શિલ્પકલા WebSankul' },
  { title: 'સ્થાપત્ય', yt: 'ભારતીય સ્થાપત્ય કલા ગુજરાત WebSankul' },
  { title: 'ભારતીય સમાજનાં લક્ષણો', yt: 'ભારતીય સમાજ WebSankul' },
  { title: 'ભારતીય સિનેમા અને રંગભૂમિ', yt: 'ભારતીય સિનેમા અને રંગભૂમિ WebSankul' },
  { title: 'સમાજ પર સિનેમાની અસર', yt: 'સમાજ પર સિનેમાની અસર WebSankul' },
  { title: 'ગુજરાતનાં હસ્તકલા અને કલા-કારીગરી', yt: 'ગુજરાતની હસ્તકલા કલા કારીગરી WebSankul' },
  { title: 'ગુજરાતી રંગભૂમિ', yt: 'ગુજરાતી રંગભૂમિ ભવાઈ WebSankul' },
  { title: 'ગુજરાતની લોકસંસ્કૃતિ', yt: 'ગુજરાતની લોકસંસ્કૃતિ મેળા નૃત્યો WebSankul' },
  { title: 'ગુજરાતની મૌખિક પરંપરાઓ', yt: 'ગુજરાતની મૌખિક પરંપરાઓ લોકસાહિત્ય WebSankul' },
  { title: 'લોકસંસ્કૃતિનું મહત્ત્વ અને અસરો', yt: 'ગુજરાતનો સાંસ્કૃતિક વારસો WebSankul' },
  { title: 'ગુજરાતની દરિયાઈ સંસ્કૃતિ', yt: 'ગુજરાતનો દરિયાકિનારો સંસ્કૃતિ WebSankul' },
  { title: 'ગુજરાતની આદિવાસી સંસ્કૃતિ', yt: 'ગુજરાતની આદિવાસી સંસ્કૃતિ WebSankul' },
];

// ---------- SECTION 3: GEOGRAPHY ----------
const geographyItems: Array<{ title: string; yt: string }> = [
  { title: 'ભારત અને ગુજરાતનાં ભૌતિક લક્ષણો', yt: 'ગુજરાત ભારત ભૌતિક ભૂગોળ WebSankul' },
  { title: 'ભૂમિસ્વરૂપો', yt: 'ગુજરાત ભારતના ભૂમિસ્વરૂપો WebSankul' },
  { title: 'આબોહવા', yt: 'ભારત ગુજરાતની આબોહવા WebSankul' },
  { title: 'જમીન અને માટી', yt: 'ગુજરાત ભારતની જમીન પ્રકારો WebSankul' },
  { title: 'ખડકો', yt: 'ખડકોના પ્રકાર ભૂગોળ WebSankul' },
  { title: 'નદીઓ', yt: 'ગુજરાત ભારતની નદીઓ WebSankul' },
  { title: 'જળાશયો', yt: 'ગુજરાતના જળાશયો બંધ સરોવર WebSankul' },
  { title: 'વનસ્પતિ', yt: 'ગુજરાત ભારતની વનસ્પતિ જંગલો WebSankul' },
  { title: 'ખનિજ સંપત્તિ', yt: 'ગુજરાત ભારતની ખનિજ સંપત્તિ WebSankul' },
  { title: 'જળસંપત્તિ', yt: 'ભારત ગુજરાત જળસંપત્તિ WebSankul' },
  { title: 'પ્રાથમિક, દ્વિતીયક અને તૃતીયક આર્થિક પ્રવૃત્તિઓ', yt: 'આર્થિક પ્રવૃત્તિઓ પ્રાથમિક દ્વિતીયક તૃતીયક WebSankul' },
  { title: 'ચતુર્થક આર્થિક પ્રવૃત્તિઓ', yt: 'ચતુર્થક આર્થિક પ્રવૃત્તિઓ ભૂગોળ WebSankul' },
  { title: 'સામાજિક ભૂગોળ', yt: 'સામાજિક ભૂગોળ WebSankul' },
  { title: 'વસ્તી ભૂગોળ', yt: 'વસ્તી ગણતરી 2011 વસ્તી ભૂગોળ WebSankul' },
  { title: 'વિકાસલક્ષી સમસ્યાઓ', yt: 'ભૂગોળ વિકાસલક્ષી સમસ્યાઓ WebSankul' },
  { title: 'પર્યાવરણીય સમસ્યાઓ', yt: 'પર્યાવરણ સમસ્યાઓ GPSC WebSankul' },
  { title: 'ટકાઉ વિકાસ', yt: 'ટકાઉ વિકાસ SDG WebSankul' },
  { title: 'વૈશ્વિકીકરણ અને તેની સામાજિક તથા આર્થિક અસરો', yt: 'વૈશ્વિકીકરણ અસરો WebSankul' },
  { title: 'સ્માર્ટ સિટી અને તેના ઉકેલો', yt: 'સ્માર્ટ સિટી મિશન ગુજરાત WebSankul' },
  { title: 'કુદરતી આપત્તિઓ', yt: 'કુદરતી આપત્તિઓ ભૂકંપ વાવાઝોડું WebSankul' },
  { title: 'કાર્બન ઉત્સર્જન', yt: 'કાર્બન ઉત્સર્જન ગ્રીનહાઉસ WebSankul' },
  { title: 'પ્રદૂષણ', yt: 'પ્રદૂષણ પ્રકારો પર્યાવરણ WebSankul' },
  { title: 'આપત્તિ વ્યવસ્થાપન', yt: 'આપત્તિ વ્યવસ્થાપન NDMA GSDMA WebSankul' },
  { title: 'આબોહવા પરિવર્તન', yt: 'આબોહવા પરિવર્તન ક્લાયમેટ ચેન્જ WebSankul' },
  { title: 'પર્યાવરણીય અધોગતિ', yt: 'પર્યાવરણીય અધોગતિ WebSankul' },
  { title: 'મહત્ત્વની આંતરરાષ્ટ્રીય સંધિઓ અને કરારો', yt: 'પર્યાવરણ આંતરરાષ્ટ્રીય સંધિઓ કરારો COP WebSankul' },
];

// ---------- SECTION 4: SCIENCE AND TECHNOLOGY ----------
const sciTechItems: Array<{ title: string; yt: string; supp?: string }> = [
  { title: 'માનવજીવનને વધુ સારું બનાવવા વિજ્ઞાન, ટેકનોલોજી અને નવીનતાનું એકીકરણ', yt: 'વિજ્ઞાન અને ટેકનોલોજી GPSC WebSankul' },
  { title: 'દૈનિક જીવનમાં વિજ્ઞાન અને ટેકનોલોજી', yt: 'રોજિંદા જીવનમાં વિજ્ઞાન WebSankul' },
  { title: 'વિજ્ઞાન અને ટેકનોલોજીમાં ભારતનું યોગદાન', yt: 'વિજ્ઞાનમાં ભારતનું યોગદાન WebSankul' },
  { title: 'વિજ્ઞાન અને ટેકનોલોજીના અમલીકરણના પડકારો', yt: 'વિજ્ઞાન ટેકનોલોજી પડકારો GPSC WebSankul' },
  { title: 'રાષ્ટ્રનિર્માણમાં વિજ્ઞાન અને ટેકનોલોજીની ભૂમિકા', yt: 'રાષ્ટ્રનિર્માણમાં વિજ્ઞાન WebSankul' },
  { title: 'ICTનું મહત્ત્વ', yt: 'ICT માહિતી સંચાર ટેકનોલોજી WebSankul' },
  { title: 'ICTના લાભો અને પડકારો', yt: 'ICT લાભો પડકારો WebSankul' },
  { title: 'ઈ-ગવર્નન્સ', yt: 'ઈ ગવર્નન્સ ગુજરાત ભારત WebSankul' },
  { title: 'ભારતની ICT નીતિઓ', yt: 'ભારતની ICT નીતિ ડિજિટલ ઇન્ડિયા WebSankul' },
  { title: 'સાયબર ક્રાઇમ', yt: 'સાયબર ક્રાઇમ WebSankul', supp: 'https://www.nist.gov/' },
  { title: 'સાયબર સુરક્ષા', yt: 'સાયબર સુરક્ષા WebSankul', supp: 'https://www.nist.gov/' },
  { title: 'ભારતના અવકાશ કાર્યક્રમો – ભૂતકાળ, વર્તમાન અને ભવિષ્ય', yt: 'ISRO અવકાશ કાર્યક્રમ WebSankul', supp: 'https://www.isro.gov.in/' },
  { title: 'ભારતની ઊર્જા નીતિ', yt: 'ભારતની ઊર્જા નીતિ નવીનીકરણીય ઊર્જા WebSankul' },
  { title: 'ભારતની પરમાણુ નીતિ', yt: 'ભારતનો પરમાણુ કાર્યક્રમ WebSankul' },
  { title: 'સંરક્ષણ સેવાઓમાં ટેકનોલોજીનું મહત્ત્વ', yt: 'DRDO સંરક્ષણ ટેકનોલોજી મિસાઈલ WebSankul' },
  { title: 'ટેકનોલોજીના લાભો અને પડકારો', yt: 'વિજ્ઞાન ટેકનોલોજી મેન્સ WebSankul' },
  { title: 'વિજ્ઞાન અને ટેકનોલોજીમાં ભારતીયોની સિદ્ધિઓ', yt: 'ભારતીય વૈજ્ઞાનિકો સિદ્ધિઓ WebSankul' },
  { title: 'વિજ્ઞાન અને ટેકનોલોજી ક્ષેત્રે બૌદ્ધિક સંપદા અધિકારો', yt: 'બૌદ્ધિક સંપદા અધિકારો IPR પેટન્ટ WebSankul' },
];

// ---------- SECTION 5: REGIONAL, NATIONAL AND INTERNATIONAL EVENTS ----------
const eventsItems: Array<{ title: string; yt: string }> = [
  { title: 'પ્રાદેશિક મહત્ત્વની ઘટનાઓ (ગુજરાત)', yt: 'ગુજરાત કરંટ અફેર્સ WebSankul' },
  { title: 'રાષ્ટ્રીય મહત્ત્વની ઘટનાઓ (ભારત)', yt: 'ભારત કરંટ અફેર્સ WebSankul' },
  { title: 'આંતરરાષ્ટ્રીય મહત્ત્વની ઘટનાઓ', yt: 'આંતરરાષ્ટ્રીય કરંટ અફેર્સ WebSankul' },
];

// ---------- SECTION 6: INDIAN STATE SYSTEM AND CONSTITUTION ----------
const polityItems: Array<{ title: string; yt: string }> = [
  { title: 'ભારતીય બંધારણ અને તેની મુખ્ય વિશેષતાઓ', yt: 'ભારતીય બંધારણ વિશેષતાઓ બંધારણનું પંચનામું WebSankul' },
  { title: 'કેન્દ્ર અને રાજ્ય સરકારોનાં કાર્યો અને ફરજો', yt: 'કેન્દ્ર રાજ્ય સરકાર કાર્યો WebSankul' },
  { title: 'સંઘીય માળખાના પ્રશ્નો અને પડકારો', yt: 'ભારતીય સંઘીય માળખું WebSankul' },
  { title: 'રાજ્યોમાં રાજ્યપાલની ભૂમિકા', yt: 'રાજ્યપાલ બંધારણ WebSankul' },
  { title: 'કેન્દ્ર અને રાજ્યો વચ્ચે સત્તાની વહેંચણી', yt: 'કેન્દ્ર રાજ્ય સંબંધો સત્તાની વહેંચણી WebSankul' },
  { title: 'કેન્દ્ર યાદી', yt: 'સંઘ યાદી રાજ્ય યાદી સમવર્તી યાદી WebSankul' },
  { title: 'રાજ્ય યાદી', yt: 'સંઘ યાદી રાજ્ય યાદી સમવર્તી યાદી WebSankul' },
  { title: 'સમવર્તી યાદી', yt: 'સમવર્તી યાદી બંધારણ WebSankul' },
  { title: 'બંધારણીય સુધારાઓ', yt: 'બંધારણીય સુધારાઓ WebSankul' },
  { title: 'બંધારણીય સંસ્થાઓ અને તેમની ભૂમિકા', yt: 'બંધારણીય સંસ્થાઓ WebSankul' },
  { title: 'સંસદની રચના અને કામગીરી', yt: 'ભારતીય સંસદ લોકસભા રાજ્યસભા WebSankul' },
  { title: 'રાજ્ય વિધાનમંડળની રચના અને કામગીરી', yt: 'રાજ્ય વિધાનમંડળ વિધાનસભા WebSankul' },
  { title: 'શાસન વ્યવસ્થા', yt: 'ભારતની શાસન વ્યવસ્થા WebSankul' },
  { title: 'સત્તાઓ અને વિશેષ અધિકારક્ષેત્ર', yt: 'ન્યાયતંત્ર વિશેષ અધિકારક્ષેત્ર WebSankul' },
  { title: 'ભારતીય ન્યાયતંત્રની રચના અને કામગીરી', yt: 'સુપ્રીમ કોર્ટ હાઈકોર્ટ ન્યાયતંત્ર WebSankul' },
  { title: 'મહત્ત્વની બંધારણીય જોગવાઈઓ', yt: 'મૂળભૂત અધિકારો બંધારણ WebSankul' },
  { title: 'કટોકટી સંબંધિત બંધારણીય સુધારા', yt: 'કટોકટી જોગવાઈઓ 352 356 360 WebSankul' },
  { title: 'ન્યાયિક સમીક્ષા', yt: 'ન્યાયિક સમીક્ષા Judicial Review WebSankul' },
  { title: 'જાહેર હિતની અરજીઓ', yt: 'જાહેર હિતની અરજી PIL WebSankul' },
];

// ---------- SECTION 7A: PUBLIC ADMINISTRATION ----------
const pubAdItems: Array<{ title: string; yt: string }> = [
  { title: 'જાહેર વહીવટનો અર્થ, સ્વરૂપ અને વ્યાપ', yt: 'જાહેર વહીવટ અર્થ સ્વરૂપ વ્યાપ WebSankul' },
  { title: 'ભારતમાં જાહેર વહીવટનો વિકાસ', yt: 'ભારતમાં જાહેર વહીવટનો વિકાસ WebSankul' },
  { title: 'બ્રિટિશ શાસનનો વારસો', yt: 'જાહેર વહીવટ બ્રિટિશ વારસો WebSankul' },
  { title: 'લોકશાહીમાં સિવિલ સર્વિસની ભૂમિકા', yt: 'સિવિલ સર્વિસ ભૂમિકા WebSankul' },
  { title: 'સરકારી નીતિઓ અને હસ્તક્ષેપ', yt: 'સરકારી નીતિઓ અને અમલીકરણ WebSankul' },
  { title: 'વિવિધ ક્ષેત્રોના વિકાસમાં અમલીકરણના પ્રશ્નો', yt: 'નીતિ અમલીકરણ પડકારો WebSankul' },
  { title: 'વિકાસ પ્રક્રિયામાં નાગરિક સમાજની ભૂમિકા', yt: 'નાગરિક સમાજ ભૂમિકા WebSankul' },
  { title: 'NGO અને અન્ય હિતધારકો', yt: 'NGO બિનસરકારી સંસ્થાઓ WebSankul' },
  { title: 'વૈધાનિક સંસ્થાઓ', yt: 'વૈધાનિક સંસ્થાઓ બંધારણ WebSankul' },
  { title: 'નિયમનકારી સંસ્થાઓ', yt: 'નિયમનકારી સંસ્થાઓ WebSankul' },
  { title: 'અર્ધ-ન્યાયિક સંસ્થાઓ', yt: 'અર્ધ ન્યાયિક સંસ્થાઓ WebSankul' },
  { title: 'સુશાસન', yt: 'સુશાસન Good Governance WebSankul' },
  { title: 'ઈ-ગવર્નન્સ', yt: 'ઈ ગવર્નન્સ જાહેર વહીવટ WebSankul' },
  { title: 'પારદર્શિતા અને જવાબદારી', yt: 'પારદર્શિતા જવાબદારી WebSankul' },
  { title: 'માહિતીનો અધિકાર અધિનિયમ (RTI)', yt: 'RTI માહિતીનો અધિકાર અધિનિયમ 2005 WebSankul' },
  { title: 'જાહેર સેવા અધિનિયમ', yt: 'જાહેર સેવા અધિનિયમ WebSankul' },
  { title: 'સામાજિક સર્વેક્ષણ અને તેનું મહત્ત્વ', yt: 'સોશિયલ ઓડિટ સામાજિક સર્વેક્ષણ WebSankul' },
  { title: 'માનવ અધિકારો', yt: 'માનવ અધિકાર આયોગ NHRC WebSankul' },
  { title: 'મહિલા અધિકારો', yt: 'મહિલા અધિકારો કાયદા WebSankul' },
  { title: 'અનુસૂચિત જાતિ અને જનજાતિના અધિકારો', yt: 'SC ST અધિકારો બંધારણ WebSankul' },
  { title: 'બાળ અધિકારો', yt: 'બાળ અધિકારો કાયદા WebSankul' },
  { title: 'આંતરરાષ્ટ્રીય સંગઠનો અને તેમની રચના', yt: 'આંતરરાષ્ટ્રીય સંગઠનો UN WHO WTO WebSankul' },
];

// ---------- SECTION 7B: ETHICS IN PUBLIC SERVICE ----------
const ethicsItems: Array<{ title: string; yt: string }> = [
  { title: 'નીતિશાસ્ત્ર અને માનવીય આંતરક્રિયા', yt: 'નીતિશાસ્ત્ર Ethics GPSC WebSankul' },
  { title: 'માનવ વર્તનના નિર્ણાયક પરિબળો', yt: 'માનવ વર્તન નીતિશાસ્ત્ર WebSankul' },
  { title: 'વ્યક્તિગત અને જાહેર સંબંધોમાં નીતિશાસ્ત્ર', yt: 'વ્યક્તિગત જાહેર સંબંધોમાં નીતિશાસ્ત્ર WebSankul' },
  { title: 'જાહેર સેવાઓમાં નૈતિકતા', yt: 'જાહેર સેવાઓમાં નૈતિકતા WebSankul' },
  { title: 'સત્યનિષ્ઠા', yt: 'સત્યનિષ્ઠા Integrity Ethics WebSankul' },
  { title: 'જવાબદારી', yt: 'જવાબદારી Accountability Ethics WebSankul' },
  { title: 'માહિતીનો અધિકાર (નીતિશાસ્ત્ર સંદર્ભ)', yt: 'RTI Ethics WebSankul' },
  { title: 'જાહેર સેવા અધિનિયમ (નીતિશાસ્ત્ર સંદર્ભ)', yt: 'Public Service Act Ethics WebSankul' },
  { title: 'વલણ અને તેના મૂળભૂત ઘટકો', yt: 'વલણ Attitude Ethics WebSankul' },
  { title: 'વિચારો અને વર્તન પર વલણની અસર', yt: 'Attitude behavior GPSC WebSankul' },
  { title: 'સામાજિક પ્રભાવ અને સમજાવટ', yt: 'Persuasion Social Influence Ethics WebSankul' },
  { title: 'ભાવનાત્મક બુદ્ધિ (Emotional Intelligence)', yt: 'Emotional Intelligence ભાવનાત્મક બુદ્ધિ WebSankul' },
  { title: 'વ્યવસ્થાપન અને શાસનમાં ભાવનાત્મક બુદ્ધિનો ઉપયોગ', yt: 'Emotional Intelligence Governance WebSankul' },
  { title: 'માનવીય મૂલ્યો', yt: 'માનવીય મૂલ્યો Ethics WebSankul' },
  { title: 'પરિવાર, સમાજ અને શૈક્ષણિક સંસ્થાઓની ભૂમિકા', yt: 'મૂલ્ય શિક્ષણ પરિવાર સમાજ WebSankul' },
  { title: 'ભ્રષ્ટાચાર વિરોધી વ્યવસ્થા', yt: 'ભ્રષ્ટાચાર વિરોધી કાયદો PCA WebSankul' },
  { title: 'લોકપાલ', yt: 'લોકપાલ અને લોકાયુક્ત WebSankul' },
  { title: 'લોકાયુક્ત', yt: 'લોકાયુક્ત ગુજરાત WebSankul' },
];

// ---------- SECTION 8: INDIAN ECONOMY AND PLANNING ----------
const economyItems: Array<{ title: string; sub?: string[]; yt: string }> = [
  { title: 'ભારતીય અર્થતંત્રનો ઉદભવ અને વિકાસ', yt: 'ભારતીય અર્થતંત્ર WebSankul' },
  { title: 'ભારતમાં આયોજનની પદ્ધતિ', yt: 'ભારતમાં આર્થિક આયોજન પંચવર્ષીય યોજના WebSankul' },
  { title: 'કેન્દ્ર અને રાજ્ય સરકારોનું આર્થિક પ્રદર્શન', yt: 'આર્થિક સર્વેક્ષણ બજેટ WebSankul' },
  { title: 'આર્થિક ગતિશીલતા અને પડકારો', yt: 'ભારતીય અર્થતંત્ર પડકારો WebSankul' },
  { title: 'નવી પહેલો અને સુધારાઓ', yt: 'LPG આર્થિક સુધારા 1991 WebSankul' },
  { title: 'મહત્ત્વની ઘટનાઓ અને વિકાસ', yt: 'અર્થતંત્ર મેગા રિવિઝન WebSankul' },
  { title: 'સામાજિક ક્ષેત્રની પહેલો', yt: 'સરકારી યોજનાઓ સામાજિક ક્ષેત્ર WebSankul' },
  { title: 'નીતિ આયોગ', sub: ['ઉદ્દેશ્યો', 'બંધારણ', 'કાર્યો'], yt: 'નીતિ આયોગ WebSankul' },
  { title: 'સામાજિક ઓડિટ', yt: 'સોશિયલ ઓડિટ સામાજિક ઓડિટ WebSankul' },
  { title: 'કૃષિ ક્ષેત્ર', yt: 'ભારત ગુજરાત કૃષિ ક્ષેત્ર WebSankul' },
  { title: 'ઔદ્યોગિક ક્ષેત્ર', yt: 'ભારત ગુજરાત ઔદ્યોગિક ક્ષેત્ર WebSankul' },
  { title: 'માળખાગત ક્ષેત્ર', yt: 'માળખાગત સુવિધાઓ અર્થતંત્ર WebSankul' },
  { title: 'સેવા ક્ષેત્ર', yt: 'સેવા ક્ષેત્ર અર્થતંત્ર WebSankul' },
  { title: 'નાણાં અને બેંકિંગની નિયમનકારી વ્યવસ્થા', yt: 'RBI બેંકિંગ વ્યવસ્થા WebSankul' },
  { title: 'નાણાકીય સંસ્થાઓની રચના અને ભૂમિકા', yt: 'નાણાકીય સંસ્થાઓ NABARD SIDBI SEBI WebSankul' },
  { title: 'નાણાકીય નીતિ', yt: 'RBI નાણાકીય નીતિ રેપો રેટ WebSankul' },
  { title: 'રાજકોષીય નીતિ', yt: 'રાજકોષીય નીતિ બજેટ WebSankul' },
  { title: 'ભારતીય જાહેર નાણાં', yt: 'ભારતીય જાહેર નાણાં Public Finance WebSankul' },
  { title: 'ભારતીય કર વ્યવસ્થા', yt: 'ભારતીય કર વ્યવસ્થા GST WebSankul' },
  { title: 'જાહેર ખર્ચ', yt: 'જાહેર ખર્ચ બજેટ WebSankul' },
  { title: 'જાહેર દેવું', yt: 'જાહેર દેવું અર્થશાસ્ત્ર WebSankul' },
  { title: 'રાજકોષીય ખાધ', yt: 'રાજકોષીય ખાધ FRBM WebSankul' },
  { title: 'કેન્દ્ર અને રાજ્ય વચ્ચેના નાણાકીય સંબંધો', yt: 'નાણાપંચ કેન્દ્ર રાજ્ય નાણાકીય સંબંધો WebSankul' },
  { title: 'આર્થિક સૂચકાંકો', yt: 'GDP GNP ફુગાવો આર્થિક સૂચકાંકો WebSankul' },
  { title: 'જાહેર વહીવટમાં મહત્ત્વની આર્થિક સંસ્થાઓ', yt: 'આર્થિક સંસ્થાઓ ભારત WebSankul' },
  { title: 'ગ્રામીણ વિકાસ', yt: 'ગ્રામીણ વિકાસ યોજનાઓ WebSankul' },
  { title: 'ગ્રામીણ અર્થતંત્ર', yt: 'ગ્રામીણ અર્થતંત્ર WebSankul' },
  { title: 'રોજગાર નીતિઓ અને યોજનાઓ', yt: 'રોજગાર યોજનાઓ બેરોજગારી WebSankul' },
  { title: 'વિદેશી વેપાર', yt: 'વિદેશી વેપાર BOP WebSankul' },
  { title: 'વિદેશી સંસ્થાકીય રોકાણ (FII)', yt: 'FDI FII અર્થશાસ્ત્ર WebSankul' },
  { title: 'વિદેશી પ્રત્યક્ષ રોકાણ (FDI)', yt: 'FDI વિદેશી પ્રત્યક્ષ રોકાણ WebSankul' },
  { title: 'ગુજરાતનું અર્થતંત્ર', yt: 'ગુજરાતનું અર્થતંત્ર WebSankul' },
  { title: 'ગુજરાતનો આર્થિક વિકાસ', yt: 'ગુજરાતનો આર્થિક વિકાસ WebSankul' },
  { title: 'ગુજરાતની સામાજિક માળખાકીય વિકાસ નીતિઓ', yt: 'ગુજરાત સામાજિક વિકાસ નીતિઓ WebSankul' },
  { title: 'ગુજરાતની તુલના ભારત અને અન્ય રાજ્યો સાથે', yt: 'ગુજરાત અર્થતંત્ર તુલના WebSankul' },
  { title: 'ગુજરાતમાં સહકારી ચળવળ', yt: 'ગુજરાતમાં સહકારી ચળવળ અમૂલ WebSankul' },
  { title: 'સહકારી ચળવળની સામાજિક અને આર્થિક અસરો', yt: 'સહકારી ચળવળ અસરો WebSankul' },
  { title: 'માળખાગત સુવિધાઓ', sub: ['વીજળી', 'બંદરો', 'રસ્તાઓ', 'હવાઈ મથકો', 'રેલવે', 'ટેલિકોમ્યુનિકેશન'], yt: 'ગુજરાત માળખાગત સુવિધાઓ બંદરો વીજળી WebSankul' },
  { title: 'સામાજિક અસરનું મૂલ્યાંકન', yt: 'Social Impact Assessment અર્થતંત્ર WebSankul' },
];

export const SYLLABUS_SECTIONS: SyllabusSection[] = [
  // ================= PRELIMINARY EXAMINATION (100 Marks CBRT) =================
  {
    id: 'prelims-reasoning',
    code: 'PRE-A1',
    stage: 'PRELIMS',
    paper: 'પ્રારંભિક પરીક્ષા (CBRT)',
    title: 'તાર્કિક ક્ષમતા (Reasoning)',
    englishTitle: 'Reasoning',
    marksLabel: '40 ગુણ',
    description: 'સત્તાવાર પ્રિલિમ્સ અભ્યાસક્રમ મુજબ 40 ગુણ. નીચે આપેલી શ્રેણીઓ સહાયક પ્રેક્ટિસ (supporting practice) તરીકે અલગ દર્શાવી છે.',
    topics: [
      'સંખ્યા અને અક્ષર શ્રેણી (Series)',
      'કોડિંગ – ડીકોડિંગ (Coding-Decoding)',
      'લોહીના સંબંધો (Blood Relations)',
      'દિશા અને અંતર (Direction Sense)',
      'બેઠક વ્યવસ્થા અને ક્રમ (Seating & Ranking)',
      'વેન આકૃતિ અને ન્યાયવાક્ય (Syllogism)',
      'ઘડિયાળ અને કેલેન્ડર (Clock & Calendar)',
      'નિવેદન અને તારણ (Statements & Conclusions)',
    ].map((t, i) =>
      makeTopic(
        slugifyId('pre-reas', i),
        'prelims-reasoning',
        'તાર્કિક ક્ષમતા (Reasoning)',
        'પ્રારંભિક પરીક્ષા · 40 ગુણ',
        t,
        ['મૂળભૂત નિયમો', 'શોર્ટકટ પદ્ધતિ', 'ઉકેલેલા ઉદાહરણો', 'સમયબદ્ધ MCQ'],
        `${t.split('(')[0]} રીઝનીંગ CCE WebSankul`,
        {
          ncertClass: 'સહાયક પ્રેક્ટિસ',
          ncertBook: 'પ્રિલિમ્સ CBRT સહાયક અભ્યાસ સામગ્રી',
          gcertStd: 'સહાયક પ્રેક્ટિસ',
          gcertBook: 'સ્પર્ધાત્મક પરીક્ષા તાર્કિક અભ્યાસ',
          sourceUrl: 'https://gcert.gujarat.gov.in/',
        },
        { officialWeightage: 'કુલ વિભાગ: 40 ગુણ (પેટા-વિષયવાર સત્તાવાર ગુણભાર જાહેર નથી)', isSupportingPractice: true }
      )
    ),
  },
  {
    id: 'prelims-quant',
    code: 'PRE-A2',
    stage: 'PRELIMS',
    paper: 'પ્રારંભિક પરીક્ષા (CBRT)',
    title: 'ગાણિતિક અભિયોગ્યતા (Quantitative Aptitude)',
    englishTitle: 'Quantitative Aptitude',
    marksLabel: '30 ગુણ',
    description: 'સત્તાવાર પ્રિલિમ્સ અભ્યાસક્રમ મુજબ 30 ગુણ. પેટા-વિષયવાર સત્તાવાર ગુણભાર કલ્પિત કરવામાં આવ્યો નથી.',
    topics: [
      'ટકાવારી (Percentage)',
      'નફો અને ખોટ (Profit & Loss)',
      'સાદું અને ચક્રવૃદ્ધિ વ્યાજ (SI & CI)',
      'ગુણોત્તર અને પ્રમાણ (Ratio & Proportion)',
      'સરેરાશ (Average)',
      'સમય અને કાર્ય (Time & Work)',
      'ઝડપ, સમય અને અંતર (Speed, Time & Distance)',
      'માહિતી અર્થઘટન (Data Interpretation)',
    ].map((t, i) =>
      makeTopic(
        slugifyId('pre-quant', i),
        'prelims-quant',
        'ગાણિતિક અભિયોગ્યતા (Quantitative Aptitude)',
        'પ્રારંભિક પરીક્ષા · 30 ગુણ',
        t,
        ['સૂત્રો અને ખ્યાલ', 'ઉકેલેલા દાખલા', 'શોર્ટકટ રીતો', 'ભૂલ વિશ્લેષણ'],
        `${t.split('(')[0]} ગણિત CCE WebSankul`,
        {
          ncertClass: 'ધોરણ 6–10',
          ncertBook: 'NCERT Mathematics (સહાયક સંદર્ભ)',
          gcertStd: 'ધોરણ 6–10',
          gcertBook: 'GCERT ગણિત પાઠ્યપુસ્તક (સહાયક સંદર્ભ)',
          sourceUrl: 'https://ncert.nic.in/',
        },
        { officialWeightage: 'કુલ વિભાગ: 30 ગુણ (પેટા-વિષયવાર સત્તાવાર ગુણભાર જાહેર નથી)', isSupportingPractice: true }
      )
    ),
  },
  {
    id: 'prelims-english',
    code: 'PRE-A3',
    stage: 'PRELIMS',
    paper: 'પ્રારંભિક પરીક્ષા (CBRT)',
    title: 'અંગ્રેજી (English)',
    englishTitle: 'English',
    marksLabel: '15 ગુણ',
    description: 'English grammar, vocabulary, comprehension and practice questions with Gujarati explanations.',
    topics: [
      'Tenses, Voice & Narration',
      'Articles, Prepositions & Determiners',
      'Synonyms, Antonyms & One-word Substitution',
      'Idioms, Phrases & Vocabulary',
      'Reading Comprehension & Sentence Correction',
    ].map((t, i) =>
      makeTopic(
        slugifyId('pre-eng', i),
        'prelims-english',
        'અંગ્રેજી (English)',
        'પ્રારંભિક પરીક્ષા · 15 ગુણ',
        t,
        ['English Rules', 'Gujarati Explanation', 'Solved Examples', 'Practice MCQs'],
        `${t.split(',')[0]} English Grammar CCE WebSankul`,
        {
          ncertClass: 'Class 8–12',
          ncertBook: 'NCERT English Grammar Reference',
          gcertStd: 'ધોરણ 8–12',
          gcertBook: 'GCERT English Textbook',
          sourceUrl: 'https://gcert.gujarat.gov.in/',
        },
        { officialWeightage: 'કુલ વિભાગ: 15 ગુણ', isSupportingPractice: true }
      )
    ),
  },
  {
    id: 'prelims-gujarati',
    code: 'PRE-A4',
    stage: 'PRELIMS',
    paper: 'પ્રારંભિક પરીક્ષા (CBRT)',
    title: 'ગુજરાતી (Gujarati)',
    englishTitle: 'Gujarati',
    marksLabel: '15 ગુણ',
    description: 'ગુજરાતી વ્યાકરણ, શબ્દભંડોળ, સમાનાર્થી-વિરુદ્ધાર્થી, કહેવતો, રૂઢિપ્રયોગ, જોડણી, વાક્યરચના અને ગદ્યખંડ સમજણ.',
    topics: [
      'ગુજરાતી વ્યાકરણ (સમાસ, સંધિ, છંદ, અલંકાર)',
      'શબ્દભંડોળ અને શબ્દસમૂહ માટે એક શબ્દ',
      'સમાનાર્થી અને વિરુદ્ધાર્થી શબ્દો',
      'કહેવતો અને રૂઢિપ્રયોગ',
      'જોડણી શુદ્ધિ અને વાક્યરચના',
      'ગદ્યખંડ સમજણ',
    ].map((t, i) =>
      makeTopic(
        slugifyId('pre-guj', i),
        'prelims-gujarati',
        'ગુજરાતી (Gujarati)',
        'પ્રારંભિક પરીક્ષા · 15 ગુણ',
        t,
        ['નિયમો', 'ઉદાહરણો', 'સામાન્ય ભૂલો', 'પ્રેક્ટિસ MCQ'],
        `${t} ગુજરાતી વ્યાકરણ WebSankul`,
        {
          ncertClass: 'સત્તાવાર રાજ્ય ભાષા સંદર્ભ',
          ncertBook: 'ગુજરાતી વ્યાકરણ (સહાયક)',
          gcertStd: 'ધોરણ 9–12',
          gcertBook: 'GCERT ગુજરાતી પાઠ્યપુસ્તક અને વ્યાકરણ',
          sourceUrl: 'https://gcert.gujarat.gov.in/',
        },
        { officialWeightage: 'કુલ વિભાગ: 15 ગુણ' }
      )
    ),
  },

  // ================= ALL 8 GENERAL STUDIES SECTIONS (PRELIMS FOCUS) =================
  {
    id: 'gs-history',
    code: 'GS-1',
    stage: 'PRELIMS',
    paper: 'સામાન્ય અભ્યાસ (Prelims GS)',
    title: 'ભારતનો ઇતિહાસ',
    englishTitle: 'History of India',
    description: 'સિંધુ ખીણની સંસ્કૃતિથી માંડીને ગુજરાતના રાજવંશો, સ્વાતંત્ર્ય સંગ્રામ, મહાગુજરાત આંદોલન અને સ્વતંત્રતા પછીનું ભારત.',
    topics: historyItems.map((item, i) =>
      makeTopic(
        slugifyId('gs-his', i),
        'gs-history',
        'ભારતનો ઇતિહાસ',
        'Prelims GS · વિભાગ 1',
        item.title,
        item.sub || [],
        item.yt,
        {
          ncertClass: 'ધોરણ 6, 7, 8 અને 12',
          ncertBook: 'NCERT Our Pasts / Themes in Indian History',
          gcertStd: 'ધોરણ 6–10 અને 11–12',
          gcertBook: 'GCERT સામાજિક વિજ્ઞાન / ઇતિહાસ',
          sourceUrl: 'https://gcert.gujarat.gov.in/',
        }
      )
    ),
  },
  {
    id: 'gs-culture',
    code: 'GS-2',
    stage: 'PRELIMS',
    paper: 'સામાન્ય અભ્યાસ (Prelims GS)',
    title: 'સાંસ્કૃતિક વારસો',
    englishTitle: 'Cultural Heritage',
    description: 'ભારતીય સંસ્કૃતિ, કલા, સાહિત્ય, શિલ્પ-સ્થાપત્ય, સિનેમા, ગુજરાતની હસ્તકલા, લોકસંસ્કૃતિ, દરિયાઈ અને આદિવાસી સંસ્કૃતિ.',
    topics: cultureItems.map((item, i) =>
      makeTopic(
        slugifyId('gs-cul', i),
        'gs-culture',
        'સાંસ્કૃતિક વારસો',
        'Prelims GS · વિભાગ 2',
        item.title,
        [],
        item.yt,
        {
          ncertClass: 'ધોરણ 11',
          ncertBook: 'An Introduction to Indian Art (Part I)',
          gcertStd: 'ધોરણ 10',
          gcertBook: 'GCERT સામાજિક વિજ્ઞાન (ભારતનો સાંસ્કૃતિક વારસો)',
          sourceUrl: 'https://gcert.gujarat.gov.in/',
        }
      )
    ),
  },
  {
    id: 'gs-geography',
    code: 'GS-3',
    stage: 'PRELIMS',
    paper: 'સામાન્ય અભ્યાસ (Prelims GS)',
    title: 'ભૂગોળ',
    englishTitle: 'Geography',
    description: 'ભારત અને ગુજરાતનાં ભૌતિક લક્ષણો, આર્થિક, સામાજિક અને વસ્તી ભૂગોળ, પર્યાવરણ, આપત્તિ વ્યવસ્થાપન અને આંતરરાષ્ટ્રીય કરારો.',
    topics: geographyItems.map((item, i) =>
      makeTopic(
        slugifyId('gs-geo', i),
        'gs-geography',
        'ભૂગોળ',
        'Prelims GS · વિભાગ 3',
        item.title,
        [],
        item.yt,
        {
          ncertClass: 'ધોરણ 11–12',
          ncertBook: 'NCERT Fundamentals of Physical Geography / India Physical Environment',
          gcertStd: 'ધોરણ 8–12',
          gcertBook: 'GCERT સામાજિક વિજ્ઞાન અને ભૂગોળ',
          sourceUrl: 'https://ncert.nic.in/',
          supplementarySource: 'https://mausam.imd.gov.in/',
        }
      )
    ),
  },
  {
    id: 'gs-scitech',
    code: 'GS-4',
    stage: 'PRELIMS',
    paper: 'સામાન્ય અભ્યાસ (Prelims GS)',
    title: 'વિજ્ઞાન અને ટેકનોલોજી',
    englishTitle: 'Science and Technology',
    description: 'ICT, ઈ-ગવર્નન્સ, સાયબર સુરક્ષા, અવકાશ, ઊર્જા, પરમાણુ, સંરક્ષણ ટેકનોલોજી અને બૌદ્ધિક સંપદા અધિકારો.',
    topics: sciTechItems.map((item, i) =>
      makeTopic(
        slugifyId('gs-sci', i),
        'gs-scitech',
        'વિજ્ઞાન અને ટેકનોલોજી',
        'Prelims GS · વિભાગ 4',
        item.title,
        [],
        item.yt,
        {
          ncertClass: 'ધોરણ 8–12',
          ncertBook: 'NCERT Science / Physics / Biology (સંબંધિત એકમો)',
          gcertStd: 'ધોરણ 8–10',
          gcertBook: 'GCERT વિજ્ઞાન અને ટેકનોલોજી',
          sourceUrl: item.supp || 'https://www.isro.gov.in/',
          supplementarySource: item.supp || 'https://pib.gov.in/',
        }
      )
    ),
  },
  {
    id: 'gs-events',
    code: 'GS-5',
    stage: 'PRELIMS',
    paper: 'સામાન્ય અભ્યાસ (Prelims GS)',
    title: 'પ્રાદેશિક, રાષ્ટ્રીય અને આંતરરાષ્ટ્રીય મહત્ત્વની ઘટનાઓ',
    englishTitle: 'Regional, National and International Events',
    description: 'તારીખ અને પ્રમાણિત સ્ત્રોતો આધારિત ગુજરાતી સાંપ્રત પ્રવાહો, વિશ્લેષણ અને વર્ણનાત્મક પ્રશ્નો.',
    topics: eventsItems.map((item, i) =>
      makeTopic(
        slugifyId('gs-evt', i),
        'gs-events',
        'પ્રાદેશિક, રાષ્ટ્રીય અને આંતરરાષ્ટ્રીય ઘટનાઓ',
        'Prelims GS · વિભાગ 5',
        item.title,
        ['ગુજરાતી સારાંશ', 'મહત્ત્વના તથ્યો', 'વિશ્લેષણાત્મક સમજૂતી', 'વર્ણનાત્મક પ્રશ્નો'],
        item.yt,
        {
          ncertClass: 'સત્તાવાર સાંપ્રત સ્ત્રોત',
          ncertBook: 'PIB / ગુજરાત માહિતી વિભાગ',
          gcertStd: 'સાંપ્રત પ્રવાહો',
          gcertBook: 'ગુજરાત સરકાર સત્તાવાર અહેવાલો',
          sourceUrl: 'https://pib.gov.in/',
          verificationStatus: 'સત્તાવાર સ્ત્રોત લિંક',
        }
      )
    ),
  },
  {
    id: 'gs-polity',
    code: 'GS-6',
    stage: 'PRELIMS',
    paper: 'સામાન્ય અભ્યાસ (Prelims GS)',
    title: 'ભારતીય રાજ્યવ્યવસ્થા અને બંધારણ',
    englishTitle: 'Indian State System and Constitution',
    description: 'ભારતીય બંધારણ, સંઘીય માળખું, રાજ્યપાલ, યાદીઓ, સંસદ, વિધાનમંડળ, ન્યાયતંત્ર, કટોકટી, ન્યાયિક સમીક્ષા અને PIL.',
    topics: polityItems.map((item, i) =>
      makeTopic(
        slugifyId('gs-pol', i),
        'gs-polity',
        'ભારતીય રાજ્યવ્યવસ્થા અને બંધારણ',
        'Prelims GS · વિભાગ 6',
        item.title,
        [],
        item.yt,
        {
          ncertClass: 'ધોરણ 11',
          ncertBook: 'NCERT Indian Constitution at Work',
          gcertStd: 'ધોરણ 9–12',
          gcertBook: 'GCERT સામાજિક વિજ્ઞાન / રાજ્યશાસ્ત્ર',
          sourceUrl: 'https://legislative.gov.in/',
          supplementarySource: 'https://www.indiacode.nic.in/',
        }
      )
    ),
  },
  {
    id: 'gs-pubad-a',
    code: 'GS-7A',
    stage: 'PRELIMS',
    paper: 'સામાન્ય અભ્યાસ (Prelims GS)',
    title: 'જાહેર વહીવટ અને સુશાસન (7A)',
    englishTitle: 'Public Administration & Good Governance',
    description: 'જાહેર વહીવટ, સિવિલ સર્વિસ, નાગરિક સમાજ, વૈધાનિક/નિયમનકારી સંસ્થાઓ, RTI, જાહેર સેવા અધિનિયમ અને અધિકારો.',
    topics: pubAdItems.map((item, i) =>
      makeTopic(
        slugifyId('gs-pa', i),
        'gs-pubad-a',
        'જાહેર વહીવટ અને સુશાસન (7A)',
        'Prelims GS · વિભાગ 7A',
        item.title,
        [],
        item.yt,
        {
          ncertClass: 'ધોરણ 11–12',
          ncertBook: 'NCERT Political Theory / Politics in India',
          gcertStd: 'ધોરણ 11–12',
          gcertBook: 'GCERT રાજ્યશાસ્ત્ર',
          sourceUrl: 'https://www.indiacode.nic.in/',
          supplementarySource: 'https://gujaratindia.gov.in/',
        }
      )
    ),
  },
  {
    id: 'gs-ethics-b',
    code: 'GS-7B',
    stage: 'PRELIMS',
    paper: 'સામાન્ય અભ્યાસ (Prelims GS)',
    title: 'જાહેર સેવામાં નીતિશાસ્ત્ર અને શિસ્ત (7B & 7C કેસ સ્ટડી)',
    englishTitle: 'Ethics, Integrity & Case Studies',
    description: 'નીતિશાસ્ત્ર, સત્યનિષ્ઠા, વલણ, ભાવનાત્મક બુદ્ધિ, માનવીય મૂલ્યો, લોકપાલ/લોકાયુક્ત અને સંપૂર્ણ કેસ સ્ટડીઝ.',
    topics: [
      ...ethicsItems.map((item, i) =>
        makeTopic(
          slugifyId('gs-eth', i),
          'gs-ethics-b',
          'જાહેર સેવામાં નીતિશાસ્ત્ર અને શિસ્ત (7B)',
          'Prelims GS · વિભાગ 7B',
          item.title,
          [],
          item.yt,
          {
            ncertClass: 'પૂરક સત્તાવાર સ્ત્રોત',
            ncertBook: '2nd ARC Ethics in Governance (સત્તાવાર અહેવાલ)',
            gcertStd: 'પૂરક સ્ત્રોત',
            gcertBook: 'જાહેર વહીવટ અને નૈતિકતા સંદર્ભ',
            sourceUrl: 'https://www.indiacode.nic.in/',
          }
        )
      ),
      makeTopic(
        'gs-eth-case',
        'gs-ethics-b',
        'કેસ સ્ટડીઝ (7C)',
        'Prelims GS · વિભાગ 7C',
        'નૈતિકતા અને વહીવટી કેસ સ્ટડી (Case Studies)',
        ['પરિસ્થિતિ (Situation)', 'હિતધારકો (Stakeholders)', 'નૈતિક દ્વિધા (Ethical Dilemma)', 'ઉપલબ્ધ વિકલ્પો', 'સંભવિત પરિણામો', 'શ્રેષ્ઠ પગલું', 'યોગ્ય સમર્થન'],
        'Ethics Case Study GPSC WebSankul',
        {
          ncertClass: 'કેસ સ્ટડી અભ્યાસ',
          ncertBook: '2nd ARC અહેવાલ અને વહીવટી માર્ગદર્શિકા',
          gcertStd: 'પૂરક સ્ત્રોત',
          gcertBook: 'GPSC / CCE 2.0 Prelims અભ્યાસ',
          sourceUrl: 'https://pib.gov.in/',
        }
      ),
    ],
  },
  {
    id: 'gs-economy',
    code: 'GS-8',
    stage: 'PRELIMS',
    paper: 'સામાન્ય અભ્યાસ (Prelims GS)',
    title: 'ભારતીય અર્થતંત્ર અને આયોજન',
    englishTitle: 'Indian Economy and Planning',
    description: 'આયોજન, નીતિ આયોગ, બેંકિંગ, RBI, કર વ્યવસ્થા, જાહેર નાણાં, ગ્રામીણ વિકાસ, FDI/FII, ગુજરાતનું અર્થતંત્ર અને સહકારી ચળવળ.',
    topics: economyItems.map((item, i) =>
      makeTopic(
        slugifyId('gs-eco', i),
        'gs-economy',
        'ભારતીય અર્થતંત્ર અને આયોજન',
        'Prelims GS · વિભાગ 8',
        item.title,
        item.sub || [],
        item.yt,
        {
          ncertClass: 'ધોરણ 9–12',
          ncertBook: 'NCERT Indian Economic Development / Macroeconomics',
          gcertStd: 'ધોરણ 11–12',
          gcertBook: 'GCERT અર્થશાસ્ત્ર',
          sourceUrl: 'https://www.rbi.org.in/',
          supplementarySource: 'https://www.niti.gov.in/',
        }
      )
    ),
  },
];

export const ALL_TOPICS: SyllabusTopic[] = SYLLABUS_SECTIONS.flatMap((s) => s.topics);

export function findTopicById(topicId: string): SyllabusTopic | undefined {
  return ALL_TOPICS.find((t) => t.id === topicId);
}

export const WRITING_FORMATS: WritingFormat[] = [
  {
    id: 'guj-essay',
    paperType: 'GUJARATI_P1',
    title: 'નિબંધ લેખન',
    englishLabel: 'Gujarati Essay',
    marks: 15,
    wordLimit: '250–300',
    defaultPrompt: 'ડિજિટલ ગુજરાત અને ગ્રામીણ સશક્તિકરણ: તકો અને પડકારો',
    formatGuide: 'પ્રસ્તાવના (મૂળ વિચાર), મુખ્ય ભાગ (તર્ક, આંકડા, ગુજરાત/ભારતનાં ઉદાહરણો, પડકારો અને ઉકેલો) તથા પ્રભાવશાળી ઉપસંહાર.',
  },
  {
    id: 'guj-vichar',
    paperType: 'GUJARATI_P1',
    title: 'વિચારવિસ્તાર',
    englishLabel: 'Thought Expansion',
    marks: 10,
    wordLimit: 'આશરે 100',
    defaultPrompt: '“સફળતા જિંદગીની, હસ્તરેખામાં નથી હોતી; ચણાયેલી ઇમારત એના નકશામાં નથી હોતી.”',
    formatGuide: 'પંક્તિનો મુખ્ય ભાવ, જીવન/સમાજનાં દૃષ્ટાંતો અને સારાંશરૂપ બોધ.',
  },
  {
    id: 'guj-sankshep',
    paperType: 'GUJARATI_P1',
    title: 'સંક્ષેપીકરણ',
    englishLabel: 'Precis Writing (Gujarati)',
    marks: 10,
    wordLimit: '1/3 ભાગ',
    defaultPrompt: 'પર્યાવરણનું સંરક્ષણ એ માત્ર સરકારની નહીં પરંતુ દરેક નાગરિકની નૈતિક ફરજ છે. વધતા શહેરીકરણ અને પ્રદૂષણને કારણે જળ, વાયુ અને ભૂમિ સંકટ ઊભું થયું છે. જો આપણે ટકાઉ જીવનશૈલી, પુનઃપ્રાપ્ય ઊર્જા અને વૃક્ષારોપણને અપનાવીએ તો આવનારી પેઢીઓ માટે સુરક્ષિત ભવિષ્ય ઘડી શકીશું.',
    formatGuide: 'આકર્ષક શીર્ષક આપો અને મૂળ ફકરાનો આશરે ત્રીજા ભાગમાં પોતાના શબ્દોમાં સારાંશ લખો.',
  },
  {
    id: 'guj-press',
    paperType: 'GUJARATI_P1',
    title: 'પ્રચાર માધ્યમો માટે નિવેદન',
    englishLabel: 'Press Release',
    marks: 10,
    wordLimit: 'આશરે 150',
    defaultPrompt: 'રાજ્યમાં ઉનાળા દરમિયાન જળસંચય અભિયાન અંગે જિલ્લા કલેક્ટર કચેરી તરફથી પ્રેસ નિવેદન તૈયાર કરો.',
    formatGuide: 'કચેરીનું નામ, તારીખ, શીર્ષક, મુખ્ય જાહેરાત (કોણે, શું, ક્યારે, ક્યાં, શા માટે) અને સહી-હોદ્દો.',
  },
  {
    id: 'guj-letter',
    paperType: 'GUJARATI_P1',
    title: 'પત્રલેખન',
    englishLabel: 'Gujarati Letter',
    marks: 5,
    wordLimit: 'આશરે 100',
    defaultPrompt: 'તમારા વિસ્તારમાં નિયમિત કચરાના નિકાલ અને સ્વચ્છતા અંગે મ્યુનિસિપલ કમિશનરને ઔપચારિક પત્ર લખો.',
    formatGuide: 'પ્રેષકનું સરનામું, તારીખ, પ્રતિ, વિષય, સંબોધન, મુખ્ય રજૂઆત અને આપનો વિશ્વાસુ.',
  },
  {
    id: 'guj-report',
    paperType: 'GUJARATI_P1',
    title: 'અહેવાલલેખન',
    englishLabel: 'Gujarati Report',
    marks: 10,
    wordLimit: 'આશરે 200',
    defaultPrompt: 'તમારી કોલેજમાં યોજાયેલા "રાષ્ટ્રીય વિજ્ઞાન દિવસ" કાર્યક્રમ અંગે અહેવાલ તૈયાર કરો.',
    formatGuide: 'શીર્ષક, સ્થળ અને તારીખ, ભૂતકાળમાં તટસ્થ વર્ણન, મુખ્ય અતિથિઓ, પ્રવૃત્તિઓ અને સમાપન.',
  },
  {
    id: 'guj-discussion',
    paperType: 'GUJARATI_P1',
    title: 'ચરિત્રલેખન / ચર્ચાપત્ર',
    englishLabel: 'Public Opinion / Character',
    marks: 10,
    wordLimit: 'આશરે 200',
    defaultPrompt: 'વર્તમાનપત્રના તંત્રીને યુવાનોમાં વાંચન સંસ્કૃતિ ઘટવાના પ્રશ્ન અંગે ચર્ચાપત્ર લખો.',
    formatGuide: 'તંત્રીને સંબોધન, સમસ્યાનું વિશ્લેષણ, કારણો અને રચનાત્મક સૂચનો.',
  },
  {
    id: 'guj-translation',
    paperType: 'GUJARATI_P1',
    title: 'ભાષાંતર (અંગ્રેજી → ગુજરાતી)',
    englishLabel: 'Translation (EN → GU)',
    marks: 10,
    wordLimit: 'મૂળ ફકરા મુજબ',
    defaultPrompt: 'Good governance is the foundation of sustainable democracy. Transparency, accountability, and citizen participation empower institutions and strengthen public trust.',
    formatGuide: 'શબ્દશઃ અનુવાદ નહીં પરંતુ ભાવસભર, સહજ અને વ્યાકરણશુદ્ધ ગુજરાતીમાં ભાષાંતર કરો.',
  },
  {
    id: 'eng-essay',
    paperType: 'ENGLISH_P2',
    title: 'English Essay',
    englishLabel: 'Essay Writing',
    marks: 15,
    wordLimit: '250–300',
    defaultPrompt: 'Artificial Intelligence in Public Governance: Opportunities and Ethical Safeguards',
    formatGuide: 'ગુજરાતી માર્ગદર્શન: Introduction, Body Paragraphs (benefits, risks, India context), and balanced Conclusion in clear formal English.',
  },
  {
    id: 'eng-letter',
    paperType: 'ENGLISH_P2',
    title: 'English Formal Letter',
    englishLabel: 'Letter Writing',
    marks: 10,
    wordLimit: 'આશરે 150',
    defaultPrompt: 'Write a formal letter to the Municipal Commissioner suggesting practical measures to reduce urban traffic congestion.',
    formatGuide: 'Sender address, Date, Receiver, Subject, Salutation, concise formal body, Yours faithfully.',
  },
  {
    id: 'eng-report',
    paperType: 'ENGLISH_P2',
    title: 'English Report Writing',
    englishLabel: 'Report Writing',
    marks: 10,
    wordLimit: 'આશરે 200',
    defaultPrompt: 'Prepare an official report on a district-level financial literacy and digital banking awareness camp.',
    formatGuide: 'Headline, Date/Place/Byline, objective third-person past tense, key statistics, outcomes.',
  },
  {
    id: 'eng-visual',
    paperType: 'ENGLISH_P2',
    title: 'Visual Information Report',
    englishLabel: 'Visual Data Interpretation',
    marks: 10,
    wordLimit: 'આશરે 150',
    defaultPrompt: 'Sample Table — Renewable Energy Capacity Share: Solar 45%, Wind 30%, Hydro 15%, Biomass 10%. Write an analytical summary highlighting trends and policy relevance.',
    formatGuide: 'આંકડાઓનું વર્ણન, મુખ્ય વલણ (highest/lowest), તુલના અને ટૂંકો નિષ્કર્ષ.',
  },
  {
    id: 'eng-speech',
    paperType: 'ENGLISH_P2',
    title: 'Formal Speech',
    englishLabel: 'Formal Speech',
    marks: 5,
    wordLimit: 'આશરે 150',
    defaultPrompt: 'Draft a short inauguration speech for an educational seminar on youth entrepreneurship in Gujarat.',
    formatGuide: 'Formal greeting, theme introduction, 2–3 core points, inspiring close & Thank you.',
  },
  {
    id: 'ethics-case',
    paperType: 'ETHICS_CASE',
    title: 'નૈતિકતા કેસ સ્ટડી (GS 7C)',
    englishLabel: 'Ethics Case Study',
    marks: 15,
    wordLimit: '250–350',
    defaultPrompt: 'તમે જિલ્લા વિકાસ અધિકારી છો. પૂર રાહતની તાત્કાલિક કામગીરી દરમિયાન એક સ્થાનિક પ્રભાવશાળી નેતા તેમના મતવિસ્તારમાં પહેલા રાહત સામગ્રી મોકલવા દબાણ કરે છે, જ્યારે બીજા દૂરના ગામમાં વધારે નુકસાન થયું છે. તમે શું નિર્ણય લેશો?',
    formatGuide: 'ફરજિયાત 7 મુદ્દા: પરિસ્થિતિ (Situation), હિતધારકો (Stakeholders), નૈતિક દ્વિધા (Ethical Dilemma), વિકલ્પો, પરિણામો, શ્રેષ્ઠ પગલું અને ન્યાયોચિત સમર્થન.',
  },
];

export const PRELIMS_DISTRIBUTION = [
  { subject: 'Reasoning', labelGu: 'તાર્કિક ક્ષમતા', marks: 40, sectionId: 'prelims-reasoning' },
  { subject: 'Quantitative Aptitude', labelGu: 'ગાણિતિક અભિયોગ્યતા', marks: 30, sectionId: 'prelims-quant' },
  { subject: 'English', labelGu: 'અંગ્રેજી', marks: 15, sectionId: 'prelims-english' },
  { subject: 'Gujarati', labelGu: 'ગુજરાતી', marks: 15, sectionId: 'prelims-gujarati' },
];
