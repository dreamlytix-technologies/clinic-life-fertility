import { createClinicApi } from '@/core/api/index';
import { seed } from '@/core/content/seed';
import { SITE_URL } from './site';

export const api = createClinicApi({ seed, siteUrl: SITE_URL });
