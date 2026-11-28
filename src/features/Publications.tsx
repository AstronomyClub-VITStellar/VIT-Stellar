import React, { useState, useRef, useEffect } from 'react';
import Icon from '@/components/ui/Icon';
import { Publications } from '@/content/publications';

// Desktop: scroll-linked split layout. The right-hand banner and the left-hand
// details swap to the next publication as the section scrolls through the
// viewport — the section's own height controls how much scroll each
// publication "owns" before the next one takes over.
function PublicationsSticky({ items }) {
  const total = items.length;
  const sectionRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [trackOffset, setTrackOffset] = useState(0);

  // Each card is shorter than the viewport on purpose, so the next card's
  // rounded top edge peeks in below the current one, with a real gap between.
  const CARD_HEIGHT = 500;
  const CARD_GAP = 32;
  const STEP = CARD_HEIGHT + CARD_GAP;

  useEffect(() => {
    let rafId;
    let lastIndex = -1;

    const tick = () => {
      const el = sectionRef.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        const scrollable = rect.height - window.innerHeight;
        if (scrollable > 0) {
          const progress = Math.min(1, Math.max(0, -rect.top / scrollable));
          const rawOffset = Math.min(total - 1, progress * total);
          setTrackOffset(rawOffset);

          const idx = Math.min(total - 1, Math.round(rawOffset));
          if (idx !== lastIndex) {
            lastIndex = idx;
            setActiveIndex(idx);
          }
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [total]);

  const goTo = (i) => {
    const el = sectionRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const scrollTop = window.scrollY || window.pageYOffset;
    const sectionTop = rect.top + scrollTop;
    const scrollable = rect.height - window.innerHeight;
    const target = sectionTop + (scrollable * (i + 0.5)) / total;
    window.scrollTo({ top: target, behavior: "smooth" });
  };

  return (
    <div
      className="pub-sticky-desktop"
      ref={sectionRef}
      style={{ "--pub-steps": total } as React.CSSProperties}
    >
      <div className="pub-sticky-view">
        <div className="pub-sticky-left">
          <h2 className="pub-heading pub-heading-left">PUBLICATIONS</h2>

          {/* Each item owns its own collapsible detail slot, directly below
              its heading. Opening it grows real layout height, so every
              heading beneath it is pushed down as it opens/closes — and the
              connector always drops from that specific heading. */}
          <ul className="pub-nav-list">
            {items.map((p, i) => {
              const isActive = i === activeIndex;
              return (
                <li
                  key={p.title + i}
                  className={"pub-nav-item" + (isActive ? " is-active" : "")}
                >
                  <div className="pub-nav-row" onClick={() => goTo(i)}>
                    <Icon name="arrow_forward" className="pub-nav-marker" />
                    {p.title}
                  </div>

                  <div className={"pub-detail-collapse" + (isActive ? " is-open" : "")}>
                    <div className="pub-detail-collapse-inner">
                      <span className="pub-connector-line" />
                      <span className="pub-connector-dot" />
                      <div className="pub-detail-slide">
                        <div className="pub-detail-text">
                          {p.author && <p className="pub-detail-author">By {p.author}</p>}
                          {p.desc && <p className="pub-detail-desc">{p.desc}</p>}
                        </div>
                        {p.file && (
                          <a
                            href={p.file}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="pub-detail-open-btn"
                            aria-label={`Read ${p.title}`}
                          >
                            <Icon name="north_east" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="pub-sticky-right">
          <div
            className="pub-banner-track"
            style={{ transform: `translateY(${-trackOffset * STEP}px)` }}
          >
            {items.map((p, i) => (
              <div
                key={p.title + i}
                className="pub-banner-card"
                style={{ height: CARD_HEIGHT }}
              >
                {p.image ? (
                  <img src={p.image} alt={p.title} />
                ) : (
                  <Icon name={p.icon} className="pub-card-thumb-icon" />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function PublicationsSection() {
  const items = Publications.items;
  const total = items.length;

  const [active, setActive] = useState(0);
  const [isVisible, setIsVisible] = useState(false);

  const mobileRef = useRef(null);
  const touchStartX = useRef(null);
  const touchDeltaX = useRef(0);

  const goTo = (i) => setActive(Math.min(Math.max(i, 0), total - 1));
  const step = (dir) => goTo(active + dir);

  // Only autoplay while the mobile slider is actually on screen.
  // (It is display:none on desktop, so it never intersects there.)
  useEffect(() => {
    const el = mobileRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting),
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Auto-advance every 10s, looping back to the first publication.
  // Depending on `active` restarts the timer after any manual navigation.
  useEffect(() => {
    if (!isVisible || total <= 1) return;
    const id = setInterval(() => setActive((prev) => (prev + 1) % total), 10000);
    return () => clearInterval(id);
  }, [total, isVisible, active]);

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
    touchDeltaX.current = 0;
  };
  const handleTouchMove = (e) => {
    if (touchStartX.current === null) return;
    touchDeltaX.current = e.touches[0].clientX - touchStartX.current;
  };
  const handleTouchEnd = () => {
    const SWIPE_THRESHOLD = 40;
    if (touchDeltaX.current <= -SWIPE_THRESHOLD) step(1);
    else if (touchDeltaX.current >= SWIPE_THRESHOLD) step(-1);
    touchStartX.current = null;
    touchDeltaX.current = 0;
  };

  return (
    <div className="pub-wrapper" id="publications">
      <PublicationsSticky items={items} />

      <div className="pub-mobile-fallback" ref={mobileRef}>
        <h2 className="pub-heading">PUBLICATIONS</h2>

        <div
          className="pub-m-stage"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          <div
            className="pub-m-track"
            style={{
              transform: `translateX(calc(var(--pm-peek) - ${active} * (var(--pm-slide-w) + var(--pm-gap))))`,
            }}
          >
            {items.map((p, i) => (
              <article
                className={`pub-m-card${i === active ? " is-active" : ""}`}
                key={p.title + i}
                aria-hidden={i !== active}
                onClick={() => { if (i !== active) goTo(i); }}
              >
                <div
                  className="pub-m-media"
                  style={!p.image ? { background: `radial-gradient(120% 120% at 20% 15%, ${(p as any).accent}55, #14141a 70%)` } : undefined}
                >
                  {p.image ? (
                    <img src={p.image} alt={p.title} className="pub-m-img" />
                  ) : (
                    <Icon name={(p as any).icon} className="pub-m-fallback-icon" />
                  )}
                </div>

                <div className="pub-m-content">
                  <div className="pub-m-text">
                    <h3 className="pub-m-title">{p.title}</h3>
                    {p.desc && <p className="pub-m-desc">{p.desc}</p>}
                  </div>

                  <div className="pub-m-meta">
                    {(p as any).author && (
                      <span className="pub-m-meta-item">
                        <Icon name="person" className="pub-m-meta-icon" />
                        By {(p as any).author}
                      </span>
                    )}
                    {(p as any).author && p.file && <span className="pub-m-divider" />}
                    {p.file && (
                      <a
                        href={p.file}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="pub-m-readmore"
                        tabIndex={i === active ? 0 : -1}
                        aria-label={`Open ${p.title} in a new tab`}
                      >
                        Read more
                        <Icon name="north_east" className="pub-m-readmore-icon" />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>

        {total > 1 && (
          <div className="pub-m-nav">
            <button
              type="button"
              className="pub-m-nav-btn"
              onClick={() => step(-1)}
              disabled={active === 0}
              aria-label="Previous publication"
            >
              <Icon name="arrow_back" />
            </button>

            <div className="pub-m-dots" role="tablist" aria-label="Publications">
              {items.map((p, i) => (
                <button
                  type="button"
                  key={p.title + i}
                  className={`pub-m-dot${i === active ? " is-active" : ""}`}
                  role="tab"
                  aria-selected={i === active}
                  aria-label={`Go to ${p.title}`}
                  onClick={() => goTo(i)}
                />
              ))}
            </div>

            <button
              type="button"
              className="pub-m-nav-btn"
              onClick={() => step(1)}
              disabled={active === total - 1}
              aria-label="Next publication"
            >
              <Icon name="arrow_forward" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default PublicationsSection;