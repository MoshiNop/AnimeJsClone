export interface FeatureLinkItem {
  label: string;
  href: string;
}

export interface FeatureSectionSpec {
  id: string;
  chapter: string;
  demoId: string;
  colorClass: string;
  title: string;
  titleHasBr?: boolean;
  description: string;
  links: FeatureLinkItem[];
  code: string;
}

export interface ModuleChartBarSpec {
  className: string;
  colorClass: string;
  size: number;
}

export interface ModuleListItemSpec {
  name: string;
  colorClass: string;
  sizeText: string;
}

export interface SponsorItem {
  name: string;
  title: string;
  href: string;
  imgSrc: string;
  alt: string;
}

export interface DocGridLink {
  label: string;
  href: string;
}

export const DOC_VERSIONS = [
  { label: '4.0.0', value: 'https://animejs.com/documentation' },
  { label: '3.2.2', value: 'https://animejs.com/v3/documentation' },
  { label: '2.1.0', value: 'https://animejs.com/v2/documentation' },
];

export const HERO_CYCLING_WORDS = ['HTML', 'WebGL', 'CSS', 'Canvas 2D', 'SVG', 'anything'];

export const NPM_INSTALL_COMMAND = 'npm i animejs';

export const FEATURE_SECTIONS: FeatureSectionSpec[] = [
  {
    id: 'intuitive',
    chapter: 'intuitive',
    demoId: 'intuitive',
    colorClass: 'color-getting-started',
    title: 'Intuitive API',
    description: 'Animate faster with an easy-to-use, yet powerful animation API.',
    links: [
      { label: 'Per property parameters', href: 'https://animejs.com/documentation/animation/tween-parameters/composition' },
      { label: 'Flexible keyframes system', href: 'https://animejs.com/documentation/animation/tween-parameters/composition' },
      { label: 'Built-in easings', href: 'https://animejs.com/documentation/animation/tween-parameters/composition' },
    ],
    code: `animate('.square', {
  rotate: 90,
  loop: true,
  ease: 'inOutExpo',
});`,
  },
  {
    id: 'composition',
    chapter: 'composition',
    demoId: 'composition',
    colorClass: 'color-animation',
    title: 'Enhanced transforms',
    description: 'Smoothly blend individual CSS transform properties with a versatile composition API.',
    links: [
      { label: 'Individual CSS Transforms', href: 'https://animejs.com/documentation/animation/animatable-properties/css-transforms' },
      { label: 'Function based values', href: 'https://animejs.com/documentation/animation/tween-value-types/function-based' },
      { label: 'Blend composition', href: 'https://animejs.com/documentation/animation/tween-parameters/composition' },
    ],
    code: `animate('.shape', {
  x: random(-100, 100),
  y: random(-100, 100),
  rotate: random(-180, 180),
  duration: random(500, 1000),
  composition: 'blend',
});`,
  },
  {
    id: 'scroll',
    chapter: 'scroll',
    demoId: 'scroll',
    colorClass: 'color-turquoise',
    title: 'Scroll Observer',
    description: 'Synchronise and trigger animations on scroll with the Scroll Observer API.',
    links: [
      { label: 'Multiple synchronisation modes', href: 'https://animejs.com/documentation/events/onscroll/scrollobserver-synchronisation-modes' },
      { label: 'Advanced thresholds', href: 'https://animejs.com/documentation/events/onscroll/scrollobserver-thresholds' },
      { label: 'Complete set of callbacks', href: 'https://animejs.com/documentation/events/onscroll/scrollobserver-callbacks' },
    ],
    code: `animate(createDrawable('path'), {
  draw: ['0 0', '0 1', '1 1'],
  delay: stagger(40),
  ease: 'inOut(3)',
  autoplay: onScroll({ sync: true }),
});`,
  },
  {
    id: 'staggering',
    chapter: 'staggering',
    demoId: 'staggering',
    colorClass: 'color-utils',
    title: 'Advanced staggering',
    description: 'Create stunning effects in seconds with the built-in Stagger utility function.',
    links: [
      { label: 'Time staggering', href: 'https://animejs.com/documentation/stagger/time-staggering' },
      { label: 'Values staggering', href: 'https://animejs.com/documentation/stagger/values-staggering' },
      { label: 'Timeline positions staggering', href: 'https://animejs.com/documentation/stagger/timeline-positions-staggering' },
    ],
    code: `const options = {
  grid: [13, 13],
  from: 'center',
};

createTimeline()
  .add('.dot', {
    scale: stagger([1.1, .75], options),
    ease: 'inOutQuad',
  }, stagger(200, options));`,
  },
  {
    id: 'svgUtils',
    chapter: 'svgUtils',
    demoId: 'svgUtils',
    colorClass: 'color-svg',
    title: 'SVG toolset',
    description: 'Morph shapes, follow motion paths, and draw lines easily with the built-in SVG utilities.',
    links: [
      { label: 'Shape morphing', href: 'https://animejs.com/documentation/svg/morphto' },
      { label: 'Line drawing', href: 'https://animejs.com/documentation/svg/createdrawable' },
      { label: 'Motion path', href: 'https://animejs.com/documentation/svg/createmotionpath' },
    ],
    code: `animate('.car', {
  ...createMotionPath('.circuit'),
});

animate(createDrawable('.circuit'), {
  draw: '0 1',
});

animate('.circuit-a', {
  d: morphTo('.circuit-b'),
});`,
  },
  {
    id: 'draggable',
    chapter: 'draggable',
    demoId: 'draggable',
    colorClass: 'color-draggable',
    title: 'Springs and draggable',
    description: 'Drag, snap, flick and throw HTML elements with the fully-featured Draggable API.',
    links: [
      { label: 'Versatile settings', href: 'https://animejs.com/documentation/draggable/draggable-settings' },
      { label: 'Comprehensive callbacks', href: 'https://animejs.com/documentation/draggable/draggable-callbacks' },
      { label: 'Useful methods', href: 'https://animejs.com/documentation/draggable/draggable-methods' },
    ],
    code: `createDraggable('.circle', {
  releaseEase: createSpring({
    stiffness: 120,
    damping: 6,
  })
});`,
  },
  {
    id: 'clockwork',
    chapter: 'clockwork',
    demoId: 'clockwork',
    colorClass: 'color-timeline',
    title: 'Runs like clockwork',
    titleHasBr: true,
    description: 'Orchestrate animation sequences and keep callbacks in sync with the powerful Timeline API.',
    links: [
      { label: 'Synchronise animations', href: 'https://animejs.com/documentation/timeline/add-animations' },
      { label: 'Advanced time positions', href: 'https://animejs.com/documentation/timeline/time-position' },
      { label: 'Playback settings', href: 'https://animejs.com/documentation/timeline/timeline-playback-settings' },
    ],
    code: `createTimeline()
  .add('.tick', {
    y: '-=6',
    duration: 50,
  }, stagger(10))
  .add('.ticker', {
    rotate: 360,
    duration: 1920,
  }, '<');`,
  },
  {
    id: 'responsive',
    chapter: 'responsive',
    demoId: 'responsive',
    colorClass: 'color-green',
    title: 'Responsive animations',
    description: 'Make animations respond to media queries easily with the Scope API.',
    links: [
      { label: 'Media queries', href: 'https://animejs.com/documentation/scope/scope-parameters/mediaqueries' },
      { label: 'Custom root element', href: 'https://animejs.com/documentation/scope/scope-parameters/root' },
      { label: 'Scopped methods', href: 'https://animejs.com/documentation/scope/register-method-function' },
    ],
    code: `createScope({
  mediaQueries: {
    portrait: '(orientation: portrait)',
  }
})
.add(({ matches }) => {
  const isPortrait = matches.portrait;
  createTimeline().add('.circle', {
    y: isPortrait ? 0 : [-50, 50, -50],
    x: isPortrait ? [-50, 50, -50] : 0,
  }, stagger(100));
});`,
  },
];

