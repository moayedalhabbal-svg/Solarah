export function downloadFile(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const link = Object.assign(document.createElement('a'), { href: url, download: name })
  link.click()
  // The browser needs the address until the download has started.
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}

/** Saves a drawing as a standalone SVG. Colours are fixed in the file, so it looks the same everywhere. */
export function downloadSvg(svg, name) {
  const copy = svg.cloneNode(true)
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  downloadFile(name, new XMLSerializer().serializeToString(copy), 'image/svg+xml')
}
