// ============================================================
// ISO 3166 Authoritative Country & Flag Dataset
// Canonical codes, emoji flags, nationalities, and dialing codes.
// ============================================================

export interface CountryInfo {
  code: string; // ISO 3166-1 alpha-2
  name: string;
  nationality: string;
  flag: string;
  dialCode: string;
}

export const COUNTRIES: CountryInfo[] = [
  { code: "AE", name: "United Arab Emirates", nationality: "Emirati", flag: "🇦🇪", dialCode: "+971" },
  { code: "SA", name: "Saudi Arabia", nationality: "Saudi", flag: "🇸🇦", dialCode: "+966" },
  { code: "GB", name: "United Kingdom", nationality: "British", flag: "🇬🇧", dialCode: "+44" },
  { code: "US", name: "United States", nationality: "American", flag: "🇺🇸", dialCode: "+1" },
  { code: "FR", name: "France", nationality: "French", flag: "🇫🇷", dialCode: "+33" },
  { code: "DE", name: "Germany", nationality: "German", flag: "🇩🇪", dialCode: "+49" },
  { code: "IT", name: "Italy", nationality: "Italian", flag: "🇮🇹", dialCode: "+39" },
  { code: "ES", name: "Spain", nationality: "Spanish", flag: "🇪🇸", dialCode: "+34" },
  { code: "RU", name: "Russia", nationality: "Russian", flag: "🇷🇺", dialCode: "+7" },
  { code: "IN", name: "India", nationality: "Indian", flag: "🇮🇳", dialCode: "+91" },
  { code: "CN", name: "China", nationality: "Chinese", flag: "🇨🇳", dialCode: "+86" },
  { code: "JP", name: "Japan", nationality: "Japanese", flag: "🇯🇵", dialCode: "+81" },
  { code: "BR", name: "Brazil", nationality: "Brazilian", flag: "🇧🇷", dialCode: "+55" },
  { code: "MX", name: "Mexico", nationality: "Mexican", flag: "🇲🇽", dialCode: "+52" },
  { code: "AU", name: "Australia", nationality: "Australian", flag: "🇦🇺", dialCode: "+61" },
  { code: "CA", name: "Canada", nationality: "Canadian", flag: "🇨🇦", dialCode: "+1" },
  { code: "CH", name: "Switzerland", nationality: "Swiss", flag: "🇨🇭", dialCode: "+41" },
  { code: "NL", name: "Netherlands", nationality: "Dutch", flag: "🇳🇱", dialCode: "+31" },
  { code: "SE", name: "Sweden", nationality: "Swedish", flag: "🇸🇪", dialCode: "+46" },
  { code: "KW", name: "Kuwait", nationality: "Kuwaiti", flag: "🇰🇼", dialCode: "+965" },
  { code: "QA", name: "Qatar", nationality: "Qatari", flag: "🇶🇦", dialCode: "+974" },
  { code: "BH", name: "Bahrain", nationality: "Bahraini", flag: "🇧🇭", dialCode: "+973" },
  { code: "OM", name: "Oman", nationality: "Omani", flag: "🇴🇲", dialCode: "+968" },
  { code: "LB", name: "Lebanon", nationality: "Lebanese", flag: "🇱🇧", dialCode: "+961" },
  { code: "EG", name: "Egypt", nationality: "Egyptian", flag: "🇪🇬", dialCode: "+20" },
];

export function getCountryByCode(code: string): CountryInfo {
  return COUNTRIES.find((c) => c.code === code.toUpperCase()) || COUNTRIES[0];
}

export function searchCountries(query: string): CountryInfo[] {
  if (!query) return COUNTRIES;
  const q = query.toLowerCase();
  return COUNTRIES.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      c.nationality.toLowerCase().includes(q) ||
      c.code.toLowerCase().includes(q) ||
      c.dialCode.includes(q)
  );
}
