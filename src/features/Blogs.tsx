import React, { useState, useRef, useEffect } from 'react';
import Icon from '@/components/ui/Icon';
import { Blogs } from '@/content/blogs';

function BlogsSection() {
  const items: any[] = Blogs.items;
  const total = items.length;

  const [active, setActive] = useState(0);
  const [expanded, setExpanded] = useState(null);

  const touchStartX = useRef(null);
  const touchDeltaX = useRef(0);
  const sectionRef = useRef(null);
  const [isVisible, setIsVisible] = useState(false);

  // Only autoplay while the section is actually on screen.
  useEffect(() => {
    const el = sectionRef.current;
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

  // Auto-advance every 10s; loops back to the first post after the last.
  // Depending on `active` restarts the timer after any manual navigation.
  useEffect(() => {
    if (!isVisible || total <= 1 || expanded !== null) return;
    const id = setInterval(() => setActive((prev) => (prev + 1) % total), 10000);
    return () => clearInterval(id);
  }, [total, isVisible, expanded, active]);

  // Collapse an opened post when the slide changes, and on Escape.
  useEffect(() => { setExpanded(null); }, [active]);

  useEffect(() => {
    if (expanded === null) return;
    const onKeyDown = (e) => { if (e.key === "Escape") setExpanded(null); };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [expanded]);

  const goTo = (i) => setActive(Math.min(Math.max(i, 0), total - 1));
  const step = (dir) => goTo(active + dir);

  const getDescription = (post) =>
    post.description || (post.body || "").split("\n").filter(Boolean)[0] || "";

  const handleTouchStart = (e) => {
    // Don't treat scrolling the opened blog text as a swipe between slides.
    if (e.target.closest && e.target.closest('.bp-row-full')) {
      touchStartX.current = null;
      return;
    }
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
    <div className="bp-wrapper" id="blogs" ref={sectionRef}>
      <div className="bp-shell">
        <div className="bp-heading-row">
          <h2 className="bp-heading">BLOGS</h2>
        </div>
      </div>

      <div
        className="bp-stage"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div
          className="bp-track"
          style={{
            transform: `translateX(calc(var(--bp-peek) - ${active} * (var(--bp-slide-w) + var(--bp-gap))))`,
          }}
        >
          {items.map((post, i) => (
            <article
              className={`bp-row${i === active ? " is-active" : ""}${expanded === i ? " is-expanded" : ""}`}
              key={post.title}
              aria-hidden={i !== active}
              onClick={() => { if (i !== active) goTo(i); }}
            >
              <div className="bp-row-content">
                <div className="bp-row-text">
                  <h3 className="bp-row-title">{post.title}</h3>
                  {expanded === i ? (
                    <div className="bp-row-full">
                      {(post.body || "").split("\n").filter(Boolean).map((para, k) => (
                        <p key={k}>{para}</p>
                      ))}
                    </div>
                  ) : (
                    <p className="bp-row-desc">{getDescription(post)}</p>
                  )}
                </div>

                <div className="bp-row-meta">
                  {post.author && (
                    <span className="bp-row-meta-item">
                      <Icon name="person" className="bp-row-meta-icon" />
                      By {post.author}
                    </span>
                  )}
                  {post.date && (
                    <>
                      {post.author && <span className="bp-row-divider" />}
                      <span className="bp-row-meta-item">
                        <Icon name="calendar_today" className="bp-row-meta-icon" />
                        {post.date}
                      </span>
                    </>
                  )}
                  {(post.author || post.date) && <span className="bp-row-divider" />}
                  <button
                    type="button"
                    className="bp-row-readmore"
                    tabIndex={i === active ? 0 : -1}
                    aria-expanded={expanded === i}
                    onClick={() => {
                      if (i === active) setExpanded(expanded === i ? null : i);
                    }}
                  >
                    {expanded === i ? "Show less" : "Read more"}
                    <Icon
                      name={expanded === i ? "south_west" : "north_east"}
                      className="bp-row-readmore-icon"
                    />
                  </button>
                </div>
              </div>

              <div
                className="bp-row-media"
                style={!post.image ? { background: `radial-gradient(120% 120% at 20% 15%, ${post.accent}55, #14141a 70%)` } : undefined}
              >
                {post.image ? (
                  <img src={post.image} alt={post.title} className="bp-row-img" />
                ) : (
                  <Icon name={post.icon} className="bp-row-fallback-icon" />
                )}
              </div>
            </article>
          ))}
        </div>
      </div>

      {total > 1 && (
        <div className="bp-nav">
          <button
            type="button"
            className="bp-nav-btn"
            onClick={() => step(-1)}
            disabled={active === 0}
            aria-label="Previous post"
          >
            <Icon name="arrow_back" />
          </button>

          <div className="bp-dots" role="tablist" aria-label="Blog posts">
            {items.map((post, i) => (
              <button
                type="button"
                key={post.title}
                className={`bp-dot${i === active ? " is-active" : ""}`}
                role="tab"
                aria-selected={i === active}
                aria-label={`Go to ${post.title}`}
                onClick={() => goTo(i)}
              />
            ))}
          </div>

          <button
            type="button"
            className="bp-nav-btn"
            onClick={() => step(1)}
            disabled={active === total - 1}
            aria-label="Next post"
          >
            <Icon name="arrow_forward" />
          </button>
        </div>
      )}
    </div>
  );
}

export default BlogsSection;