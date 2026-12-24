// Quotes every cell, and defuses text that a spreadsheet would run as a formula
// (names and emails come from the public, so "=HYPERLINK(...)" is possible).
export function csvCell(value) {
  if (value === null || value === undefined) return '""'
  let text = String(value)
  if (typeof value !== 'number' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return `"${text.replace(/"/g, '""')}"`
}

export function toCsv(rows) {
  return rows.map(row => row.map(csvCell).join(',')).join('\r\n')
}

export function downloadCsv(filename, rows) {
  // The byte-order mark makes Excel read Arabic text as UTF-8.
  const blob = new Blob(['\ufeff', toCsv(rows)], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
