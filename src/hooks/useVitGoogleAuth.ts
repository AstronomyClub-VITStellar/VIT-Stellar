import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';
import {
  rememberReturnScroll,
  peekReturnScroll,
  clearReturnScroll,
  holdScrollOnSelector,
} from '@/lib/scrollToSection';

// Same rule as the Certificates section: only official VIT student accounts.
const ALLOWED_EMAIL_DOMAIN = 'vitstudent.ac.in';
const isAllowedEmail = (email) =>
  typeof email === 'string' && email.toLowerCase().endsWith('@' + ALLOWED_EMAIL_DOMAIN);

// ── Shared Google sign-in (Recruitment Portal) ─────────────────────────────
// One Supabase session for the whole site. `sectionSelector` is where to scroll
// back to after the Google redirect.
export function useVitGoogleAuth(sectionSelector, logTag) {
  const [session, setSession] = useState(null);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [signInError, setSignInError] = useState(null);

  // Pick up the existing session, then stay in sync with sign-in / sign-out
  // (including the redirect back from Google).
  useEffect(() => {
    const applySession = (s) => {
      if (s && !isAllowedEmail(s.user?.email)) {
        setSession(null);
        setSignInError('Please sign in with your official @' + ALLOWED_EMAIL_DOMAIN + ' email address.');
        supabase.auth.signOut();
        return;
      }
      setSession(s);
    };
    supabase.auth.getSession().then(({ data }) => {
      applySession(data.session);
      setSessionChecked(true);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      applySession(newSession);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  // Google sign-in leaves the site and comes back at the top of the page.
  // If we left from this section, bring the visitor straight back to it.
  useEffect(() => {
    const selector = peekReturnScroll();
    if (selector !== sectionSelector) return;
    return holdScrollOnSelector(selector, { onDone: clearReturnScroll });
  }, [sectionSelector]);

  const handleGoogleSignIn = async () => {
    if (isSigningIn) return;
    setSignInError(null);
    setIsSigningIn(true);
    rememberReturnScroll(sectionSelector);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.href,
          // hd is only a UI hint; the real checks are above and in the database.
          queryParams: { hd: ALLOWED_EMAIL_DOMAIN, prompt: 'select_account' },
        },
      });
      if (error) throw error;
    } catch (err) {
      console.error(`[${logTag}] Google sign-in failed:`, err?.message ?? 'Unknown error');
      clearReturnScroll();
      setSignInError('Something went wrong while signing in. Please try again.');
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };

  return { session, sessionChecked, isSigningIn, signInError, handleGoogleSignIn, handleSignOut };
}
