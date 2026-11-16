import React from 'react';
import SiteHeader from './SiteHeader';
import FeatureSections from './FeatureSections';
import SubNav from './SubNav';
import SiteFooter from './SiteFooter';
import EngineStage from './EngineStage';

export default function AnimeHomePage() {
  return (
    <div className="page">
      <SiteHeader />
      <main id="home" className="layout-container">
        <FeatureSections />
        <SubNav />
      </main>
      <SiteFooter />
      <EngineStage />
    </div>
  );
}