export const MODULE_CHART_BARS: ModuleChartBarSpec[] = [
  { className: 'module-waapi', colorClass: 'color-waapi', size: 3.5 },
  { className: 'module-timeline', colorClass: 'color-timeline', size: 0.55 },
  { className: 'module-stagger', colorClass: 'color-utils', size: 0.48 },
  { className: 'module-svg', colorClass: 'color-svg', size: 0.35 },
  { className: 'module-spring', colorClass: 'color-easings', size: 0.52 },
  { className: 'module-timer', colorClass: 'color-timer', size: 5.6 },
  { className: 'module-scroll', colorClass: 'color-events', size: 4.3 },
  { className: 'module-animation', colorClass: 'color-animation', size: 5.2 },
  { className: 'module-draggable', colorClass: 'color-draggable', size: 6.41 },
  { className: 'module-scope', colorClass: 'color-scope', size: 0.22 },
];

export const MODULE_LIST_ITEMS: ModuleListItemSpec[] = [
  { name: 'Timer', colorClass: 'color-timer', sizeText: '5.60 KB' },
  { name: 'Animation', colorClass: 'color-animation', sizeText: '+5.20 KB' },
  { name: 'Timeline', colorClass: 'color-timeline', sizeText: '+0.55 KB' },
  { name: 'Animatable', colorClass: 'color-animatable', sizeText: '+0.40 KB' },
  { name: 'Draggable', colorClass: 'color-draggable', sizeText: '+6.41 KB' },
  { name: 'Scroll', colorClass: 'color-events', sizeText: '+4.30 KB' },
  { name: 'Scope', colorClass: 'color-scope', sizeText: '+0.22 KB' },
  { name: 'SVG', colorClass: 'color-svg', sizeText: '0.35 KB' },
  { name: 'Stagger', colorClass: 'color-utils', sizeText: '+0.48 KB' },
  { name: 'Spring', colorClass: 'color-easings', sizeText: '0.52 KB' },
  { name: 'WAAPI', colorClass: 'color-waapi', sizeText: '3.50 KB' },
];

export const CORE_KEPT_MODULES = ['module-scope', 'module-animation', 'module-timer', 'module-stagger'];

export const PLATINUM_SPONSORS: SponsorItem[] = [
  {
    name: 'Become a sponsor',
    title: 'Become a sponsor',
    href: 'https://github.com/sponsors/juliangarnier?ref=animejs',
    imgSrc: '/assets/images/sponsors/sponsor-placeholder.svg',
    alt: 'Become a sponsor',
  },
];

export const SILVER_SPONSORS: SponsorItem[] = [
  {
    name: 'TestMu AI',
    title: 'TestMu AI',
    href: 'https://www.testmuai.com/?utm_medium=sponsor&utm_source=animejs&ref=animejs',
    imgSrc: '/assets/images/sponsors/testmu-ai-logomark.svg',
    alt: 'TestMu AI',
  },
];

