/** "Cairo, Home", or coordinates when the place has no name. */
export function siteName(answers, t, language) {
  const { place } = answers
  const name = place && (language === 'ar' ? place.nameAr || place.name : place.name)
  return name || (place ? t('result.point', { lat: place.lat.toFixed(2), lon: place.lon.toFixed(2) }) : '')
}
