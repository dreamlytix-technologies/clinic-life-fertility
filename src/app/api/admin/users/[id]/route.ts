import { api } from '@/lib/api';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };
export const PATCH = (req: Request, ctx: Ctx) => api.adminUpdateUser(req, ctx);
