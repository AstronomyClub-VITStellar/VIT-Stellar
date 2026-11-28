import React, { useState, useEffect, useRef } from 'react';
import Icon from '@/components/ui/Icon';
import SelectDropdown from '@/components/ui/SelectDropdown';
import { BoardApplication } from '@/content/boardApplication';
import { useCountdown } from '@/hooks/useCountdown';
import { useDeadlines } from '@/hooks/useDeadlines';
import { pad } from '@/lib/dateUtils';
import { supabase } from '@/lib/supabaseClient';

const BOARD_APP_TABS = [
  { key: "apply", label: "Applicant Details", icon: "how_to_reg" },
  { key: "boardpref", label: "Board Preference", icon: "groups" },
  { key: "experience", label: "Experience in Action", icon: "emoji_events" },
];

const RESULTS_PENDING_TEXT = 'Results will be announced soon, Stay Tuned!';

function toSnakeCase(str) {
  return str.replace(/([A-Z])/g, '_$1').toLowerCase();
}

function formatBoardAppDate(date) {
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
}

// `interview_date` is a plain date ('YYYY-MM-DD'). Format it in UTC so the day
// never shifts with the visitor's timezone.
function formatSlotDate(value) {
  return new Date(`${value}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  });
}

// Minutes since midnight for the start of "10:00 AM - 10:15 AM", used for
// sorting. Anything in another format goes to the end of its day.
function slotStartMinutes(time) {
  const m = String(time).trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)/i);
  if (!m) return Number.MAX_SAFE_INTEGER;
  const hour = (Number(m[1]) % 12) + (m[3].toUpperCase() === 'PM' ? 12 : 0);
  return hour * 60 + Number(m[2] || 0);
}

// Flat rows -> [{ date, slots: [...] }], ordered by date, then start time.
function groupSlotsByDate(rows) {
  const sorted = [...rows].sort(
    (a, b) =>
      a.interview_date.localeCompare(b.interview_date) ||
      slotStartMinutes(a.interview_time) - slotStartMinutes(b.interview_time)
  );
  const groups = [];
  for (const row of sorted) {
    const date = formatSlotDate(row.interview_date);
    let group = groups[groups.length - 1];
    if (!group || group.date !== date) {
      group = { date, slots: [] };
      groups.push(group);
    }
    group.slots.push({ regNumber: row.reg_number, name: row.full_name, time: row.interview_time });
  }
  return groups;
}

// Loads rows from a database function while `enabled`, refreshing every minute.
// `rows` is null until the first successful load.
function useBoardRows(functionName, enabled) {
  const [state, setState] = useState({ rows: null, failed: false });

  useEffect(() => {
    if (!enabled) return undefined;
    let cancelled = false;
    const load = async () => {
      const { data, error } = await supabase.rpc(functionName);
      if (cancelled) return;
      if (error) {
        console.error(`[BoardApplication] ${functionName} failed:`, error.message);
        // Keep the last good rows if we already have them.
        setState((s) => ({ ...s, failed: true }));
        return;
      }
      setState({ rows: data ?? [], failed: false });
    };
    load();
    const id = setInterval(load, 60 * 1000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [functionName, enabled]);

  return state;
}

// Card shown while slots/results are loading, empty, or could not be loaded.
function BoardStatusCard({ icon, title, text }: { icon: string; title: string; text: string }) {
  return (
    <div className="board-app-status-card">
      <div className="board-app-status-icon">
        <Icon name={icon} />
      </div>
      <h3 className="board-app-status-title">{title}</h3>
      <p className="board-app-status-sub">{text}</p>
    </div>
  );
}

function computeBoardAppPhase(deadlines) {
  if (BoardApplication.phaseOverride) return BoardApplication.phaseOverride;
  const now = new Date();
  if (now < deadlines.openDate) return 'not_open';
  if (now < deadlines.deadline) return 'applications';
  if (now < deadlines.slotsStart) return 'applications_closed';
  if (now < deadlines.slotsEnd) return 'slots';
  return now < deadlines.resultsDate ? 'results_pending' : 'results';
}

function RolesResponsibilitiesModal({ open, onClose }) {
  const [shouldRender, setShouldRender] = useState(open);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let raf1;
    let raf2;
    let timeout;
    if (open) {
      setShouldRender(true);
      // Double rAF: guarantees the browser paints the initial
      // (invisible) state before we flip to visible, so the
      // transition has something to animate from. A single rAF
      // can get batched with the state update above and skip
      // straight to the end state on fast/desktop displays.
      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => setVisible(true));
      });
    } else {
      setVisible(false);
      timeout = setTimeout(() => setShouldRender(false), 260);
    }
    return () => {
      if (raf1) cancelAnimationFrame(raf1);
      if (raf2) cancelAnimationFrame(raf2);
      if (timeout) clearTimeout(timeout);
    };
  }, [open]);

  useEffect(() => {
    if (!shouldRender) return;
    const onKeyDown = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [shouldRender, onClose]);

  if (!shouldRender) return null;

  return (
    <div
      className={`board-app-modal-overlay${visible ? ' is-visible' : ''}`}
      onClick={onClose}
    >
      <div className="board-app-modal roles-responsibilities-modal" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="board-app-modal-close"
          onClick={onClose}
          aria-label="Close Roles and Responsibilities"
        >
          <Icon name="close" />
        </button>
        <iframe
          className="roles-responsibilities-pdf"
          src={BoardApplication.rolesResponsibilitiesPdf}
          title="Roles and Responsibilities"
        />
      </div>
    </div>
  );
}

function BoardApplicationContent({ deadlines }) {
  const openCountdown = useCountdown(deadlines.openDate);
  const [activeAppTab, setActiveAppTab] = useState(BOARD_APP_TABS[0].key);
  const [unlockedTabIndex, setUnlockedTabIndex] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [showValidation, setShowValidation] = useState(false);
  const [fullName, setFullName] = useState('');
  const [regNumber, setRegNumber] = useState('');
  const [vitEmail, setVitEmail] = useState('');
  const [vitEmailTouched, setVitEmailTouched] = useState(false);
  const [contactNumber, setContactNumber] = useState('');
  const [preferredDate, setPreferredDate] = useState('');
  const [firstPref, setFirstPref] = useState('');
  const [firstWhy, setFirstWhy] = useState('');
  const [secondPref, setSecondPref] = useState('');
  const [secondWhy, setSecondWhy] = useState('');
  const [peerSuggestions, setPeerSuggestions] = useState('');
  const [experienceAnswers, setExperienceAnswers] = useState({});
  const [slotsDateIndex, setSlotsDateIndex] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [showRolesModal, setShowRolesModal] = useState(false);
  // 'idle' | 'checking' | 'taken' | 'error'
  const [regNumberStatus, setRegNumberStatus] = useState('idle');
  const regNumberCheckSeq = useRef(0);

  const handleExperienceChange = (id, value) => {
    setExperienceAnswers((prev) => ({ ...prev, [id]: value }));
  };

  useEffect(() => {
    setShowValidation(false);
  }, [activeAppTab]);

  useEffect(() => {
    if (secondPref && secondPref === firstPref) {
      setSecondPref('');
    }
  }, [firstPref, secondPref]);

  const activeTabIndex = BOARD_APP_TABS.findIndex((t) => t.key === activeAppTab);
  const isLastTab = activeTabIndex === BOARD_APP_TABS.length - 1;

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
    const { data, error } = await supabase.rpc('board_application_reg_exists', { p_reg: reg });
    if (seq !== regNumberCheckSeq.current) return; // superseded by a newer check
    if (error) {
      console.error('[BoardApplication] Reg number check failed:', error.message);
      setRegNumberStatus('error');
      return;
    }
    setRegNumberStatus(data ? 'taken' : 'idle');
  };

  useEffect(() => {
    const reg = regNumber.trim();
    if (!reg) {
      setRegNumberStatus('idle');
      return;
    }
    const timeoutId = setTimeout(checkRegNumberAvailability, 600);
    return () => clearTimeout(timeoutId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [regNumber]);

  const getFieldError = (fieldKey) => {
    if (!showValidation) return null;
    switch (fieldKey) {
      case 'fullName':
        return fullName.trim() === '' ? 'Please fill this field' : null;
      case 'regNumber':
        return regNumber.trim() === '' ? 'Please fill this field' : null;
      case 'vitEmail':
        if (vitEmail.trim() === '') return 'Please fill this field';
        return !isEmailValid(vitEmail) ? 'Please enter a VIT Domain email' : null;
      case 'contactNumber':
        if (contactNumber.trim() === '') return 'Please fill this field';
        return !isPhoneValid(contactNumber) ? 'Please enter a valid 10-digit contact number' : null;
      case 'preferredDate':
        return preferredDate.trim() === '' ? 'Please select a date' : null;
      case 'firstPref':
        return firstPref.trim() === '' ? 'Please select a position' : null;
      case 'firstWhy':
        return firstWhy.trim() === '' ? 'Please fill this field' : null;
      case 'secondPref':
        return secondPref.trim() === '' ? 'Please select a position' : null;
      case 'secondWhy':
        return secondWhy.trim() === '' ? 'Please fill this field' : null;
      case 'peerSuggestions':
        return peerSuggestions.trim() === '' ? 'Please fill this field' : null;
      default:
        return (experienceAnswers[fieldKey] || '').trim() === '' ? 'Please fill this field' : null;
    }
  };

  const isTabComplete = (key) => {
    if (key === 'apply') {
      return (
        fullName.trim() !== '' &&
        regNumber.trim() !== '' &&
        regNumberStatus !== 'taken' &&
        isEmailValid(vitEmail) &&
        isPhoneValid(contactNumber) &&
        preferredDate.trim() !== ''
      );
    }
    if (key === 'boardpref') {
      return [firstPref, firstWhy, secondPref, secondWhy, peerSuggestions].every((v) => v.trim() !== '');
    }
    if (key === 'experience') {
      return BoardApplication.experienceFields.every((field) => (experienceAnswers[field.id] || '').trim() !== '');
    }
    return false;
  };

  const currentTabValid = isTabComplete(activeAppTab);

  const handleTabClick = (index, key) => {
    if (index > unlockedTabIndex)
      return;
    setActiveAppTab(key);
  };

  const handleNextOrSubmit = async () => {
    if (!currentTabValid) {
      setShowValidation(true);
      return;
    }
    if (isLastTab) {
      if (isSubmitting) return;
      setSubmitError(null);
      setIsSubmitting(true);
      try {
        const trimmedRegNumber = regNumber.trim();

        // Final safety net in case the debounced check hasn't resolved yet
        const { data: stillTaken } = await supabase.rpc('board_application_reg_exists', {
          p_reg: trimmedRegNumber,
        });
        if (stillTaken) {
          setRegNumberStatus('taken');
          setActiveAppTab('apply');
          setShowValidation(true);
          return;
        }

        const experienceColumns = {};
        BoardApplication.experienceFields.forEach((field) => {
          experienceColumns[toSnakeCase(field.id)] = (experienceAnswers[field.id] || '').trim();
        });

        const row = {
          full_name: fullName.trim(),
          reg_number: trimmedRegNumber,
          vit_email: vitEmail.trim().toLowerCase(),
          contact_number: contactNumber.trim(),
          preferred_date: preferredDate,
          first_pref: firstPref,
          first_why: firstWhy.trim(),
          second_pref: secondPref,
          second_why: secondWhy.trim(),
          peer_suggestions: peerSuggestions.trim(),
          ...experienceColumns,
        };

        const { error } = await supabase.from('board_applications').insert([row]);

        if (error) throw error;

        setSubmitted(true);
      } catch (err) {
        // Log a non-sensitive summary — avoid exposing Supabase internals in production
        console.error('[BoardApplication] Submission failed:', err?.message ?? 'Unknown error');
        if (err && err.code === '23505') {
          setRegNumberStatus('taken');
          setSubmitError('An application with this Registration Number already exists.');
        } else {
          setSubmitError('Something went wrong while submitting. Please try again.');
        }
      } finally {
        setIsSubmitting(false);
      }
      return;
    }
    const nextIndex = activeTabIndex + 1;
    setUnlockedTabIndex((prev) => Math.max(prev, nextIndex));
    setActiveAppTab(BOARD_APP_TABS[nextIndex].key);
  };

  const handleBack = () => {
    if (activeTabIndex === 0) return;
    setActiveAppTab(BOARD_APP_TABS[activeTabIndex - 1].key);
  };

  // Recomputed on every render. openCountdown's useCountdown hook already
  // ticks every second (even after it hits 00:00:00:00), so this stays in sync
  // automatically — same pattern as Merchandise's isDropLive/isClosed, no need
  // to refresh the page for the phase to switch.
  const phase = computeBoardAppPhase(deadlines);
  const headingIcon = 'how_to_reg';

  const slotsData = useBoardRows('get_board_interview_slots', phase === 'slots');
  const resultsData = useBoardRows('get_board_results', phase === 'results');
  const slotGroups = groupSlotsByDate(slotsData.rows ?? []);
  const results = resultsData.rows ?? [];
  const resultsYear = deadlines.resultsDate.getFullYear();

  return (
    <section className="section" id="board-application">
      <div className="shell shell-board-app">
        <div className="board-app-header">
          <div className="board-app-icon-circle">
            <Icon name={headingIcon} />
          </div>
          <h2 className="board-app-heading">BOARD APPLICATION 2027</h2>
        </div>

        {phase === 'not_open' && (
          <div className="board-app-status-card">
            <h3 className="board-app-status-title">Applications open on {formatBoardAppDate(deadlines.openDate)}</h3>
            <div className="board-app-countdown board-app-status-countdown">
              <div className="board-app-countdown-cell">
                <span className="board-app-countdown-num">{pad(openCountdown.days)}</span>
                <span className="board-app-countdown-label">Days</span>
              </div>
              <div className="board-app-countdown-cell">
                <span className="board-app-countdown-num">{pad(openCountdown.hours)}</span>
                <span className="board-app-countdown-label">Hours</span>
              </div>
              <div className="board-app-countdown-cell">
                <span className="board-app-countdown-num">{pad(openCountdown.minutes)}</span>
                <span className="board-app-countdown-label">Mins</span>
              </div>
              <div className="board-app-countdown-cell">
                <span className="board-app-countdown-num">{pad(openCountdown.seconds)}</span>
                <span className="board-app-countdown-label">Secs</span>
              </div>
            </div>
          </div>
        )}

        {phase === 'applications' && (
        <>
        <div className="board-app-outer-card">
          <div className="board-app-instructions-box">
            <div className="board-app-label-row">
              <div className="board-app-instructions-title">
                <Icon name="info" />
                <span>Important Instructions</span>
              </div>
              <button
                type="button"
                className="board-app-modal-trigger"
                onClick={() => setShowRolesModal(true)}
              >
                <Icon name="picture_as_pdf" />
                <span>Roles & Responsibilities</span>
              </button>
            </div>
            <ul className="board-app-instructions-list">
              {BoardApplication.formInstructions(deadlines).map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          </div>

          <div className="board-app-tabbar-row">
            <div className="board-app-tabbar">
              {BOARD_APP_TABS.map((tab, index) => (
                <button
                  type="button"
                  key={tab.key}
                  className={`board-app-tab${activeAppTab === tab.key ? ' active' : ''}`}
                  onClick={() => handleTabClick(index, tab.key)}
                  aria-pressed={activeAppTab === tab.key}
                >
                  <Icon name={tab.icon} />
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="board-app-card">
          <table className="board-app-table">
            <tbody>
            {activeAppTab === 'apply' && (
              <>
                <tr className="board-app-detail-item">
                  <td className="board-app-detail-label">Full Name</td>
                  <td className="board-app-detail-value">
                    <input
                      id="board-app-fullname"
                      type="text"
                      className="board-app-detail-input"
                      placeholder="Enter your Name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                    />
                    {getFieldError('fullName') && (
                      <p className="board-app-field-error">{getFieldError('fullName')}</p>
                    )}
                  </td>
                </tr>

                <tr className="board-app-detail-item">
                  <td className="board-app-detail-label">Registration Number</td>
                  <td className="board-app-detail-value">
                    <div className="board-app-input-row">
                      <input
                        id="board-app-regnumber"
                        type="text"
                        className="board-app-detail-input"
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
                        <span className="board-app-inline-status board-app-inline-status--taken">Registration Number already filled the form</span>
                      )}
                      {regNumberStatus === 'error' && (
                        <span className="board-app-inline-status" style={{ color: '#f5a623' }}>
                          Couldn't verify Registration Number — will check again on submit
                        </span>
                      )}
                    </div>
                    {getFieldError('regNumber') && (
                      <p className="board-app-field-error">{getFieldError('regNumber')}</p>
                    )}
                  </td>
                </tr>

                <tr className="board-app-detail-item">
                  <td className="board-app-detail-label">VIT Email</td>
                  <td className="board-app-detail-value">
                    <div className="board-app-input-row">
                      <input
                        id="board-app-vitemail"
                        type="email"
                        className="board-app-detail-input"
                        placeholder="Enter your VIT Email"
                        value={vitEmail}
                        onChange={(e) => setVitEmail(e.target.value)}
                        onBlur={() => setVitEmailTouched(true)}
                        required
                      />
                      {vitEmailTouched && !showValidation && vitEmail.trim() !== '' && !isEmailValid(vitEmail) && (
                        <span className="board-app-inline-status board-app-inline-status--taken">Please enter a VIT Domain email</span>
                      )}
                    </div>
                    {getFieldError('vitEmail') && (
                      <p className="board-app-field-error">{getFieldError('vitEmail')}</p>
                    )}
                  </td>
                </tr>

                <tr className="board-app-detail-item">
                  <td className="board-app-detail-label">Contact Number</td>
                  <td className="board-app-detail-value">
                    <input
                      id="board-app-contactnumber"
                      type="tel"
                      className="board-app-detail-input"
                      placeholder="Enter your Contact Number"
                      value={contactNumber}
                      onChange={(e) => setContactNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      maxLength={10}
                      inputMode="numeric"
                      required
                    />
                    {getFieldError('contactNumber') && (
                      <p className="board-app-field-error">{getFieldError('contactNumber')}</p>
                    )}
                  </td>
                </tr>

                <tr className="board-app-detail-item">
                  <td className="board-app-detail-label">Preferred Date for Interview</td>
                  <td className="board-app-detail-value board-app-detail-value--select">
                    <SelectDropdown
                      id="board-app-preferreddate"
                      value={preferredDate}
                      onChange={setPreferredDate}
                      options={BoardApplication.preferredInterviewDates}
                      placeholder="Select a date"
                      required
                    />
                    {getFieldError('preferredDate') && (
                      <p className="board-app-field-error">{getFieldError('preferredDate')}</p>
                    )}
                  </td>
                </tr>
              </>
            )}

            {activeAppTab === 'boardpref' && (
              <>
                <tr className="board-app-detail-item">
                  <td className="board-app-detail-label">First Preference For Board Position</td>
                  <td className="board-app-detail-value board-app-detail-value--select">
                    <SelectDropdown
                      id="board-app-firstpref"
                      value={firstPref}
                      onChange={setFirstPref}
                      options={BoardApplication.positions}
                      required
                    />
                    {getFieldError('firstPref') && (
                      <p className="board-app-field-error">{getFieldError('firstPref')}</p>
                    )}
                  </td>
                </tr>

                <tr className="board-app-detail-item">
                  <td className="board-app-detail-label">Why should we consider you for this position?</td>
                  <td className="board-app-detail-value">
                    <textarea
                      id="board-app-firstwhy"
                      className="board-app-detail-textarea"
                      placeholder="Tell us why..."
                      rows={3}
                      value={firstWhy}
                      onChange={(e) => setFirstWhy(e.target.value)}
                      required
                    />
                    {getFieldError('firstWhy') && (
                      <p className="board-app-field-error">{getFieldError('firstWhy')}</p>
                    )}
                  </td>
                </tr>

                <tr className="board-app-detail-item">
                  <td className="board-app-detail-label">Second Preference For Board Position</td>
                  <td className="board-app-detail-value board-app-detail-value--select">
                    <SelectDropdown
                      id="board-app-secondpref"
                      value={secondPref}
                      onChange={setSecondPref}
                      options={BoardApplication.positions.filter((p) => p !== firstPref)}
                      required
                    />
                    {getFieldError('secondPref') && (
                      <p className="board-app-field-error">{getFieldError('secondPref')}</p>
                    )}
                  </td>
                </tr>

                <tr className="board-app-detail-item">
                  <td className="board-app-detail-label">Why should we consider you for this position?</td>
                  <td className="board-app-detail-value">
                    <textarea
                      id="board-app-secondwhy"
                      className="board-app-detail-textarea"
                      placeholder="Tell us why..."
                      rows={3}
                      value={secondWhy}
                      onChange={(e) => setSecondWhy(e.target.value)}
                      required
                    />
                    {getFieldError('secondWhy') && (
                      <p className="board-app-field-error">{getFieldError('secondWhy')}</p>
                    )}
                  </td>
                </tr>

                <tr className="board-app-detail-item">
                  <td className="board-app-detail-label">Suggest 3 of your peers, who you think are eligible to become board members in the next term.</td>
                  <td className="board-app-detail-value">
                    <textarea
                      id="board-app-peers"
                      className="board-app-detail-textarea"
                      placeholder="Enter names, separated by commas"
                      rows={3}
                      value={peerSuggestions}
                      onChange={(e) => setPeerSuggestions(e.target.value)}
                      required
                    />
                    {getFieldError('peerSuggestions') && (
                      <p className="board-app-field-error">{getFieldError('peerSuggestions')}</p>
                    )}
                  </td>
                </tr>
              </>
            )}

            {activeAppTab === 'experience' && BoardApplication.experienceFields.map((field) => (
              <tr className="board-app-detail-item" key={field.id}>
                <td className="board-app-detail-label">{field.label}</td>
                <td className="board-app-detail-value">
                  <textarea
                    id={`board-app-${field.id}`}
                    className="board-app-detail-textarea"
                    placeholder="Type your answer..."
                    rows={3}
                    value={experienceAnswers[field.id] || ''}
                    onChange={(e) => handleExperienceChange(field.id, e.target.value)}
                    required
                  />
                  {getFieldError(field.id) && (
                    <p className="board-app-field-error">{getFieldError(field.id)}</p>
                  )}
                </td>
              </tr>
            ))}
            </tbody>
          </table>
          </div>

          <div className="board-app-outer-footer">
            {submitted ? (
              <span className="board-app-submitted-msg">
                <Icon name="check_circle" />
                <span>Application submitted!</span>
              </span>
            ) : (
              <>
                {activeTabIndex > 0 && (
                  <button
                    type="button"
                    className="board-app-back-btn"
                    onClick={handleBack}
                  >
                    <Icon name="arrow_back" />
                    <span>Go Back</span>
                  </button>
                )}
                <div className="board-app-submit-wrap">
                  {submitError && (
                    <p className="board-app-field-error board-app-submit-error">{submitError}</p>
                  )}
                  <button
                    type="button"
                    className="board-app-next-btn"
                    onClick={handleNextOrSubmit}
                    disabled={!currentTabValid || isSubmitting}
                    aria-disabled={!currentTabValid || isSubmitting}
                  >
                    <span>{isLastTab ? (isSubmitting ? 'Submitting' : 'Submit') : 'Next Section'}</span>
                    <Icon
                      name={isLastTab && isSubmitting ? 'progress_activity' : (isLastTab ? 'check' : 'arrow_forward')}
                      className={isLastTab && isSubmitting ? 'icon-spin' : ''}
                    />
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
        </>
        )}

        {phase === 'applications_closed' && (
          <div className="board-app-status-card">
            <div className="board-app-status-icon">
              <Icon name="event_busy" />
            </div>
            <h3 className="board-app-status-title">Board Applications Closed!</h3>
            <h3 className="board-app-status-title">Interview Slots will be out soon!</h3>
          </div>
        )}

        {phase === 'slots' && slotGroups.length === 0 && (
          <BoardStatusCard
            icon="event_available"
            title="Interview Slots"
            text={
              slotsData.rows
                ? 'Interview Slots will be out soon!'
                : slotsData.failed
                  ? 'Could not load the interview slots. Please refresh the page.'
                  : 'Loading interview slots…'
            }
          />
        )}

        {phase === 'slots' && slotGroups.length > 0 && (
          <>
            {(() => {
              const clampedIndex = Math.min(slotsDateIndex, slotGroups.length - 1);
              const group = slotGroups[clampedIndex];
              const hasMultipleDates = slotGroups.length > 1;
              return (
                <div className="board-app-outer-card board-app-slots-group">
                  <div className="board-app-instructions-box">
                    <div className="board-app-instructions-title">
                      <Icon name="info" />
                      <span>Important Instructions</span>
                    </div>
                    <ul className="board-app-instructions-list">
                      {BoardApplication.slotInstructions.map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="board-app-tabbar-row">
                    <div className="board-app-tabbar">
                      <button type="button" className="board-app-tab active" aria-pressed="true">
                        <Icon name="event_available" />
                        <span>Interview Slots</span>
                      </button>
                    </div>
                  </div>

                  <div className="board-app-card">
                    <div className="board-app-slots-date-banner">
                      <button
                        type="button"
                        className="board-app-slots-date-arrow"
                        onClick={() => setSlotsDateIndex(Math.max(0, clampedIndex - 1))}
                        disabled={!hasMultipleDates || clampedIndex === 0}
                        aria-label="Previous interview date"
                      >
                        <Icon name="chevron_left" />
                      </button>

                      <div className="board-app-slots-date-center">
                        <span>{group.date}</span>
                      </div>

                      <button
                        type="button"
                        className="board-app-slots-date-arrow"
                        onClick={() => setSlotsDateIndex(Math.min(slotGroups.length - 1, clampedIndex + 1))}
                        disabled={!hasMultipleDates || clampedIndex === slotGroups.length - 1}
                        aria-label="Next interview date"
                      >
                        <Icon name="chevron_right" />
                      </button>
                    </div>
                    <table className="board-app-slots-table">
                      <thead>
                        <tr>
                          <th>Registration Number</th>
                          <th>Name</th>
                          <th>Time Slot</th>
                        </tr>
                      </thead>
                      <tbody>
                        {group.slots.map((slot, i) => (
                          <tr key={`${slot.regNumber}-${i}`}>
                            <td>{slot.regNumber}</td>
                            <td>{slot.name}</td>
                            <td>{slot.time}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })()}
          </>
        )}

        {phase === 'results_pending' && (
          <div className="board-app-status-card">
            <div className="board-app-status-icon">
              <Icon name="hourglass_top" />
            </div>
            <h3 className="board-app-status-title">Interviews Done!</h3>
            <p className="board-app-status-sub">{RESULTS_PENDING_TEXT}</p>
          </div>
        )}

        {phase === 'results' && results.length === 0 && (
          <BoardStatusCard
            icon="hourglass_top"
            title="Results"
            text={
              resultsData.rows
                ? RESULTS_PENDING_TEXT
                : resultsData.failed
                  ? 'Could not load the results. Please refresh the page.'
                  : 'Loading results…'
            }
          />
        )}

        {phase === 'results' && results.length > 0 && (
          <>
            <div className="board-app-outer-card">
              <div className="board-app-tabbar-row">
                <div className="board-app-tabbar">
                  <button type="button" className="board-app-tab active" aria-pressed="true">
                    <Icon name="emoji_events" />
                    <span>Results</span>
                  </button>
                </div>
              </div>

              <div className="board-app-card">
                <table className="board-app-slots-table">
                  <thead>
                    <tr>
                      <th>Position</th>
                      <th>Year</th>
                      <th>Registration Number</th>
                      <th>Name</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.map((result) => (
                      <tr key={result.reg_number}>
                        <td>{result.post}</td>
                        <td>{resultsYear}</td>
                        <td>{result.reg_number}</td>
                        <td>{result.full_name}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
      <RolesResponsibilitiesModal open={showRolesModal} onClose={() => setShowRolesModal(false)} />
    </section>
  );
}

// Dates come from Supabase; render nothing until they have loaded.
function BoardApplicationSection() {
  const { deadlines } = useDeadlines();
  if (!deadlines?.boardApplication) return null;
  return <BoardApplicationContent deadlines={deadlines.boardApplication} />;
}

export default BoardApplicationSection;