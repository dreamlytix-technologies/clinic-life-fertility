'use client';
import { useEffect, useState } from 'react';

/** "Today, 11:20 AM": the first free consultation time, worked out in the browser. */
export function NextFreeTime() {
  const [text, setText] = useState('See times');
  useEffect(() => {
    // Loaded separately, so the home page does not wait for the demo data.
    void import('@/demo/nextSlot').then(async ({ nextFreeTime }) => setText((await nextFreeTime()) ?? 'Call to book'));
  }, []);
  return text;
}
