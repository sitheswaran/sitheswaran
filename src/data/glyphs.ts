// Line pictograms for UX skills (practices, not brands). One source used by
// the HTML icons and the 3D tool tiles. 24×24 viewBox, stroked.
export const GLYPHS: Record<string, string> = {
  research: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/><path d="M8 10.5h5"/>',
  flows:
    '<rect x="3" y="4" width="6" height="5" rx="1.2"/><rect x="15" y="4" width="6" height="5" rx="1.2"/><rect x="9" y="15" width="6" height="5" rx="1.2"/><path d="M9 6.5h6M18 9v3.5H12V15"/>',
  wireframe: '<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M3 8.5h18M9 8.5V20M12 12h6M12 15.5h4"/>',
  prototype: '<rect x="6" y="2.5" width="12" height="19" rx="2.2"/><path d="M10.5 9.5l4 2.5-4 2.5z"/>',
  system:
    '<path d="M12 3l3.5 3.5L12 10 8.5 6.5z"/><path d="M6.5 8.5L10 12l-3.5 3.5L3 12z"/><path d="M17.5 8.5L21 12l-3.5 3.5L14 12z"/><path d="M12 14l3.5 3.5L12 21l-3.5-3.5z"/>',
  testing: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20c.6-3.4 3-5.5 6-5.5 1.4 0 2.6.4 3.6 1.2"/><path d="M14.5 18l2.2 2.2L21 16"/>',
  responsive: '<rect x="2.5" y="4" width="13" height="10" rx="1.2"/><path d="M6 18h6M9 14v4"/><rect x="16.5" y="9" width="5" height="11" rx="1.2"/>',
};

export const glyphDataUri = (key: string, color = "#f2a25c") =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="96" height="96" fill="none" stroke="${color}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${GLYPHS[key]}</svg>`
  )}`;

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
