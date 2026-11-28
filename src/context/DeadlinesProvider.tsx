import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { DeadlinesContext } from './deadlinesContext';

// Every form open/close date lives in the Supabase `deadline` table
// (one row per window, with opens_at and closes_at). Edit a row in the Supabase
// dashboard and open pages update live — no code change,
// no GitHub push, no refresh.
//
// This file maps each row `name` to fields on a section:
//   name: [section, field for opens_at, field for closes_at]
// e.g. 'Merchandise' closes_at  ->  deadlines.merchandise.closingDate
// To add a new window: add its row in Supabase (and allow the new name in the
// table's name check), then add it here.
const ROWS: Record<string, [string, string, string | null]> = {
  'Merchandise': ['merchandise', 'releaseDate', 'closingDate'],
  'Fest Feedback': ['fest', 'feedbackOpenDate', 'feedbackClosingDate'],
  'Fest Certificate': ['fest', 'certificatesOpenDate', 'certificatesClosingDate'],
  'Fest Team Registration': ['fest', 'teamRegOpenDate', 'teamRegClosingDate'],
  'Recruitments': ['recruitments', 'openDate', 'deadline'],
  'Board Application Form': ['boardApplication', 'openDate', 'deadline'],
  'Board Application Interview Slots': ['boardApplication', 'slotsStart', 'slotsEnd'],
  // Results has only one date (opens_at), so closes_at is not used.
  'Board Application Results': ['boardApplication', 'resultsDate', null],
};

// Live updates come from Supabase Realtime. This timer is only a backup in case
// the live connection drops.
const REFRESH_MS = 60 * 1000;

// The table stores IST clock time with no timezone, so attach it here. This
// keeps every visitor on the same moment, whatever their own timezone is.
function parseIst(value?: string | null) {
  if (!value) return null;
  const date = new Date(`${value.replace(' ', 'T')}+05:30`);
  return Number.isNaN(date.getTime()) ? null : date;
}

// Turns table rows into { merchandise: {...Dates} | null, fest: ..., ... }.
// A section is null if any of its dates is missing/invalid, so a half-filled
// table hides that section instead of crashing the page.
function buildDeadlines(rows) {
  const byName = new Map<string, any>(rows.map((r: any) => [r.name, r]));
  const result: Record<string, any> = {};
  const missing: Record<string, string[]> = {};

  for (const [name, [section, openField, closeField]] of Object.entries(ROWS)) {
    result[section] ??= {};
    const row = byName.get(name);
    const columns = [[openField, 'opens_at'], [closeField, 'closes_at']];
    for (const [field, column] of columns) {
      if (!field) continue;
      const date = parseIst(row?.[column]);
      if (date) result[section][field] = date;
      else (missing[section] ??= []).push(`${name} (${column})`);
    }
  }

  for (const [section, problems] of Object.entries(missing)) {
    console.warn(`[deadlines] "${section}" hidden — missing/invalid: ${problems.join(', ')}`);
    result[section] = null;
  }
  return result;
}

export default function DeadlinesProvider({ children }) {
  // status: 'loading' | 'ready' | 'error'
  const [state, setState] = useState({ status: 'loading', deadlines: null });
  const lastRaw = useRef('');

  useEffect(() => {
    let cancelled = false;
    let latestRequest = 0;

    async function load() {
      const request = ++latestRequest;
      const { data, error } = await supabase
        .from('deadline')
        .select('name, opens_at, closes_at')
        .order('no'); // fixed order, so the "nothing changed" check below works
      // Ignore a slow, older reply that arrives after a newer one.
      if (cancelled || request !== latestRequest) return;

      if (error || !data || data.length === 0) {
        console.error('[deadlines] could not load deadlines', error ?? 'table returned no rows');
        // Keep showing the last good values if we already have them.
        setState((s) => (s.deadlines ? s : { status: 'error', deadlines: null }));
        return;
      }

      const raw = JSON.stringify(data);
      if (raw === lastRaw.current) return; // nothing changed — skip re-render
      lastRaw.current = raw;
      setState({ status: 'ready', deadlines: buildDeadlines(data) });
    }

    load();
    const id = setInterval(load, REFRESH_MS);

    // Reload as soon as any row in `deadline` changes. Also reload once the
    // connection is (re)established, to catch edits made while it was down.
    // Needs Realtime enabled for the table (deadline-realtime.sql).
    const channel = supabase
      .channel(`deadline-live-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'deadline' }, () => load())
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') load();
      });
    const onVisible = () => {
      if (document.visibilityState === 'visible') load();
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      cancelled = true;
      clearInterval(id);
      supabase.removeChannel(channel);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  return <DeadlinesContext.Provider value={state}>{children}</DeadlinesContext.Provider>;
}