export const GITHUB_SPONSORS: SponsorItem[] = [
  { name: 'Mase Graye', title: 'Mase Graye', href: 'https://github.com/masegraye', imgSrc: 'https://avatars.githubusercontent.com/u/9310?u=179151b7c0e01aa08598bfc041508a83998c759e&v=4', alt: 'Mase Graye' },
  { name: 'Sören Meier', title: 'Sören Meier', href: 'https://github.com/soerenmeier', imgSrc: 'https://avatars.githubusercontent.com/u/16178877?u=739b6e357c3c58a0bf10f929bc0a2580e849daa1&v=4', alt: 'Sören Meier' },
  { name: 'Nicolaj Andersen', title: 'Nicolaj Andersen', href: 'https://github.com/spartanberserker', imgSrc: 'https://avatars.githubusercontent.com/u/24498666?v=4', alt: 'Nicolaj Andersen' },
  { name: 'Dylan', title: 'Dylan', href: 'https://github.com/dyl-kh', imgSrc: 'https://avatars.githubusercontent.com/u/107817481?u=cfb66d78c84e423f4a0c950473f1a98e8be44fc6&v=4', alt: 'Dylan' },
  { name: 'Astral_rider', title: 'Astral_rider', href: 'https://github.com/Aurora-creeper', imgSrc: 'https://avatars.githubusercontent.com/u/47975771?u=6dc0328cb90cd8b70a428e431ba28368a361e691&v=4', alt: 'Astral_rider' },
  { name: 'HdmrF', title: 'HdmrF', href: 'https://github.com/maro525', imgSrc: 'https://avatars.githubusercontent.com/u/13168561?u=0c8ae2cf90de781073693984fe03d6f0396919b7&v=4', alt: 'HdmrF' },
  { name: 'Ricardo Gonzalez', title: 'Ricardo Gonzalez', href: 'https://github.com/BGS-RGonzalez', imgSrc: 'https://avatars.githubusercontent.com/u/30808859?u=a7a495be11f99ca9b492c88f647760cbfb7a687b&v=4', alt: 'Ricardo Gonzalez' },
  { name: 'AliGGGG', title: 'AliGGGG', href: 'https://github.com/Azizultra32', imgSrc: 'https://avatars.githubusercontent.com/u/123049964?v=4', alt: 'AliGGGG' },
  { name: 'emvibrand', title: 'emvibrand', href: 'https://github.com/emvibrand', imgSrc: 'https://avatars.githubusercontent.com/u/217863722?v=4', alt: 'emvibrand' },
  { name: 'Daniel Cruz', title: 'Daniel Cruz', href: 'https://github.com/ddanielcruzz', imgSrc: 'https://avatars.githubusercontent.com/u/20308945?u=f38b5218c48a8c4062d317450bb404cc9b361ee6&v=4', alt: 'Daniel Cruz' },
  { name: 'devqrofertas', title: 'devqrofertas', href: 'https://github.com/devqrofertas', imgSrc: 'https://avatars.githubusercontent.com/u/171258970?v=4', alt: 'devqrofertas' },
  { name: 'Eric Yang', title: 'Eric Yang', href: 'https://github.com/Ehriqhck', imgSrc: 'https://avatars.githubusercontent.com/u/22761713?v=4', alt: 'Eric Yang' },
  { name: 'Eric R Taylor', title: 'Eric R Taylor', href: 'https://github.com/EricRhysTaylor', imgSrc: 'https://avatars.githubusercontent.com/u/151660427?u=aef84a81babc3a90b7f552e9500497fbd5ad01c5&v=4', alt: 'Eric R Taylor' },
  { name: 'Henrik Stridsman', title: 'Henrik Stridsman', href: 'https://github.com/henrik377', imgSrc: 'https://avatars.githubusercontent.com/u/40425150?v=4', alt: 'Henrik Stridsman' },
  { name: 'csskiller', title: 'csskiller', href: 'https://github.com/csskiller', imgSrc: 'https://avatars.githubusercontent.com/u/38730517?u=305b8b15a7cd43488d594f3ce28b4ef2951217b5&v=4', alt: 'csskiller' },
  { name: 'Atle Selbek', title: 'Atle Selbek', href: 'https://github.com/Nolux', imgSrc: 'https://avatars.githubusercontent.com/u/7033186?v=4', alt: 'Atle Selbek' },
  { name: 'RickEvry', title: 'RickEvry', href: 'https://github.com/rickevry', imgSrc: 'https://avatars.githubusercontent.com/u/1908341?v=4', alt: 'RickEvry' },
  { name: 'Eric Van Holtz', title: 'Eric Van Holtz', href: 'https://github.com/vonscriptor', imgSrc: 'https://avatars.githubusercontent.com/u/1682225?u=a4b90d2f0764d2b44da27ef90ebb8ddf1dd3046b&v=4', alt: 'Eric Van Holtz' },
  { name: 'Miguel Bermudez', title: 'Miguel Bermudez', href: 'https://github.com/miguelbermudez', imgSrc: 'https://avatars.githubusercontent.com/u/456538?u=ace3c7cc31bd8b8d7e0df844061a9d3401f92ecb&v=4', alt: 'Miguel Bermudez' },
  { name: 'Sam Muirhead', title: 'Sam Muirhead', href: 'https://github.com/cameralibre', imgSrc: 'https://avatars.githubusercontent.com/u/15368010?u=d27a3d5bc457e9e1c48a8bd9e501cafe01b8daec&v=4', alt: 'Sam Muirhead' },
  { name: 'Tim Kang', title: 'Tim Kang', href: 'https://github.com/illestrater', imgSrc: 'https://avatars.githubusercontent.com/u/8601493?u=4ee62b87479fbfb7ea8b5e20ed910c3824b1c310&v=4', alt: 'Tim Kang' },
  { name: 'Vitalii Nevidomyi', title: 'Vitalii Nevidomyi', href: 'https://github.com/nevidomy', imgSrc: 'https://avatars.githubusercontent.com/u/335118?u=52fe86c1ae39f7cc97ef463737da2a72d9da76ab&v=4', alt: 'Vitalii Nevidomyi' },
  { name: 'DiegoLindner', title: 'DiegoLindner', href: 'https://github.com/HerrLindner', imgSrc: 'https://avatars.githubusercontent.com/u/2091293?u=6e51eb1a83632573fd481be390949b0880dd66fe&v=4', alt: 'DiegoLindner' },
  { name: 'Makio64', title: 'Makio64', href: 'https://github.com/Makio64', imgSrc: 'https://avatars.githubusercontent.com/u/213351?v=4', alt: 'Makio64' },
  { name: 'Shawn McAllister', title: 'Shawn McAllister', href: 'https://github.com/eas4ai', imgSrc: 'https://avatars.githubusercontent.com/u/7050547?u=50b846f10e206481e93656b73f9eb11088499c56&v=4', alt: 'Shawn McAllister' },
  { name: 'Alex', title: 'Alex', href: 'https://github.com/dakumisu', imgSrc: 'https://avatars.githubusercontent.com/u/56684844?u=15591a4cd624676b8534311a31a897503d0d3aab&v=4', alt: 'Alex' },
  { name: 'Stefan', title: 'Stefan', href: 'https://github.com/okydk', imgSrc: 'https://avatars.githubusercontent.com/u/5545171?u=ba1b5f5376949d6ab5a451c1587de028768904b1&v=4', alt: 'Stefan' },
  { name: 'bparrillo', title: 'bparrillo', href: 'https://github.com/bparrillo', imgSrc: 'https://avatars.githubusercontent.com/u/11381341?v=4', alt: 'bparrillo' },
  { name: 'michelducker', title: 'michelducker', href: 'https://github.com/michelducker', imgSrc: 'https://avatars.githubusercontent.com/u/123018012?v=4', alt: 'michelducker' },
  { name: 'TigerLiu', title: 'TigerLiu', href: 'https://github.com/T0raT', imgSrc: 'https://avatars.githubusercontent.com/u/14097554?u=f823ef7666925188e5ebec12ede0582b0f471dfd&v=4', alt: 'TigerLiu' },
  { name: 'Jérémy Vienney', title: 'Jérémy Vienney', href: 'https://github.com/jeremyvienney', imgSrc: 'https://avatars.githubusercontent.com/u/1255528?u=03abccfc54f1c49b1317cce0528632b573722684&v=4', alt: 'Jérémy Vienney' },
  { name: 'Heini766', title: 'Heini766', href: 'https://github.com/Heini766', imgSrc: 'https://avatars.githubusercontent.com/u/203968980?u=69ae5d7a543e6d070a4c885edce191288d8a5b8b&v=4', alt: 'Heini766' },
  { name: 'Qonvoy', title: 'Qonvoy', href: 'https://github.com/qonvoy', imgSrc: 'https://avatars.githubusercontent.com/u/15028082?v=4', alt: 'Qonvoy' },
  { name: 'Maddison Cohodas', title: 'Maddison Cohodas', href: 'https://github.com/b0o', imgSrc: 'https://avatars.githubusercontent.com/u/21299126?u=2d1bbde99e3e5c845faf50f4da1ad120b88bcf4d&v=4', alt: 'Maddison Cohodas' },
  { name: 'Aaron Wade', title: 'Aaron Wade', href: 'https://github.com/areus', imgSrc: 'https://avatars.githubusercontent.com/u/579887?u=16c3e4c14be7e3700b04f91ea9003d6d9b4c65df&v=4', alt: 'Aaron Wade' },
  { name: 'Aaron Kenton', title: 'Aaron Kenton', href: 'https://github.com/lightwalkernet', imgSrc: 'https://avatars.githubusercontent.com/u/8131304?v=4', alt: 'Aaron Kenton' },
  { name: 'origamisage', title: 'origamisage', href: 'https://github.com/origamisage', imgSrc: 'https://avatars.githubusercontent.com/u/24833827?u=23434967a0a3af479a377aa54f6ca9306ce36355&v=4', alt: 'origamisage' },
  { name: 'Robert Stark', title: 'Robert Stark', href: 'https://github.com/iamrobert', imgSrc: 'https://avatars.githubusercontent.com/u/8617673?u=770d2e1cb0cf72212f3f425e178f2e2068a2f893&v=4', alt: 'Robert Stark' },
  { name: 'Charles', title: 'Charles', href: 'https://github.com/chrlsdesign', imgSrc: 'https://avatars.githubusercontent.com/u/95952866?u=f4a0773cc5205cc4b531bdd87039b9e6a42f31d2&v=4', alt: 'Charles' },
  { name: 'Tyler Fahey', title: 'Tyler Fahey', href: 'https://github.com/twfahey1', imgSrc: 'https://avatars.githubusercontent.com/u/6699959?u=2db7e4b44c4f3f8177d8148013ab7e72a564f035&v=4', alt: 'Tyler Fahey' },
  { name: 'Glauber', title: 'Glauber', href: 'https://github.com/glauberorg', imgSrc: 'https://avatars.githubusercontent.com/u/4266359?u=baee5a32c570af66b8a554df33701e11dea8a5fc&v=4', alt: 'Glauber' },
  { name: 'Aaron Iker', title: 'Aaron Iker', href: 'https://github.com/aaroniker', imgSrc: 'https://avatars.githubusercontent.com/u/4730431?u=810f2f1b1e34cf036d1f43380dcadc4d64b0b2de&v=4', alt: 'Aaron Iker' },
  { name: 'Chuck Dries', title: 'Chuck Dries', href: 'https://github.com/chuckdries', imgSrc: 'https://avatars.githubusercontent.com/u/1351436?u=eaf9fdf001221636b78b574f9c4e115b592f5a48&v=4', alt: 'Chuck Dries' },
  { name: 'Matt Perry', title: 'Matt Perry', href: 'https://github.com/mattgperry', imgSrc: 'https://avatars.githubusercontent.com/u/7850794?u=c7a82c242c85e58c8ceeac958e7f9ad774f2147b&v=4', alt: 'Matt Perry' },
  { name: 'Johan Viberg', title: 'Johan Viberg', href: 'https://github.com/johanviberg', imgSrc: 'https://avatars.githubusercontent.com/u/1492806?u=6edbac420bab75f3692e0ddec4431cfb5434b748&v=4', alt: 'Johan Viberg' },
  { name: 'willmcinnis', title: 'willmcinnis', href: 'https://github.com/willmcinnis', imgSrc: 'https://avatars.githubusercontent.com/u/52384531?v=4', alt: 'willmcinnis' },
  { name: 'Neil Gardose', title: 'Neil Gardose', href: 'https://github.com/nkpgardose', imgSrc: 'https://avatars.githubusercontent.com/u/3381818?u=3a2f9f9d3fffbaaebc3c56b863b4ca2aae508510&v=4', alt: 'Neil Gardose' },
  { name: 'satoshionoda', title: 'satoshionoda', href: 'https://github.com/satoshionoda', imgSrc: 'https://avatars.githubusercontent.com/u/4291354?u=d62b6917e998cb98640c1b6d0c102c656b2ada17&v=4', alt: 'satoshionoda' },
  { name: 'PP-Tom', title: 'PP-Tom', href: 'https://github.com/PP-Tom', imgSrc: 'https://avatars.githubusercontent.com/u/140085084?v=4', alt: 'PP-Tom' },
  { name: 'Elrond', title: 'Elrond', href: 'https://github.com/elrondshep', imgSrc: 'https://avatars.githubusercontent.com/u/7118754?u=2fdcdec87990222f732dd517f0cfd35afc4194cc&v=4', alt: 'Elrond' },
  { name: 'yellow1912', title: 'yellow1912', href: 'https://github.com/yellow1912', imgSrc: 'https://avatars.githubusercontent.com/u/374134?v=4', alt: 'yellow1912' },
  { name: 'TestMu AI Open Source Office (Formerly LambdaTest)', title: 'TestMu AI Open Source Office (Formerly LambdaTest)', href: 'https://github.com/LambdaTest-Inc', imgSrc: 'https://avatars.githubusercontent.com/u/171592363?u=080d9ba6069d0ff2a0558825ff2f667c45807687&v=4', alt: 'TestMu AI Open Source Office (Formerly LambdaTest)' },
  { name: 'Joseph Clay', title: 'Joseph Clay', href: 'https://github.com/JosephClay', imgSrc: 'https://avatars.githubusercontent.com/u/4593699?v=4', alt: 'Joseph Clay' },
  { name: 'Fabian Fuchs', title: 'Fabian Fuchs', href: 'https://github.com/FabulousCodingFox', imgSrc: 'https://avatars.githubusercontent.com/u/78906517?u=924a27cbee3db7e0ece5cc1509921402e1445e74&v=4', alt: 'Fabian Fuchs' },
  { name: 'David Lapointe Gilbert', title: 'David Lapointe Gilbert', href: 'https://github.com/davidwebca', imgSrc: 'https://avatars.githubusercontent.com/u/412352?u=aae5e2d4f1a518805529da191830c3c5fa1db5fe&v=4', alt: 'David Lapointe Gilbert' },
  { name: 'Dalton Gray', title: 'Dalton Gray', href: 'https://github.com/daltongray', imgSrc: 'https://avatars.githubusercontent.com/u/14859935?u=915c2e3e2ff24d493818d4230974ea288ee80a40&v=4', alt: 'Dalton Gray' },
];

