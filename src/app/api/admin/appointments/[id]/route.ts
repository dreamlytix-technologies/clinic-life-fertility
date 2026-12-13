import { api } from '@/lib/api';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };
export const GET = (req: Request, ctx: Ctx) => api.adminAppointment(req, ctx);
export const PATCH = (req: Request, ctx: Ctx) => api.adminEditAppointment(req, ctx);
