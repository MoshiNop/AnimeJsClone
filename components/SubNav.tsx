'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import hljs from 'highlight.js/lib/core';
import javascript from 'highlight.js/lib/languages/javascript';
import { animate, createTimeline, stagger, utils } from 'animejs';
import {
  CORE_KEPT_MODULES,
  GITHUB_SPONSORS,
  MODULE_CHART_BARS,
  MODULE_LIST_ITEMS,
  SUB_NAV_CODE_CARDS,
} from '@/lib/anime-site-data';
import { calculateBundleSizes, getInitialsMonogram } from '@/lib/timeline-math';
import CopyButton from './CopyButton';
import SponsorButton from './SponsorButton';

hljs.registerLanguage('javascript', javascript);

function GitHubSponsorAvatar({
  name,
  url,
  avatar,
}: {
  name: string;
  url: string;
  avatar: string;
}) {
  const [src, setSrc] = useState(avatar);

  const handleError = () => {
    const initials = getInitialsMonogram(name);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="32" fill="#2e2c2a"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#dedad6" font-family="sans-serif" font-size="22" font-weight="600">${initials}</text></svg>`;
    const dataUri = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
    if (src !== dataUri) {
      setSrc(dataUri);
    }
  };

  return (
    <a className="sponsor" href={url} target="_blank" rel="noopener noreferrer">
      <figure>
        <img
          src={src}
          alt={name}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={handleError}
        />
      </figure>
      <span>{name}</span>
    </a>
  );
}

export default function SubNav() {
  const fundingRef = useRef<HTMLDivElement>(null);
  const percentsRef = useRef<HTMLSpanElement>(null);
  const fundingBarRef = useRef<HTMLDivElement>(null);
  const sponsorsListRef = useRef<HTMLDivElement>(null);

  const bundleSummary = useMemo(
    () => calculateBundleSizes(MODULE_CHART_BARS, CORE_KEPT_MODULES),
    []
  );

  const highlightedCards = useMemo(() => {
    return SUB_NAV_CODE_CARDS.map((card) => ({
      ...card,
      highlightedHtml: hljs.highlight(card.code, { language: 'javascript' }).value,
    }));
  }, []);

  const displayedSponsors = useMemo(() => GITHUB_SPONSORS.slice(0, 50), []);
  const targetPercent = Math.round(((GITHUB_SPONSORS.length / 500) * 100) * 10) / 10;

  useEffect(() => {
    const chartBar = fundingBarRef.current;
    const percentsEl = percentsRef.current;
    const listEl = sponsorsListRef.current;
    if (!chartBar || !percentsEl || !listEl) return;

    const tl = createTimeline()
      .add(chartBar, { width: { from: '0%' } })
      .add(percentsEl, { innerHTML: { from: '0%' }, modifier: utils.round(0) }, 0)
      .add(
        listEl.querySelectorAll('.sponsor'),
        {
          opacity: { to: [0, 1], duration: 1500, ease: 'linear' },
          scale: [{ from: 0.9, to: 1.2, duration: 250 }, { to: 1 }],
          delay: stagger(1),
        },
        0
      )
      .init();

    return () => {
      tl.revert();
    };
  }, []);

  return (
    <div className="sub-nav">
      <div className="home-progress-card">
        <div className="scroll-bar">
          <div className="scroll-cursor"></div>
          <div className="scroll-cursor-ghost scroll-cursor"></div>
        </div>
      </div>

      {highlightedCards.map((card) => (
        <pre key={card.card} data-card={card.card}>
          <code
            className="hljs language-javascript"
            dangerouslySetInnerHTML={{ __html: card.highlightedHtml }}
          />
          <CopyButton text={card.code} />
        </pre>
      ))}

      <div
        className="modules-sizes section-card formatted-text"
        data-card="modules"
        data-enter-offset="-=50lvh"
        data-leave-offset="-=150lvh"
      >
        <div className="box-heading">
          <h3>Bundle size</h3>
          <div className="modules-bundle-size">
            <span className="size">{bundleSummary.totalKb.toFixed(2)}</span> KB
          </div>
        </div>
        <div className="modules-sizes-chart chart">
          {bundleSummary.barsWithPercent.map((bar) => (
            <div
              key={bar.className}
              data-size={bar.size.toFixed(2)}
              className={`chart-bar ${bar.className} ${bar.colorClass}`}
              style={{ width: `${bar.widthPercent}%` }}
            />
          ))}
        </div>
        <ul className="modules-list">
          {MODULE_LIST_ITEMS.map((item) => (
            <li key={item.name}>
              <span className={`label-dot ${item.colorClass}`}></span>
              {item.name} <span className="size">{item.sizeText}</span>
            </li>
          ))}
        </ul>
      </div>

      <div
        className="funding-level-box section-card formatted-text"
        data-card="sponsors"
        data-enter-offset="-=50lvh"
        data-leave-offset="-=50lvh"
      >
        <div ref={fundingRef} className="funding-level-el" data-path="github-sponsors">
          <div className="box-heading">
            <h3>Funding goal</h3>
            <div className="funding-level-status">
              <span ref={percentsRef} className="percents">
                {targetPercent}%
              </span>
            </div>
          </div>
          <div className="chart">
            <div
              ref={fundingBarRef}
              style={{ width: `${targetPercent}%` }}
              className="chart-bar color-red"
            />
          </div>
          <div ref={sponsorsListRef} className="sponsors-list">
            {displayedSponsors.map((s) => (
              <GitHubSponsorAvatar
                key={s.href}
                name={s.name}
                url={s.href}
                avatar={s.imgSrc}
              />
            ))}
          </div>
          <p>
            Support the project,{' '}
            <SponsorButton>
              <a
                href="https://github.com/sponsors/juliangarnier"
                target="_blank"
                rel="noopener noreferrer"
              >
                become a sponsor
              </a>
            </SponsorButton>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
