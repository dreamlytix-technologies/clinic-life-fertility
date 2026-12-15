'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AdminShell } from '@/components/admin/AdminNav';
import type { AdminIdentity } from '@/core/admin/auth';
import { currentAdmin } from '@/demo/api';
import { useDemoVersion } from '@/demo/live';

/** Panel frame (menu + page). Signed-out visitors go to the sign-in page. */
export default function PanelLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const version = useDemoVersion();
  const [who, setWho] = useState<AdminIdentity | null>(null);

  useEffect(() => {
    void currentAdmin().then((w) => (w ? setWho(w) : router.replace('/admin/login')));
  }, [version, router]);

  return who && <AdminShell user={who}>{children}</AdminShell>;
}
