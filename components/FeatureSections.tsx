import React from 'react';
import {
  FEATURE_SECTIONS,
  GET_STARTED_LINKS,
  NPM_INSTALL_COMMAND,
} from '@/lib/anime-site-data';
import CopyButton from './CopyButton';
import { ArrowDownIcon, ArrowRightIcon } from './Icons';
import SponsorsList from './SponsorsList';

export default function FeatureSections() {
  return (
    <>
      <section id="intro" data-chapter="intro" data-label="HEADING">
        <div className="section formatted-text">
          <div className="section-content">
            <div className="section-text section-text-short">
              <h2>
                All-in-one <br />
                animation <br />
                engine<span className="animation-engine red-dot">.</span>
              </h2>
              <p>
                A fast and flexible JavaScript <br />
                library to animate{' '}
                <span className="animate-anything-wrapper">
                  <span className="animate-anything">the web</span>
                  <span className="animate-anything-dot">.</span>
                </span>
              </p>
              <p></p>
            </div>

            <div className="fixed-container heading-links">
              <div className="layout-container">
                <div className="ui-group">
                  <pre className="npm-install">
                    <code>
                      {NPM_INSTALL_COMMAND}
                      <CopyButton text={NPM_INSTALL_COMMAND} />
                    </code>
                  </pre>
                  <button
                    type="button"
                    className="learn-more ui-input ui-button text-ui"
                  >
                    Learn more <ArrowDownIcon />
                    <ArrowDownIcon />
                  </button>
                </div>

                <div className="heading-sponsors formatted-text">
                  <span className="text-xxs">Sponsored by</span>
                  <SponsorsList path="platinum-sponsors" />
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="section-spacer"></div>
        <div className="section-spacer"></div>
      </section>

      <section
        id="toolbox"
        className="section-container section-light"
        data-chapter="toolbox"
        data-label="TOOLBOX"
        data-enter-offset="-=100lvh"
        data-leave-offset="-=10lvh"
      >
        <div className="section fixed-section">
          <div className="section-content">
            <div className="section-text formatted-text section-text-short">
              <h2 className="section-heading text-xxl">
                The complete <br />
                animator&apos;s toolbox
              </h2>
              <p className="section-sub-heading">
                Break free from browser limitations and animate anything on the web with a single API.
              </p>
            </div>
            <div className="toolbox-labels-container layout-container">
              <div className="toolbox-labels">
                <ul className="toolbox-labels-left"></ul>
                <ul className="toolbox-labels-right"></ul>
              </div>
            </div>
          </div>
        </div>
        <div className="section-spacer"></div>
        <div className="section-spacer"></div>
        <div className="section-spacer"></div>
        <div className="section-spacer"></div>
      </section>

      <section id="features-gallery" data-label="FEATURES">
        {FEATURE_SECTIONS.map((feature) => (
          <section
            key={feature.id}
            id={feature.id}
            className={`section feature-section formatted-text ${feature.colorClass}`}
            data-chapter={feature.chapter}
            data-demo={feature.demoId}
          >
            <div className="section-content">
              <div className="section-text">
                <div className="section-text-heading">
                  <h2>
                    {feature.titleHasBr ? (
                      <>
                        Runs like <br />
                        clockwork
                      </>
                    ) : (
                      feature.title
                    )}
                  </h2>
                  <p>{feature.description}</p>
                </div>
                <ul className="feature-links">
                  {feature.links.map((link, idx) => (
                    <li key={`${feature.id}-link-${idx}`}>
                      <a
                        className="text-ui"
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <ArrowRightIcon />
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="feature-section-demo-wrapper">
                {feature.id === 'draggable' ? (
                  <div id="draggable-demo" className="feature-section-demo">
                    <div className="draggable-container">
                      <div className="draggable"></div>
                    </div>
                  </div>
                ) : (
                  <div className="feature-section-demo fixed-section"></div>
                )}
              </div>
            </div>
          </section>
        ))}
        <div className="section-spacer"></div>
      </section>

      <section
        id="modules"
        className="section-container section-light"
        data-chapter="modules"
        data-label="MODULES"
        data-enter-offset="+=10lvh"
        data-leave-offset="-=75lvh"
      >
        <section className="section fixed-section">
          <div className="section-content">
            <div className="section-text formatted-text section-text-short">
              <h2 className="section-heading text-xxl">
                A lightweight <br />
                and modular API
              </h2>
              <p className="section-sub-heading">
                Keep your bundle size small by only importing the parts you need.
              </p>
            </div>
          </div>
        </section>
        <div className="section-spacer"></div>
        <div className="section-spacer"></div>
        <div className="section-spacer"></div>
        <div className="section-spacer"></div>
        <div className="section-spacer"></div>
      </section>

      <section id="sponsors" className="section formatted-text" data-chapter="sponsors" data-label="SPONSORS">
        <div className="section-content">
          <div className="section-text">
            <h2>Our sponsors</h2>
            <p>
              Anime.js is 100% free and is only made possible with the help of our sponsors.
            </p>
            <div className="company-sponsors-list">
              <SponsorsList path="platinum-sponsors" size="large" boxed />
            </div>
            <div className="company-sponsors-list">
              <SponsorsList path="silver-sponsors" size="small" boxed />
            </div>
            <ul className="feature-links">
              <li>
                <a
                  className="text-ui"
                  href="https://github.com/sponsors/juliangarnier"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ArrowRightIcon />
                  Become a sponsor
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="section-spacer"></div>
        <div className="section-spacer"></div>
      </section>

      <section id="get-started" data-chapter="get-started" data-label="GET_STARTED">
        <div className="section-spacer"></div>
        <section className="section formatted-text">
          <div className="section-content section-centered">
            <div className="section-text section-centered">
              <h2 className="text-xxxl">Start animating</h2>
              <p>Get started quickly with our in-depth documentation.</p>
            </div>
            <ul className="links-list links-list-boxed links-list-grid text-ui">
              {GET_STARTED_LINKS.map((item) => (
                <li key={item.label}>
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span className="label-dot"></span>
                    {item.label}
                    <ArrowRightIcon />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </section>
    </>
  );
}
