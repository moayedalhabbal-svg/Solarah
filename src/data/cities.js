// Cities with solar data bundled in public/data/cities. Rebuild with: node scripts/build-cities.mjs
const c = (id, name, nameAr, country, lat, lon, tz) => Object.freeze({ id, name, nameAr, country, lat, lon, tz })

export const CITIES = Object.freeze([
  c('cairo', 'Cairo', 'القاهرة', 'EG', 30.05, 31.25, 'Africa/Cairo'),
  c('alexandria', 'Alexandria', 'الإسكندرية', 'EG', 31.2, 29.92, 'Africa/Cairo'),
  c('mansoura', 'Mansoura', 'المنصورة', 'EG', 31.04, 31.38, 'Africa/Cairo'),
  c('assiut', 'Assiut', 'أسيوط', 'EG', 27.18, 31.18, 'Africa/Cairo'),
  c('luxor', 'Luxor', 'الأقصر', 'EG', 25.69, 32.64, 'Africa/Cairo'),
  c('aswan', 'Aswan', 'أسوان', 'EG', 24.09, 32.9, 'Africa/Cairo'),
  c('hurghada', 'Hurghada', 'الغردقة', 'EG', 27.26, 33.81, 'Africa/Cairo'),
  c('riyadh', 'Riyadh', 'الرياض', 'SA', 24.71, 46.68, 'Asia/Riyadh'),
  c('jeddah', 'Jeddah', 'جدة', 'SA', 21.49, 39.19, 'Asia/Riyadh'),
  c('dammam', 'Dammam', 'الدمام', 'SA', 26.43, 50.1, 'Asia/Riyadh'),
  c('dubai', 'Dubai', 'دبي', 'AE', 25.2, 55.27, 'Asia/Dubai'),
  c('abu-dhabi', 'Abu Dhabi', 'أبوظبي', 'AE', 24.45, 54.38, 'Asia/Dubai'),
  c('amman', 'Amman', 'عمّان', 'JO', 31.95, 35.93, 'Asia/Amman'),
  c('casablanca', 'Casablanca', 'الدار البيضاء', 'MA', 33.57, -7.59, 'Africa/Casablanca'),
  c('marrakesh', 'Marrakesh', 'مراكش', 'MA', 31.63, -7.99, 'Africa/Casablanca'),
  c('berlin', 'Berlin', 'برلين', 'DE', 52.52, 13.4, 'Europe/Berlin'),
  c('munich', 'Munich', 'ميونخ', 'DE', 48.14, 11.58, 'Europe/Berlin'),
  c('london', 'London', 'لندن', 'GB', 51.51, -0.13, 'Europe/London'),
  c('manchester', 'Manchester', 'مانشستر', 'GB', 53.48, -2.24, 'Europe/London'),
  c('madrid', 'Madrid', 'مدريد', 'ES', 40.42, -3.7, 'Europe/Madrid'),
  c('seville', 'Seville', 'إشبيلية', 'ES', 37.39, -5.98, 'Europe/Madrid'),
  c('rome', 'Rome', 'روما', 'IT', 41.9, 12.5, 'Europe/Rome'),
  c('milan', 'Milan', 'ميلانو', 'IT', 45.46, 9.19, 'Europe/Rome'),
  c('paris', 'Paris', 'باريس', 'FR', 48.86, 2.35, 'Europe/Paris'),
  c('marseille', 'Marseille', 'مرسيليا', 'FR', 43.3, 5.37, 'Europe/Paris'),
  c('amsterdam', 'Amsterdam', 'أمستردام', 'NL', 52.37, 4.9, 'Europe/Amsterdam'),
  c('new-york', 'New York', 'نيويورك', 'US', 40.71, -74.01, 'America/New_York'),
  c('chicago', 'Chicago', 'شيكاغو', 'US', 41.88, -87.63, 'America/Chicago'),
  c('houston', 'Houston', 'هيوستن', 'US', 29.76, -95.37, 'America/Chicago'),
  c('phoenix', 'Phoenix', 'فينيكس', 'US', 33.45, -112.07, 'America/Phoenix'),
  c('los-angeles', 'Los Angeles', 'لوس أنجلوس', 'US', 34.05, -118.24, 'America/Los_Angeles'),
  c('toronto', 'Toronto', 'تورونتو', 'CA', 43.65, -79.38, 'America/Toronto'),
  c('vancouver', 'Vancouver', 'فانكوفر', 'CA', 49.28, -123.12, 'America/Vancouver'),
  c('sydney', 'Sydney', 'سيدني', 'AU', -33.87, 151.21, 'Australia/Sydney'),
  c('melbourne', 'Melbourne', 'ملبورن', 'AU', -37.81, 144.96, 'Australia/Melbourne'),
  c('perth', 'Perth', 'بيرث', 'AU', -31.95, 115.86, 'Australia/Perth'),
  c('delhi', 'Delhi', 'دلهي', 'IN', 28.61, 77.21, 'Asia/Kolkata'),
  c('mumbai', 'Mumbai', 'مومباي', 'IN', 19.08, 72.88, 'Asia/Kolkata'),
  c('bengaluru', 'Bengaluru', 'بنغالور', 'IN', 12.97, 77.59, 'Asia/Kolkata'),
  c('karachi', 'Karachi', 'كراتشي', 'PK', 24.86, 67.0, 'Asia/Karachi'),
  c('lahore', 'Lahore', 'لاهور', 'PK', 31.55, 74.34, 'Asia/Karachi'),
  c('lagos', 'Lagos', 'لاغوس', 'NG', 6.52, 3.38, 'Africa/Lagos'),
  c('abuja', 'Abuja', 'أبوجا', 'NG', 9.08, 7.4, 'Africa/Lagos'),
  c('nairobi', 'Nairobi', 'نيروبي', 'KE', -1.29, 36.82, 'Africa/Nairobi'),
  c('mombasa', 'Mombasa', 'مومباسا', 'KE', -4.04, 39.66, 'Africa/Nairobi'),
  c('johannesburg', 'Johannesburg', 'جوهانسبرغ', 'ZA', -26.2, 28.05, 'Africa/Johannesburg'),
  c('cape-town', 'Cape Town', 'كيب تاون', 'ZA', -33.92, 18.42, 'Africa/Johannesburg'),
  c('doha', 'Doha', 'الدوحة', 'OTHER', 25.29, 51.53, 'Asia/Qatar'),
  c('kuwait', 'Kuwait City', 'مدينة الكويت', 'OTHER', 29.38, 47.98, 'Asia/Kuwait'),
  c('khartoum', 'Khartoum', 'الخرطوم', 'OTHER', 15.5, 32.56, 'Africa/Khartoum'),
])

const RAD = Math.PI / 180

/** Great-circle distance in km. */
export function distanceKm(a, b) {
  const h = Math.sin((b.lat - a.lat) * RAD / 2) ** 2
    + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin((b.lon - a.lon) * RAD / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}

export function nearestCity(point) {
  let best = null
  for (const city of CITIES) {
    const km = distanceKm(point, city)
    if (!best || km < best.km) best = { city, km }
  }
  return best
}

/** Search by English or Arabic name. */
// Arabic is often typed without hamza, with ه for ة or ى for ي, or without "ال".
const plain = text => text.trim().toLowerCase().replace(/[أإآ]/g, 'ا').replaceAll('ة', 'ه').replaceAll('ى', 'ي').replace(/[\u064B-\u0652]/g, '')

export function searchCities(text) {
  const q = plain(text)
  if (!q) return CITIES
  return CITIES.filter(x => plain(x.name).includes(q) || plain(x.nameAr).includes(q))
}
