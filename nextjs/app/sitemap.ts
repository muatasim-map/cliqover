import type { MetadataRoute } from 'next';
import { ABOUT_PAGE, SERVICE_PAGE, SITE_URL } from '@/lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  return ['', SERVICE_PAGE, ABOUT_PAGE, '/labs'].map((path) => ({ url: SITE_URL + path }));
}
