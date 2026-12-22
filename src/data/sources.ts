import type { OfficialSource } from '../types.ts';

export const WEBSANKUL_CHANNEL_URL = 'https://www.youtube.com/channel/UC2eyGol9iq_-4Yb-P2Mhhqg';
export const WEBSANKUL_HANDLE_URL = 'https://www.youtube.com/@WebSankulAcademy';

export function buildWebSankulSearchUrl(query: string): string {
  return `https://www.youtube.com/@WebSankulAcademy/search?query=${encodeURIComponent(query)}`;
}

export const OFFICIAL_SOURCES: OfficialSource[] = [
  {
    id: 'gcert',
    name: 'GCERT',
    labelGu: 'GCERT સત્તાવાર પાઠ્યપુસ્તકો (ગુજરાત)',
    url: 'https://gcert.gujarat.gov.in/',
    priority: 2,
    descriptionGu: 'ગુજરાત રાજ્ય શાળા પાઠ્યપુસ્તક મંડળ અને પ્રાથમિક/માધ્યમિક અભ્યાસક્રમ માટે પ્રાથમિક સ્ત્રોત.',
  },
  {
    id: 'ncert',
    name: 'NCERT',
    labelGu: 'NCERT રાષ્ટ્રીય પાઠ્યપુસ્તકો',
    url: 'https://ncert.nic.in/',
    priority: 3,
    descriptionGu: 'ઇતિહાસ, ભૂગોળ, અર્થશાસ્ત્ર, બંધારણ અને વિજ્ઞાનના મૂળભૂત ખ્યાલો માટે પ્રામાણિક સ્ત્રોત.',
  },
  {
    id: 'epathshala',
    name: 'ePathshala',
    labelGu: 'ePathshala ડિજિટલ પુસ્તકાલય',
    url: 'https://epathshala.nic.in/',
    priority: 3,
    descriptionGu: 'NCERT ઇ-બુક્સ અને શૈક્ષણિક સામગ્રીની મફત ડિજિટલ ઍક્સેસ.',
  },
  {
    id: 'guj-edu',
    name: 'Gujarat Education Department',
    labelGu: 'ગુજરાત શિક્ષણ વિભાગ',
    url: 'https://education.gujarat.gov.in/',
    priority: 4,
    descriptionGu: 'ગુજરાતની શૈક્ષણિક નીતિઓ, પરિપત્રો અને અભ્યાસક્રમ સંબંધિત સત્તાવાર માહિતી.',
  },
  {
    id: 'guj-gov',
    name: 'Gujarat Government',
    labelGu: 'ગુજરાત સરકાર પોર્ટલ',
    url: 'https://gujaratindia.gov.in/',
    priority: 4,
    descriptionGu: 'રાજ્ય સરકારની યોજનાઓ, વિભાગો, અહેવાલો અને વહીવટી વિગતો.',
  },
  {
    id: 'indiacode',
    name: 'India Code',
    labelGu: 'India Code (કાયદાઓ અને અધિનિયમો)',
    url: 'https://www.indiacode.nic.in/',
    priority: 4,
    descriptionGu: 'RTI, જાહેર સેવા અધિનિયમ, લોકપાલ અને બંધારણીય કાયદાઓના મૂળ દસ્તાવેજો.',
  },
  {
    id: 'legislative',
    name: 'Legislative Department',
    labelGu: 'વિધાયી વિભાગ (ભારતીય બંધારણ)',
    url: 'https://legislative.gov.in/',
    priority: 4,
    descriptionGu: 'ભારતના બંધારણ અને બંધારણીય સુધારાઓની સત્તાવાર આવૃત્તિઓ.',
  },
  {
    id: 'niti',
    name: 'NITI Aayog',
    labelGu: 'નીતિ આયોગ',
    url: 'https://www.niti.gov.in/',
    priority: 4,
    descriptionGu: 'ટકાઉ વિકાસ લક્ષ્યાંકો (SDG), આર્થિક આયોજન અને રાજ્યોના સૂચકાંકો.',
  },
  {
    id: 'rbi',
    name: 'RBI',
    labelGu: 'ભારતીય રિઝર્વ બેંક (RBI)',
    url: 'https://www.rbi.org.in/',
    priority: 4,
    descriptionGu: 'નાણાકીય નીતિ, બેંકિંગ નિયમન અને આર્થિક આંકડાઓ માટે સત્તાવાર સ્ત્રોત.',
  },
  {
    id: 'pib',
    name: 'PIB',
    labelGu: 'પ્રેસ ઇન્ફોર્મેશન બ્યુરો (PIB)',
    url: 'https://pib.gov.in/',
    priority: 4,
    descriptionGu: 'ભારત સરકારની સત્તાવાર પ્રેસ વિજ્ઞપ્તિઓ અને પ્રમાણિત સાંપ્રત પ્રવાહો.',
  },
  {
    id: 'isro',
    name: 'ISRO',
    labelGu: 'ભારતીય અવકાશ સંશોધન સંગઠન (ISRO)',
    url: 'https://www.isro.gov.in/',
    priority: 4,
    descriptionGu: 'ભારતના અવકાશ કાર્યક્રમો – ભૂતકાળ, વર્તમાન અને ભવિષ્યની સત્તાવાર માહિતી.',
  },
  {
    id: 'imd',
    name: 'IMD',
    labelGu: 'ભારતીય હવામાન વિભાગ (IMD)',
    url: 'https://mausam.imd.gov.in/',
    priority: 4,
    descriptionGu: 'આબોહવા, ચોમાસું અને કુદરતી આપત્તિ આગાહી માટે સત્તાવાર સ્ત્રોત.',
  },
  {
    id: 'nist',
    name: 'NIST',
    labelGu: 'NIST (સાયબર સુરક્ષા ધોરણો)',
    url: 'https://www.nist.gov/',
    priority: 5,
    descriptionGu: 'સાયબર સુરક્ષા માળખા અને ટેકનોલોજી ધોરણો માટે પૂરક સંદર્ભ.',
  },
];

export const MASTERY_BANDS = [
  { min: 0, max: 59, label: 'ફરીથી મૂળભૂત સમજણ', color: 'text-rose-700', bg: 'bg-rose-50' },
  { min: 60, max: 74, label: 'નબળા મુદ્દાઓનું પુનરાવર્તન', color: 'text-amber-700', bg: 'bg-amber-50' },
  { min: 75, max: 89, label: 'અદ્યતન પ્રશ્નોનો અભ્યાસ', color: 'text-blue-700', bg: 'bg-blue-50' },
  { min: 90, max: 100, label: 'કામચલાઉ વિષય નિપુણતા', color: 'text-emerald-700', bg: 'bg-emerald-50' },
];

export function getMasteryBand(accuracy: number) {
  if (accuracy >= 90) return MASTERY_BANDS[3];
  if (accuracy >= 75) return MASTERY_BANDS[2];
  if (accuracy >= 60) return MASTERY_BANDS[1];
  return MASTERY_BANDS[0];
}