export const FUNDING_GOAL = 500;
export const FUNDING_DISPLAY_LIMIT = 50;

export const GET_STARTED_LINKS: DocGridLink[] = [
  { label: 'Getting started', href: 'https://animejs.com/documentation/getting-started' },
  { label: 'Timer', href: 'https://animejs.com/documentation/timer' },
  { label: 'Animation', href: 'https://animejs.com/documentation/animation' },
  { label: 'Timeline', href: 'https://animejs.com/documentation/timeline' },
  { label: 'Animatable', href: 'https://animejs.com/documentation/animatable' },
  { label: 'Draggable', href: 'https://animejs.com/documentation/draggable' },
  { label: 'Scope', href: 'https://animejs.com/documentation/scope' },
  { label: 'Scroll', href: 'https://animejs.com/documentation/events/onscroll' },
  { label: 'SVG', href: 'https://animejs.com/documentation/svg' },
  { label: 'Utils', href: 'https://animejs.com/documentation/utilities' },
  { label: 'Easings', href: 'https://animejs.com/documentation/easings' },
  { label: 'WAAPI', href: 'https://animejs.com/documentation/web-animation-api' },
];

export const FOOTER_SITE_LINKS = [
  { label: 'Home', href: 'https://animejs.com', title: 'Documentation' },
  { label: 'Documentation', href: 'https://animejs.com/documentation', title: 'Documentation' },
  { label: 'Easings editor', href: 'https://animejs.com/easing-editor', title: 'Easing functions editor' },
  { label: 'Learn', href: 'https://animejs.com/learn', title: 'Learn' },
];

