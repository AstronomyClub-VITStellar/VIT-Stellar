import React, { useState, useRef, useEffect } from 'react';
import Icon from '@/components/ui/Icon';
import { Recruitments, RecruitmentPortal as copy } from '@/content/recruitments';
import { useCountdown } from '@/hooks/useCountdown';
import { useDeadlines } from '@/hooks/useDeadlines';
import { pad } from '@/lib/dateUtils';
import SelectDropdown from '@/components/ui/SelectDropdown';
import { supabase } from '@/lib/supabaseClient';
import { GoogleSignInGate, AccountProfile } from '@/components/ui/RecruitmentAuth';
import { useVitGoogleAuth } from '@/hooks/useVitGoogleAuth';
import { getPreviewScenario, PREVIEW_SESSION } from '@/lib/recruitmentPortalData';

function formatRecruitmentsDate(date) {
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
}

function computeRecruitmentsPhase(deadlines) {
  const now = new Date();
  if (now < deadlines.openDate) return 'not_open';
  if (now < deadlines.deadline) return 'applications';
  return 'closed';
}

// ── Single-row lookup ──────────────────────────────────────────────────────
// One row in `recruitments` holds the profile, both interview slots and both
// results. The RPC returns only the signed-in user's row, with interview /
// result columns already nulled out until those stages are published.
// The row is reshaped into { profile, interviews[], results[] } so the portal
// UI below stays the same.
async function fetchRecruitmentPortal() {
  const { data, error } = await supabase.rpc('get_my_recruitment');
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) return { profile: null, interviews: [], results: [] };

  const slots = [
    { id: 1, rank: '1st Preference', domain: row.first_pref, date: row.first_interview_date, time: row.first_interview_time, attendance: row.first_interview_status, status: row.first_result },
    { id: 2, rank: '2nd Preference', domain: row.second_pref, date: row.second_interview_date, time: row.second_interview_time, attendance: row.second_interview_status, status: row.second_result },
  ].filter((s) => s.domain);

  return {
    profile: row,
    interviews: slots
      .filter((s) => s.date && s.time)
      .map((s) => ({ id: s.id, domain: s.domain, domain_preference: s.rank, interview_date: s.date, interview_time: s.time, attendance: s.attendance })),
    results: slots
      .filter((s) => s.status)
      .map((s) => ({ id: s.id, domain: s.domain, status: s.status })),
  };
}

// ── Recruitment Portal ─────────────────────────────────────────────────────
// One place for a candidate to follow their whole application:
//   profile  →  domain preferences  →  progress (Applied · Interview · Result)
// Sign in with the official VIT Google account; row-level security only
// returns rows linked to that email. Interview / Result steps open up as the
// `interviewSchedule` / `recruitmentResults` feature switches are turned on.

const SECTION_SELECTOR = '#recruitment-portal';
const PREVIEW = getPreviewScenario(); // always null in production builds

const RESULT_STATUS = {
  selected: { label: 'Selected', icon: 'check_circle', cls: 'selected' },
  waitlisted: { label: 'Waitlisted', icon: 'schedule', cls: 'waitlisted' },
  not_selected: { label: 'Not Selected', icon: 'cancel', cls: 'not-selected' },
};
const ATTENDANCE_STATUS = {
  appeared: { label: 'Appeared', icon: 'check_circle', cls: 'selected' },
  not_appeared: { label: 'Not Appeared', icon: 'cancel', cls: 'not-selected' },
};
const getAttendance = (status) =>
  ATTENDANCE_STATUS[String(status || '').toLowerCase().replace(/[\s-]+/g, '_')] || null;

// Outline-pill colour for each status (same look as the "Submitted" badge).
const OUTLINE_TONE = {
  selected: 'green',
  waitlisted: 'amber',
  'not-selected': 'red',
  interview: 'accent',
  applied: 'green',
};

const getResultStatus = (status) =>
  RESULT_STATUS[String(status || '').toLowerCase().replace(/[\s-]+/g, '_')] || RESULT_STATUS.not_selected;

