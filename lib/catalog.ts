export type CatalogItem = {
  id: number; subject: string; topic: string; year: string;
  type?: string; item_type?: string; name?: string;
  path?: string; page_count?: number; file_bytes?: number; active?: number;
};

export type Group = { year:string; subject:string; topic:string; items: CatalogItem[] };

function normaliseYearLabelFromString(raw?: string): string {
  const s = (raw || '').toString().trim();
  if (!s) return '';
  if (/^unknown$/i.test(s)) return 'Unknown';

  // Common "Year" formats: "Year 1", "year1", "Y1", "1"
  const m = s.match(/^year\s*(\d{1,2})$/i) || s.match(/^yr\s*(\d{1,2})$/i) || s.match(/^y\s*(\d{1,2})$/i);
  if (m) return `Year ${parseInt(m[1], 10)}`;
  if (/^\d{1,2}$/.test(s)) return `Year ${parseInt(s, 10)}`;

  // Kindergarten / Kindy aliases
  if (/^(k|kindy|kinder|kindergarten)$/i.test(s)) return 'Kindy';

  // Preserve short all-caps buckets (e.g. "OC")
  if (s.toUpperCase() === s && s.length <= 4) return s.toUpperCase();

  // Otherwise keep as-is (supports future buckets like "Selective")
  return s;
}

function inferYearFromPath(path?: string): string {
  const p = (path || '').toString();
  if (!p) return '';

  const clean = p.split(/[?#]/)[0]; // drop query/hash
  const segs = clean
    .split(/[\\/]/)
    .map((x) => x.trim())
    .filter(Boolean);

  const stop = new Set([
    'api',
    'catalog',
    'print',
    'public',
    'assets',
    'static',
    'files',
    'file',
    'download',
    'uploads',
  ]);

  // Common subject folders that are *not* year buckets.
  const nonYearRoots = new Set([
    'english',
    'maths',
    'math',
    'mathematics',
  ]);

  const dropExt = (s: string) => s.replace(/\.[A-Za-z0-9]+$/, '');

  // Detect explicit year-like folder names anywhere in the path.
  // This is the safest signal and avoids misclassifying subject/strand folders.
  const isExplicitYearFolder = (s: string) =>
    /^(k|kindy|kinder|kindergarten)$/i.test(s) ||
    /^year\s*\d{1,2}$/i.test(s) ||
    /^yr\s*\d{1,2}$/i.test(s) ||
    /^y\s*\d{1,2}$/i.test(s) ||
    /^\d{1,2}$/.test(s);

  for (const seg of segs) {
    const base = dropExt(seg);
    const low = base.toLowerCase();
    if (!base) continue;
    if (stop.has(low) || nonYearRoots.has(low)) continue;
    if (isExplicitYearFolder(base)) {
      const norm = normaliseYearLabelFromString(base);
      if (norm && norm !== 'Unknown') return norm;
    }
  }

  // If the catalog is laid out like:
  //   Subject / Strand / Year / ...
  // then the year bucket is typically the 3rd segment.
  if (segs.length >= 3) {
    const base = dropExt(segs[2]);
    const low = base.toLowerCase();
    if (base && !stop.has(low) && !nonYearRoots.has(low)) {
      const norm = normaliseYearLabelFromString(base);
      if (norm && norm !== 'Unknown') return norm;
    }
  }

  // Fallback: scan the whole path for common patterns.
  if (/kindy/i.test(clean)) return 'Kindy';
  const m = clean.match(/year\s*(\d{1,2})/i);
  if (m) return `Year ${parseInt(m[1], 10)}`;
  return '';
}

function resolveYear(it: Partial<CatalogItem>): string {
  // Prefer the folder/path layout because it is the most reliable source of the
  // actual year bucket (e.g. Subject/Strand/Kindy/..., Subject/Strand/Year 3/...).
  const inferred = inferYearFromPath((it as any)?.path);
  if (inferred) return inferred;

  // Fall back to any "year" field provided by the API.
  const direct = normaliseYearLabelFromString((it as any)?.year);
  if (direct && direct !== 'Unknown') return direct;

  return direct || 'Unknown';
}

export function groupCatalog(items: CatalogItem[]): Group[] {
  const m = new Map<string, Group>();
  for (const it of items || []) {
    const year = resolveYear(it);
    const type = (it.type || it.item_type || 'Lesson');
    const name = it.name || type;
    const key = `${year}||${it.subject}||${it.topic}`;
    if (!m.has(key)) m.set(key, { year, subject: it.subject, topic: it.topic, items: [] });
    m.get(key)!.items.push({ ...it, year, type, name });
  }
  return Array.from(m.values());
}