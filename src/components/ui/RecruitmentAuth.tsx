import React, { useState } from 'react';
import Icon from '@/components/ui/Icon';

// Sign-in UI pieces for the Recruitment Portal (the session logic lives in useVitGoogleAuth.js).

// Official Google "G" mark for the "Continue with Google" button.
function GoogleIcon() {
  return (
    <svg className="recruitment-google-signin-icon" viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.9-2.26 5.36-4.78 7.02l7.73 6c4.51-4.18 7.09-10.36 7.09-17.49z" />
      <path fill="#FBBC05" d="M10.53 28.59A14.5 14.5 0 0 1 9.5 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.94 23.94 0 0 0 0 24c0 3.88.93 7.55 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.97 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

// Round profile picture for the signed-in Google account. Falls back to the
// first letter of the name/email if there is no photo or it fails to load.
function AccountAvatar({ url, label }) {
  const [failed, setFailed] = useState(false);
  const initial = (label || '?').trim().charAt(0).toUpperCase();
  return (
    <span className="recruitment-avatar" aria-hidden="true">
      {url && !failed ? (
        <img src={url} alt="" referrerPolicy="no-referrer" onError={() => setFailed(true)} />
      ) : (
        <span>{initial}</span>
      )}
    </span>
  );
}

export function GoogleSignInGate({ onSignIn, isSigningIn, error }) {
  return (
    <div className="recruitment-google-signin-wrap">
      <button
        type="button"
        className="recruitment-google-signin-btn"
        onClick={onSignIn}
        disabled={isSigningIn}
        aria-disabled={isSigningIn}
      >
        <GoogleIcon />
        <span>{isSigningIn ? 'Redirecting…' : 'Continue with Google'}</span>
      </button>
      {error && (
        <p className="recruitment-field-error" style={{ padding: '10px 0 0', textAlign: 'center' }}>
          {error}
        </p>
      )}
    </div>
  );
}

export function AccountProfile({ session, onSignOut }) {
  const meta = session.user.user_metadata || {};
  const displayName = meta.full_name || meta.name || '';
  const email = session.user.email;
  return (
    <div className="recruitment-profile">
      <AccountAvatar url={meta.avatar_url || meta.picture} label={displayName || email} />
      <div className="recruitment-profile-info">
        <span className="recruitment-profile-label">Signed in as</span>
        {displayName && <span className="recruitment-profile-name">{displayName}</span>}
        <span className="recruitment-profile-email">{email}</span>
      </div>
      <button type="button" className="recruitment-signout-btn" onClick={onSignOut}>
        Sign out
        <Icon name="logout" />
      </button>
    </div>
  );
}
