import { api } from '@/lib/api';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };
export const PUT = (req: Request, ctx: Ctx) => api.adminSavePrescription(req, ctx);
