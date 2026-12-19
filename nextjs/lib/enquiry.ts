export const SERVICES = [
  ['Website Development', 'Creative and business websites', 'M3 5h26v22H3z M3 11h26 M7 8h1m3 0h1 M17 15l-4 8m-3-7-3 3 3 3m11-6 3 3-3 3'],
  ['Mobile Applications', 'iOS and Android experiences', 'M12 3h13v24H12z M16 7h5m-5 16h5 M8 9H5v20h13'],
  ['Custom Software', 'Platforms and web applications', 'm16 3 12 7-12 7-12-7z M4 16l12 7 12-7 M4 22l12 7 12-7 M16 17v12'],
  ['UI/UX Design', 'Intuitive digital product experiences', 'M4 4h24v24H4z M4 11h24 M13 11v17 M17 16h7m-7 5h4 M8 7h1'],
  ['AI & Automation', 'Intelligent business solutions', 'M16 3v6m0 14v6M3 16h6m14 0h6 M16 8l3 5 5 3-5 3-3 5-3-5-5-3 5-3z M6 6l3 3m14 14 3 3'],
  ['CRM & ERP', 'Connected business management systems', 'M12 3h8v8h-8z M3 22h8v7H3z M21 22h8v7h-8z M16 11v6m-9 5v-5h18v5'],
  ['Digital Marketing', 'Reach and grow your audience', 'M4 26h24 M6 22l7-8 5 3L28 6 M20 6h8v8 M10 26v-3m6 3v-5m6 5v-8'],
  ['Brand Identity', 'Build a distinctive brand', 'M16 3 29 16 16 29 3 16z M16 3v26 M3 16h26 M16 8l8 8-8 8-8-8z'],
  ['Not Sure Yet', 'Explore the possibilities together', 'M16 3a13 13 0 1 0 0 26 13 13 0 0 0 0-26z M12 12a4 4 0 1 1 6 3.5L16 18v2m0 3v1'],
] as const;

export const GOALS = [
  ['Start from scratch', 'Build something entirely new.', 'M4 28h24V4 M4 25V4h21 M16 9v14M9 16h14'],
  ['Improve something', 'Redesign or upgrade an existing digital product.', 'M25 11a10 10 0 1 0 1 10 M25 4v8h-8 M16 12v8m-4-4h8'],
  ['Grow my business', 'Reach more customers and scale.', 'M4 28h24 M7 25v-6m6 6V15m6 10V11m6 14V6 M5 13l8-6 5 1 7-5'],
  ['Explore an idea', 'Discover the right direction together.', 'M16 3a13 13 0 1 0 0 26 13 13 0 0 0 0-26z M21 11l-3 7-7 3 3-7z M16 3v3m0 20v3m-13-13h3m20 0h3'],
] as const;

export const UNDECIDED = 'Not Sure Yet';
export const validEmail = (value: string) => value.length <= 160 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
export const validPhone = (value: string) => {
  const digits = value.replace(/\D/g, '').length;
  return value.length <= 48 && /^\+?[\d\s().-]+$/.test(value) && digits >= 7 && digits <= 15;
};

export function projectUrl(value: string): URL | null {
  if (!value || value.length > 2048 || /\s/.test(value)) return null;
  try {
    const url = new URL(/^[\w+.-]+:\/\//.test(value) ? value : 'https://' + value);
    return ['http:', 'https:'].includes(url.protocol) && url.hostname.includes('.') && !url.username && !url.password ? url : null;
  } catch {
    return null;
  }
}