export const FOOTER_SOCIAL_LINKS = [
  { label: 'X / Twitter', href: 'https://x.com/juliangarnier' },
  { label: 'Bluesky', href: 'https://bsky.app/profile/animejs.com' },
  { label: 'GitHub', href: 'https://github.com/juliangarnier/anime' },
  { label: 'CodePen', href: 'https://codepen.io/collection/Poerqa' },
];

export const MODEL_PATHS: Record<string, string> = {
  animate01: '/assets/models/module-animate-01.glb',
  easing01: '/assets/models/module-easing-01.glb',
  draggable01: '/assets/models/module-draggable-01.glb',
  draggable02: '/assets/models/module-draggable-02.glb',
  scroll01: '/assets/models/module-scroll-01.glb',
  engine01: '/assets/models/module-engine-01.glb',
  scope01: '/assets/models/module-scope-01.glb',
  timer01: '/assets/models/module-timer-01.glb',
  timer02: '/assets/models/module-timer-02.glb',
  timer03: '/assets/models/module-timer-03.glb',
  timer04: '/assets/models/module-timer-04.glb',
  timer05: '/assets/models/module-timer-05.glb',
  stagger01: '/assets/models/module-stagger-01.glb',
  stagger02: '/assets/models/module-stagger-02.glb',
  spring01: '/assets/models/module-spring-01.glb',
  svg01: '/assets/models/module-svg-01.glb',
  timeline01: '/assets/models/module-timeline-01.glb',
  timeline02: '/assets/models/module-timeline-02.glb',
  renderer01: '/assets/models/module-renderer-01.glb',
  waapi01: '/assets/models/module-waapi-01.glb',
  shield01: '/assets/models/module-shield-01.glb',
  shield02: '/assets/models/module-shield-02.glb',
};

