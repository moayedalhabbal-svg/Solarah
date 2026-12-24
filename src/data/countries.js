// Countries the tool has data for. Anything else uses 'OTHER', where the user types a price.
const c = (code, name, nameAr, currency, group) => Object.freeze({ code, name, nameAr, currency, group })

export const COUNTRIES = Object.freeze([
  c('EG', 'Egypt', 'مصر', 'EGP', 'egypt'),
  c('SA', 'Saudi Arabia', 'السعودية', 'SAR', 'other'),
  c('AE', 'United Arab Emirates', 'الإمارات', 'AED', 'other'),
  c('JO', 'Jordan', 'الأردن', 'JOD', 'other'),
  c('MA', 'Morocco', 'المغرب', 'MAD', 'other'),
  c('DE', 'Germany', 'ألمانيا', 'EUR', 'pvps'),
  c('GB', 'United Kingdom', 'المملكة المتحدة', 'GBP', 'pvps'),
  c('ES', 'Spain', 'إسبانيا', 'EUR', 'pvps'),
  c('IT', 'Italy', 'إيطاليا', 'EUR', 'pvps'),
  c('FR', 'France', 'فرنسا', 'EUR', 'pvps'),
  c('NL', 'Netherlands', 'هولندا', 'EUR', 'pvps'),
  c('US', 'United States', 'الولايات المتحدة', 'USD', 'us'),
  c('CA', 'Canada', 'كندا', 'CAD', 'pvps'),
  c('AU', 'Australia', 'أستراليا', 'AUD', 'pvps'),
  c('IN', 'India', 'الهند', 'INR', 'other'),
  c('PK', 'Pakistan', 'باكستان', 'PKR', 'other'),
  c('NG', 'Nigeria', 'نيجيريا', 'NGN', 'other'),
  c('KE', 'Kenya', 'كينيا', 'KES', 'other'),
  c('ZA', 'South Africa', 'جنوب أفريقيا', 'ZAR', 'other'),
  c('OTHER', 'Another country', 'دولة أخرى', 'USD', 'other'),
])

export const countryByCode = code => COUNTRIES.find(x => x.code === code) ?? COUNTRIES.at(-1)
