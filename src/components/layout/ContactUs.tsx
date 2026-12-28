import React, { useEffect, useRef, useState } from 'react';
import { initStarCanvas } from '@/lib/StarCanvas';

/**
 * ContactUs
 *
 * Credits block (black, with copyright + socials + "crafted with love") sitting
 * directly above the starry-mountain banner (from ACM-VIT) re-themed for Stellar.
 * This is the site's Contact Us section (anchor: #contactus), rendered last on the page.
 *
 *   <ContactUs />
 */

// ── Edit these ────────────────────────────────────────────────────────────
const COPYRIGHT_TEXT = `© ${new Date().getFullYear()} VIT Stellar. All rights reserved.`;

const EMAIL = 'astronomy@vit.ac.in';

const SOCIALS = [
  { label: 'Instagram', href: 'https://www.instagram.com/vit_stellar', icon: 'instagram' },
  { label: 'WhatsApp', href: 'https://whatsapp.com/channel/0029VbDDEqe3GJP5VpaGoA0h', icon: 'whatsapp' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/company/vit-stellar', icon: 'linkedin' },
  { label: 'GitHub', href: 'https://github.com/AstronomyClub-VITStellar', icon: 'github' },
  { label: 'Discord', href: 'https://discord.gg/uDS6ma7h7', icon: 'discord' },
  { label: 'Email', href: `mailto:${EMAIL}`, icon: 'email' },
];
// ──────────────────────────────────────────────────────────────────────────

// Social icons shown in the credits block.
const ICONS = {
  instagram: (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.051.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z"/>
    </svg>
  ),
  whatsapp: (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12.04 2c-5.52 0-10 4.48-10 10 0 1.76.46 3.45 1.33 4.95L2 22l5.2-1.36c1.44.79 3.07 1.2 4.75 1.2h.01c5.52 0 10-4.48 10-10s-4.48-10-9.96-10zm5.86 14.24c-.25.7-1.45 1.34-2 1.43-.51.08-1.16.11-1.87-.12-.43-.13-.98-.32-1.69-.62-2.97-1.28-4.91-4.28-5.06-4.48-.15-.2-1.21-1.61-1.21-3.07s.76-2.18 1.03-2.48c.27-.3.59-.37.79-.37s.4 0 .57.01c.18.01.42-.07.66.5.25.6.85 2.07.92 2.22.07.15.12.33.02.53-.1.2-.15.32-.3.49-.15.17-.31.38-.44.51-.15.15-.3.31-.13.61.17.3.76 1.25 1.63 2.02 1.12.99 2.06 1.31 2.37 1.45.31.15.49.13.67-.08.18-.2.77-.9.98-1.21.2-.31.41-.25.68-.15.28.1 1.75.83 2.05.98.3.15.5.22.57.35.08.13.08.72-.17 1.42z"/>
    </svg>
  ),
  linkedin: (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
    </svg>
  ),
  github: (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.385-1.333-1.755-1.333-1.755-1.089-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.807 1.305 3.492.997.108-.776.42-1.305.762-1.605-2.665-.303-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23a11.5 11.5 0 0 1 3-.405c1.02.005 2.045.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/>
    </svg>
  ),
  discord: (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z"/>
    </svg>
  ),
  email: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
    </svg>
  ),
};

// Pixel heart (orange → red), drawn as a small grid of squares
const HEART_ROWS = [
  '.XXX...XXX.',
  'XXXXX.XXXXX',
  'XXXXXXXXXXX',
  'XXXXXXXXXXX',
  '.XXXXXXXXX.',
  '..XXXXXXX..',
  '...XXXXX...',
  '....XXX....',
  '.....X.....',
];

function PixelHeart() {
  const cells = [];
  HEART_ROWS.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      if (ch === 'X') {
        cells.push(
          <rect
            key={`${x}-${y}`}
            x={x + 0.12}
            y={y + 0.12}
            width="0.76"
            height="0.76"
            fill={y < 4 ? '#ff6a2b' : y < 7 ? '#f0481f' : '#d7321a'}
          />,
        );
      }
    });
  });
  return (
    <svg
      className="contactus-heart"
      viewBox={`0 0 ${HEART_ROWS[0].length} ${HEART_ROWS.length}`}
      aria-hidden="true"
    >
      {cells}
    </svg>
  );
}

// Copy text, with a fallback for browsers/webviews without the async clipboard API.
function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
    return navigator.clipboard.writeText(text);
  }
  return new Promise<void>((resolve, reject) => {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.readOnly = true;
      ta.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, text.length);
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      if (ok) resolve();
      else reject(new Error('copy failed'));
    } catch (err) {
      reject(err);
    }
  });
}