export const HEART_MATRIX: number[] = [
  0, 0, 0.1, 0.1, 0.1, 0, 0, 0, 0.1, 0.1, 0.1, 0, 0,
  0, 0.1, 0.5, 0.6, 0.5, 0.2, 0.1, 0.2, 0.5, 0.6, 0.5, 0.1, 0,
  0.1, 0.6, 0.8, 0.9, 0.9, 0.7, 0.5, 0.7, 0.9, 0.9, 0.8, 0.6, 0.1,
  0.5, 0.9, 1, 1, 1, 0.9, 0.8, 0.9, 1, 1, 1, 0.9, 0.5,
  0.8, 0.9, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0.9, 0.8,
  0.8, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0.8,
  0.6, 0.9, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0.9, 0.6,
  0.4, 0.8, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0.8, 0.4,
  0.2, 0.6, 0.9, 1, 1, 1, 1, 1, 1, 1, 0.9, 0.6, 0.2,
  0.1, 0.3, 0.6, 0.8, 1, 1, 1, 1, 1, 0.8, 0.6, 0.3, 0.1,
  0, 0.1, 0.3, 0.5, 0.8, 1, 1, 1, 0.8, 0.5, 0.3, 0.1, 0,
  0, 0, 0, 0.2, 0.4, 0.7, 0.9, 0.7, 0.4, 0.2, 0, 0, 0,
  0, 0, 0, 0, 0.1, 0.2, 0.4, 0.2, 0.1, 0, 0, 0, 0,
];

export const SUB_NAV_CODE_CARDS = FEATURE_SECTIONS.map((s) => ({
  card: s.chapter,
  code: s.code,
}));

export const OUTPUT_PROGRESS_PATHS: string[] = [
  'M310.500816,16.5151574 C388.463924,17.3029412 459.084769,48.7495124 510.882318,99.3738384',
  'M515.130663,103.611934 C565.939831,155.348014 597.563252,225.989466 598.479596,304.014416',
  'M598.488972,310.001429 C597.830864,388.162526 566.358163,458.974586 515.625661,510.882819',
  'M511.387565,515.131164 C459.543848,566.04604 388.716012,597.695256 310.497994,598.484871',
  'M304.498499,598.484829 C226.280452,597.694123 155.454223,566.04513 103.611433,515.131164',
  'M99.3733373,510.882819 C48.6401567,458.973892 17.1672932,388.160634 16.51,309.998296',
  'M16.5201414,303.999 C17.4402555,225.979392 49.06279,155.344325 99.8683349,103.611934',
  'M104.11668,99.3738384 C155.911216,48.7524579 226.526856,17.3066006 304.484574,16.5150897',
];

