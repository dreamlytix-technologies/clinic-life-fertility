import { api } from '@/lib/api';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };
/** POST → set a new random password and email it to the person. */
export const POST = (req: Request, ctx: Ctx) => api.adminResetPassword(req, ctx);