// Contact Us form (email, name and message, all required), sent via EmailJS.
// Styled with the `contactus-` classes in styles/contactus.css.
function ContactForm() {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !name || !message.trim()) return;
    setError('');
    setSending(true);

    const SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID || 'service_pdnr3tn';
    const TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID || 'template_jf7slh5';
    const PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY || 'DxfBe3RIl0GYV231B';

    try {
      const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: SERVICE_ID,
          template_id: TEMPLATE_ID,
          user_id: PUBLIC_KEY,
          template_params: { from_name: name, from_email: email, message },
        }),
      });
      if (response.ok) {
        setSubmitted(true);
      } else {
        setError('Could not send your message. Please try again.');
      }
    } catch {
      setError('Could not send your message. Please try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="contactus-box">
      <div className="contactus-heading">Contact Us</div>

      {submitted ? (
        <div className="contactus-success">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="#2EC4A0" aria-hidden="true">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
          </svg>
          <span>Thanks{name ? `, ${name}` : ''} — we'll get back to you soon.</span>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="contactus-form">
          {error && <div className="contactus-error">{error}</div>}

          <input
            type="text"
            required
            className="contactus-input"
            placeholder="Enter your Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <input
            type="email"
            required
            className="contactus-input"
            placeholder="Enter your Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <div className="contactus-chat-wrap">
            <input
              type="text"
              required
              className="contactus-chat-input"
              placeholder="Share your thoughts with us!"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
            <button type="submit" className="contactus-chat-send" disabled={sending} title="Send">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M4 12l1.41 1.41L11 7.83V20h2V7.83l5.58 5.59L20 12l-8-8-8 8z" />
              </svg>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default function ContactUs() {
  const canvasRef = useRef(null);
  const [emailCopied, setEmailCopied] = useState(false);
  const copiedTimer = useRef(0);

  const handleCopyEmail = () => {
    copyText(EMAIL)
      .then(() => {
        setEmailCopied(true);
        window.clearTimeout(copiedTimer.current);
        copiedTimer.current = window.setTimeout(() => setEmailCopied(false), 2000);
      })
      .catch(() => {});
  };

  useEffect(() => () => window.clearTimeout(copiedTimer.current), []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    return initStarCanvas(canvas, '.contactus-art');
  }, []);

  return (
    <div className="contactus-wrap" id="contactus">
      <section className="contactus-credits" aria-label="Credits">
        <ContactForm />

        <p className="contactus-credits-text">{COPYRIGHT_TEXT}</p>

        <ul className="contactus-socials">
          {SOCIALS.map((s) =>
            s.icon === 'email' ? (
              <li key={s.label} className="contactus-copy-item">
                <button
                  type="button"
                  className={emailCopied ? 'is-copied' : ''}
                  aria-label={emailCopied ? 'Email copied' : `Copy email address (${EMAIL})`}
                  title={`Copy ${EMAIL}`}
                  onClick={handleCopyEmail}
                >
                  {ICONS.email}
                  <span className="contactus-copied" aria-hidden="true">
                    Email Copied!
                  </span>
                </button>
              </li>
            ) : (
              <li key={s.label}>
                <a href={s.href} aria-label={s.label} target="_blank" rel="noreferrer">
                  {(ICONS as Record<string, any>)[s.icon]}
                </a>
              </li>
            )
          )}
        </ul>

        <p className="contactus-credits-text">
          Made with <PixelHeart /> by VIT Stellar
        </p>
      </section>

      <div className="contactus-art" id="contactus-banner">
        <div className="contactus-scene">
          <img
            src="/assets/footer/footer-background.webp"
            alt="Starry mountain background"
            className="contactus-bg"
            loading="lazy"
            decoding="async"
          />
          <img
            src="/assets/hero/stellar.webp"
            alt="STELLAR"
            className="contactus-word"
            loading="lazy"
            decoding="async"
          />
          <img
            src="/assets/footer/footer-foreground-new.webp"
            alt=""
            className="contactus-fg"
            loading="lazy"
            decoding="async"
            aria-hidden="true"
          />
          <div className="contactus-motion" aria-hidden="true">
            <canvas className="contactus-canvas" ref={canvasRef} />
          </div>
          <p className="contactus-tagline">Look Up. Think Beyond.</p>
        </div>
      </div>
    </div>
  );
}