export const SPHERE_ANIMATION_PATHS: Array<{ d: string; dashArray: string }> = [
  {
    d: 'M342.057269,342.05826 C317.650269,366.46626 290.938269,379.32826 282.395269,370.78526 C273.853269,362.24226 286.714269,335.53026 311.121269,311.12226 C335.529269,286.71526 362.241269,273.85326 370.784269,282.39626 C379.326269,290.93926 366.465269,317.65126 342.057269,342.05826 L342.057269,342.05826 Z',
    dashArray: '280.7113952636719',
  },
  {
    d: 'M341.173269,341.17426 C305.294269,377.05426 265.919269,395.85126 253.227269,383.15926 C240.535269,370.46726 259.332269,331.09226 295.212269,295.21226 C331.091269,259.33326 370.466269,240.53626 383.158269,253.22826 C395.850269,265.92026 377.053269,305.29526 341.174269,341.17426 L341.173269,341.17426 Z',
    dashArray: '413.3923645019531',
  },
  {
    d: 'M337.638269,337.63926 C292.728269,382.54926 243.262269,405.89726 227.153269,389.78826 C211.043269,373.67826 234.391269,324.21326 279.302269,279.30326 C324.212269,234.39326 373.678269,211.04426 389.787269,227.15326 C405.897269,243.26326 382.548269,292.72926 337.638269,337.63926 Z',
    dashArray: '518.689697265625',
  },
  {
    d: 'M331.451269,331.45226 C278.241269,384.66126 219.872269,412.55926 201.078269,393.76526 C182.284269,374.97226 210.183269,316.60226 263.392269,263.39326 C316.601269,210.18326 374.971269,182.28526 393.765269,201.07926 C412.559269,219.87326 384.660269,278.24326 331.451269,331.45226 L331.451269,331.45226 Z',
    dashArray: '612.8993530273438',
  },
  {
    d: 'M323.496269,323.49726 C263.696269,383.29626 198.204269,414.75726 177.213269,393.76526 C156.223269,372.77526 187.683269,307.28226 247.482269,247.48326 C307.281269,187.68326 372.774269,156.22326 393.765269,177.21426 C414.755269,198.20426 383.295269,263.69826 323.495269,323.49726 L323.496269,323.49726 Z',
    dashArray: '688.08056640625',
  },
  {
    d: 'M315.099269,315.10026 C249.930269,380.26926 178.402269,414.40026 155.337269,391.33526 C132.272269,368.26926 166.403269,296.74226 231.572269,231.57326 C296.741269,166.40426 368.269269,132.27326 391.334269,155.33826 C414.399269,178.40326 380.268269,249.93126 315.099269,315.10026 Z',
    dashArray: '750.9237060546875',
  },
  {
    d: 'M305.376269,305.37726 C235.570269,375.18326 158.996269,411.78826 134.345269,387.13726 C109.693269,362.48526 146.298269,285.91126 216.104269,216.10526 C285.910269,146.29926 362.484269,109.69426 387.135269,134.34526 C411.787269,158.99826 375.182269,235.57126 305.376269,305.37726 Z',
    dashArray: '804.0537109375',
  },
  {
    d: 'M293.443269,293.44526 C220.221269,366.66826 139.888269,405.05426 114.015269,379.18126 C88.143269,353.30926 126.529269,272.97626 199.752269,199.75326 C272.975269,126.53026 353.308269,88.1442597 379.181269,114.01626 C405.053269,139.88926 366.667269,220.22126 293.444269,293.44526 L293.443269,293.44526 Z',
    dashArray: '843.49072265625',
  },
  {
    d: 'M280.628269,280.62826 C204.719269,356.53726 121.518269,396.40626 94.791269,369.68026 C68.065269,342.95326 107.934269,259.75126 183.842269,183.84326 C259.750269,107.93526 342.952269,68.0652597 369.679269,94.7922597 C396.405269,121.51826 356.536269,204.72026 280.628269,280.62826 L280.628269,280.62826 Z',
    dashArray: '873.8916015625',
  },
  {
    d: 'M265.160269,265.16026 C187.543269,342.77726 102.857269,383.93326 76.008269,357.08426 C49.160269,330.23626 90.316269,245.55026 167.932269,167.93426 C245.549269,90.3162597 330.235269,49.1602597 357.083269,76.0082597 C383.932269,102.85726 342.776269,187.54326 265.160269,265.15926 L265.160269,265.16026 Z',
    dashArray: '890.8994140625',
  },
  {
    d: 'M249.692269,248.80926 C171.587269,326.91326 86.505269,368.46526 59.657269,341.61626 C32.808269,314.76826 74.360269,229.68626 152.464269,151.58126 C230.569269,73.4772597 315.651269,31.9252597 342.499269,58.7742597 C369.348269,85.6222597 327.796269,170.70426 249.692269,248.80926 L249.692269,248.80926 Z',
    dashArray: '895.5676879882812',
  },
  {
    d: 'M233.340269,233.34026 C155.723269,310.95826 71.037269,352.11426 44.189269,325.26626 C17.340269,298.41626 58.496269,213.73026 136.113269,136.11326 C213.729269,58.4972597 298.415269,17.3412597 325.263269,44.1902597 C352.113269,71.0382597 310.956269,155.72426 233.340269,233.34026 Z',
    dashArray: '890.8988037109375',
  },
  {
    d: 'M217.430269,217.43026 C141.522269,293.34026 58.320269,333.20926 31.593269,306.48326 C4.86726902,279.75626 44.736269,196.55526 120.645269,120.64626 C196.553269,44.7382597 279.755269,4.86925972 306.481269,31.5962597 C333.208269,58.3222597 293.338269,141.52426 217.430269,217.43226 L217.430269,217.43026 Z',
    dashArray: '873.893798828125',
  },
  {
    d: 'M201.520269,201.52026 C128.297269,274.74526 47.963269,313.13026 22.092269,287.25926 C-3.78073098,261.38626 34.605269,181.05326 107.828269,107.83026 C181.053269,34.6062597 261.384269,-3.77974028 287.257269,22.0922597 C313.129269,47.9652597 274.743269,128.29826 201.520269,201.52126 L201.520269,201.52026 Z',
    dashArray: '843.4929809570312',
  },
  {
    d: 'M185.610269,185.61026 C115.804269,255.41726 39.230269,292.02226 14.579269,267.37026 C-10.072731,242.71826 26.532269,166.14526 96.338269,96.3392597 C166.144269,26.5322597 242.718269,-10.0717403 267.369269,14.5792597 C292.021269,39.2312597 255.416269,115.80526 185.610269,185.61126 L185.610269,185.61026 Z',
    dashArray: '804.0543212890625',
  },
  {
    d: 'M169.700269,169.70126 C104.531269,234.87026 33.004269,269.00126 9.93826902,245.93626 C-13.126731,222.87126 21.004269,151.34326 86.173269,86.1742597 C151.342269,21.0052597 222.870269,-13.1257403 245.935269,9.93925972 C269.000269,33.0042597 234.869269,104.53226 169.700269,169.70126 Z',
    dashArray: '750.9235229492188',
  },
  {
    d: 'M153.790269,153.79126 C93.991269,213.59126 28.498269,245.05126 7.50826902,224.06026 C-13.482731,203.07026 17.978269,137.57626 77.776269,77.7772597 C137.576269,17.9782597 203.068269,-13.4827403 224.059269,7.50825972 C245.049269,28.4992597 213.589269,93.9922597 153.790269,153.79126 L153.790269,153.79126 Z',
    dashArray: '688.0787353515625',
  },
  {
    d: 'M137.880269,137.88126 C84.671269,191.09126 26.302269,218.98926 7.50826902,200.19526 C-11.285731,181.40126 16.612269,123.03126 69.821269,69.8222597 C123.031269,16.6132597 181.401269,-11.2857403 200.194269,7.50825972 C218.988269,26.3022597 191.089269,84.6722597 137.880269,137.88126 Z',
    dashArray: '612.899169921875',
  },
  {
    d: 'M121.970269,121.97126 C77.060269,166.88126 27.594269,190.23026 11.485269,174.12126 C-4.62473098,158.01126 18.724269,108.54526 63.635269,63.6352597 C108.545269,18.7252597 158.010269,-4.62274028 174.120269,11.4852597 C190.229269,27.5952597 166.880269,77.0612597 121.970269,121.97126 Z',
    dashArray: '518.690673828125',
  },
  {
    d: 'M106.061269,106.06126 C70.181269,141.94126 30.806269,160.73826 18.114269,148.04626 C5.42226902,135.35426 24.219269,95.9792597 60.099269,60.0992597 C95.978269,24.2202597 135.353269,5.42325972 148.045269,18.1152597 C160.737269,30.8072597 141.940269,70.1822597 106.061269,106.06126 Z',
    dashArray: '413.3919372558594',
  },
  {
    d: 'M90.151269,90.1522597 C65.743269,114.55926 39.031269,127.42026 30.488269,118.87826 C21.946269,110.33526 34.807269,83.6232597 59.215269,59.2162597 C83.622269,34.8082597 110.335269,21.9462597 118.877269,30.4892597 C127.420269,39.0322597 114.558269,65.7442597 90.151269,90.1522597 Z',
    dashArray: '280.7110900878906',
  },
];

