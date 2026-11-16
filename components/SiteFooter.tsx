'use client';

import React, { useRef, useState } from 'react';
import { validateEmail } from '@/lib/timeline-math';

export default function SiteFooter() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'pending' | 'success' | 'error'>('idle');
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validateEmail(email)) {
      setStatus('error');
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => setStatus('idle'), 20000);
      return;
    }

    setStatus('pending');
    try {
      const res = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      if (res.ok) {
        setStatus('success');
      } else {
        throw new Error('Subscription request failed');
      }
    } catch {
      setStatus('error');
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => setStatus('idle'), 20000);
    }
  };

  return (
    <footer id="site-footer" className="layout-container text-ui" data-color="fg">
      <div id="site-footer-content">
        <div className="footer-row">
          <div className="footer-block footer-block-sponsors">
            <h6 className="links-list-heading">Sponsors</h6>
            <div id="carbon-responsive" className="carbon-ad" />
            <ul className="links-list">
              <li>
                <a
                  className="sponsor"
                  href="https://github.com/sponsors/juliangarnier"
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Become a sponsor"
                  data-url-params=""
                  data-url-params-docs=""
                >
                  <img
                    src="/assets/images/sponsors/sponsor-placeholder.svg"
                    alt="Become a sponsor"
                    width={100}
                    height={100}
                    loading="lazy"
                  />
                  <span>Become a sponsor</span>
                </a>
              </li>
            </ul>
          </div>

          <div className="footer-block footer-block-links">
            <div className="footer-block">
              <h6 className="links-list-heading">Site</h6>
              <ul className="links-list">
                <li>
                  <a href="#intro" title="Home">
                    Home
                  </a>
                </li>
                <li>
                  <a href="https://animejs.com/documentation" target="_blank" rel="noopener noreferrer" title="Documentation">
                    Documentation
                  </a>
                </li>
                <li>
                  <a href="https://animejs.com/easing-editor" target="_blank" rel="noopener noreferrer" title="Easing functions editor">
                    Easings editor
                  </a>
                </li>
                <li>
                  <a href="https://animejs.com/learn" target="_blank" rel="noopener noreferrer" title="Learn">
                    Learn
                  </a>
                </li>
              </ul>
            </div>

            <div className="footer-block">
              <h6 className="links-list-heading">Socials</h6>
              <ul className="links-list">
                <li>
                  <a target="_blank" rel="noopener noreferrer" href="https://x.com/juliangarnier">
                    X / Twitter
                  </a>
                </li>
                <li>
                  <a target="_blank" rel="noopener noreferrer" href="https://bsky.app/profile/animejs.com">
                    Bluesky
                  </a>
                </li>
                <li>
                  <a target="_blank" rel="noopener noreferrer" href="https://github.com/juliangarnier/anime">
                    GitHub
                  </a>
                </li>
                <li>
                  <a target="_blank" rel="noopener noreferrer" href="https://codepen.io/collection/Poerqa">
                    CodePen
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="footer-row">
          <div className="footer-block footer-logo-block">
            <div className="heading-logo footer-logo">
              <a href="#intro">
                <img
                  src="/assets/images/anime-js-logo-v4.svg"
                  alt="anime.js logo v4"
                  width={580}
                  height={118}
                />
                <span>Anime.js | JavaScript Animation Engine</span>
              </a>
            </div>
            <div className="footer-copyright">
              &copy; 2026{' '}
              <a href="https://juliangarnier.com" target="_blank" rel="noopener noreferrer">
                Julian Garnier
              </a>
            </div>
          </div>

          <div className="footer-block">
            <h6 className="links-list-heading">Stay in the loop</h6>
            <div className="email-signup-form">
              <form
                onSubmit={handleSubmit}
                className={status === 'pending' ? 'is-pending' : undefined}
              >
                <div
                  id="form-fields"
                  className={`email-signup-fields${status === 'idle' || status === 'pending' ? ' is-active' : ''}`}
                >
                  <input
                    className="email-signup-field email-signup-input"
                    type="email"
                    name="email"
                    placeholder="Enter your email"
                    aria-label="Email address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                  <input
                    className="email-signup-field email-signup-submit text-ui"
                    type="submit"
                    value="Subscribe"
                  />
                </div>

                <div
                  id="success-message"
                  className={`email-signup-alert email-signup-success${status === 'success' ? ' is-active' : ''}`}
                >
                  <p>Thanks! Check your inbox to confirm your subscription.</p>
                </div>

                <div
                  id="error-message"
                  className={`email-signup-alert email-signup-error${status === 'error' ? ' is-active' : ''}`}
                >
                  <p>
                    Something went wrong. Please try again later or email me directly at{' '}
                    <a href="mailto:julian@animejs.com">julian@animejs.com</a>
                  </p>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
