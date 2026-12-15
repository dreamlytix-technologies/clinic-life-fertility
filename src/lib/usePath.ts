'use client';
import { usePathname } from 'next/navigation';

/** The current path without the trailing slash the exported site uses ("/about/" → "/about"). */
export const usePath = () => usePathname().replace(/(.)\/$/, '$1');