export const SVG_TRACK_PATH_D =
  'M189.142857,4 C227.456875,4 248.420457,4.00974888 256.864191,4.00974888 C263.817211,4.00974888 271.61219,3.69583517 274.986231,6.63061513 C276.382736,7.84531176 279.193529,11.3814152 280.479499,13.4815847 C281.719344,15.5064248 284.841964,20.3571626 275.608629,20.3571626 C265.817756,20.3571626 247.262478,19.9013915 243.955117,19.9013915 C239.27946,19.9013915 235.350655,24.7304885 228.6344,24.7304885 C224.377263,24.7304885 219.472178,21.0304113 214.535324,21.0304113 C207.18393,21.0304113 200.882842,30.4798911 194.124187,30.4798911 C186.992968,30.4798911 182.652552,23.6245972 173.457298,23.6245972 C164.83277,23.6245972 157.191045,31.5424105 157.191045,39.1815359 C157.191045,48.466779 167.088672,63.6623005 166.666679,66.9065088 C166.378668,69.1206889 155.842137,79.2568633 151.508744,77.8570506 C145.044576,75.7689355 109.126667,61.6405346 98.7556561,52.9785141 C96.4766876,51.0750861 89.3680347,39.5769094 83.4195005,38.5221785 C80.6048001,38.0231057 73.0179337,38.7426555 74.4158694,42.6956376 C76.7088819,49.1796531 86.3280337,64.1214904 87.1781062,66.9065088 C88.191957,70.2280995 86.4690152,77.0567847 82.2060607,79.2503488 C79.2489435,80.7719756 73.1324132,82.8858479 64.7015706,83.0708761 C55.1604808,83.2802705 44.4254811,80.401884 39.1722168,80.401884 C25.7762119,80.401884 24.3280517,89.1260466 22.476679,94.4501705 C21.637667,96.8629767 20.4337535,108 33.2301959,108 C37.8976087,108 45.0757044,107.252595 53.4789069,103.876424 C61.8821095,100.500252 122.090049,78.119656 128.36127,75.3523302 C141.413669,69.5926477 151.190142,68.4987755 147.018529,52.0784879 C143.007818,36.291544 143.396957,23.4057975 145.221196,19.6589263 C146.450194,17.1346449 148.420955,14.8552817 153.206723,15.7880203 C155.175319,16.1716965 155.097637,15.0525421 156.757598,11.3860986 C158.417558,7.71965506 161.842736,4.00974888 167.736963,4.00974888 C177.205308,4.00974888 184.938832,4 189.142857,4 Z';

export const CLOCK_GRID_PATHS: Array<{ d: string; transform?: string }> = [
  { d: 'M287.120579,74.9885455 C259.976449,47.8478276 222.479216,31.0612724 181.061272,31.0612724' },
  {
    d: 'M362.123934,149.987156 C334.979804,122.846438 297.482571,106.059883 256.064627,106.059883',
    transform: 'translate(309.0943, 128.0235) rotate(45) translate(-309.0943, -128.0235)',
  },
  {
    d: 'M362.127289,256.054562 C334.983159,228.913845 297.485926,212.127289 256.067982,212.127289',
    transform: 'translate(309.0976, 234.0909) rotate(90) translate(-309.0976, -234.0909)',
  },
  {
    d: 'M287.128679,331.057917 C259.984549,303.917199 222.487315,287.130644 181.069372,287.130644',
    transform: 'translate(234.099, 309.0943) rotate(135) translate(-234.099, -309.0943)',
  },
  {
    d: 'M181.061272,331.061272 C153.917142,303.920554 116.419909,287.133999 75.0019654,287.133999',
    transform: 'translate(128.0316, 309.0976) rotate(180) translate(-128.0316, -309.0976)',
  },
  {
    d: 'M106.057917,256.062662 C78.9137868,228.921944 41.4165536,212.135389 -0.00138957053,212.135389',
    transform: 'translate(53.0283, 234.099) rotate(225) translate(-53.0283, -234.099)',
  },
  {
    d: 'M106.054562,149.995255 C78.9104318,122.854538 41.4131986,106.067982 -0.00474459127,106.067982',
    transform: 'translate(53.0249, 128.0316) rotate(270) translate(-53.0249, -128.0316)',
  },
  {
    d: 'M181.053173,74.9919005 C153.909042,47.8511826 116.411809,31.0646274 74.9938656,31.0646274',
    transform: 'translate(128.0235, 53.0283) rotate(315) translate(-128.0235, -53.0283)',
  },
];