// `interview_date` is a plain Postgres date ('YYYY-MM-DD'). Format it in UTC so
// the day never shifts with the visitor's timezone.
function formatInterviewDate(value) {
  if (!value) return '—';
  const d = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

const orDash = (v) => (v && String(v).trim() ? v : '—');

// The one-line status shown at the top of the portal.
function getOverallStatus({ interviews, results }) {
  if (results.length > 0) {
    const cls = results.some((r) => getResultStatus(r.status).cls === 'selected')
      ? 'selected'
      : results.some((r) => getResultStatus(r.status).cls === 'waitlisted')
        ? 'waitlisted'
        : 'not-selected';
    const label = { selected: 'Selected', waitlisted: 'Waitlisted', 'not-selected': 'Not Selected' }[cls];
    const icon = { selected: 'celebration', waitlisted: 'schedule', 'not-selected': 'favorite' }[cls];
    return { cls, label, icon };
  }
  if (interviews.length > 0) return { cls: 'interview', label: 'Interview Scheduled', icon: 'event_available' };
  return { cls: 'applied', label: 'Application Received', icon: 'task_alt' };
}

function SectionTitle({ icon, children }) {
  return (
    <div className="recruitment-section-title">
      <Icon name={icon} />
      <span>{children}</span>
    </div>
  );
}

function ProfileField({ icon, label, value }) {
  return (
    <div className="recruitment-field">
      <span className="recruitment-field-icon"><Icon name={icon} /></span>
      <div className="recruitment-field-text">
        <span className="recruitment-field-label">{label}</span>
        <span className="recruitment-field-value">{orDash(value)}</span>
      </div>
    </div>
  );
}

function PreferenceCard({ rank, domain, why }) {
  return (
    <div className="recruitment-pref">
      <span className="recruitment-pref-rank">{rank}</span>
      <span className="recruitment-pref-domain">{domain}</span>
      {why && <p className="recruitment-pref-why">{why}</p>}
    </div>
  );
}

const MARKER_ICON = { done: 'check', current: 'schedule', pending: 'hourglass_empty', locked: 'lock' };

function Step({ state, title, badge, hint, children }: { state?: any; title?: any; badge?: any; hint?: any; children?: React.ReactNode }) {
  return (
    <li className={`recruitment-step recruitment-step--${state}`}>
      <span className="recruitment-step-marker" aria-hidden="true"><Icon name={MARKER_ICON[state]} /></span>
      <div className="recruitment-step-main">
        <div className="recruitment-step-head">
          <span className="recruitment-step-title">{title}</span>
          <span className="recruitment-step-badge">{badge}</span>
        </div>
        {hint && <p className="recruitment-step-hint">{hint}</p>}
        {children}
      </div>
    </li>
  );
}

function ResultBanner({ results }) {
  const any = (cls) => results.some((r) => getResultStatus(r.status).cls === cls);
  const cls = any('selected') ? 'selected' : any('waitlisted') ? 'waitlisted' : 'not-selected';
  const icon = { selected: 'celebration', waitlisted: 'schedule', 'not-selected': 'favorite' }[cls];
  const text = {
    selected: 'Congratulations! You have been selected for the club.',
    waitlisted: 'You are on the waitlist. We will reach out if a spot opens up.',
    'not-selected': 'Thank you for applying. Unfortunately you were not selected this time — we hope to see you apply again!',
  }[cls];
  return (
    <div className={`recruitment-results-banner recruitment-results-banner--${cls}`}>
      <Icon name={icon} />
      <span>{text}</span>
    </div>
  );
}

function PortalProgress({ data }) {
  const { profile, interviews, results } = data;
  const hasInterviews = interviews.length > 0;
  const hasResults = results.length > 0;
  // The Attendance column only appears once at least one status has been marked.
  const showAttendance = interviews.some((r) => getAttendance(r.attendance));

  const interviewState = hasInterviews ? (hasResults ? 'done' : 'current') : 'pending';
  const resultState = hasResults ? 'done' : 'pending';

  return (
    <ol className="recruitment-steps">
      <Step
        state="done"
        title="Application"
        badge="Submitted"
        hint={profile ? 'We have received your application. Your details are shown above.' : 'We have your application on record.'}
      />

      <Step
        state={interviewState}
        title="Interview"
        badge={{ pending: 'Awaiting schedule', current: 'Scheduled', done: 'Completed' }[interviewState]}
        hint={interviewState === 'pending' ? 'No interview is scheduled for this email yet. Please check back later.' : null}
      >
        {hasInterviews && (
          <div className="recruitment-card recruitment-table-wrap">
            <table className="recruitment-interview-table">
              <thead>
                <tr>
                  <th>Domain</th>
                  <th>Domain Preference</th>
                  <th>Interview Date</th>
                  <th>Interview Time</th>
                  {showAttendance && <th>Status</th>}
                </tr>
              </thead>
              <tbody>
                {interviews.map((row) => (
                  <tr key={row.id}>
                    <td data-label="Domain">{row.domain}</td>
                    <td data-label="Domain Preference">{orDash(row.domain_preference)}</td>
                    <td data-label="Interview Date">
                      <span className="recruitment-cell-icon">
                        <Icon name="calendar_month" />
                        {formatInterviewDate(row.interview_date)}
                      </span>
                    </td>
                    <td data-label="Interview Time">
                      <span className="recruitment-cell-icon">
                        <Icon name="schedule" />
                        {orDash(row.interview_time)}
                      </span>
                    </td>
                    {showAttendance && (
                      <td data-label="Attendance">
                        {(() => {
                          const at = getAttendance(row.attendance);
                          return at ? (
                            <span className={`recruitment-outline-badge recruitment-outline-badge--${OUTLINE_TONE[at.cls]}`}>
                              {at.label}
                            </span>
                          ) : (
                            '—'
                          );
                        })()}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Step>

      <Step
        state={resultState}
        title="Result"
        badge={{ pending: 'Awaiting result', done: 'Published' }[resultState]}
        hint={resultState === 'pending' ? 'No result found for this email yet. Please check back later.' : null}
      >
        {hasResults && (
          <>
            <ResultBanner results={results} />
            <div className="recruitment-card recruitment-table-wrap">
              <table className="recruitment-interview-table">
                <thead>
                  <tr>
                    <th>Domain</th>
                    <th>Result</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((r) => {
                    const st = getResultStatus(r.status);
                    return (
                      <tr key={r.id}>
                        <td data-label="Domain">{r.domain}</td>
                        <td data-label="Result">
                          <span className={`recruitment-outline-badge recruitment-outline-badge--${OUTLINE_TONE[st.cls]}`}>
                            <Icon name={st.icon} />
                            <span>{st.label}</span>
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Step>
    </ol>
  );
}

function RecruitmentPortal() {
  const auth = useVitGoogleAuth(SECTION_SELECTOR, 'RecruitmentPortal');

  const session = PREVIEW ? PREVIEW_SESSION : auth.session;
  const sessionChecked = PREVIEW ? true : auth.sessionChecked;

  const [data, setData] = useState(null); // null = not loaded yet
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (PREVIEW) {
      setData(PREVIEW.data);
      return undefined;
    }
    if (!session) {
      setData(null);
      setLoadError(null);
      return undefined;
    }
    let cancelled = false;
    setIsLoading(true);
    setLoadError(null);
    fetchRecruitmentPortal()
      .then((d) => { if (!cancelled) setData(d); })
      .catch((err) => {
        console.error('[RecruitmentPortal] Lookup failed:', err?.message ?? err);
        if (!cancelled) {
          setLoadError('Could not load your application. Please try again.');
          setData(null);
        }
      })
      .finally(() => { if (!cancelled) setIsLoading(false); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, reloadKey]);

  const hasAnything = !!data && (data.profile || data.interviews.length > 0 || data.results.length > 0);
  const meta = session?.user?.user_metadata || {};

  // If the application row can't be read (yet), fall back to the Google account.
  const profile = data?.profile ?? {
    full_name: meta.full_name || meta.name || '',
    vit_email: session?.user?.email || '',
  };
  const overall = data ? getOverallStatus(data) : null;

  return (
    <div className="recruitment-outer-card">
      <div className="recruitment-form-heading">
        <Icon name="assignment_ind" />
        <span>My Application</span>
      </div>

      <div className="recruitment-instructions-box">
        <div className="recruitment-instructions-title">
          <Icon name="info" />
          <span>Important Instructions</span>
        </div>
        <ul className="recruitment-instructions-list">
          {copy.instructions.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ul>
      </div>

      {!sessionChecked ? null : !session ? (
        <GoogleSignInGate onSignIn={auth.handleGoogleSignIn} isSigningIn={auth.isSigningIn} error={auth.signInError} />
      ) : (
        <div className="recruitment-account">
          <AccountProfile session={session} onSignOut={PREVIEW ? () => {} : auth.handleSignOut} />

          {isLoading && <p className="recruitment-status">Loading your application…</p>}

          {loadError && (
            <div className="recruitment-status recruitment-error">
              <span>{loadError}</span>
              <button type="button" className="recruitment-btn" onClick={() => setReloadKey((k) => k + 1)}>
                <Icon name="refresh" />
                Try again
              </button>
            </div>
          )}

          {!isLoading && data && !hasAnything && !loadError && (
            <p className="recruitment-status">
              No application found for this email. If you filled the Recruitments form with a different
              email address, or need help, please reach us through the Contact Us section below.
            </p>
          )}

          {!isLoading && data && hasAnything && (
            <>
              <div className="recruitment-status-bar">
                <span className="recruitment-status-label">Current Status</span>
                <span className={`recruitment-outline-badge recruitment-outline-badge--${OUTLINE_TONE[overall.cls]}`}>
                  <Icon name={overall.icon} />
                  <span>{overall.label}</span>
                </span>
              </div>

              <section className="recruitment-block">
                <SectionTitle icon="person">Profile</SectionTitle>
                <div className="recruitment-fields">
                  <ProfileField icon="person" label="Full Name" value={profile.full_name} />
                  <ProfileField icon="badge" label="Registration Number" value={profile.reg_number} />
                  <ProfileField icon="mail" label="VIT Email" value={profile.vit_email} />
                  <ProfileField icon="call" label="Contact Number" value={profile.contact_number} />
                </div>
              </section>

              {(profile.first_pref || profile.second_pref) && (
                <section className="recruitment-block">
                  <SectionTitle icon="category">Domain Preferences</SectionTitle>
                  <div className="recruitment-prefs">
                    {profile.first_pref && (
                      <PreferenceCard rank="1st Preference" domain={profile.first_pref} why={profile.first_why} />
                    )}
                    {profile.second_pref && (
                      <PreferenceCard rank="2nd Preference" domain={profile.second_pref} why={profile.second_why} />
                    )}
                  </div>
                </section>
              )}

              <section className="recruitment-block">
                <SectionTitle icon="timeline">Recruitment Progress</SectionTitle>
                <PortalProgress data={data} />
              </section>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function RecruitmentsContent({ deadlines }) {
  const openCountdown = useCountdown(deadlines.openDate);
  const [fullName, setFullName] = useState('');
  const [regNumber, setRegNumber] = useState('');
  const [vitEmail, setVitEmail] = useState('');
  const [vitEmailTouched, setVitEmailTouched] = useState(false);
  const [contactNumber, setContactNumber] = useState('');
  const [firstPref, setFirstPref] = useState('');
  const [firstWhy, setFirstWhy] = useState('');
  const [secondPref, setSecondPref] = useState('');
  const [secondWhy, setSecondWhy] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [showValidation, setShowValidation] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  // 'idle' | 'checking' | 'taken' | 'error' — live check against Supabase,
  // debounced while typing + re-verified on submit as a safety net.
  const [regNumberStatus, setRegNumberStatus] = useState('idle');
  const regNumberCheckSeq = useRef(0);

  const isEmailValid = (value) =>
    /^[^\s@]+@(vitstudent\.ac\.in|vit\.ac\.in)$/i.test(value.trim());
  const isPhoneValid = (value) => /^\d{10}$/.test(value.trim());

  const checkRegNumberAvailability = async () => {
    const reg = regNumber.trim();
    if (!reg) {
      setRegNumberStatus('idle');
      return;
    }
    const seq = ++regNumberCheckSeq.current;
    setRegNumberStatus('checking');
    const { data, error } = await supabase.rpc('recruitment_reg_exists', { p_reg: reg });
    if (seq !== regNumberCheckSeq.current) return; // a newer check superseded this one
    if (error) {
      // Surface this instead of swallowing it — if the RPC function/grant
      // isn't set up in Supabase yet, this is the only place that shows it.
      console.error('[Recruitments] Reg number check failed:', error.message);
      setRegNumberStatus('error');
      return;
    }
    setRegNumberStatus(data ? 'taken' : 'idle');
  };

  // Auto-check 600ms after the user stops typing, so the "taken" message
  // shows up without needing to blur the field first.
  useEffect(() => {
    const reg = regNumber.trim();
    if (!reg) {
      setRegNumberStatus('idle');
      return;
    }
    const timeoutId = setTimeout(() => {
      checkRegNumberAvailability();
    }, 600);
    return () => clearTimeout(timeoutId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [regNumber]);

  const getFieldError = (fieldKey) => {
    if (!showValidation) return null;
    switch (fieldKey) {
      case 'fullName':
        return fullName.trim() === '' ? 'Please fill this field' : null;
      case 'regNumber':
        if (regNumber.trim() === '') return 'Please fill this field';
        // The "already filled the form" message is shown inline next to the
        // field (like the VIT email one), so it isn't repeated here.
        return null;
      case 'vitEmail':
        if (vitEmail.trim() === '') return 'Please fill this field';
        return !isEmailValid(vitEmail) ? 'Please enter a VIT Domain email' : null;
      case 'contactNumber':
        if (contactNumber.trim() === '') return 'Please fill this field';
        return !isPhoneValid(contactNumber) ? 'Please enter a valid 10-digit contact number' : null;
      case 'firstPref':
        return firstPref.trim() === '' ? 'Please select a domain' : null;
      case 'firstWhy':
        return firstWhy.trim() === '' ? 'Please fill this field' : null;
      case 'secondPref':
        return secondPref.trim() === '' ? 'Please select a domain' : null;
      case 'secondWhy':
        return secondWhy.trim() === '' ? 'Please fill this field' : null;
      default:
        return null;
    }
  };

  const isFormValid =
    fullName.trim() !== '' &&
    regNumber.trim() !== '' &&
    regNumberStatus !== 'taken' &&
    isEmailValid(vitEmail) &&
    isPhoneValid(contactNumber) &&
    firstPref.trim() !== '' &&
    firstWhy.trim() !== '' &&
    secondPref.trim() !== '' &&
    secondWhy.trim() !== '';

  const handleSubmit = async () => {
    if (!isFormValid) {
      setShowValidation(true);
      return;
    }
    if (isSubmitting) return;

    // Set immediately (before any await) so fast double taps on mobile
    // can't fire a second submission.
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      // Final safety net: re-verify right before submitting, in case the
      // debounced/onBlur check hasn't resolved yet.
      const reg = regNumber.trim();
      const { data: stillTaken } = await supabase.rpc('recruitment_reg_exists', {
        p_reg: reg,
      });
      if (stillTaken) {
        setRegNumberStatus('taken');
        setShowValidation(true);
        return;
      }

      const row = {
        full_name: fullName.trim(),
        reg_number: reg,
        vit_email: vitEmail.trim().toLowerCase(),
        contact_number: contactNumber.trim(),
        first_pref: firstPref,
        first_why: firstWhy.trim(),
        second_pref: secondPref,
        second_why: secondWhy.trim(),
      };

      const { error } = await supabase.from('recruitments').insert([row]);

      if (error) throw error;

      setSubmitted(true);
    } catch (err) {
      // Log code/details so the real cause is visible in the console
      console.error(
        '[Recruitments] Submission failed:',
        err?.code,
        err?.message,
        err?.details,
        err?.hint
      );
      const msg = String(err?.message || '');
      if (err?.code === '23505') {
        setRegNumberStatus('taken');
        setSubmitError('Registration Number already filled the form');
      } else if (/failed to fetch|network|load failed/i.test(msg)) {
        setSubmitError(
          'Network problem reaching the server. Switch to Wi-Fi or another network (or turn off Data Saver/private DNS) and try again.'
        );
      } else {
        // The real code/message is logged to the console above for debugging
        setSubmitError('Something went wrong while submitting. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const headingIcon = 'hub';
  const phase = computeRecruitmentsPhase(deadlines);

  // After the deadline the form box disappears, but the section stays so
  // applicants can still sign in to the portal and follow their status.

  return (
    <section className="section" id="recruitments">
      <div className="shell shell-recruitment">
        <div className="recruitment-header">
          <div className="recruitment-icon-circle">
            <Icon name={headingIcon} />
          </div>
          <h2 className="recruitment-heading">RECRUITMENTS</h2>
        </div>

        {phase === 'not_open' && (
          <div className="recruitment-status-card">
            <h3 className="recruitment-status-title">Recruitments open on {formatRecruitmentsDate(deadlines.openDate)}</h3>
            <div className="recruitment-drop-countdown recruitment-status-countdown">
              <div className="recruitment-drop-countdown-cell">
                <span className="recruitment-drop-countdown-num">{pad(openCountdown.days)}</span>
                <span className="recruitment-drop-countdown-label">Days</span>
              </div>
              <div className="recruitment-drop-countdown-cell">
                <span className="recruitment-drop-countdown-num">{pad(openCountdown.hours)}</span>
                <span className="recruitment-drop-countdown-label">Hours</span>
              </div>
              <div className="recruitment-drop-countdown-cell">
                <span className="recruitment-drop-countdown-num">{pad(openCountdown.minutes)}</span>
                <span className="recruitment-drop-countdown-label">Mins</span>
              </div>
              <div className="recruitment-drop-countdown-cell">
                <span className="recruitment-drop-countdown-num">{pad(openCountdown.seconds)}</span>
                <span className="recruitment-drop-countdown-label">Secs</span>
              </div>
            </div>
          </div>
        )}

        {phase === 'applications' && (
        <div className="recruitment-outer-card">
          <div className="recruitment-form-heading">
            <Icon name="category" />
            <span>Domain Selection</span>
          </div>
          <div className="recruitment-instructions-box">
            <div className="recruitment-instructions-title">
              <Icon name="info" />
              <span>Important Instructions</span>
            </div>
            <ul className="recruitment-instructions-list">
              {Recruitments.formInstructions(deadlines).map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          </div>

          <div className="recruitment-card">
            <table className="recruitment-table">
              <tbody>
                <tr className="recruitment-detail-item">
                  <td className="recruitment-detail-label">Full Name</td>
                  <td className="recruitment-detail-value">
                    <input
                      id="recruitment-fullname"
                      type="text"
                      className="recruitment-detail-input"
                      placeholder="Enter your Name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                    />
                    {getFieldError('fullName') && (
                      <p className="recruitment-field-error">{getFieldError('fullName')}</p>
                    )}
                  </td>
                </tr>

                <tr className="recruitment-detail-item">
                  <td className="recruitment-detail-label">Registration Number</td>
                  <td className="recruitment-detail-value">
                    <div className="recruitment-input-row">
                      <input
                        id="recruitment-regnumber"
                        type="text"
                        className="recruitment-detail-input"
                        placeholder="Enter your Registration Number"
                        value={regNumber}
                        onChange={(e) => {
                          setRegNumber(e.target.value.toUpperCase());
                          if (regNumberStatus !== 'idle') setRegNumberStatus('idle');
                        }}
                        onBlur={checkRegNumberAvailability}
                        required
                      />
                      {regNumberStatus === 'taken' && (
                        <span className="recruitment-inline-status recruitment-inline-status--taken">Registration Number already filled the form</span>
                      )}
                      {regNumberStatus === 'error' && (
                        <span className="recruitment-inline-status" style={{ color: '#f5a623' }}>
                          Couldn't verify Registration Number — will check again on submit
                        </span>
                      )}
                    </div>
                    {getFieldError('regNumber') && (
                      <p className="recruitment-field-error">{getFieldError('regNumber')}</p>
                    )}
                  </td>
                </tr>

                <tr className="recruitment-detail-item">
                  <td className="recruitment-detail-label">VIT Email</td>
                  <td className="recruitment-detail-value">
                    <div className="recruitment-input-row">
                      <input
                        id="recruitment-vitemail"
                        type="email"
                        className="recruitment-detail-input"
                        placeholder="Enter your VIT Email"
                        value={vitEmail}
                        onChange={(e) => setVitEmail(e.target.value)}
                        onBlur={() => setVitEmailTouched(true)}
                        required
                      />
                      {vitEmailTouched && !showValidation && vitEmail.trim() !== '' && !isEmailValid(vitEmail) && (
                        <span className="recruitment-inline-status recruitment-inline-status--taken">Please enter a VIT Domain email</span>
                      )}
                    </div>
                    {getFieldError('vitEmail') && (
                      <p className="recruitment-field-error">{getFieldError('vitEmail')}</p>
                    )}
                  </td>
                </tr>

                <tr className="recruitment-detail-item">
                  <td className="recruitment-detail-label">Contact Number</td>
                  <td className="recruitment-detail-value">
                    <input
                      id="recruitment-contactnumber"
                      type="tel"
                      className="recruitment-detail-input"
                      placeholder="Enter your Contact Number"
                      value={contactNumber}
                      onChange={(e) => setContactNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      maxLength={10}
                      inputMode="numeric"
                      required
                    />
                    {getFieldError('contactNumber') && (
                      <p className="recruitment-field-error">{getFieldError('contactNumber')}</p>
                    )}
                  </td>
                </tr>

                <tr className="recruitment-detail-item">
                  <td className="recruitment-detail-label">First Preference Domain</td>
                  <td className="recruitment-detail-value recruitment-detail-value--select">
                    <SelectDropdown
                      id="recruitment-firstpref"
                      value={firstPref}
                      onChange={setFirstPref}
                      options={Recruitments.domains}
                      placeholder="Select a domain"
                      required
                    />
                    {getFieldError('firstPref') && (
                      <p className="recruitment-field-error">{getFieldError('firstPref')}</p>
                    )}
                  </td>
                </tr>

                <tr className="recruitment-detail-item">
                  <td className="recruitment-detail-label">Why should we consider you for this domain?</td>
                  <td className="recruitment-detail-value">
                    <textarea
                      id="recruitment-firstwhy"
                      className="recruitment-detail-textarea"
                      placeholder="Tell us why..."
                      rows={3}
                      value={firstWhy}
                      onChange={(e) => setFirstWhy(e.target.value)}
                      required
                    />
                    {getFieldError('firstWhy') && (
                      <p className="recruitment-field-error">{getFieldError('firstWhy')}</p>
                    )}
                  </td>
                </tr>

                <tr className="recruitment-detail-item">
                  <td className="recruitment-detail-label">Second Preference Domain</td>
                  <td className="recruitment-detail-value recruitment-detail-value--select">
                    <SelectDropdown
                      id="recruitment-secondpref"
                      value={secondPref}
                      onChange={setSecondPref}
                      options={Recruitments.domains.filter((d) => d !== firstPref)}
                      placeholder="Select a domain"
                      required
                    />
                    {getFieldError('secondPref') && (
                      <p className="recruitment-field-error">{getFieldError('secondPref')}</p>
                    )}
                  </td>
                </tr>

                <tr className="recruitment-detail-item">
                  <td className="recruitment-detail-label">Why should we consider you for this domain?</td>
                  <td className="recruitment-detail-value">
                    <textarea
                      id="recruitment-secondwhy"
                      className="recruitment-detail-textarea"
                      placeholder="Tell us why..."
                      rows={3}
                      value={secondWhy}
                      onChange={(e) => setSecondWhy(e.target.value)}
                      required
                    />
                    {getFieldError('secondWhy') && (
                      <p className="recruitment-field-error">{getFieldError('secondWhy')}</p>
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="recruitment-outer-footer">
            {submitted ? (
              <span className="recruitment-submitted-msg">
                <Icon name="check_circle" />
                <span>Recruitment form submitted!</span>
              </span>
            ) : (
              <div className="recruitment-submit-wrap">
                {submitError && (
                  <p className="recruitment-field-error recruitment-submit-error">{submitError}</p>
                )}
                <button
                  type="button"
                  className="recruitment-next-btn"
                  onClick={handleSubmit}
                  disabled={!isFormValid || isSubmitting}
                  aria-disabled={!isFormValid || isSubmitting}
                >
                  <span>{isSubmitting ? 'Submitting' : 'Submit'}</span>
                  <Icon
                    name={isSubmitting ? 'progress_activity' : 'check'}
                    className={isSubmitting ? 'icon-spin' : ''}
                  />
                </button>
              </div>
            )}
          </div>
        </div>
        )}

        {phase !== 'not_open' && (
          <div id="recruitment-portal" className="recruitment-schedule-block">
            <RecruitmentPortal />
          </div>
        )}
      </div>
    </section>
  );
}

// Dates come from Supabase; render nothing until they have loaded.
function RecruitmentsSection() {
  const { deadlines } = useDeadlines();
  if (!deadlines?.recruitments) return null;
  return <RecruitmentsContent deadlines={deadlines.recruitments} />;
}

export default RecruitmentsSection;
