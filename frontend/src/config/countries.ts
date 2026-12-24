export const COUNTRIES = [
  'India',
  'United States',
  'United Kingdom',
  'Singapore',
  'United Arab Emirates',
  'Germany',
  'France',
  'Indonesia',
  'Nigeria',
  'Brazil',
  'Mexico',
  'Philippines',
  'Vietnam',
  'Bangladesh',
  'Kenya',
  'South Africa',
  'Canada',
  'Australia',
  'Japan',
  'South Korea',
] as const

export function filterCountries(query: string): string[] {
  const q = query.trim().toLowerCase()
  if (!q) return [...COUNTRIES]
  return COUNTRIES.filter((name) => name.toLowerCase().includes(q))
}
