import { supabase } from '@/lib/supabaseClient';

// ── Data for the Recruitment Portal ────────────────────────────────────────
// Reads the signed-in candidate's own application, interview slot(s) and
// result. Row-level security decides what comes back, so a candidate can
// only ever receive rows linked to their own VIT email.
//
// NOTE: the `recruitments` read needs a SELECT policy for the signed-in
// email (added in the Supabase step). Until then the profile comes back
// empty and the portal falls back to the Google account's name/email.
// Later this can be swapped for a single `supabase.rpc(...)` call without
// touching the UI — only this function changes.

const PROFILE_COLUMNS =
  'full_name, reg_number, vit_email, contact_number, first_pref, first_why, second_pref, second_why';

export async function fetchRecruitmentPortal(session, { interviews: wantInterviews, results: wantResults }) {
  const email = String(session.user.email || '').toLowerCase();

  const [profileRes, interviewRes, resultRes] = await Promise.all([
    supabase.from('recruitments').select(PROFILE_COLUMNS).eq('vit_email', email).maybeSingle(),
    wantInterviews
      ? supabase
          .from('recruitments_interview')
          .select('id, domain, domain_preference, interview_date, interview_time')
          .order('interview_date', { ascending: true })
          .order('interview_time', { ascending: true })
      : Promise.resolve({ data: [], error: null }),
    wantResults
      ? supabase.from('recruitments_results').select('id, domain, status').order('id', { ascending: true })
      : Promise.resolve({ data: [], error: null }),
  ]);

  // The profile is "nice to have": if it can't be read yet, keep going.
  if (profileRes.error) console.warn('[RecruitmentPortal] Profile lookup failed:', profileRes.error.message);
  if (interviewRes.error) throw interviewRes.error;
  if (resultRes.error) throw resultRes.error;

  return {
    profile: profileRes.error ? null : profileRes.data ?? null,
    interviews: interviewRes.data ?? [],
    results: resultRes.data ?? [],
  };
}

// ── Dev-only preview ───────────────────────────────────────────────────────
// Open the site locally with  ?portalPreview=<scenario>  to see every state
// of the portal without signing in or touching the database:
//   applied | scheduling | interview | selected | waitlisted | rejected | empty
// import.meta.env.DEV is false in production builds, so none of this ships.

const PREVIEW_PROFILE = {
  full_name: 'Aarav Sharma',
  reg_number: '25BCE0123',
  vit_email: 'aarav.sharma2025@vitstudent.ac.in',
  contact_number: '9876543210',
  first_pref: 'Website & Technology',
  first_why: 'I have been building small React projects and would love to work on the club website and its tools.',
  second_pref: 'Design & Creativity',
  second_why: 'I enjoy designing posters and UI mockups in Figma.',
};

const PREVIEW_INTERVIEWS = [
  { id: 1, domain: 'Website & Technology', domain_preference: '1st Preference', interview_date: '2026-12-04', interview_time: '5:30 PM' },
  { id: 2, domain: 'Design & Creativity', domain_preference: '2nd Preference', interview_date: '2026-12-05', interview_time: '4:00 PM' },
];

const scenario = (flags, data) => ({ flags, data: { profile: PREVIEW_PROFILE, interviews: [], results: [], ...data } });

const SCENARIOS = {
  applied: scenario({ interviews: false, results: false }, {}),
  scheduling: scenario({ interviews: true, results: false }, {}),
  interview: scenario({ interviews: true, results: false }, { interviews: PREVIEW_INTERVIEWS }),
  selected: scenario({ interviews: true, results: true }, {
    interviews: PREVIEW_INTERVIEWS,
    results: [
      { id: 1, domain: 'Website & Technology', status: 'selected' },
      { id: 2, domain: 'Design & Creativity', status: 'not_selected' },
    ],
  }),
  waitlisted: scenario({ interviews: true, results: true }, {
    interviews: PREVIEW_INTERVIEWS,
    results: [{ id: 1, domain: 'Website & Technology', status: 'waitlisted' }],
  }),
  rejected: scenario({ interviews: true, results: true }, {
    interviews: PREVIEW_INTERVIEWS,
    results: [
      { id: 1, domain: 'Website & Technology', status: 'not_selected' },
      { id: 2, domain: 'Design & Creativity', status: 'not_selected' },
    ],
  }),
  empty: scenario({ interviews: true, results: true }, { profile: null }),
};

export const PREVIEW_SESSION = {
  user: {
    email: PREVIEW_PROFILE.vit_email,
    user_metadata: { full_name: PREVIEW_PROFILE.full_name },
  },
};

export function getPreviewScenario() {
  if (!import.meta.env.DEV || typeof window === 'undefined') return null;
  const name = new URLSearchParams(window.location.search).get('portalPreview');
  return name && SCENARIOS[name] ? SCENARIOS[name] : null;
}
