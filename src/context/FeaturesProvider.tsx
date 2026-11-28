import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { FEATURES } from '@/config/features';
import { ANNOUNCEMENT } from '@/config/announcement';
import { FeaturesContext } from './featuresContext';

// Feature switches come from config/features.js (change them in code).
// The header announcement capsule lives in Supabase:
//   `announcement`  — one row per capsule preset: name, active, position, icon, text, href
//                     The active row (lowest `position` if several) is shown;
//                     no active row = capsule hidden.
// Edit a row in the dashboard and the site picks it up — no code change, no push.
// The capsule stays hidden until Supabase replies, so an old one never flashes;
// config/announcement.js only fills in blank fields of the live row.

const REFRESH_MS = 5 * 60 * 1000; // re-check every 5 minutes while the page is open

// Picks the capsule from the active rows. No active row = capsule hidden.
// Bad/empty fields fall back to the defaults in config/announcement.js.
function buildAnnouncement(rows) {
  const row = rows?.[0];
  if (!row) return { ...ANNOUNCEMENT, show: false };
  const str = (v, fallback) => (typeof v === 'string' && v.trim() ? v : fallback);
  return {
    show: true,
    icon: str(row.icon, ANNOUNCEMENT.icon),
    text: str(row.text, ANNOUNCEMENT.text),
    href: str(row.href, ANNOUNCEMENT.href),
  };
}

const INITIAL = {
  status: 'loading',
  features: FEATURES,
  announcement: { ...ANNOUNCEMENT, show: false },
};

// Promise.resolve() sends the request right away (a Supabase query waits until it is awaited).
const requestAnnouncement = () =>
  Promise.resolve(
    supabase
      .from('announcement')
      .select('icon, text, href')
      .eq('active', true)
      .order('position')
      .limit(1),
  );

// The first request starts as soon as this file loads, without waiting for React to render.
let early = requestAnnouncement();

export default function FeaturesProvider({ children }) {
  // status: 'loading' | 'ready' | 'error'
  const [state, setState] = useState(INITIAL);
  const lastRaw = useRef('');

  useEffect(() => {
    let cancelled = false;

    async function load(announcementReq = requestAnnouncement()) {
      const res = await announcementReq;
      if (cancelled) return;
      early = null; // later loads must fetch fresh data

      if (res.error) {
        console.error('[features] could not load announcement', res.error);
        // Keep whatever we already have (defaults or last good values).
        setState((s) => (s.status === 'ready' ? s : { ...s, status: 'error' }));
        return;
      }

      const raw = JSON.stringify(res.data);
      if (raw === lastRaw.current) return; // nothing changed — skip re-render
      lastRaw.current = raw;

      setState((s) => ({ ...s, status: 'ready', announcement: buildAnnouncement(res.data) }));
    }

    load(early ?? undefined);
    const id = setInterval(() => load(), REFRESH_MS);
    const onVisible = () => {
      if (document.visibilityState === 'visible') load();
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      cancelled = true;
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  return <FeaturesContext.Provider value={state}>{children}</FeaturesContext.Provider>;
}