'use client';

import React, { useEffect, useRef, useState } from 'react';
import { animate, createDraggable, createScope, createTimeline, utils } from 'animejs';
import { DOC_VERSIONS } from '@/lib/anime-site-data';
import {
  CodePenIcon,
  DocsIcon,
  EasingsIcon,
  GitHubIcon,
  HamburgerIcon,
  LearnIcon,
  SponsorHeartIcon,
} from './Icons';
import SponsorButton from './SponsorButton';

const HEADER_MEDIA_QUERIES = {
  minM: '(min-width: 900px)',
  isM: '(min-width: 900px) and (max-width: 1199px)',
  minL: '(min-width: 1200px)',
};

export default function SiteHeader() {
  const headerRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLElement>(null);
  const toggleBtnRef = useRef<HTMLButtonElement>(null);
  const [selectedDoc, setSelectedDoc] = useState(DOC_VERSIONS[0].value);
  const scopeRef = useRef<ReturnType<typeof createScope> | null>(null);

  useEffect(() => {
    const headerEl = headerRef.current;
    const menuEl = menuRef.current;
    const toggleBtn = toggleBtnRef.current;
    if (!headerEl || !menuEl || !toggleBtn) return;

    const scope = createScope({ mediaQueries: HEADER_MEDIA_QUERIES }).add((s) => {
      if (!s) return;

      s.add('preventDefault', (event: TouchEvent) => {
        if (!headerEl.contains(event.target as Node)) {
          event.preventDefault();
          s.methods.closeSiteMenu?.();
        }
      });

      s.add('preventScroll', () => {
        document.documentElement.style.overflow = 'hidden';
        document.body.style.position = 'fixed';
        document.body.style.top = `-${window.scrollY}px`;
        document.addEventListener('touchstart', s.methods.preventDefault as EventListener, {
          passive: false,
        });
      });

      s.add('allowScroll', () => {
        const top = document.body.style.top;
        document.removeEventListener('touchstart', s.methods.preventDefault as EventListener);
        document.documentElement.style.overflow = '';
        document.body.style.position = '';
        document.body.style.top = '';
        if (top) {
          window.scrollTo(0, parseInt(top || '0', 10) * -1);
        }
      });

      if (!s.matches.minL) {
        const rects = toggleBtn.querySelectorAll('rect');
        const rect1 = rects[0];
        const rect2 = rects[1];
        const { offsetWidth: w, offsetHeight: h } = menuEl;

        utils.set(menuEl, { width: w * 2, willChange: 'transform' });

        const iconTl = createTimeline({ defaults: { duration: 250 }, autoplay: false })
          .add(rect1, { rotate: ['45deg', '0deg'], y: [12, 8] }, 0)
          .add(rect2, { rotate: ['-45deg', '0deg'], y: [12, 14] }, 0)
          .add(headerEl, { '--overlay-opacity': [1, 0] }, 0);

        const draggable = createDraggable(menuEl, {
          container: [0, w * 2, h, w],
          x: { snap: w },
          y: false,
          velocityMultiplier: 4,
          minVelocity: 2,
          onUpdate: (d) => {
            iconTl.progress = d.progressX;
            const isOpen = d.progressX === 0;
            const isClosed = d.progressX === 1;
            menuEl.classList.toggle('is-active', isOpen);
            if (isOpen) s.methods.preventScroll?.();
            if (isClosed) s.methods.allowScroll?.();
          },
        });
        draggable.progressX = 1;
        s.data.draggable = draggable;
      }

      s.add('openSiteMenu', () => {
        if (s.matches.minL || menuEl.classList.contains('is-active') || !s.data.draggable) return;
        animate(s.data.draggable, {
          progressX: 0,
          ease: 'outElastic(.75, 1.25)',
          duration: 500,
        });
      });

      s.add('closeSiteMenu', () => {
        if (s.matches.minL || !menuEl.classList.contains('is-active') || !s.data.draggable) return;
        animate(s.data.draggable, {
          progressX: 1,
          ease: 'inOut(2.5)',
          duration: 250,
        });
      });

      s.add('toggleSiteMenu', () => {
        if (s.matches.minL) return;
        if (menuEl.classList.contains('is-active')) {
          s.methods.closeSiteMenu?.();
        } else {
          s.methods.openSiteMenu?.();
        }
      });

      return () => {
        menuEl.classList.remove('is-active');
        menuEl.style.width = '';
        menuEl.style.transform = '';
        menuEl.style.willChange = '';
        headerEl.style.removeProperty('--overlay-opacity');
        s.methods.allowScroll?.();
      };
    });

    scopeRef.current = scope;

    const handleDocClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const toggle = target.closest('#toggle-site-menu');
      if (toggle) {
        scope.methods.toggleSiteMenu?.();
        return;
      }
      if (!menuEl.contains(target)) {
        scope.methods.closeSiteMenu?.();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'g' && e.ctrlKey) {
        e.preventDefault();
        document.body.classList.toggle('show-grid');
      }
    };

    document.addEventListener('click', handleDocClick);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('click', handleDocClick);
      document.removeEventListener('keydown', handleKeyDown);
      scope.revert();
      scopeRef.current = null;
    };
  }, []);

  const handleVersionChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setSelectedDoc(val);
    if (val) {
      window.location.href = val;
    }
  };

  return (
    <header ref={headerRef} id="site-header" className="layout-container text-ui ui-overlay">
      <div id="site-header-content">
        <h1 className="heading-logo header-logo">
          <a href="#intro">
            <img
              src="/assets/images/anime-js-logo-v4.svg"
              alt="anime.js logo v4"
              width={580}
              height={118}
            />
            <span>Anime.js | JavaScript Animation Engine</span>
          </a>
          <label id="docs-versions" className="ui-select ui-input">
            <select
              className="ui-input"
              name="docs-versions"
              aria-label="Anime.js versions"
              value={selectedDoc}
              onChange={handleVersionChange}
            >
              {DOC_VERSIONS.map((v) => (
                <option key={v.value} value={v.value}>
                  {v.label}
                </option>
              ))}
            </select>
          </label>
        </h1>

        <nav ref={menuRef} id="site-menu" aria-label="Main navigation">
          <ul>
            <li>
              <a
                className="main-nav-link docs-link"
                data-id="docs"
                href="https://animejs.com/documentation"
                target="_blank"
                rel="noopener noreferrer"
                title="Documentation"
              >
                <DocsIcon />
                <span>Docs</span>
              </a>
            </li>
            <li>
              <a
                className="main-nav-link"
                href="https://animejs.com/easing-editor"
                target="_blank"
                rel="noopener noreferrer"
                title="Easing functions editor"
              >
                <EasingsIcon />
                <span>Easings</span>
              </a>
            </li>
            <li>
              <a
                className="main-nav-link"
                href="https://animejs.com/learn"
                target="_blank"
                rel="noopener noreferrer"
                title="Learn"
              >
                <LearnIcon />
                <span>Learn</span>
              </a>
            </li>
            <li>
              <a
                className="main-nav-link nav-link-retractable"
                href="https://codepen.io/collection/Poerqa?cursor=eyJwYWdlIjoxfQ==/"
                target="_blank"
                rel="noopener noreferrer"
                title="CodePen"
              >
                <CodePenIcon />
                <span>Examples</span>
              </a>
            </li>
            <li>
              <a
                className="main-nav-link nav-link-retractable"
                href="https://github.com/juliangarnier/anime"
                target="_blank"
                rel="noopener noreferrer"
                title="GitHub"
              >
                <GitHubIcon />
                <span>GitHub</span>
              </a>
            </li>
            <li>
              <SponsorButton>
                <a
                  href="https://github.com/sponsors/juliangarnier"
                  className="main-nav-link sponsor-button"
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Sponsor Julian Garnier on GitHub"
                >
                  <SponsorHeartIcon />
                  <span>Sponsor</span>
                </a>
              </SponsorButton>
            </li>
          </ul>
        </nav>

        <button
          ref={toggleBtnRef}
          id="toggle-site-menu"
          type="button"
          className="ui-input trigger-pane"
          title="Toggle site menu"
          aria-label="Toggle site menu"
        >
          <HamburgerIcon />
        </button>
      </div>
    </header>
  );
}
