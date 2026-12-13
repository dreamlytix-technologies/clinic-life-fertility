import { api } from '@/lib/api';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };
export const POST = (req: Request, ctx: Ctx) => api.adminCentrePayment(req, ctx);
