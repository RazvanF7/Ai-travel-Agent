/* Destination photos from Wikipedia (no API key, runs in the browser)
 *
 * Looks up the lead image of the Wikipedia article for a destination and returns it with
 * the author and license from Wikimedia Commons, so the photo can be credited.
 * Returns null when there is no suitable photo; callers then show a plain banner.
 */

const WIKI_API = 'https://en.wikipedia.org/w/api.php';
const CACHE_PREFIX = 'voyage-photo:';

function normalize(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

// "Lisbon, Portugal" -> "lisbon"; trip names can carry extra words after a comma
function placeName(destination) {
  return normalize(destination.split(',')[0]);
}

async function wikiQuery(params) {
  const url = `${WIKI_API}?${new URLSearchParams({ format: 'json', origin: '*', ...params })}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Wikipedia ${response.status}`);
  return response.json();
}

async function searchLeadImage(searchText, width) {
  const data = await wikiQuery({
    action: 'query',
    generator: 'search',
    gsrsearch: searchText,
    gsrlimit: '1',
    prop: 'pageimages',
    piprop: 'thumbnail|name',
    pithumbsize: String(width),
  });
  const page = Object.values(data.query?.pages || {})[0];
  if (!page || !page.thumbnail || !page.pageimage) return null;
  return { title: page.title, file: page.pageimage, src: page.thumbnail.source };
}

async function fileCredit(file) {
  const data = await wikiQuery({
    action: 'query',
    titles: `File:${file}`,
    prop: 'imageinfo',
    iiprop: 'extmetadata',
  });
  const page = Object.values(data.query?.pages || {})[0];
  const meta = page?.imageinfo?.[0]?.extmetadata || {};
  // Artist is HTML; keep only its text
  const artistHtml = meta.Artist?.value || '';
  const artist = new DOMParser().parseFromString(artistHtml, 'text/html').body.textContent.trim();
  return {
    author: artist || 'Unknown author',
    license: meta.LicenseShortName?.value || '',
  };
}

async function lookup(destination, width) {
  const place = placeName(destination);
  if (!place) return null;

  let hit = await searchLeadImage(destination, width);

  // Only accept an article about the place itself; a loose search can return anything
  if (hit && !normalize(hit.title).startsWith(place) && !place.startsWith(normalize(hit.title))) hit = null;

  // Country articles lead with a flag or map (SVG); the tourism article usually has a photo
  if (!hit || /\.svg$/i.test(hit.file)) {
    const tourism = await searchLeadImage(`Tourism in ${destination.split(',')[0]}`, width);
    hit = tourism && normalize(tourism.title) === `tourism in ${place}` && !/\.svg$/i.test(tourism.file) ? tourism : null;
  }
  if (!hit) return null;

  const credit = await fileCredit(hit.file);
  return {
    src: hit.src,
    author: credit.author,
    license: credit.license,
    sourceUrl: `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(hit.file)}`,
  };
}

export async function getDestinationPhoto(destination, width = 1600) {
  const key = `${CACHE_PREFIX}${width}:${normalize(destination)}`;
  try {
    const cached = localStorage.getItem(key);
    if (cached) return JSON.parse(cached);
  } catch (e) { /* storage unavailable */ }

  let photo = null;
  try {
    photo = await lookup(destination, width);
  } catch (e) {
    // Network or API failure: show the banner without caching, so a later visit can retry
    return null;
  }

  try { localStorage.setItem(key, JSON.stringify(photo)); } catch (e) { /* storage unavailable */ }
  return photo;
}

// Short credit line, e.g. "Photo: Jane Doe, CC BY-SA 4.0, via Wikimedia Commons"
export function creditText(photo) {
  return `Photo: ${photo.author}${photo.license ? ', ' + photo.license : ''}, via Wikimedia Commons`;
}
