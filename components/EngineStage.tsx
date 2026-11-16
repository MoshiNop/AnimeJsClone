'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { CSS3DRenderer, CSS3DObject } from 'three/examples/jsm/renderers/CSS3DRenderer.js';
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import {
  animate,
  createAnimatable,
  createDraggable,
  createScope,
  createTimeline,
  createTimer,
  eases,
  onScroll,
  splitText,
  spring,
  stagger,
  steps,
  svg,
  utils,
  type AnimationParams,
  type Target,
} from 'animejs';
import 'animejs/adapters/three';
import {
  CORE_KEPT_MODULES,
  HEART_MATRIX,
  MODEL_PATHS,
  OUTPUT_PROGRESS_PATHS,
  SPHERE_ANIMATION_PATHS,
  SVG_TRACK_PATH_D,
  CLOCK_GRID_PATHS,
} from '@/lib/anime-site-data';
import {
  calculateBundleSizes,
  extractCssTranslateCoords,
  isSoftwareWebGLRenderer,
  snapScrollProgress,
} from '@/lib/timeline-math';

const MEDIA_QUERIES = {
  minM: '(min-width: 900px)',
  isM: '(min-width: 900px) and (max-width: 1199px)',
  minL: '(min-width: 1200px)',
};

const OUTLINE_SHADER = {
  vertex: `
    precision highp float;
    varying vec2 vUv;

    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragment: `
    precision highp float;
    #include <packing>
    varying vec2 vUv;

    uniform sampler2D tDiffuse;
    uniform float outlineThickness;
    uniform float outlineBlend;
    uniform float contourBlend;
    uniform float backgroundMix;
    uniform float threshold;
    uniform float sourceMix;
    uniform float effectMix;

    uniform vec2 resolution;

    uniform vec3 ambiantColor;
    uniform vec3 backgroundColor;
    uniform vec3 outlineColor;
    uniform vec3 rimColor;
    uniform float rimIntensity;
    uniform vec3 shadowColor;
    uniform float shadowIntensity;
    uniform vec3 worldColor1;

    vec3 toFastSrgb(vec3 c) {
      return sqrt(max(c, vec3(0.0)));
    }

    void main() {
      vec4 texDiffuse = texture2D(tDiffuse, vUv);

      vec3 inColor = texDiffuse.rgb;
      vec3 lineColor = outlineColor;
      vec3 paintColor = worldColor1;
      vec3 toneColor = (vec3(texDiffuse.a) * ambiantColor) + (ambiantColor * .25);

      float shadowTones = texDiffuse.a;
      float x = 1. / resolution.x;
      float y = 1. / resolution.y;

      vec3 vColSamples0 = toFastSrgb(texture2D(tDiffuse, vUv - vec2(x, y) * outlineThickness).rgb);
      vec3 vColSamples1 = toFastSrgb(texture2D(tDiffuse, vUv + vec2(x, y) * outlineThickness).rgb);
      vec3 vColSamples2 = toFastSrgb(texture2D(tDiffuse, vUv + vec2(x * outlineThickness, -y * outlineThickness)).rgb);
      vec3 vColSamples3 = toFastSrgb(texture2D(tDiffuse, vUv + vec2(-x * outlineThickness, y * outlineThickness)).rgb);

      vec3 inColorDiff0 = vColSamples1 - vColSamples0;
      vec3 inColorDiff1 = vColSamples3 - vColSamples2;

      float edge = sqrt(dot(inColorDiff0, inColorDiff0) + dot(inColorDiff1, inColorDiff1));
      float outline = (edge > threshold ? 1. : 0.);

      vec3 outColor;
      float alpha = 1.0;

      if (all(greaterThanEqual(inColor, vec3(0.99)))) {
        outColor = ((1. - outline) * backgroundColor) + (outline * mix(outlineColor, backgroundColor, contourBlend));
      } else {
        if (shadowTones >= .95) {
          paintColor = mix(paintColor, rimColor, rimIntensity);
        } else if (shadowTones <= .3) {
          paintColor = mix(paintColor, shadowColor, shadowIntensity);
        }
        lineColor = mix(lineColor, paintColor, outlineBlend);
        outColor = ((1. - outline) * mix(toneColor, paintColor, effectMix)) + (outline * lineColor);
      }

      gl_FragColor = vec4(clamp(mix(inColor, outColor, sourceMix), 0.0, 1.0), alpha);
    }
  `,
};

class ConnectorPolyline {
  $connector1: HTMLElement;
  $connector2: HTMLElement;
  $el: SVGPolylineElement;
  flipped: boolean;
  rect1: DOMRect;
  rect2: DOMRect;
  gap = 4;
  x = 0;
  y = 0;
  targetX = 0;
  targetY = 0;
  renders = 0;

  constructor(connector1: HTMLElement, connector2: HTMLElement, flipped: boolean) {
    this.$connector1 = connector1;
    this.$connector2 = connector2;
    this.$el = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
    this.$el.setAttribute('points', '0 0 32 0 64 32');
    this.$el.style.stroke = 'var(--hex-fg-4)';
    this.$el.style.fill = 'none';
    this.$el.style.strokeWidth = '1px';
    this.$el.style.strokeLinejoin = 'square';
    this.flipped = flipped;
    this.rect1 = this.$connector1.getBoundingClientRect();
    this.rect2 = this.$connector2.getBoundingClientRect();
  }

  updatePoints(x1: number, y1: number, x2: number, y2: number, x3: number, y3: number) {
    this.$el.setAttribute('points', `${x1} ${y1} ${x2} ${y2} ${x3} ${y3}`);
  }

  updateConnector1Dimensions() {
    this.rect1 = this.$connector1.getBoundingClientRect();
  }

  updateCoords() {
    const coords = extractCssTranslateCoords(this.$connector2.style.transform);
    if (coords) {
      this.targetX = coords.x;
      this.targetY = coords.y;
      if (!this.x && !this.y) {
        this.x = this.targetX;
        this.y = this.targetY;
      }
    }
    this.x = utils.lerp(this.x, this.targetX, 0.5);
    this.y = utils.lerp(this.y, this.targetY, 0.5);

    const halfH = this.rect1.height / 2 + 1;
    const top1 = this.rect1.top;
    const ty = this.y;
    const dy = ty + halfH - (top1 + halfH);

    if (this.flipped) {
      const r = this.rect1.left - this.gap;
      const a = top1 + halfH;
      const o = this.x;
      const l = ty + halfH;
      let c = Math.abs(dy);
      const d = r - o;
      if (c > d) c = Math.max(0, d);
      this.updatePoints(r, a, o + c, a, o, l);
    } else {
      const r = this.gap + this.rect1.right;
      const a = top1 + halfH;
      const o = this.x;
      const l = ty + halfH;
      let c = Math.abs(dy);
      const d = o - r;
      if (c > d) c = Math.max(0, d);
      this.updatePoints(r, a, o - c, a, o, l);
    }
  }
}

class PathLinesOverlay {
  $el: SVGSVGElement;
  $parent: HTMLElement;
  lines: ConnectorPolyline[] = [];

  constructor(parent: HTMLElement) {
    this.$parent = parent;
    const div = document.createElement('div');
    div.innerHTML = `<svg id="path-animation" viewBox="0 0 0 0"></svg>`;
    this.$el = div.firstElementChild as SVGSVGElement;
    this.$parent.appendChild(this.$el);
    this.updateDimensions();
  }

  createLine(c1: HTMLElement, c2: HTMLElement, flipped: boolean, className?: string) {
    const line = new ConnectorPolyline(c1, c2, flipped);
    if (className) line.$el.classList.add(className);
    this.$el.appendChild(line.$el);
    this.lines.push(line);
  }

  update() {
    for (let i = 0; i < this.lines.length; i++) {
      this.lines[i].updateCoords();
    }
  }

  updateDimensions() {
    const w = this.$parent.offsetWidth;
    const h = this.$parent.offsetHeight;
    this.$el.setAttribute('viewBox', `0 0 ${w} ${h}`);
    this.lines.forEach((line) => line.updateConnector1Dimensions());
  }
}

interface CanvasCircle {
  isCircle: true;
  isLine?: false;
  radius: number;
  color: string;
  x: number;
  y: number;
  scale: number;
  scaleX: number;
  scaleY: number;
  opacity: number;
}

interface CanvasLine {
  isLine: true;
  isCircle?: false;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  x: number;
  y: number;
  lineWidth: number;
  scale: number;
  scaleX: number;
  scaleY: number;
  opacity: number;
}

class Canvas2DScene {
  $canvas: HTMLCanvasElement;
  $parent: HTMLElement;
  ctx: CanvasRenderingContext2D;
  scale = 2;
  width: number;
  height: number;
  shapes: Array<CanvasCircle | CanvasLine> = [];
  circles: CanvasCircle[] = [];
  lines: CanvasLine[] = [];

  constructor(parent: HTMLElement) {
    this.$parent = parent;
    this.$canvas = document.createElement('canvas');
    this.$parent.appendChild(this.$canvas);
    this.scale = typeof window !== 'undefined' ? Math.min(Math.max(window.devicePixelRatio || 1.5, 1.5), 2) : 2;
    const w = this.$parent.offsetWidth || 400;
    const h = this.$parent.offsetHeight || 400;
    this.$canvas.style.width = `${w}px`;
    this.$canvas.style.height = `${h}px`;
    this.$canvas.width = w * this.scale;
    this.$canvas.height = h * this.scale;
    this.width = w;
    this.height = h;
    const ctx = this.$canvas.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable');
    this.ctx = ctx;
    this.ctx.scale(this.scale, this.scale);
  }

  addCircle(radius: number, color: string, opts: Partial<CanvasCircle> = {}): CanvasCircle {
    const circle: CanvasCircle = {
      isCircle: true,
      radius,
      color,
      x: opts.x ?? 0,
      y: opts.y ?? 0,
      scale: opts.scale ?? 1,
      scaleX: opts.scaleX ?? 1,
      scaleY: opts.scaleY ?? 1,
      opacity: opts.opacity ?? 1,
    };
    this.shapes.push(circle);
    this.circles.push(circle);
    return circle;
  }

  addLine(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    lineWidth: number,
    color: string,
    opts: Partial<CanvasLine> = {}
  ): CanvasLine {
    const line: CanvasLine = {
      isLine: true,
      x1,
      y1,
      x2,
      y2,
      color,
      x: opts.x ?? 0,
      y: opts.y ?? 0,
      lineWidth: lineWidth || 1,
      scale: opts.scale ?? 1,
      scaleX: opts.scaleX ?? 1,
      scaleY: opts.scaleY ?? 1,
      opacity: opts.opacity ?? 1,
    };
    this.shapes.push(line);
    this.lines.push(line);
    return line;
  }

  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);
    for (let i = 0; i < this.shapes.length; i++) {
      const s = this.shapes[i];
      const alpha = utils.clamp(s.opacity, 0, 1);
      if (alpha <= 0.002) continue;
      if (s.isCircle) {
        const sx = s.scale * s.scaleX;
        const sy = s.scale * s.scaleY;
        if (sx <= 0.002 || sy <= 0.002) continue;
        if (sx === sy) {
          ctx.globalAlpha = alpha;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.radius * sx, 0, Math.PI * 2);
          ctx.fillStyle = s.color;
          ctx.fill();
        } else {
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(s.x, s.y);
          ctx.scale(sx, sy);
          ctx.beginPath();
          ctx.arc(0, 0, s.radius, 0, Math.PI * 2);
          ctx.fillStyle = s.color;
          ctx.fill();
          ctx.restore();
        }
      } else if (s.isLine) {
        const sx = s.scale * s.scaleX;
        const sy = s.scale * s.scaleY;
        if (sx <= 0.002 || sy <= 0.002) continue;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(s.x, s.y);
        const cx = (s.x1 + s.x2) / 2;
        const cy = (s.y1 + s.y2) / 2;
        ctx.translate(cx, cy);
        ctx.scale(sx, sy);
        ctx.translate(-cx, -cy);
        ctx.beginPath();
        ctx.moveTo(s.x1, s.y1);
        ctx.lineTo(s.x2, s.y2);
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.lineWidth;
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
  }
}

class DemoController {
  syncable: ReturnType<typeof createTimeline> | null = null;
  onEnter: () => void = () => {};
  onLeave: () => void = () => {};
}

function createOutputMarkup(): string {
  const progressPaths = OUTPUT_PROGRESS_PATHS.map((d) => `<path d="${d}"></path>`).join('');
  const spherePaths = SPHERE_ANIMATION_PATHS.map(
    (p) => `<path d="${p.d}" fill-rule="nonzero" stroke-dasharray="${p.dashArray}"></path>`
  ).join('');
  const clockGridPaths = CLOCK_GRID_PATHS.map(
    (p) =>
      `<path d="${p.d}" id="0.0_0.125"${p.transform ? ` transform="${p.transform}"` : ''}></path>`
  ).join('');

  return `
    <svg class="output-progress-bg" viewBox="0 0 614 614">
      <g fill="none" fill-rule="evenodd" stroke="currentColor" stroke-width="5">
        ${progressPaths}
      </g>
    </svg>
    <svg class="output-progress" viewBox="0 0 614 614">
      <g fill="none" fill-rule="evenodd" stroke="currentColor" stroke-width="5">
        ${progressPaths}
      </g>
    </svg>

    <div id="intuitive-demo" class="feature-demo">
      <div class="shape square fill"></div>
    </div>

    <div id="additive-demo" class="feature-demo">
      <div class="shape circle"></div>
      <div class="shape square"></div>
      <div class="shape circle fill"></div>
      <div class="shape square fill"></div>
      <div class="shape circle"></div>
      <div class="shape square"></div>
      <div class="shape circle fill"></div>
      <div class="shape square fill"></div>
      <div class="shape circle"></div>
      <div class="shape square"></div>
      <div class="shape circle fill"></div>
      <div class="shape square fill"></div>
    </div>

    <div id="scrollable-demo" class="feature-demo">
      <svg id="sphere-animation" viewBox="0 0 402 402">
        <g stroke="none" stroke-width="1" fill="none" fill-rule="evenodd">
          ${spherePaths}
        </g>
      </svg>
    </div>

    <div id="staggering-demo" class="feature-demo"></div>

    <div id="drawable-demo" class="feature-demo">
      <div class="svg-tracks">
        <svg class="svg-track svg-track-bg" opacity=".4" viewBox="0 0 304 112"><g stroke="none" fill="none" fill-rule="evenodd"><path d="${SVG_TRACK_PATH_D}" stroke="currentColor" stroke-width="6"></path></g></svg>
        <svg class="svg-track svg-track-higlight" viewBox="0 0 304 112"><g stroke="none" fill="none" fill-rule="evenodd"><path d="${SVG_TRACK_PATH_D}" stroke="currentColor" stroke-width="2"></path></g></svg>
        <div class="svg-track">
          <div class="svg-car"></div>
        </div>
      </div>
    </div>

    <div class="feature-demo"></div>

    <div id="precise-demo" class="feature-demo">
      <svg class="clock-grid" width="400px" height="400px" viewBox="0 0 400 400">
        <g stroke="none" stroke-width="1" fill="none" fill-rule="evenodd">
          <g class="circle-grid-drawable" opacity="1" transform="translate(18.9387, 18.9387)" stroke="currentColor" stroke-linecap="butt" stroke-linejoin="square" stroke-width="5">
            ${clockGridPaths}
          </g>
        </g>
      </svg>
      <div class="timeline-playhead"></div>
    </div>

    <div id="responsive-demo" class="feature-demo">
      <div class="responsive-viewport">
        <div class="shape"><div class="circle"></div></div>
        <div class="shape"><div class="circle"></div></div>
        <div class="shape"><div class="circle"></div></div>
        <div class="shape"><div class="circle"></div></div>
        <div class="shape"><div class="circle"></div></div>
      </div>
    </div>
  `;
}

export default function EngineStage() {
  const engineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const domViewportEl = engineRef.current;
    if (!domViewportEl) return;

    let disposed = false;
    const cleanups: Array<() => void> = [];
    const animationsToRevert: Array<{ revert?: () => void; cancel?: () => void; pause?: () => void }> = [];

    // Clear DOM from any prior mount
    domViewportEl.innerHTML = '';
    const leftLabelsEl = document.querySelector('.toolbox-labels-left');
    const rightLabelsEl = document.querySelector('.toolbox-labels-right');
    if (leftLabelsEl) leftLabelsEl.innerHTML = '';
    if (rightLabelsEl) rightLabelsEl.innerHTML = '';

    const scrollBarEl = document.querySelector('.scroll-bar') as HTMLElement | null;
    if (scrollBarEl) {
      scrollBarEl.querySelectorAll('.scroll-button').forEach((el) => el.remove());
    }

    const renderer = new THREE.WebGLRenderer({
      powerPreference: 'high-performance',
      antialias: false,
      alpha: false,
      stencil: false,
      depth: false,
    });
    const gl = renderer.getContext();
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = String(
      (debugInfo ? gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)) || ''
    );
    const isSoftwareWebGL = isSoftwareWebGLRenderer(rendererStr);

    renderer.setPixelRatio(1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.shadowMap.enabled = false;
    renderer.shadowMap.autoUpdate = false;
    renderer.domElement.id = 'renderer';
    renderer.info.autoReset = false;

    const cssRenderer = new CSS3DRenderer();
    cssRenderer.domElement.id = 'css-renderer';

    const labelsRenderer = new CSS2DRenderer();
    labelsRenderer.domElement.id = 'labels-renderer';

    const fov = 40;
    const width0 = (domViewportEl.offsetWidth || window.innerWidth) & -2;
    const height0 = (domViewportEl.offsetHeight || window.innerHeight) & -2;
    const aspect0 = width0 / Math.max(1, height0);

    const lines = new PathLinesOverlay(labelsRenderer.domElement);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xffffff);

    const camera = new THREE.PerspectiveCamera(fov, aspect0, 1, 1000);

    const $output = document.createElement('div');
    $output.innerHTML = createOutputMarkup();
    $output.classList.add('output');
    $output.style.pointerEvents = 'none';

    cssRenderer.domElement.appendChild($output);
    domViewportEl.appendChild(renderer.domElement);
    domViewportEl.appendChild(cssRenderer.domElement);
    domViewportEl.appendChild(labelsRenderer.domElement);

    // Colors read from CSS custom properties on documentElement
    const colors = {
      backgroundColor: String(utils.get(document.documentElement, '--backgroundColor') || '#252423'),
      outlineColor: String(utils.get(document.documentElement, '--outlineColor') || '#464442'),
      outlineColorLight: String(utils.get(document.documentElement, '--outlineColorLight') || '#B8B4AE'),
      rimColor: String(utils.get(document.documentElement, '--rimColor') || '#353432'),
      shadowColor: String(utils.get(document.documentElement, '--shadowColor') || '#2A2827'),
      worldColor1: String(utils.get(document.documentElement, '--worldColor1') || '#252423'),
      worldColorLight1: String(utils.get(document.documentElement, '--worldColorLight1') || '#DAD5D0'),
    };

    const outlineMaterialParams = {
      verticesNormalMix: 0.08,
      rimThreshold: 1,
      rimAmount: 0.25,
    };

    const outlinePassParams = {
      resolutionScale: 4,
      verticesNormalMix: 0.18,
      threshold: 0.035,
      outlineThickness: 1,
      outlineBlend: 0.4,
      contourBlend: 0.65,
      sourceMix: 1,
      effectMix: 1,
      backgroundMix: 1,
      rimIntensity: 1,
      shadowIntensity: 1,
    };

    const outlineMaterial = new THREE.MeshToonMaterial({ vertexColors: true });
    outlineMaterial.onBeforeCompile = (shader) => {
      shader.uniforms.verticesNormalMix = { value: outlineMaterialParams.verticesNormalMix };
      shader.uniforms.rimThreshold = { value: outlineMaterialParams.rimThreshold };
      shader.uniforms.rimAmount = { value: outlineMaterialParams.rimAmount };
      shader.vertexShader = shader.vertexShader.replace(
        'void main() {',
        `
        varying vec3 vFixedNormal;
        varying vec3 vViewDir;

        void main() {
          vFixedNormal = normalize(normal);
          vViewDir = normalize(-(modelViewMatrix * vec4(position, 1.0)).xyz);
        `
      );
      shader.fragmentShader =
        `
        precision highp float;
        uniform float verticesNormalMix;
        uniform float rimThreshold;
        uniform float rimAmount;
        varying vec3 vFixedNormal;
        varying vec3 vViewDir;
        vec3 black = vec3(0., 0., 0.);
        vec3 white = vec3(1., 1., 1.);
        vec3 red = vec3(1., 0., 0.);
        vec3 green = vec3(0., 1., 0.);
        vec3 blue = vec3(0., 0., 1.);
        vec3 pink = vec3(1., 0., 1.);
        vec3 yellow = vec3(1., 1., 0.);
        vec3 cyan = vec3(0., 1., 1.);
        vec3 ui1 = vec3(1., 0.5, 0.);
      ` + shader.fragmentShader;

      shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', '');
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `#include <opaque_fragment>
        vec3 n = vFixedNormal;
        vec3 normalColor = vec3(.5 * (1. + n.x), .5 * (1. + n.y), .5 * (1. + n.z));

        float NdotL = dot(normalize(normal), normalize(directionalLights[0].direction));
        float rimDot = 1. - dot(vViewDir, normal);
        float rimPower = clamp(rimDot * pow(max(NdotL, 0.0), rimThreshold), 0., 1.);
        float rimColor = outgoingLight.r >= .95 ? rimPower - (1. - rimAmount) : .0;
        float lightColor = outgoingLight.r < .95 ? .0 : 1.;
        float shadowsColor = lightColor + clamp(rimColor, -0.08, 0.);

        float mixNormal = verticesNormalMix;

        if (vColor.rgb == black
         || vColor.rgb == red
         || vColor.rgb == green
         || vColor.rgb == blue
         || vColor.rgb == pink
         || vColor.rgb == yellow
         || vColor.rgb == cyan
         || vColor.rgb == ui1
        ) {
          mixNormal = 0.;
        }

        if (vColor.r == 0.0) { normalColor.r = 0.0; }
        if (vColor.g == 0.0) { normalColor.g = 0.0; }
        if (vColor.b == 0.0) { normalColor.b = 0.0; }
        if (vColor.r == 1.0) { normalColor.r = 1.0; }
        if (vColor.g == 1.0) { normalColor.g = 1.0; }
        if (vColor.b == 1.0) { normalColor.b = 1.0; }

        float depth = (gl_FragCoord.w) * 10.;
        mixNormal = clamp(mixNormal * depth, 0., verticesNormalMix);

        vec3 diffuse = mix(vColor.rgb, normalColor, mixNormal);
        gl_FragColor = vec4(diffuse, shadowsColor);
        `
      );
      outlineMaterial.userData.shader = shader;
    };

    const stageState = {
      width: width0,
      height: height0,
      aspectRatio: aspect0,
    };

    const outlineShaderMaterial = new THREE.ShaderMaterial({
      vertexShader: OUTLINE_SHADER.vertex,
      fragmentShader: OUTLINE_SHADER.fragment,
      transparent: true,
      uniforms: {
        tDiffuse: new THREE.Uniform(null),
        resolutionScale: new THREE.Uniform(outlinePassParams.resolutionScale),
        resolution: new THREE.Uniform(
          new THREE.Vector2(
            stageState.width * outlinePassParams.resolutionScale,
            stageState.height * outlinePassParams.resolutionScale
          )
        ),
        threshold: new THREE.Uniform(outlinePassParams.threshold),
        outlineThickness: new THREE.Uniform(outlinePassParams.outlineThickness),
        outlineBlend: new THREE.Uniform(outlinePassParams.outlineBlend),
        contourBlend: new THREE.Uniform(outlinePassParams.contourBlend),
        sourceMix: new THREE.Uniform(outlinePassParams.sourceMix),
        effectMix: new THREE.Uniform(outlinePassParams.effectMix),
        backgroundMix: new THREE.Uniform(outlinePassParams.backgroundMix),
        ambiantColor: new THREE.Uniform(new THREE.Color('#252423')),
        backgroundColor: new THREE.Uniform(new THREE.Color(colors.backgroundColor)),
        outlineColor: new THREE.Uniform(new THREE.Color(colors.outlineColor)),
        rimColor: new THREE.Uniform(new THREE.Color(colors.rimColor)),
        rimIntensity: new THREE.Uniform(outlinePassParams.rimIntensity),
        shadowColor: new THREE.Uniform(new THREE.Color(colors.shadowColor)),
        shadowIntensity: new THREE.Uniform(outlinePassParams.shadowIntensity),
        worldColor1: new THREE.Uniform(new THREE.Color(colors.worldColor1)),
      },
    });

    const composer = new EffectComposer(renderer);
    const renderScenePass = new RenderPass(scene, camera);
    const outlinePass = new ShaderPass(outlineShaderMaterial, 'tDiffuse');
    const outputPass = new OutputPass();

    composer.addPass(renderScenePass);
    composer.addPass(outlinePass);
    composer.addPass(outputPass);

    const updateStageDimensions = () => {
      stageState.width = (domViewportEl.offsetWidth || window.innerWidth) & -2;
      stageState.height = (domViewportEl.offsetHeight || window.innerHeight) & -2;
      stageState.aspectRatio = stageState.width / Math.max(1, stageState.height);

      camera.aspect = stageState.aspectRatio;
      camera.fov = fov * ((stageState.height >= 1000 ? stageState.height : 1000) / 1000);
      camera.updateProjectionMatrix();

      renderer.setSize(stageState.width, stageState.height);
      renderer.domElement.style.position = 'absolute';
      renderer.domElement.style.top = '0px';
      renderer.domElement.style.left = '0px';

      cssRenderer.setSize(stageState.width, stageState.height);
      cssRenderer.domElement.style.position = 'absolute';
      cssRenderer.domElement.style.top = '0px';
      cssRenderer.domElement.style.left = '0px';

      labelsRenderer.setSize(stageState.width, stageState.height);
      labelsRenderer.domElement.style.position = 'absolute';
      labelsRenderer.domElement.style.top = '0px';
      labelsRenderer.domElement.style.left = '0px';

      lines.updateDimensions();

      const dprScale = isSoftwareWebGL ? 1 : Math.min(Math.max(window.devicePixelRatio || 1.5, 1.5), 2);
      const edgeScale = Math.max(dprScale * 2, outlinePassParams.resolutionScale);
      outlineShaderMaterial.uniforms.resolution.value.set(
        stageState.width * edgeScale,
        stageState.height * edgeScale
      );
      outlineShaderMaterial.uniforms.outlineThickness.value = outlinePassParams.outlineThickness;
      renderer.setPixelRatio(dprScale);
      renderer.setSize(stageState.width, stageState.height);
      composer.setPixelRatio(dprScale);
      composer.setSize(stageState.width, stageState.height);
    };

    updateStageDimensions();

    // 3D Hierarchy & Toolbox Labels
    const engineRoot = new THREE.Group();
    const easesObjects: THREE.Group[] = [];
    const caseFrontVentObjects: THREE.Group[] = [];
    const caseBackVentObjects: THREE.Group[] = [];
    const case01Objects: THREE.Group[] = [];
    const case02FrontObjects: THREE.Group[] = [];
    const case02BackObjects: THREE.Group[] = [];

    const modulesObjects = {
      animate: new THREE.Group(),
      draggable: new THREE.Group(),
      scroll: new THREE.Group(),
      engine: new THREE.Group(),
      scope: new THREE.Group(),
      timer: new THREE.Group(),
      stagger: new THREE.Group(),
      spring: new THREE.Group(),
      svg: new THREE.Group(),
      timeline: new THREE.Group(),
      renderer: new THREE.Group(),
      waapi: new THREE.Group(),
      case01: new THREE.Group(),
      case02: new THREE.Group(),
      case02Back: new THREE.Group(),
    };

    const createToolboxLabel = (
      name: string,
      parentObj: THREE.Object3D,
      x = 0,
      y = 0,
      z = 0,
      colorClass?: string
    ) => {
      const li = document.createElement('li');
      const pointEl = document.createElement('div');
      const textEl = document.createElement('div');
      const isRightObj = x > 0;
      const targetUl = isRightObj ? leftLabelsEl : rightLabelsEl;
      if (targetUl) targetUl.appendChild(li);

      textEl.classList.add('module-label-text', `module-${name}`);
      pointEl.classList.add('module-label-point');
      li.innerHTML = name;
      textEl.innerHTML = name;
      if (colorClass) {
        li.classList.add(colorClass);
        textEl.classList.add(colorClass);
      }

      const pointObj = new CSS2DObject(pointEl);
      const textObj = new CSS2DObject(textEl);
      utils.set(pointObj, { x, y, z });
      utils.set(textObj, { x: 0, y: 1.25, z });

      parentObj.add(pointObj);
      parentObj.add(textObj);
      labelsRenderer.domElement.appendChild(pointEl);
      labelsRenderer.domElement.appendChild(textEl);
      lines.createLine(li, pointEl, !isRightObj, colorClass);
    };

    utils.set(modulesObjects.waapi, { z: 2.6, scale: 0.8 });
    createToolboxLabel('waapi', modulesObjects.waapi, -1, 0, 0, 'color-waapi');
    utils.set(modulesObjects.timeline, { z: 2.05 });
    createToolboxLabel('timeline', modulesObjects.timeline, -1, 0, 0, 'color-timeline');
    utils.set(modulesObjects.stagger, { z: 1.52 });
    createToolboxLabel('stagger', modulesObjects.stagger, -1, 0, 0, 'color-utils');
    utils.set(modulesObjects.svg, { z: 1.16 });
    createToolboxLabel('svg', modulesObjects.svg, -1, 0, 0, 'color-svg');
    utils.set(modulesObjects.spring, { z: 0.99 });
    createToolboxLabel('spring', modulesObjects.spring, -1, 0, 0, 'color-easings');
    utils.set(modulesObjects.animate, { z: 0 });
    createToolboxLabel('animation', modulesObjects.animate, -1, 0, 0, 'color-animation');
    utils.set(modulesObjects.timer, { z: 0.6 });
    createToolboxLabel('timer', modulesObjects.timer, 1, 0, 0, 'color-timer');
    createToolboxLabel('easings', modulesObjects.animate, 1, 0, 0, 'color-easings');
    utils.set(modulesObjects.draggable, { z: -0.62 });
    createToolboxLabel('draggable', modulesObjects.draggable, 1, 0, 0, 'color-draggable');
    utils.set(modulesObjects.scroll, { z: -1.05 });
    createToolboxLabel('scroll', modulesObjects.scroll, 1, 0, 0, 'color-events');
    utils.set(modulesObjects.engine, { z: -1.85 });
    utils.set(modulesObjects.scope, { z: -1.81 });
    createToolboxLabel('scope', modulesObjects.scope, 1, 0, 0, 'color-scope');
    utils.set(modulesObjects.renderer, { z: 2.7, scale: 0.98 });
    utils.set(modulesObjects.case01, { z: 1.8 });
    utils.set(modulesObjects.case02, { z: 0.35 });
    utils.set(modulesObjects.case02Back, { z: -1.78 });

    Object.values(modulesObjects).forEach((obj) => engineRoot.add(obj));

    for (let i = 0; i < 13; i++) {
      const grp = new THREE.Group();
      easesObjects.push(grp);
    }
    for (let i = 0; i < 15; i++) {
      const front = new THREE.Group();
      const back = new THREE.Group();
      caseFrontVentObjects.push(front);
      caseBackVentObjects.push(back);
      modulesObjects.case02.add(front);
      modulesObjects.case02Back.add(back);
    }
    for (let i = 0; i < 4; i++) {
      const c1 = new THREE.Group();
      const c2f = new THREE.Group();
      const c2b = new THREE.Group();
      case01Objects.push(c1);
      case02FrontObjects.push(c2f);
      case02BackObjects.push(c2b);
      modulesObjects.case01.add(c1);
      modulesObjects.case02.add(c2f);
      modulesObjects.case02Back.add(c2b);
    }

    // Update module label texts with live bundle sizes
    document.querySelectorAll<HTMLElement>('.module-label-text').forEach((el) => {
      const modClass = el.classList[1];
      if (!modClass) return;
      const bar = document.querySelector<HTMLElement>(`.modules-sizes-chart .chart-bar.${modClass}`);
      if (bar?.dataset.size) {
        el.innerHTML = `<div><span class="label-dot"></span><span class="size">${bar.dataset.size}</span> KB</div>`;
      }
    });

    // Ensure chart bars have exact calculated widths and initial bundle size
    const chartBars = document.querySelectorAll<HTMLElement>('.modules-sizes-chart .chart-bar');
    const bundleMetrics = calculateBundleSizes(
      Array.from(chartBars).map((b) => ({
        className: b.classList[1] || '',
        colorClass: b.classList[2] || '',
        size: Number(b.dataset.size || 0),
      })),
      CORE_KEPT_MODULES
    );
    const bundleSizeEl = document.querySelector<HTMLElement>('.modules-bundle-size span');
    if (bundleSizeEl) {
      bundleSizeEl.innerHTML = utils.roundPad(bundleMetrics.totalKb, 2);
    }

    // Scene Assembly & Lights
    const cssGroup = new THREE.Group();
    const worldGroup = new THREE.Group();
    const css3dObj = new CSS3DObject($output);
    $output.style.pointerEvents = 'none';
    css3dObj.scale.setScalar(0.5);

    utils.set(engineRoot, { id: 'engine scale', scale: 10 });
    utils.set(cssGroup, { id: 'css scale', scale: 0.1 });
    cssGroup.add(css3dObj);
    worldGroup.add(engineRoot);
    worldGroup.add(cssGroup);
    scene.add(worldGroup);
    camera.lookAt(scene.position);

    const ambientLight = new THREE.AmbientLight(0xffffff, 2);
    const directionalLight = new THREE.DirectionalLight(0xffffff, 1);

    const lightsProxy = {
      _x: -200,
      _y: 135,
      _z: -80,
      get x() {
        return this._x;
      },
      set x(v: number) {
        this._x = v;
        directionalLight.position.x = v;
        directionalLight.lookAt(scene.position);
      },
      get y() {
        return this._y;
      },
      set y(v: number) {
        this._y = v;
        directionalLight.position.y = v;
        directionalLight.lookAt(scene.position);
      },
      get z() {
        return this._z;
      },
      set z(v: number) {
        this._z = v;
        directionalLight.position.z = v;
        directionalLight.lookAt(scene.position);
      },
    };
    lightsProxy.x = -200;
    lightsProxy.y = 135;
    lightsProxy.z = -80;

    worldGroup.add(ambientLight);
    worldGroup.add(directionalLight);

    // 2D Canvases & Clock
    const gridDims: [number, number] = [13, 13];
    const heartCenterIdx = 84;

    const heartCanvas = new Canvas2DScene($output);
    heartCanvas.$canvas.classList.add('heart-canvas', 'grid-canvas');

    const dottedGridCanvas = new Canvas2DScene($output);
    dottedGridCanvas.$canvas.classList.add('dotted-grid-canvas', 'grid-canvas');

    const staggeringDemoEl = $output.querySelector('#staggering-demo') as HTMLElement;
    const staggeringCanvas = new Canvas2DScene(staggeringDemoEl);
    staggeringCanvas.$canvas.classList.add('staggering-canvas', 'grid-canvas');

    const staggerColor = String(utils.get('[data-demo="staggering"]', '--hex-current-1') || '#FFA828');
    const redColor = String(utils.get(document.body, '--hex-red-1') || '#FF4B4B');

    const gridW = dottedGridCanvas.width * 0.5;
    const gridH = dottedGridCanvas.height * 0.5;
    const stepX = gridW / (gridDims[0] - 1);
    const stepY = gridH / (gridDims[1] - 1);
    const offsetX = (dottedGridCanvas.width - gridW) / 2;
    const offsetY = (dottedGridCanvas.height - gridH) / 2;

    for (let row = 0; row < gridDims[0]; row++) {
      for (let col = 0; col < gridDims[1]; col++) {
        const x = offsetX + col * stepX;
        const y = offsetY + row * stepY;
        dottedGridCanvas.addCircle(1, redColor, { x, y });
        heartCanvas.addCircle(1, redColor, { x, y });
        staggeringCanvas.addCircle(1, staggerColor, { x, y });
      }
    }

    const easingsLinesCanvas = new Canvas2DScene($output);
    easingsLinesCanvas.$canvas.classList.add('easings-lines-canvas', 'grid-canvas');

    const easingsDotsCanvas = new Canvas2DScene($output);
    easingsDotsCanvas.$canvas.classList.add('easings-dots-canvas', 'grid-canvas');

    const linesOpacityStagger = stagger([0.75, 0.1], { from: 'center', ease: 'in(1)' });
    const dotsOpacityStagger = stagger([1, 0.75], { from: 'center', ease: 'in(1)' });
    const linesCount = 73;
    const dotsCount = 37;
    const linePadX = 30;
    const linePadY = 82;
    const dotPadX = 80;
    const dotAmplitude = 78;

    for (let i = 0; i < linesCount; i++) {
      easingsLinesCanvas.addLine(linePadX, 0, easingsLinesCanvas.width - linePadX, 0, 2, redColor, {
        scaleX: 0,
      });
    }
    utils.set(easingsLinesCanvas.lines, {
      id: 'easings lines opacity',
      opacity: linesOpacityStagger,
      y: stagger([linePadY, easingsLinesCanvas.height - linePadY]),
    });

    for (let i = 0; i < dotsCount; i++) {
      easingsDotsCanvas.addCircle(3, redColor, { y: easingsDotsCanvas.height / 2 });
    }
    utils.set(easingsDotsCanvas.circles, {
      id: 'dots circles opacity',
      opacity: dotsOpacityStagger,
      x: stagger([dotPadX, easingsDotsCanvas.width - dotPadX]),
    });

    HEART_MATRIX.forEach((val, idx) => {
      if (heartCanvas.circles[idx]) {
        heartCanvas.circles[idx].scale = val > 0.1 ? val * 12 : 0;
      }
    });
    utils.set(heartCanvas.circles, {
      id: 'heart circles opacity',
      opacity: stagger([0.8, 0.1], { grid: gridDims, from: heartCenterIdx }),
    });

    const heartTimeline = createTimeline({
      id: 'heart',
      autoplay: false,
      onUpdate: () => heartCanvas.render(),
    })
      .add(
        heartCanvas.circles,
        {
          id: 'heart circles scale',
          scale: [{ from: 0 }, { to: 0, duration: 800 }],
          duration: 500,
          loop: true,
          loopDelay: 100,
          ease: 'inOutQuad',
        },
        stagger(150, { grid: gridDims, from: heartCenterIdx, ease: 'in(4)' })
      )
      .init();
    animationsToRevert.push(heartTimeline);

    // 193 Clock Ticks
    const clockContainer = document.createElement('div');
    clockContainer.classList.add('clock');
    $output.appendChild(clockContainer);

    const tickElements: HTMLElement[] = [];
    for (let i = 0; i < 193; i++) {
      const tick = document.createElement('div');
      tick.className = 'tick';
      tick.dataset.index = '0';
      const deg = (360 / 192) * i;
      const rad = (deg * Math.PI) / 180;
      utils.set(tick, {
        id: 'tick x',
        x: 178 * Math.sin(rad),
        y: -178 * Math.cos(rad),
        rotate: deg,
      });
      clockContainer.appendChild(tick);
      tickElements.push(tick);
    }

    // Tag output arcs and demos with their corresponding feature color class
    const sectionContainers = utils.$('.section-container') as HTMLElement[];
    const progressPaths = utils.$('.output-progress path') as SVGPathElement[];
    const progressBgPaths = utils.$('.output-progress-bg path') as SVGPathElement[];
    const progressDrawables = svg.createDrawable(progressPaths);
    const featureSectionDemos = utils.$('.feature-section-demo') as HTMLElement[];
    const featureDemos = utils.$('.feature-demo') as HTMLElement[];
    const labelPolylines = svg.createDrawable('#path-animation polyline');
    const toolboxLabelsSelectors = ['.toolbox-labels-right li', '.toolbox-labels-left li'];

    const featureSections = utils.$('#features-gallery .feature-section') as HTMLElement[];
    featureSections.forEach((sec, idx) => {
      const colorClass = sec.classList[sec.classList.length - 1];
      if (!colorClass) return;
      progressPaths[idx]?.classList.add(colorClass);
      progressBgPaths[idx]?.classList.add(colorClass);
      featureDemos[idx]?.classList.add(colorClass);
      featureSectionDemos[idx]?.classList.add(colorClass);
    });

    // Feature Demo Controllers
    const springEase = spring();
    const outEase = 'out(3)';

    const intuitiveCtrl = new DemoController();
    const intuitiveSq = utils.$('#intuitive-demo .square') as HTMLElement[];
    utils.set(intuitiveSq, { rotate: 0, scale: 0.001 });
    const intuitiveLoop = animate(intuitiveSq, {
      id: 'intuitive-rotate',
      rotate: 90,
      loop: true,
      duration: 750,
      ease: 'inOutExpo',
      autoplay: false,
    });
    animationsToRevert.push(intuitiveLoop);
    intuitiveCtrl.onEnter = () => {
      animate(intuitiveSq, { id: 'intuitive-enter', scale: 1, ease: springEase });
      intuitiveLoop.restart();
    };
    intuitiveCtrl.onLeave = () => {
      animate(intuitiveSq, { id: 'intuitive-leave', scale: 0, duration: 250, ease: outEase });
      intuitiveLoop.pause();
    };

    const compositionCtrl = new DemoController();
    const additiveShapes = utils.$('#additive-demo .shape') as HTMLElement[];
    const compEases = ['inOutQuad', 'inOutSine', 'inOutExpo', spring()];
    utils.set(additiveShapes, { x: 0, y: 0, rotate: 0, scale: 0 });
    const compTimers: Array<{ cancel: () => void }> = [];

    const runCompProp = (
      el: HTMLElement,
      prop: 'x' | 'y' | 'rotate' | 'scale',
      valFn: () => number,
      idx: number
    ) => {
      if (disposed) return;
      const dur = utils.random(500, 2000);
      const opts: AnimationParams = {
        id: `composition-${prop}-${idx}`,
        duration: dur,
        ease: utils.randomPick(compEases),
        composition: 'none',
        [prop]: valFn,
      };
      compTimers.push(animate(el, opts));
      compTimers.push(
        createTimer({
          duration: dur * 0.8,
          onComplete: () => runCompProp(el, prop, valFn, idx),
        })
      );
      if (compTimers.length > 640) compTimers.shift();
    };
    compositionCtrl.onEnter = () => {
      compTimers.forEach((t) => t.cancel());
      compTimers.length = 0;
      additiveShapes.forEach((el, idx) => {
        runCompProp(el, 'x', () => utils.random(-90, 90), idx);
        runCompProp(el, 'y', () => utils.random(-90, 90), idx);
        runCompProp(el, 'rotate', () => utils.random(-90, 90), idx);
        runCompProp(el, 'scale', () => utils.random(0.05, 0.4, 4), idx);
      });
    };
    compositionCtrl.onLeave = () => {
      animate(additiveShapes, { id: 'composition-leave', scale: 0, duration: 250, ease: outEase });
      compTimers.forEach((t) => t.cancel());
      compTimers.length = 0;
    };

    const svgCtrl = new DemoController();
    const svgTracks = utils.$('#drawable-demo .svg-track') as HTMLElement[];
    const svgHighlight = svg.createDrawable('#drawable-demo .svg-track-higlight path');
    const svgBg = svg.createDrawable('#drawable-demo .svg-track-bg path');
    utils.set(svgTracks, { rotateX: 90, rotateZ: 0, z: 0, scale: 0 });
    const svgLoopTl = createTimeline({ id: 'svg-utils', autoplay: false })
      .add(
        '#drawable-demo .svg-car',
        {
          ease: 'linear',
          duration: 10000,
          loop: true,
          ...svg.createMotionPath('#drawable-demo .svg-track-bg path'),
        },
        0
      )
      .add(svgHighlight, { draw: '0 1', ease: 'linear', duration: 10000, loop: true }, 0)
      .add(svgTracks, { rotateZ: 360, ease: 'linear', duration: 20000, loop: true }, 0);
    animationsToRevert.push(svgLoopTl);
    svgCtrl.onEnter = () => {
      animate(svgBg, { id: 'svg-bg-draw', draw: ['0 0', '0 1'], duration: 1000, ease: 'inOutExpo' });
      animate(svgTracks, {
        id: 'svg-track-enter',
        rotateX: { to: 45, duration: 1000 },
        scale: [0.8, 1],
        z: (_el, i) => (i ? 10 : 5),
        ease: 'out(3)',
        duration: 350,
      });
      svgLoopTl.restart();
    };
    svgCtrl.onLeave = () => {
      animate(svgTracks, {
        id: 'svg-track-leave',
        rotateX: 90,
        z: 0,
        scale: 0.8,
        ease: 'inOut(3)',
        duration: 250,
      });
      svgLoopTl.pause();
    };

    const clockworkCtrl = new DemoController();
    const clockworkTl = createTimeline({ id: 'clockwork', autoplay: false })
      .set('.clock .tick:last-child', { opacity: 0 }, 0)
      .add(
        '.clock .tick:not(:last-child)',
        {
          x: (el: Target, idx = 0) => {
            const dist = idx % 12 ? 6 : 12;
            const rot = (Number(utils.get(el, 'rotate', false)) * Math.PI) / 180;
            return '+=' + dist * Math.sin(rot);
          },
          y: (el: Target, idx = 0) => {
            const dist = idx % 12 ? 6 : 12;
            const rot = (Number(utils.get(el, 'rotate', false)) * Math.PI) / 180;
            return '-=' + dist * Math.cos(rot);
          },
          opacity: { to: 1, duration: 0, ease: 'linear', delay: 45 },
          scaleX: 2,
          ease: 'inOutQuad',
          duration: 50,
          loop: 1,
          alternate: true,
          composition: 'none',
        },
        stagger(10)
      )
      .set('.clock .tick:first-child', { opacity: 0 }, '<-=90')
      .set('.clock .tick:last-child', { opacity: 0.5 }, '<<')
      .add(
        svg.createDrawable('.clock-grid .circle-grid-drawable path'),
        {
          draw: ['1 1', '0 1'],
          strokeWidth: ['20', '5'],
          opacity: [1, 0.15],
          ease: 'linear',
          duration: ((el: Target) => {
            const idStr = (el as Element).getAttribute('id') || '0_0.125';
            return Number(idStr.split('_')[1] || 0.125) * 1920;
          }) as unknown as number,
          delay: stagger(240),
        },
        50
      )
      .add('.timeline-playhead', { rotate: 360, ease: 'linear', duration: 1920 }, 50)
      .init();
    animationsToRevert.push(clockworkTl);
    clockworkCtrl.syncable = clockworkTl;
    clockworkCtrl.onEnter = () => {
      animate(tickElements, {
        id: 'clockwork-enter',
        scaleY: (_el: Target, idx = 0) => (idx % 12 ? 1.5 : 2.25),
        duration: 350,
      });
    };
    clockworkCtrl.onLeave = () => {
      animate(tickElements, { id: 'clockwork-leave', scaleY: 1, duration: 250 });
    };

    const staggeringCtrl = new DemoController();
    const stOffset = 200;
    utils.set(staggeringCanvas.circles, {
      opacity: stagger([0, 1], {
        grid: gridDims,
        from: 'center',
        reversed: true,
        modifier: (v) => (utils.round(v + 0.25, 0) ? 1 : 0),
      }),
    });
    const staggeringTl = createTimeline({
      id: 'staggering',
      autoplay: false,
      onUpdate: () => staggeringCanvas.render(),
    })
      .add(
        staggeringCanvas.circles,
        {
          scale: [
            1,
            stagger([15, 1], { grid: gridDims, from: 'center' }),
            { to: 1, duration: 500 },
          ],
          opacity: [{ to: ['-=0.8', '+=0.8'] }, { to: '-=0.8', delay: 900 }],
          x: [
            { to: stagger([stOffset, stOffset + 110], { grid: gridDims, from: 'center', axis: 'x' }), duration: 500 },
            { to: stagger([stOffset, stOffset + 100], { grid: gridDims, from: 'center', axis: 'x' }), duration: 1000 },
          ],
          y: [
            { to: stagger([stOffset, stOffset + 110], { grid: gridDims, from: 'center', axis: 'y' }), duration: 500 },
            { to: stagger([stOffset, stOffset + 100], { grid: gridDims, from: 'center', axis: 'y' }), duration: 1000 },
          ],
          duration: 750,
          loop: true,
          ease: 'inOutQuad',
        },
        stagger(200, { grid: gridDims, from: 'center', ease: 'in', start: 50 })
      )
      .init();
    animationsToRevert.push(staggeringTl);
    staggeringCtrl.onEnter = () => staggeringTl.restart();
    staggeringCtrl.onLeave = () => staggeringTl.pause();

    const draggableCtrl = new DemoController();
    const draggableEls = utils.$('#draggable-demo .draggable') as HTMLElement[];
    if (draggableEls.length > 0) {
      const dragSpring = spring({ stiffness: 120, damping: 6 });
      const dragInstance = createDraggable(draggableEls, {
        container: [0, 0, 0, 0],
        containerFriction: 0.5,
        releaseContainerFriction: 0,
        releaseEase: dragSpring,
        onGrab: () => {
          animate(draggableEls[0], { id: 'draggable-grab', scale: 0.8, duration: 350, ease: 'out(3)' });
        },
        onRelease: () => {
          animate(draggableEls[0], { id: 'draggable-release', scale: 1, duration: 350, ease: 'out(3)' });
        },
      });
      animationsToRevert.push(dragInstance);
      dragInstance.progressX = 0.5;
      dragInstance.progressY = 0.5;

      const onDragEnter = () => {
        if (!dragInstance.grabbed) {
          animate(draggableEls[0], { id: 'draggable-hover-in', scale: 1.15, duration: 350, ease: 'out(3)' });
        }
      };
      const onDragLeave = () => {
        if (!dragInstance.grabbed) {
          animate(draggableEls[0], { id: 'draggable-hover-out', scale: 1, duration: 350, ease: 'out(3)' });
        }
      };
      draggableEls[0].addEventListener('pointerenter', onDragEnter);
      draggableEls[0].addEventListener('pointerleave', onDragLeave);
      cleanups.push(() => {
        draggableEls[0]?.removeEventListener('pointerenter', onDragEnter);
        draggableEls[0]?.removeEventListener('pointerleave', onDragLeave);
      });

      draggableCtrl.onEnter = () => {
        dragInstance.progressX = 0.5;
        dragInstance.progressY = 0.5;
        animate(draggableEls, { id: 'draggable-enter', scale: [0, 1], ease: springEase });
      };
      draggableCtrl.onLeave = () => {
        animate(draggableEls, { id: 'draggable-leave', scale: 0, ease: outEase, duration: 350 });
      };
    }

    const scrollCtrl = new DemoController();
    const sphereLoopTl = createTimeline({ id: 'sphere-loop', autoplay: false })
      .add(
        '#scrollable-demo path',
        {
          x: [-4, 4, { to: -4, duration: 1500 }],
          y: [-4, 4, { to: -4, duration: 1500 }],
          strokeWidth: [2, 4, { to: 2, duration: 1500 }],
          loop: true,
          duration: 2500,
          loopDelay: 0,
          ease: 'inOut(2)',
        },
        stagger(200, { reversed: true })
      )
      .init()
      .seek(10000);
    animationsToRevert.push(sphereLoopTl);
    scrollCtrl.syncable = createTimeline({ id: 'scroll-drawable', autoplay: false }).add(
      svg.createDrawable('#scrollable-demo path'),
      {
        draw: [
          { to: stagger([0, 1], { modifier: (v) => `${v} ${v + 1.01}` }) },
          { to: stagger([0, 1], { modifier: (v) => `${v + 1.01} ${v + 1.01}` }) },
        ],
        ease: 'inOut(3)',
        delay: stagger(40, { reversed: true }),
      }
    );
    animationsToRevert.push(scrollCtrl.syncable);
    scrollCtrl.onEnter = () => sphereLoopTl.play();
    scrollCtrl.onLeave = () => sphereLoopTl.pause();

    const responsiveCtrl = new DemoController();
    const respAxis = { x: 0, y: 1 };
    const respLoopTl = createTimeline({ id: 'responsive-loop', autoplay: false })
      .add(
        '.responsive-viewport .circle',
        {
          y: { to: [-50, 50], modifier: (v) => v * respAxis.y },
          x: { to: [-50, 50], modifier: (v) => v * respAxis.x },
          alternate: true,
          loop: true,
          duration: 750,
          ease: 'inOutQuad',
        },
        stagger(100, { start: 0 })
      )
      .seek(1000);
    animationsToRevert.push(respLoopTl);
    responsiveCtrl.syncable = createTimeline({ id: 'responsive', autoplay: false })
      .add('.responsive-viewport', {
        width: ['80%', '50%'],
        height: ['50%', '80%'],
        ease: 'inOutExpo',
      })
      .add(respAxis, { x: 1, y: 0, ease: 'inOut(6)' }, '<<')
      .add(
        '.responsive-viewport .shape',
        {
          x: [stagger([-110, 110]), 0],
          y: [0, stagger([-110, 110])],
          ease: 'inOut(6)',
        },
        '<<'
      )
      .init();
    animationsToRevert.push(responsiveCtrl.syncable);
    responsiveCtrl.onEnter = () => {
      animate('.responsive-viewport .circle', {
        id: 'responsive-enter',
        scale: [0, 1],
        ease: springEase,
        delay: stagger(40),
      });
      respLoopTl.play();
    };
    responsiveCtrl.onLeave = () => {
      animate('.responsive-viewport .circle', {
        id: 'responsive-leave',
        scale: 0,
        ease: outEase,
        duration: 350,
      });
      respLoopTl.pause();
    };

    const demoControllers: Record<string, DemoController> = {
      intuitive: intuitiveCtrl,
      composition: compositionCtrl,
      svgUtils: svgCtrl,
      clockwork: clockworkCtrl,
      staggering: staggeringCtrl,
      draggable: draggableCtrl,
      scroll: scrollCtrl,
      responsive: responsiveCtrl,
    };

    // Hero easings cycle timeline (mt)
    const easesKeys = Object.keys(eases);
    const inList: string[] = [];
    const outList: string[] = [];
    const inOutList: string[] = [];
    const outInList: string[] = [];
    const miscList: string[] = [];

    for (const key of easesKeys) {
      if (key === 'irregular' || key === 'cubicBezier' || key === 'linear') continue;
      if (key.startsWith('inOut')) inOutList.push(key);
      else if (key.startsWith('outIn')) outInList.push(key);
      else if (key.startsWith('in')) inList.push(key);
      else if (key.startsWith('out')) outList.push(key);
      else miscList.push(key);
    }

    const cycleEases: Array<string | ReturnType<typeof steps>> = [];
    if (outList[2]) cycleEases.push(outList[2]);
    if (inOutList[4]) cycleEases.push(inOutList[4]);
    cycleEases.push(steps(utils.random(3, 7, 0)));

    utils.shuffle(inList);
    utils.shuffle(outList);
    utils.shuffle(inOutList);
    utils.shuffle(outInList);
    utils.shuffle(miscList);

    const maxLen = Math.max(
      inList.length,
      outList.length,
      inOutList.length,
      outInList.length,
      miscList.length
    );
    for (let i = 0; i < maxLen; i++) {
      if (i < inList.length) cycleEases.push(inList[i]);
      if (i < outList.length) cycleEases.push(outList[i]);
      if (i < inOutList.length) cycleEases.push(inOutList[i]);
      if (i < outInList.length) cycleEases.push(outInList[i]);
      if (i < miscList.length) cycleEases.push(miscList[i]);
    }

    const makeStagger =
      (
        values: [number, number],
        ease: string | ReturnType<typeof steps>,
        from: 'center' | 'last',
        reversed: boolean
      ) =>
      stagger(values, { ease: ease as string, from, reversed });

    const headingTimeline = createTimeline({
      id: 'heading-animation',
      loop: true,
      autoplay: false,
      onUpdate: () => {
        easingsLinesCanvas.render();
        easingsDotsCanvas.render();
      },
      defaults: { duration: 500 },
    });
    animationsToRevert.push(headingTimeline);

    for (let i = 0; i < cycleEases.length; i++) {
      const easeFn = cycleEases[i];
      headingTimeline
        .add(easingsLinesCanvas.lines, {
          id: 'easings lines scale x',
          scaleX: makeStagger([0.01, 0.75], easeFn, 'center', true),
          delay: stagger(10, { from: 'center' }),
          ease: easeFn as string,
        })
        .add(
          easesObjects,
          {
            id: 'engine eases y',
            y: makeStagger([0, 0.08], easeFn, 'center', true),
            delay: stagger(20, { from: 'center' }),
            ease: easeFn as string,
          },
          '<<'
        )
        .add(
          easingsDotsCanvas.circles,
          {
            id: 'dots circles y',
            y: makeStagger(
              [easingsDotsCanvas.height * 0.5 - dotAmplitude, easingsDotsCanvas.height * 0.5 + dotAmplitude],
              easeFn,
              'last',
              false
            ),
            delay: stagger(20, { from: 'center' }),
            ease: easeFn as string,
          },
          '<<'
        );
    }

    headingTimeline
      .add(easingsLinesCanvas.lines, {
        id: 'easings lines scale x 2',
        scaleX: 0,
        delay: stagger(10, { from: 'center' }),
      })
      .add(
        easesObjects,
        {
          id: 'engine eases y 2',
          y: 0,
          delay: stagger(20, { from: 'center' }),
        },
        '<<'
      )
      .add(
        easingsDotsCanvas.circles,
        {
          id: 'dots circles y 2',
          y: easingsDotsCanvas.height * 0.5,
          delay: stagger(20, { from: 'center' }),
        },
        '<<'
      );

    // Features Timeline (Ge) + Media Scope
    const scope = createScope({ mediaQueries: MEDIA_QUERIES });
    cleanups.push(() => scope.revert());

    const sectionTexts = utils.$('#features-gallery .section-text') as HTMLElement[];
    const sectionTextHeadings = utils.$('#features-gallery .section-text-heading') as HTMLElement[];

    let tickColorAnim: ReturnType<typeof animate> | null = null;
    let gridColorAnim: ReturnType<typeof animate> | null = null;
    let lastTickHexColor = '';

    const updateTickColors = (hexColor: string) => {
      if (hexColor === lastTickHexColor) return;
      lastTickHexColor = hexColor;
      tickColorAnim?.cancel();
      gridColorAnim?.cancel();
      tickColorAnim = animate(clockContainer, {
        id: 'tick-color',
        color: hexColor,
        duration: 250,
        ease: 'out(3)',
        composition: 'none',
      });
      gridColorAnim = animate(dottedGridCanvas.circles, {
        id: 'dotted-grid-color',
        color: hexColor,
        duration: 250,
        ease: 'out(3)',
        delay: stagger(15, { from: 'center', grid: gridDims }),
        onUpdate: () => dottedGridCanvas.render(),
        composition: 'none',
      });
    };

    scope.add((s) => {
      if (!s) return;
      s.add('toggleText', (idx: number, hide: boolean) => {
        if (s.matches.minM) return;
        animate(sectionTexts[idx], {
          id: `toggle-text-${idx}`,
          opacity: hide ? 0 : 1,
          duration: 250,
          ease: 'inOut(3)',
        });
      });
    });

    const featuresTimeline = createTimeline({
      id: 'features',
      defaults: { composition: 'none' },
      autoplay: false,
    });
    animationsToRevert.push(featuresTimeline);

    featureSections.forEach((sec, idx) => {
      const demoEl = featureDemos[idx];
      const secDemoEl = featureSectionDemos[idx];
      const ctrl = demoControllers[sec.dataset.demo || ''];
      const heading = sectionTextHeadings[idx];
      const pEl = heading?.querySelector('p');
      const h2El = heading?.querySelector('h2');
      const ulEl = sec.querySelector('ul');
      const liEls = ulEl ? Array.from(ulEl.querySelectorAll('li')) : [];
      const iconEls = ulEl ? Array.from(ulEl.querySelectorAll('li .icon')) : [];
      const isLast = idx === featureSections.length - 1;
      const secHexColor = String(utils.get(sec, '--hex-current-1') || redColor);
      const secLeaveHexColor = isLast ? String(utils.get(sec, '--hex-red-1') || redColor) : secHexColor;

      if (ulEl) utils.set(ulEl, { id: 'text ul opacity', opacity: 0 });
      if (pEl && h2El) utils.set([pEl, h2El], { id: 'text p opacity', opacity: 0.5 });

      featuresTimeline
        .call((tl) => {
          const back = tl.backwards;
          if (demoEl && secDemoEl) {
            if (ctrl) back ? ctrl.onLeave() : ctrl.onEnter();
            animate([demoEl, secDemoEl], {
              id: `feature-enter-demo-${idx}`,
              opacity: back ? 0 : 1,
              duration: 250,
              ease: 'inOut(3)',
            });
            if (pEl && h2El) {
              animate([pEl, h2El], {
                id: `feature-enter-text-${idx}`,
                opacity: back ? 0.5 : 1,
                duration: 250,
                ease: 'out(3)',
              });
            }
            if (scope.matches.minM && ulEl) {
              if (back) {
                animate(ulEl, {
                  id: `feature-hide-ul-${idx}`,
                  opacity: 0,
                  duration: 250,
                  delay: 0.001,
                  ease: 'out(3)',
                });
              } else {
                animate(ulEl, {
                  id: `feature-show-ul-${idx}`,
                  opacity: 1,
                  '--scaleX': { to: [0, 1], duration: 300, ease: 'inOut(2.4)' },
                  duration: 350,
                  ease: 'inOut(3)',
                });
                animate(liEls, {
                  id: `feature-show-li-${idx}`,
                  opacity: [0, 1],
                  duration: 250,
                  delay: stagger(100, { start: 350 }),
                  ease: 'inOut(3)',
                });
                animate(iconEls, {
                  id: `feature-show-icon-${idx}`,
                  translateX: ['-.25rem', 0],
                  duration: 250,
                  delay: stagger(100, { start: 350 }),
                  ease: 'inOut(3)',
                  onComplete: utils.cleanInlineStyles,
                });
              }
            } else {
              scope.methods.toggleText?.(idx, back);
            }
          }
          sec.classList.toggle('is-in-view', !back);
          updateTickColors(secHexColor);
        })
        .add(progressDrawables[idx], { id: 'progress bars draw', draw: '0 1', ease: 'linear' }, idx ? '<' : 0)
        .add(
          [progressDrawables[idx], progressBgPaths[idx]],
          { id: 'progress bars stroke width', strokeWidth: [5, 10], ease: 'outQuart', duration: 50 },
          '<<'
        );

      if (idx > 0) {
        featuresTimeline.add(
          [progressDrawables[idx - 1], progressBgPaths[idx - 1]],
          { id: 'progress bars stroke width 2', strokeWidth: [10, 5], ease: 'outQuart', duration: 50 },
          '<<'
        );
      }

      if (ctrl?.syncable) {
        featuresTimeline.add(
          ctrl.syncable,
          { id: 'demo syncable progress', progress: 1, ease: 'linear' },
          '<<'
        );
      }

      if (isLast) {
        featuresTimeline.add(
          [progressDrawables[progressDrawables.length - 1], progressBgPaths[progressBgPaths.length - 1]],
          { id: 'progress bars stroke width 3', strokeWidth: [10, 5], ease: 'outQuart', duration: 50 }
        );
      }

      featuresTimeline.call((tl) => {
        const back = tl.backwards;
        if (demoEl && secDemoEl) {
          if (ctrl) back ? ctrl.onEnter() : ctrl.onLeave();
          animate([demoEl, secDemoEl], {
            id: `feature-leave-demo-${idx}`,
            opacity: back ? 1 : 0,
            duration: 250,
            ease: 'inOut(3)',
          });
          if (pEl && h2El) {
            animate([pEl, h2El], {
              id: `feature-leave-text-${idx}`,
              opacity: back ? 1 : 0.5,
              duration: 250,
              ease: 'out(3)',
            });
          }
          if (scope.matches.minM && ulEl) {
            animate(ulEl, {
              id: `feature-leave-ul-${idx}`,
              opacity: back ? 1 : 0,
              duration: 250,
              delay: back ? 0.001 : 150,
              ease: 'out(3)',
            });
          } else {
            scope.methods.toggleText?.(idx, !back);
          }
        }
        sec.classList.toggle('is-in-view', back);
        if (back || isLast) {
          updateTickColors(back ? secHexColor : secLeaveHexColor);
        }
      }, '-=1');
    });
    featuresTimeline.init();

    // Intro SplitText & Word Cycling
    const introH2Split = splitText('#intro h2', { words: { class: 'word' }, chars: { class: 'char' } });
    const introPSplit = splitText('#intro p', { words: { class: 'word' } });
    cleanups.push(() => {
      introH2Split.revert();
      introPSplit.revert();
    });

    const introH2Tl = createTimeline({ id: 'text-appear-#intro h2', autoplay: false })
      .add(introH2Split.chars, {
        x: ['.35em', 0],
        opacity: [0, 1],
        duration: 1000,
        delay: stagger(25, { ease: 'outIn(2)' }),
        ease: 'outQuint',
      })
      .add(
        '#intro .section-text h2 .red-dot',
        {
          id: 'red dot x',
          x: ['.25em', '0em'],
          opacity: [0, 1],
          color: { from: '#FFF' },
          duration: 300,
          ease: 'inOut(3)',
        },
        550
      )
      .add(
        '#intro .section-text h2 .red-dot',
        {
          id: 'red dot color',
          color: (el: Target) => String(utils.get(el, '--hex-fg-1') || '#FFFFFF'),
          duration: 1500,
        },
        '<+=500'
      )
      .init();
    animationsToRevert.push(introH2Tl);

    const introPTl = createTimeline({ id: 'text-appear-#intro p', autoplay: false })
      .add(introPSplit.words, {
        x: ['.35em', 0],
        opacity: [0, 1],
        duration: 1000,
        delay: stagger(25, { ease: 'outIn(2)' }),
        ease: 'outQuint',
      })
      .init();
    animationsToRevert.push(introPTl);

    const cyclingWords = ['HTML', 'WebGL', 'CSS', 'Canvas 2D', 'SVG', 'anything'];
    let wordIdx = 0;
    let scrambleTl: ReturnType<typeof createTimeline> | null = null;
    let wordSplitter: ReturnType<typeof splitText> | null = null;
    let isIntroActive = true;
    const [anythingEl] = utils.$('.animate-anything') as HTMLElement[];
    const fg2Color = String(utils.get(document.body, '--hex-fg-2') || '#D6D4D2');

    const getWordSplitter = (el: HTMLElement, nextText?: string) => {
      if (wordSplitter) wordSplitter.revert();
      if (nextText !== undefined) el.innerHTML = nextText;
      wordSplitter = splitText(el, { words: { class: 'word' }, chars: { class: 'char' } });
      return wordSplitter;
    };

    const runScrambleCycle = () => {
      if (disposed || !isIntroActive || !anythingEl) return;
      const chars = getWordSplitter(anythingEl).chars;
      const outWidth = anythingEl.offsetWidth;
      scrambleTl = createTimeline({
        id: 'scramble-out',
        delay: 1000,
        onComplete: () => {
          if (disposed || !isIntroActive || !anythingEl) return;
          const nextSplitter = getWordSplitter(anythingEl, cyclingWords[wordIdx++]);
          if (wordIdx > cyclingWords.length - 1) wordIdx = 0;
          const inWidth = anythingEl.offsetWidth;
          scrambleTl = createTimeline({
            id: 'scramble-in',
            onComplete: () => runScrambleCycle(),
          })
            .add(
              nextSplitter.chars,
              {
                id: 'anything char opacity',
                opacity: [0, 1],
                scaleX: [0, 1],
                x: [10, 0],
                duration: 150,
                delay: stagger(25, { from: 'first', ease: 'in(3)', start: 100 }),
              },
              0
            )
            .add(
              '.animate-anything-dot',
              {
                id: 'anything dot x',
                x: [-inWidth, 0],
                scaleX: [8, 1],
                transformOrigin: ['0% 0%', '0% 0%'],
                color: fg2Color,
                duration: chars.length * 25 + 75,
                ease: 'out(3)',
              },
              0
            )
            .add({ id: 'gap', duration: 750 })
            .init();
        },
      })
        .add(
          chars,
          {
            id: 'chars opacity',
            opacity: 0,
            scaleX: 0,
            duration: 100,
            delay: stagger(25, { from: 'last', ease: 'in(3)' }),
          },
          0
        )
        .add(
          '.animate-anything-dot',
          {
            id: 'anything dot x 2',
            x: -outWidth,
            transformOrigin: ['100% 0%', '100% 0%'],
            scaleX: [4, 1],
            duration: chars.length * 25 + 100,
            delay: 50,
            ease: 'out(3)',
            color: redColor,
          },
          0
        );
    };

    introPTl.onComplete = runScrambleCycle;
    cleanups.push(() => {
      scrambleTl?.cancel();
      wordSplitter?.revert();
    });

    // Learn More CTA Buttons
    const learnMoreBtns = utils.$('.learn-more') as HTMLElement[];
    const handleLearnMore = () => {
      animate(document.documentElement, {
        id: 'scroll-page',
        scrollTop: window.innerHeight * 3,
        ease: 'inOut(2)',
        duration: 2500,
      });
    };
    learnMoreBtns.forEach((btn) => btn.addEventListener('click', handleLearnMore));
    cleanups.push(() => {
      learnMoreBtns.forEach((btn) => btn.removeEventListener('click', handleLearnMore));
    });

    const learnMoreIconsAnim = animate('.learn-more .icon', {
      id: 'learn-more-icons',
      translateY: { to: '+=1.15em' },
      ease: 'linear',
      opacity: { to: [(_t, i) => (i ? 1 : 0), (_t, i) => (i ? 0 : 1)] },
      loop: true,
    });
    animationsToRevert.push(learnMoreIconsAnim);

    // Features ScrollObserver
    const featuresObserver = onScroll({
      target: '#features-gallery',
      container: document.body,
      sync: isSoftwareWebGL ? 1 : 0.9,
      enter: () => 'top top-=1',
      leave: () => 'bottom bottom',
    }).link(featuresTimeline);
    const bodyScrollContainer = (
      featuresObserver as unknown as {
        container?: {
          updateScrollCoords?: () => void;
          scrollTicker?: { pause: () => void; onUpdate?: (self: unknown) => void };
          wakeTicker?: { onComplete?: () => void };
        };
      }
    ).container;
    if (bodyScrollContainer?.wakeTicker && bodyScrollContainer.scrollTicker) {
      const sc = bodyScrollContainer;
      sc.wakeTicker!.onComplete = () => {
        sc.updateScrollCoords?.();
        sc.scrollTicker?.onUpdate?.(sc.scrollTicker);
        sc.scrollTicker?.pause();
      };
    }
    cleanups.push(() => featuresObserver.revert());

    // Section Light / Fixed Section ScrollObservers
    let themeTl: ReturnType<typeof createTimeline> | null = null;
    sectionContainers.forEach((container) => {
      const isLight = container.classList.contains('section-light');
      const enterOffset = container.getAttribute('data-enter-offset') || '';
      const leaveOffset = container.getAttribute('data-leave-offset') || '';
      const fixedEl = container.querySelector('.fixed-section') as HTMLElement | null;
      const dur = 250;
      const easeName = 'inOutQuad';

      const obs = onScroll({
        target: container,
        container: document.body,
        enter: 'top top' + enterOffset,
        leave: 'bottom bottom' + leaveOffset,
        onUpdate: () => {
          if (isLight && isSoftwareWebGL) {
            labelsRenderer.render(scene, camera);
            lines.update();
          }
        },
        onEnter: () => {
          if (fixedEl) {
            utils.set(fixedEl, { id: 'to hide pointer events', pointerEvents: 'auto' });
            animate(fixedEl, { id: 'show-fixed-section', opacity: 1, duration: 350, ease: 'linear' });
          }
          if (isLight) {
            document.body.classList.add('is-light');
            labelsRenderer.render(scene, camera);
            lines.update();
            themeTl?.cancel();
            themeTl = createTimeline({
              id: 'to-light-theme',
              defaults: { duration: dur, ease: easeName, composition: 'none' },
              onUpdate: () => {
                if (isSoftwareWebGL) renderFrame();
              },
            })
              .add(document.body, { id: 'body background color 2', backgroundColor: colors.worldColorLight1 }, 0)
              .add(
                outlineShaderMaterial,
                {
                  id: 'shader material outline blend',
                  outlineBlend: 0.35,
                  contourBlend: 0.35,
                  rimColor: colors.worldColorLight1,
                  worldColor1: colors.worldColorLight1,
                  shadowColor: colors.worldColorLight1,
                  backgroundColor: colors.worldColorLight1,
                  outlineColor: colors.outlineColorLight,
                },
                0
              );
          }
        },
        onLeave: () => {
          if (fixedEl) {
            utils.set(fixedEl, { id: 'to hide pointer events 2', pointerEvents: 'none' });
            animate(fixedEl, { id: 'hide-fixed-section', opacity: 0, duration: 350, ease: 'linear' });
          }
          if (isLight) {
            document.body.classList.remove('is-light');
            themeTl?.cancel();
            themeTl = createTimeline({
              id: 'to-dark-theme',
              defaults: { duration: dur, ease: easeName, composition: 'none' },
              onUpdate: () => {
                if (isSoftwareWebGL) renderFrame();
              },
            })
              .add(document.body, { id: 'body background color 3', backgroundColor: colors.backgroundColor }, 0)
              .add(
                outlineShaderMaterial,
                {
                  id: 'shader material outline blend 2',
                  outlineBlend: 0.4,
                  contourBlend: 0.65,
                  rimColor: colors.rimColor,
                  shadowColor: colors.shadowColor,
                  worldColor1: colors.worldColor1,
                  backgroundColor: colors.backgroundColor,
                  outlineColor: colors.outlineColor,
                },
                0
              );
          }
        },
      });
      cleanups.push(() => obs.revert());
    });

    // Sub-Nav Progress Bar & Cards ScrollObservers
    const labelsEls = utils.$('[data-label]') as HTMLElement[];
    const chaptersEls = utils.$('[data-chapter]') as HTMLElement[];
    const ghostAnimatable = createAnimatable('.scroll-cursor-ghost', {
      x: 150,
      scale: 250,
      opacity: 150,
    });

    scope.add('showCard', (card: HTMLElement, idx: number) => {
      if (card.querySelector('code') && !scope.matches.minM) return;
      animate(card, { id: `show-card-${idx}`, y: 0, opacity: 1, ease: 'inOut(3)', duration: 350 });
    });
    scope.add('hideCard', (card: HTMLElement, idx: number) => {
      if (card.querySelector('code') && !scope.matches.minM) return;
      animate(card, { id: `hide-card-${idx}`, y: '120%', opacity: 0, ease: 'inOut(3)', duration: 250 });
    });

    chaptersEls.forEach((chap, idx) => {
      const btn = document.createElement('a');
      btn.setAttribute('href', `#${chap.getAttribute('id')}`);
      btn.classList.add('scroll-button');
      btn.dataset.index = String(idx);
      scrollBarEl?.appendChild(btn);

      const cardEl = document.querySelector<HTMLElement>(`[data-card="${chap.dataset.chapter}"]`);
      if (cardEl) {
        const enterOff = cardEl.getAttribute('data-enter-offset') || '';
        const leaveOff = cardEl.getAttribute('data-leave-offset') || '';
        utils.set(cardEl, { id: 'card y', y: '120%', opacity: 0 });
        const cardObs = onScroll({
          target: chap,
          enter: 'top top' + enterOff,
          leave: 'top bottom' + leaveOff,
          onEnter: () => scope.methods.showCard?.(cardEl, idx),
          onLeave: () => scope.methods.hideCard?.(cardEl, idx),
        });
        cleanups.push(() => cardObs.revert());
      }
    });

    // Responsive Directional Light
    scope.add((s) => {
      if (!s) return;
      if (s.matches.minM) {
        lightsProxy.x = -200;
        lightsProxy.y = 135;
        lightsProxy.z = -80;
      } else {
        lightsProxy.x = -200;
        lightsProxy.y = 135;
        lightsProxy.z = -110;
      }
    });

    // Main Render Loop
    const renderFrame = () => {
      renderer.info.reset();
      composer.render();
      cssRenderer.render(scene, camera);
      if (document.body.classList.contains('is-light')) {
        labelsRenderer.render(scene, camera);
        lines.update();
      }
    };

    const renderLoopTimer = createTimer({
      id: 'render-loop',
      frameRate: isSoftwareWebGL ? 15 : 60,
      autoplay: false,
      onUpdate: renderFrame,
    });
    animationsToRevert.push(renderLoopTimer);

    const resizeTimer = createTimer({
      id: 'resize-timer',
      duration: 250,
      autoplay: false,
      onComplete: () => {
        updateStageDimensions();
        if (renderLoopTimer.paused) renderLoopTimer.seek(renderLoopTimer.currentTime);
        renderFrame();
      },
    });
    animationsToRevert.push(resizeTimer);

    let hasInitializedResize = false;
    const resizeObserver = new ResizeObserver(() => {
      if (hasInitializedResize) resizeTimer.restart();
      hasInitializedResize = true;
    });
    resizeObserver.observe(domViewportEl);
    cleanups.push(() => resizeObserver.disconnect());

    // Build Meshes from GLTF + DRACO & Setup Main Scroll Timeline
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('/assets/draco/');
    const gltfLoader = new GLTFLoader();
    gltfLoader.setDRACOLoader(dracoLoader);

    const loadGeometry = (url: string) =>
      new Promise<THREE.BufferGeometry>((resolve, reject) => {
        gltfLoader.load(
          url,
          (gltf) => {
            const firstMesh = gltf.scene.children[0] as THREE.Mesh | undefined;
            if (firstMesh?.geometry) resolve(firstMesh.geometry);
            else reject(new Error(`Invalid GLTF model: ${url}`));
          },
          undefined,
          reject
        );
      });

    const loadAllModelsAndStart = async () => {
      try {
        const entries = await Promise.all(
          Object.entries(MODEL_PATHS).map(async ([key, path]) => [key, await loadGeometry(path)] as const)
        );
        if (disposed) return;

        const geometries = Object.fromEntries(entries) as Record<keyof typeof MODEL_PATHS, THREE.BufferGeometry>;

        const createMesh = (
          parent: THREE.Object3D,
          geoKey: keyof typeof MODEL_PATHS,
          props?: AnimationParams
        ) => {
          const mesh = new THREE.Mesh(geometries[geoKey], outlineMaterial);
          if (props) utils.set(mesh, props);
          parent.add(mesh);
          return mesh;
        };

        // 1. Animate + Easing slices
        createMesh(modulesObjects.animate, 'animate01');
        const easePivot = new THREE.Group();
        modulesObjects.animate.add(easePivot);
        const easeContainers: THREE.Group[] = [];
        const easeMeshes: THREE.Mesh[] = [];
        for (let i = 0; i < easesObjects.length; i++) {
          const holder = new THREE.Group();
          const easeObj = easesObjects[i];
          easeContainers.push(holder);
          easePivot.add(holder);
          holder.add(easeObj);
          easeMeshes.push(createMesh(easeObj, 'easing01'));
        }
        utils.set(easeContainers, { x: stagger(0.044), rotateZ: stagger([20, -20]) });
        utils.set(easeMeshes, { y: stagger([-0.07, -0.11], { from: 'center', ease: 'in(2)' }) });
        animationsToRevert.push(
          createTimeline({ id: 'easing-meshes-bob' }).add(
            easeMeshes,
            {
              y: [
                { to: '+=.03', ease: 'inQuad', duration: 500 },
                { to: '-=.03', ease: 'outQuad', duration: 1000 },
              ],
              loop: true,
              ease: 'inOutQuad',
            },
            stagger(200)
          )
        );
        utils.set(easePivot, { x: 0.75, y: 0.65, z: 0, rotateZ: -63 });

        // 2. Draggable rings
        const draggablePivots: THREE.Group[] = [];
        createMesh(modulesObjects.draggable, 'draggable01');
        for (let i = 0; i < 5; i++) {
          const holder = new THREE.Group();
          draggablePivots.push(holder);
          modulesObjects.draggable.add(holder);
          createMesh(holder, 'draggable02', { y: 0.92 });
        }
        animationsToRevert.push(
          createTimeline({ id: 'draggable-meshes-rotate', defaults: { loop: true } })
            .add(
              draggablePivots,
              {
                rotateZ: [stagger([-90, 0]), stagger([-450, -360])],
                duration: 3000,
                ease: 'inOut(4)',
              },
              stagger(160)
            )
            .init()
        );

        // 3. Scroll, Scope, Engine rotations
        const scrollMesh = createMesh(modulesObjects.scroll, 'scroll01');
        animationsToRevert.push(
          animate(scrollMesh, { id: 'scroll-mesh-rotate', rotateZ: -360, ease: 'linear', duration: 32000, loop: true })
        );
        const scopeMesh = createMesh(modulesObjects.scope, 'scope01', { scale: 0.98 });
        animationsToRevert.push(
          animate(scopeMesh, { id: 'scope-mesh-rotate', rotateZ: -360, ease: 'linear', duration: 64000, loop: true })
        );
        const engineMesh = createMesh(modulesObjects.engine, 'engine01');
        animationsToRevert.push(
          animate(engineMesh, { id: 'engine-mesh-rotate', rotateZ: -360, ease: 'linear', duration: 64000, loop: true })
        );

        // 4. Timer gears
        const t1 = createMesh(modulesObjects.timer, 'timer01', { z: 0.075 });
        const t2 = createMesh(modulesObjects.timer, 'timer02', { z: -0.08 });
        const t3 = createMesh(modulesObjects.timer, 'timer03', { z: 0.16, x: -0.225, y: 0.5 });
        const t4 = createMesh(modulesObjects.timer, 'timer04', { z: 0.16, x: 0.5, y: 0.4 });
        createMesh(modulesObjects.timer, 'timer05', { z: 0.26, scale: 0.95 });

        animationsToRevert.push(
          createTimeline({ id: 'timer-meshes', defaults: { loop: true } })
            .add(
              t1,
              {
                rotateZ: Array.from({ length: 36 }, (_, k) => ({
                  to: -(360 / 36) * k,
                  duration: 1000,
                })),
                ease: 'outElastic(.2, 1)',
              },
              0
            )
            .add(
              t2,
              {
                rotateZ: Array.from({ length: 24 }, (_, k) => ({
                  to: -(360 / 24) * k,
                  duration: 1000,
                })),
                ease: 'linear',
              },
              0
            )
            .add(t3, { rotateZ: 360, ease: 'linear', duration: 7000 }, 0)
            .add(t4, { rotateZ: -360, ease: 'linear', duration: 6000 }, 0)
        );

        // 5. Spring
        const springMesh = createMesh(modulesObjects.spring, 'spring01');
        animationsToRevert.push(
          animate(springMesh, {
            id: 'spring-mesh-rotate',
            rotateZ: [0, -90, -180, -270, -360],
            ease: spring({ stiffness: 10, damping: 3 }),
            loop: true,
          })
        );

        // 6. Stagger wave bars
        const staggerMeshes: THREE.Mesh[] = [];
        for (let i = 0; i < 4; i++) {
          staggerMeshes.push(createMesh(modulesObjects.stagger, 'stagger02', { z: -0.1 * i + 0.06 }));
        }
        animationsToRevert.push(
          createTimeline({ id: 'stagger-meshes-bob' }).add(
            staggerMeshes,
            {
              z: [
                { to: '+=.08', ease: 'inOut(2)', duration: 1000 },
                { to: '-=.08', ease: 'inOut(2)', duration: 800 },
              ],
              loop: true,
            },
            stagger(200, { from: 'last' })
          )
        );
        createMesh(modulesObjects.stagger, 'stagger01');

        // 7. Procedural SVG Gear Cylinder Morph
        const segs = 69;
        const cylGeo = new THREE.CylinderGeometry(0.9, 0.9, 0.1, segs, 1, false).toNonIndexed();
        const posAttr = cylGeo.getAttribute('position');
        const colArray: number[] = [];
        const palette: THREE.Color[] = [];
        for (let i = 0; i < segs; i++) {
          const isOdd = i % 2;
          palette[i] = new THREE.Color().setHSL(
            utils.random(isOdd ? 0.25 : 0.55, isOdd ? 0.45 : 0.75, 2),
            1,
            0.5
          );
        }
        const topColor = new THREE.Color().setHSL(0.1, 1, 0.5);
        const botColor = new THREE.Color().setHSL(0.9, 1, 0.5);
        for (let i = 0; i < posAttr.count; i += 3) {
          const ny = cylGeo.attributes.normal.getY(i);
          let col: THREE.Color;
          if (Math.abs(ny) > 0.9) {
            col = ny > 0 ? topColor : botColor;
          } else {
            const vx = posAttr.array[i * 3];
            const vz = posAttr.array[i * 3 + 2];
            const ang = Math.atan2(vz, vx);
            const idx = Math.floor(((ang + Math.PI) / (Math.PI * 2)) * segs);
            col = palette[idx] || palette[0];
          }
          for (let k = 0; k < 3; k++) colArray.push(col.r, col.g, col.b);
        }
        cylGeo.setAttribute('color', new THREE.Float32BufferAttribute(colArray, 3));
        const svgCylMesh = new THREE.Mesh(cylGeo, outlineMaterial);
        modulesObjects.svg.add(svgCylMesh);
        createMesh(modulesObjects.svg, 'svg01');
        utils.set(svgCylMesh, { rotateX: 90 });
        animationsToRevert.push(
          animate(svgCylMesh, { id: 'svg-cylinder-rotate', rotateY: -360, loop: true, duration: 10000, ease: 'linear' })
        );

        const posLen = cylGeo.attributes.position.array.length;
        const morphState = {
          p: 0,
          segments: 2,
          odd: 0.5,
          even: 0.1,
          positions: cylGeo.attributes.position.array.slice() as Float32Array,
          radiusX: new Float32Array(posLen),
          radiusZ: new Float32Array(posLen),
          newRadiusX: new Float32Array(posLen),
          newRadiusZ: new Float32Array(posLen),
        };
        const computeRadiiInto = (outX: Float32Array, outZ: Float32Array) => {
          for (let i = 0; i < morphState.positions.length; i += 3) {
            const x = morphState.positions[i];
            const z = morphState.positions[i + 2];
            const theta = (Math.atan2(z, x) + Math.PI) / (Math.PI * 2);
            const inset = utils.lerp(
              morphState.even,
              morphState.odd,
              (Math.sin(theta * Math.PI * morphState.segments) + 1) / 2
            );
            const dist = Math.sqrt(x * x + z * z);
            if (dist > 0) {
              const r = dist - inset;
              outX[i] = (x / dist) * r;
              outZ[i] = (z / dist) * r;
            } else {
              outX[i] = x;
              outZ[i] = z;
            }
          }
        };
        computeRadiiInto(morphState.radiusX, morphState.radiusZ);
        computeRadiiInto(morphState.newRadiusX, morphState.newRadiusZ);
        animationsToRevert.push(
          createTimeline({
            id: 'svg-cylinder-morph',
            loop: true,
            onUpdate: () => {
              if (!modulesObjects.svg.visible || modulesObjects.svg.scale.x === 0) return;
              const t = morphState.p;
              const ax = morphState.radiusX;
              const az = morphState.radiusZ;
              const bx = morphState.newRadiusX;
              const bz = morphState.newRadiusZ;
              const arr = cylGeo.attributes.position.array as Float32Array;
              for (let i = 0; i < morphState.positions.length; i += 3) {
                arr[i] = ax[i] + (bx[i] - ax[i]) * t;
                arr[i + 2] = az[i] + (bz[i] - az[i]) * t;
              }
              cylGeo.attributes.position.needsUpdate = true;
            },
          })
            .call(() => {
              morphState.radiusX.set(morphState.newRadiusX);
              morphState.radiusZ.set(morphState.newRadiusZ);
              morphState.segments = utils.random(4, 32, 0);
              morphState.odd = utils.random(0, 0.5, 2);
              morphState.even = utils.random(0, 0.2, 2);
              computeRadiiInto(morphState.newRadiusX, morphState.newRadiusZ);
            })
            .add(morphState, { p: [0, 1], duration: 750, ease: 'inOutQuad' })
        );

        // 8. Timeline radial petals
        const timelinePetals: THREE.Mesh[] = [];
        const petalAngle = (Math.PI * 2) / 8;
        const petalDist = 0.68;
        for (let i = 0; i < 8; i++) {
          const ang = petalAngle * i;
          timelinePetals.push(
            createMesh(modulesObjects.timeline, 'timeline02', {
              x: Math.cos(ang) * petalDist,
              y: Math.sin(ang) * petalDist,
              z: -0.35,
              rotateZ: -90 + i * 45,
            })
          );
        }
        animationsToRevert.push(
          createTimeline({ id: 'timeline-meshes-bob' }).add(
            timelinePetals,
            {
              z: [
                { to: '+=.15', ease: 'inOut(2)', duration: 1000 },
                { to: '-=.15', ease: 'inOut(2)', duration: 800 },
              ],
              loop: true,
            },
            stagger(200, { from: 'last' })
          )
        );
        createMesh(modulesObjects.timeline, 'timeline01');
        createMesh(modulesObjects.renderer, 'renderer01', { z: 0.025 });
        createMesh(modulesObjects.waapi, 'waapi01', { z: 0, y: 0, x: 0 });

        // 9. Engine casing shields & vents
        const c1Off = 0.541;
        const c1Scale = 0.925;
        createMesh(case01Objects[0], 'shield01', { scale: c1Scale, scaleZ: 1, x: -c1Off, y: c1Off, z: 0, rotateZ: 0 });
        createMesh(case01Objects[2], 'shield01', { scale: c1Scale, scaleZ: 1, x: c1Off, y: -c1Off, z: 0, rotateZ: -180 });
        createMesh(case01Objects[3], 'shield01', { scale: c1Scale, scaleZ: 1, x: -c1Off, y: -c1Off, z: 0, rotateZ: -270 });

        const c2Off = 0.585;
        const c2Z = 0.715;
        createMesh(case02FrontObjects[0], 'shield02', { x: -c2Off, y: c2Off, z: c2Z, rotateZ: 0 });
        createMesh(case02FrontObjects[1], 'shield02', { x: c2Off, y: -c2Off, z: c2Z, rotateZ: -180 });
        createMesh(case02FrontObjects[2], 'shield02', { x: -c2Off, y: -c2Off, z: c2Z, rotateZ: -270 });

        const frontVentMeshes: THREE.Mesh[] = [];
        for (let i = 0; i < caseFrontVentObjects.length; i++) {
          frontVentMeshes.push(
            createMesh(caseFrontVentObjects[i], 'shield02', {
              x: c2Off,
              y: c2Off,
              z: c2Z,
              rotateZ: -90,
              scaleZ: 0.025,
            })
          );
        }
        utils.set(frontVentMeshes, { z: stagger([0, 1.37], { start: 0.03 }) });

        createMesh(case02BackObjects[0], 'shield02', { x: -c2Off, y: c2Off, z: c2Z, rotateZ: 0 });
        createMesh(case02BackObjects[1], 'shield02', { x: c2Off, y: -c2Off, z: c2Z, rotateZ: -180 });
        createMesh(case02BackObjects[2], 'shield02', { x: -c2Off, y: -c2Off, z: c2Z, rotateZ: -270 });

        const backVentMeshes: THREE.Mesh[] = [];
        for (let i = 0; i < caseBackVentObjects.length; i++) {
          backVentMeshes.push(
            createMesh(caseBackVentObjects[i], 'shield02', {
              x: c2Off,
              y: c2Off,
              z: c2Z,
              rotateZ: -90,
              scaleZ: 0.025,
            })
          );
        }
        utils.set(backVentMeshes, { z: stagger([0, 1.37], { start: 0.03 }) });

        // Render initial frame right away and wake main render loop
        renderFrame();
        renderLoopTimer.play();

        const pageEl = document.querySelector('.page');
        pageEl?.classList.add('is-ready');
        domViewportEl.dataset.engineReady = 'true';
        lines.updateDimensions();

        // Main Scrollytelling Timeline inside Media Scope
        let isFirstScopeRun = true;
        scope.add((s) => {
          if (!s) return;
          const { matches } = s;
          updateStageDimensions();
          camera.position.z = matches.minM ? 120 : 180;
          utils.set(worldGroup, { id: 'scene z', z: matches.minM ? 52 : 90, rotateX: 0, rotateY: 0 });
          utils.set(cssGroup, { id: 'css z', z: 25 });
          utils.set(engineRoot, { id: 'engine z', z: -5 });
          utils.set(['.clock', easingsLinesCanvas.$canvas, easingsDotsCanvas.$canvas], {
            id: 'clock z',
            z: stagger(15),
          });
          utils.set([heartCanvas.$canvas, easingsDotsCanvas.circles, dottedGridCanvas.circles], {
            id: 'heart scale',
            scale: 0.001,
          });
          utils.set(['.output-progress-bg', '.clock'], { id: 'progress bg opacity', opacity: 1 });
          utils.set([caseBackVentObjects, caseFrontVentObjects], {
            id: 'back vent rotate z',
            rotateZ: 0,
            opacity: 1,
          });
          utils.set(['#intro .section-text', '#site-header', '.heading-links .ui-group', '.heading-sponsors'], {
            id: 'intro text opacity',
            opacity: 0,
          });

          headingTimeline.pause().seek(0);
          introH2Tl.pause().seek(0);
          introPTl.pause().seek(0);
          heartCanvas.render();
          easingsDotsCanvas.render();
          easingsLinesCanvas.render();
          dottedGridCanvas.render();
          scrambleTl?.cancel();

          const mainTl = createTimeline({
            id: 'main-timeline',
            autoplay: false,
            defaults: { ease: 'inOut(3)' },
          })
            .label('INTRO')
            .label('INTRO_ON', 1400);

          utils.set(outlineShaderMaterial, {
            id: 'shader material outline color',
            outlineColor: '#000',
            rimColor: '#000',
            shadowColor: '#000',
            worldColor1: '#000',
            backgroundColor: '#000',
          });

          mainTl
            .add(
              outlineShaderMaterial,
              { id: 'shader material outline color 2', outlineColor: colors.outlineColor, composition: 'none' },
              'INTRO+=1000'
            )
            .add(
              outlineShaderMaterial,
              { id: 'shader material rim color', rimColor: colors.rimColor, duration: 2500, composition: 'none' },
              'INTRO+=500'
            )
            .add(
              outlineShaderMaterial,
              {
                id: 'shader material shadow color',
                shadowColor: colors.shadowColor,
                worldColor1: colors.worldColor1,
                backgroundColor: colors.backgroundColor,
                duration: 3000,
                composition: 'none',
              },
              'INTRO'
            )
            .add(
              document.body,
              { id: 'body background color', backgroundColor: colors.backgroundColor, duration: 3000, composition: 'none' },
              'INTRO'
            )
            .add(lightsProxy, { id: 'lights x', x: { from: 100 }, duration: 3000 }, 'INTRO')
            .add(
              tickElements,
              {
                id: 'tick opacity',
                opacity: [
                  { from: 0, to: 1, duration: 10 },
                  { to: ((_t: Target, i = 0, total = 0) => (i !== total - 1 ? 0.4 : 0)) as unknown as number, duration: 1000 },
                ],
                ease: 'out(3)',
                delay: stagger([0, 500], { ease: 'outIn(2)' }),
              },
              'INTRO'
            )
            .add(
              '.output-progress-bg path',
              {
                id: 'bg path opacity',
                opacity: [0, 1, 0, 1, 0, 1],
                duration: 200,
                ease: steps(5),
                delay: stagger([0, 400], {
                  modifier: (v) => utils.clamp(utils.random(-250, 250) + v, 0, 800),
                }),
              },
              '<-=1000'
            )
            .add(
              dottedGridCanvas.circles,
              {
                id: 'grid circles opacity',
                opacity: { from: 0, to: stagger([0.5, 0], { grid: gridDims, from: heartCenterIdx, ease: 'out(2)' }) },
                scale: [{ from: 0, to: 4 }, { to: 1 }],
                duration: 400,
                ease: 'out(3)',
                delay: stagger(100, { from: 'center', grid: gridDims }),
                onUpdate: () => dottedGridCanvas.render(),
              },
              '<-=500'
            )
            .add(
              easingsDotsCanvas.circles,
              {
                id: 'dots circles scale',
                scale: 1,
                composition: 'none',
                ease: 'inOutQuad',
                duration: 200,
                delay: stagger(14, { from: 'center', ease: 'outIn(1)' }),
                onUpdate: () => easingsDotsCanvas.render(),
              },
              '<<+=500'
            )
            .call(() => headingTimeline.play(), '<')
            .call(() => introH2Tl.play(), 'INTRO_ON')
            .call(() => introPTl.play(), 'INTRO_ON+=500')
            .add('#intro .section-text', { id: 'intro text opacity 2', opacity: 1, duration: 100 }, 'INTRO_ON')
            .add(
              ['#site-header', '.heading-links .ui-group', '.heading-sponsors'],
              { id: 'site header opacity', opacity: 1, duration: 350 },
              'INTRO_ON+=500'
            )
            .add(worldGroup, { id: 'scene z 2', z: matches.minM ? 58 : 92, duration: 1500 }, 'INTRO_ON-=500')
            .label('INTRO_END')
            .label('HEADING')
            .label('HEADING_CASE', 'HEADING+=250')
            .add(
              worldGroup,
              {
                id: 'scene z 3',
                z: { to: matches.minM ? 15 : -50, ease: 'out(3)' },
                rotateX: { to: 90, ease: 'out(3)' },
                rotateY: { to: -135, ease: 'inOut(2)' },
              },
              'HEADING'
            )
            .add(
              '.heading-links',
              {
                id: 'heading links y',
                y: 200,
                opacity: { to: 0, duration: 150, delay: 150 },
                ease: 'linear',
                duration: 250,
              },
              'HEADING'
            )
            .add([easingsDotsCanvas.$canvas, easingsLinesCanvas.$canvas], { id: 'easings dots scale', scale: 0.001, duration: 150 }, 'HEADING+=250')
            .add(['.output-progress-bg', '.clock'], { id: 'progress bg opacity 2', opacity: [1, 0], duration: 50 }, '<<')
            .call(({ backwards }) => {
              if (backwards) {
                isIntroActive = true;
                headingTimeline.play();
                if (scrambleTl) scrambleTl.play();
                else runScrambleCycle();
              } else {
                isIntroActive = false;
                headingTimeline.pause();
                scrambleTl?.pause();
              }
            }, '<')
            .add(case01Objects, { id: 'engine case01 rotate z', rotateZ: [180, 0], duration: 300, ease: 'inOut(3)' }, 'HEADING+=100')
            .add(modulesObjects.renderer, { id: 'modules renderer rotate z', rotateZ: -360, duration: 300 }, 'HEADING+=100')
            .add(case02BackObjects[0], { id: 'case02 back x', x: -8, y: 8, scale: 0, duration: 300 }, 'HEADING_CASE+=100')
            .add(case02BackObjects[1], { id: 'case02 back x 2', x: 8, y: -8, scale: 0, duration: 300 }, 'HEADING_CASE+=100')
            .add(case02BackObjects[2], { id: 'case02 back x 3', x: -8, y: -8, scale: { to: 0, duration: 50 }, duration: 300 }, 'HEADING_CASE+=100')
            .add(case02FrontObjects[0], { id: 'case02 front x', x: -8, y: 8, scale: 0, duration: 300 }, 'HEADING_CASE+=0')
            .add(case02FrontObjects[1], { id: 'case02 front x 2', x: 8, y: -8, scale: 0, duration: 300 }, 'HEADING_CASE+=0')
            .add(case02FrontObjects[2], { id: 'case02 front x 3', x: -8, y: -8, scale: { to: 0, duration: 50 }, duration: 300 }, 'HEADING_CASE+=0')
            .add(case01Objects[0], { id: 'engine case01 x', x: -8, y: 8, scale: 0, duration: 300 }, 'HEADING_CASE+=50')
            .add(case01Objects[2], { id: 'engine case01 x 2', x: 8, y: -8, scale: 0, duration: 300 }, 'HEADING_CASE+=50')
            .add(case01Objects[3], { id: 'engine case01 x 3', x: -8, y: -8, scale: { to: 0, duration: 50 }, duration: 300 }, 'HEADING_CASE+=50')
            .add(modulesObjects.renderer, { id: 'modules renderer z', z: 3.25, duration: 300 }, 'HEADING_CASE')
            .add(modulesObjects.waapi, { id: 'modules waapi z', z: 2.75, duration: 300 }, 'HEADING_CASE+=50')
            .add(cssGroup, { id: 'css z 2', z: 30, duration: 300 }, 'HEADING_CASE')
            .add(modulesObjects.scope, { id: 'modules scope z', z: -2.4, duration: 300 }, 'HEADING_CASE+=50')
            .add(
              [caseBackVentObjects, caseFrontVentObjects],
              {
                id: 'back vent rotate z 2',
                rotateZ: -200,
                duration: 300,
                opacity: { to: 0, duration: 0, delay: stagger(2, { from: 'last', start: 175 }) },
                delay: stagger(2, { from: 'last' }),
              },
              'HEADING_CASE+=50'
            )
            .add(toolboxLabelsSelectors, { id: 'boxlabels selector opacity', opacity: [0, 1], duration: 250, ease: 'out(3)', delay: stagger(10, { from: 'last' }) }, 'HEADING+=700')
            .add(labelPolylines, { id: 'label lines draw', draw: ['0 0', '0 1'], duration: 250, ease: 'out(3)', delay: stagger(10, { from: 'last' }) }, '<<+=50')
            .label('HEADING_END')
            .label('TOOLBOX')
            .add(
              worldGroup,
              {
                id: 'scene z 4',
                z: { to: matches.minM ? 55 : 92, ease: 'inOut(3)' },
                rotateX: { to: 0, ease: 'inOut(2)' },
                rotateY: { to: -360, ease: 'inOut(2)' },
              },
              'TOOLBOX'
            )
            .add(labelPolylines, { id: 'label lines draw 2', draw: ['0 1', '0 0'], duration: 250, ease: 'out(3)', delay: stagger(10) }, 'TOOLBOX+=200')
            .add(toolboxLabelsSelectors, { id: 'boxlabels selector opacity 2', opacity: [1, 0], duration: 250, ease: 'inOut(3)', delay: stagger(10) }, '<<+=50')
            .add(['.output-progress-bg'], { id: 'progress bg opacity 3', opacity: 0.2, duration: 50 }, '<+=400')
            .add(['.clock', '#features-gallery'], { id: 'clock opacity', opacity: 1, duration: 50 }, '<<')
            .label('TOOLBOX_END')
            .label('FEATURES')
            .label('FEATURES_END')
            .label('MODULES')
            .label('MODULES_TRANSFORM', 'MODULES+=590')
            .label('MODULES_SHRINK', 'MODULES+=1250')
            .label('MODULES_CASE', 'MODULES+=1900')
            .label('MODULES_ROTATION', 'MODULES+=1750')
            .add(['.output-progress-bg', '.output-progress', '.clock', dottedGridCanvas.$canvas], { id: 'progress bg opacity 4', opacity: 0, duration: 500 }, 'MODULES+=100')
            .add(worldGroup, { id: 'scene z 5', z: matches.minM ? 20 : -15, duration: 1000 }, 'MODULES')
            .add(worldGroup, { id: 'scene rotate x', rotateX: 45, duration: 1000 }, 'MODULES')
            .add(worldGroup, { id: 'scene rotate y', rotateY: -720, duration: 1625 }, 'MODULES_ROTATION')
            .add(worldGroup, { id: 'scene z 6', rotateX: 0, duration: 1625 }, 'MODULES_ROTATION')
            .add(engineRoot, { id: 'engine z 2', z: 2, duration: 1000 }, 'MODULES_ROTATION')
            .add(
              [modulesObjects.waapi, modulesObjects.timeline, modulesObjects.svg, modulesObjects.spring, modulesObjects.draggable, modulesObjects.scroll],
              { id: 'modules waapi x', x: (_t: Target, i = 0) => (i % 2 ? -2.5 : 2.5), y: 0, duration: 750 },
              stagger(25, { start: 'MODULES_TRANSFORM', reversed: false })
            )
            .add('.module-label-text div', { id: 'label text opacity', opacity: [0, 1], scale: [0, 1], ease: 'inOut(2)', duration: 200, delay: stagger(10) }, 'MODULES_TRANSFORM+=450')
            .add(
              [modulesObjects.waapi, modulesObjects.timeline, modulesObjects.svg, modulesObjects.spring, modulesObjects.draggable, modulesObjects.scroll],
              { id: 'modules waapi rotate y', rotateY: (_t: Target, i = 0) => (i % 2 ? -90 : 90), scale: 0, duration: 1000 },
              stagger(25, { start: 'MODULES_SHRINK', reversed: false })
            )
            .add(
              [
                '.chart-bar.module-waapi',
                '.chart-bar.module-timeline',
                '.chart-bar.module-svg',
                '.chart-bar.module-spring',
                '.chart-bar.module-draggable',
                '.chart-bar.module-scroll',
              ],
              { id: 'module waapi width', width: '0%', ease: 'linear', duration: 1000 },
              stagger(25, { start: 'MODULES_SHRINK', reversed: false })
            )
            .add(
              [
                '.module-label-text.module-waapi .size',
                '.module-label-text.module-timeline .size',
                '.module-label-text.module-svg .size',
                '.module-label-text.module-spring .size',
                '.module-label-text.module-draggable .size',
                '.module-label-text.module-scroll .size',
              ],
              { id: 'waapi size inner html', innerHTML: '0', ease: 'linear', modifier: utils.roundPad(2), duration: 1000 },
              stagger(25, { start: 'MODULES_SHRINK', reversed: false })
            )
            .add(
              [
                '.module-label-text.module-waapi div',
                '.module-label-text.module-timeline div',
                '.module-label-text.module-svg div',
                '.module-label-text.module-spring div',
                '.module-label-text.module-draggable div',
                '.module-label-text.module-scroll div',
                '.module-label-text div',
              ],
              { id: 'text waapi scale', scale: 0, ease: 'inOut(2)', duration: 200, delay: stagger(40) },
              '<-=400'
            )
            .add(
              bundleSizeEl as HTMLElement,
              { id: 'bundle size inner html', innerHTML: bundleMetrics.coreKeptKb, ease: 'linear', modifier: utils.roundPad(2), duration: 1000 },
              'MODULES_SHRINK'
            )
            .add(modulesObjects.waapi, { id: 'modules waapi z 2', z: 2.5, duration: 500, ease: 'inOut(3)' }, 'MODULES_TRANSFORM')
            .add(modulesObjects.renderer, { id: 'modules renderer z 2', z: 1.5, duration: 2000, ease: 'inOut(3)' }, 'MODULES_TRANSFORM+=400')
            .add(cssGroup, { id: 'css z 3', z: 25 - 5.5, duration: 2000, ease: 'inOut(3)' }, 'MODULES_TRANSFORM+=400')
            .add(modulesObjects.stagger, { id: 'modules stagger z', z: 1.12, duration: 1500, ease: 'inOut(3)' }, 'MODULES_TRANSFORM+=500')
            .add(modulesObjects.engine, { id: 'engine modules z', z: -1.2, duration: 1500, ease: 'inOut(3)' }, 'MODULES_TRANSFORM+=700')
            .add(modulesObjects.scope, { id: 'modules scope z 2', z: -1.12, duration: 1500, ease: 'inOut(3)' }, 'MODULES_TRANSFORM+=750')
            .add(case02BackObjects[0], { id: 'case02 back x 4', x: 0, y: 0, z: 0.7, scale: { to: 1, duration: 100 }, scaleZ: { to: 0.5125, duration: 100 }, ease: 'out(3)' }, 'MODULES_CASE+=200')
            .add(case02BackObjects[1], { id: 'case02 back x 5', x: 0, y: 0, z: 0.7, scale: { to: 1, duration: 100 }, scaleZ: { to: 0.5125, duration: 100 }, ease: 'out(3)' }, 'MODULES_CASE+=200')
            .add(case02BackObjects[2], { id: 'case02 back x 6', x: 0, y: 0, z: 0.7, scale: { to: 1, duration: 100 }, scaleZ: { to: 0.5125, duration: 100 }, ease: 'out(3)' }, 'MODULES_CASE+=200')
            .add(case02FrontObjects[0], { id: 'case02 front x 4', x: 0, y: 0, z: 0, scale: { to: 1, duration: 100 }, scaleZ: { to: 0.5125, duration: 100 }, ease: 'out(3)' }, 'MODULES_CASE+=100')
            .add(case02FrontObjects[1], { id: 'case02 front x 5', x: 0, y: 0, z: 0, scale: { to: 1, duration: 100 }, scaleZ: { to: 0.5125, duration: 100 }, ease: 'out(3)' }, 'MODULES_CASE+=100')
            .add(case02FrontObjects[2], { id: 'case02 front x 6', x: 0, y: 0, z: 0, scale: { to: 1, duration: 100 }, scaleZ: { to: 0.5125, duration: 100 }, ease: 'out(3)' }, 'MODULES_CASE+=100')
            .add(case01Objects[0], { id: 'engine case01 x 4', x: 0, y: 0, z: -0.6, scale: { to: 1, duration: 100 }, scaleZ: { to: 0.5125, duration: 100 }, ease: 'out(3)' }, 'MODULES_CASE+=0')
            .add(case01Objects[2], { id: 'engine case01 x 5', x: 0, y: 0, z: -0.6, scale: { to: 1, duration: 100 }, scaleZ: { to: 0.5125, duration: 100 }, ease: 'out(3)' }, 'MODULES_CASE+=0')
            .add(case01Objects[3], { id: 'engine case01 x 6', x: 0, y: 0, z: -0.6, scale: { to: 1, duration: 100 }, scaleZ: { to: 0.5125, duration: 100 }, ease: 'out(3)' }, 'MODULES_CASE+=0')
            .add(
              [
                caseBackVentObjects[7], caseBackVentObjects[8], caseBackVentObjects[9], caseBackVentObjects[10],
                caseBackVentObjects[11], caseBackVentObjects[12], caseBackVentObjects[13], caseBackVentObjects[14],
                caseFrontVentObjects[0], caseFrontVentObjects[1], caseFrontVentObjects[2], caseFrontVentObjects[3],
                caseFrontVentObjects[4], caseFrontVentObjects[5], caseFrontVentObjects[6], caseFrontVentObjects[7],
              ],
              {
                id: 'back vent rotate z 3',
                rotateZ: 0,
                scale: 1,
                ease: 'out(3)',
                opacity: { to: 1, duration: 0, delay: stagger(10, { from: 'last', start: 150 }) },
                delay: stagger(10, { from: 'last' }),
              },
              'MODULES_CASE'
            )
            .add(worldGroup, { id: 'scene z 7', z: matches.minM ? 64 : 100, duration: 2000 }, 'MODULES_CASE')
            .call(({ backwards }) => (backwards ? heartTimeline.pause() : heartTimeline.restart()), '-=500')
            .add(['.output-progress-bg', '.output-progress', '.clock'], { id: 'progress bg opacity 5', opacity: 1, duration: 500 }, '<<')
            .add([heartCanvas.$canvas], { id: 'heart scale 2', scale: 1, duration: 500 }, '<<')
            .label('MODULES_END')
            .label('SPONSORS')
            .label('SPONSORS_END')
            .label('GET_STARTED')
            .add(worldGroup, { id: 'scene rotate x 2', rotateX: 100, z: { to: 60, ease: 'out(3)' }, duration: 4000, ease: 'in(2)' }, 'GET_STARTED')
            .add(worldGroup, { id: 'scene y', y: matches.minM ? 58 : 200, ease: 'in(2)', duration: 4000 }, 'GET_STARTED+=350')
            .add(cssGroup, { id: 'css z 4', z: 20, duration: 1000 }, 'GET_STARTED')
            .label('GET_STARTED_END')
            .init();

          const scrollProxy = { currentTime: 0, progress: 0 };
          const progressConverter = createTimeline({
            id: 'progress-converter',
            autoplay: false,
            defaults: { ease: 'linear' },
          });
          const introPlayAnim = animate(scrollProxy, {
            id: 'intro-animation',
            currentTime: [mainTl.labels.INTRO, mainTl.labels.INTRO_END],
            composition: 'none',
            ease: 'linear',
            duration: 4000,
            onUpdate: () => {
              mainTl.seek(scrollProxy.currentTime);
            },
          });
          const cursorTl = createTimeline({
            id: 'cursor-timeline',
            autoplay: false,
            defaults: { ease: 'linear' },
          });

          const jumpScrollToProgress = (pVal: number) => {
            progressConverter.progress = pVal;
            const el = document.scrollingElement || document.documentElement;
            el.scrollTop = (document.body.scrollHeight - window.innerHeight) * scrollProxy.progress;
          };

          let isSubNavHidden = true;
          const showSubNav = () => {
            if (!isSubNavHidden) return;
            utils.set('.sub-nav', { id: 'sub nav pointer events', pointerEvents: 'auto' });
            isSubNavHidden = false;
            createTimeline({ id: 'show-sub-nav' })
              .add('.home-progress-card', { id: 'progress card opacity', opacity: 1, y: ['100%', 0], duration: 250 })
              .add('.home-progress-card .scroll-button', { id: 'scroll button opacity', opacity: [0, 0.5], duration: 250, delay: stagger(20) })
              .add(
                '.home-progress-card .scroll-cursor:not(.scroll-cursor-ghost)',
                { id: 'not ghost opacity', opacity: [0, 1], scale: [0, 1.2, 1], duration: 250, delay: stagger(50) },
                '<<+=250'
              )
              .init();
          };
          const hideSubNav = () => {
            if (isSubNavHidden) return;
            utils.set('.sub-nav', { id: 'sub nav pointer events 2', pointerEvents: 'none' });
            isSubNavHidden = true;
            createTimeline({ id: 'hide-sub-nav' })
              .add('.home-progress-card', { id: 'progress card opacity 2', opacity: 0, y: '100%', duration: 250 })
              .init();
          };

          const showGhost = () => {
            ghostAnimatable.opacity(1);
            ghostAnimatable.scale(1);
          };
          const hideGhost = () => {
            ghostAnimatable.opacity(0);
            ghostAnimatable.scale(0);
          };

          utils.set('.scroll-cursor', { id: 'scroll cursor x', x: 0, scale: 1 });
          const enlargeCursor = () => animate('.scroll-cursor', { id: 'grab-cursor', scale: 1.25, duration: 250 });
          const resetCursor = () => animate('.scroll-cursor', { id: 'release-cursor', scale: 1, duration: 150 });

          const scrollCursorDraggable = createDraggable('.scroll-cursor', {
            y: false,
            container: '.scroll-bar',
            containerFriction: 1,
            containerPadding: [0, -1, 0, -1],
            onGrab: () => {
              enlargeCursor();
              hideGhost();
            },
            onRelease: (d) => {
              resetCursor();
              if (d.progressX < 0.02 || d.progressX > 0.98) hideSubNav();
              else showSubNav();
            },
            onUpdate: (d) => {
              if (d.grabbed) jumpScrollToProgress(d.progressX);
            },
          });
          scrollCursorDraggable.progressX = 0;

          const getSnappedBarProgress = (ev: MouseEvent) => {
            if (!scrollBarEl) return 0;
            const rect = scrollBarEl.getBoundingClientRect();
            return snapScrollProgress(ev.clientX, rect.left, rect.width);
          };

          const handleBarClick = (ev: MouseEvent) => {
            const target = ev.target as HTMLElement | null;
            if (target && !target.classList.contains('scroll-cursor')) {
              jumpScrollToProgress(getSnappedBarProgress(ev));
            }
          };

          const handleBarMove = (ev: MouseEvent) => {
            const target = ev.target as HTMLElement | null;
            if (target && !target.classList.contains('scroll-cursor') && !scrollCursorDraggable.grabbed && scrollBarEl) {
              ghostAnimatable.x(getSnappedBarProgress(ev) * scrollBarEl.offsetWidth - 2);
              showGhost();
            } else {
              hideGhost();
            }
          };

          const mainScrollTl = createTimeline({
            id: 'tl-scroller',
            defaults: { ease: 'linear' },
            onBegin: () => {
              if (!introPlayAnim.completed) introPlayAnim.pause();
            },
            autoplay: onScroll({
              target: document.body,
              sync: isSoftwareWebGL ? 1 : 0.9,
              enter: 'max',
              leave: 'min',
              onUpdate: ({ progress }) => {
                mainTl.seek(scrollProxy.currentTime);
                if (isSoftwareWebGL) renderFrame();
                if (!scrollCursorDraggable.grabbed) {
                  cursorTl.progress = progress;
                  if (progress < 0.02 || progress > 0.98) hideSubNav();
                  else showSubNav();
                }
              },
            }),
          });

          const totalChaptersH = chaptersEls.reduce((acc, el) => acc + el.offsetHeight, 0) || 1;
          let accChapH = 0;
          chaptersEls.forEach((el, idx) => {
            cursorTl.add(
              scrollCursorDraggable,
              {
                id: 'cursor draggable progress x',
                progressX: (1 / chaptersEls.length) * (idx + 1),
                duration: +el.offsetHeight || 100,
              },
            );
            accChapH += el.offsetHeight;
            const frac = accChapH / totalChaptersH;
            progressConverter.add(scrollProxy, {
              id: 'tlproxy progress',
              progress: frac,
              duration: 10000 / Math.max(1, chaptersEls.length),
            });
          });

          let offsetYAcc = 0;
          labelsEls.forEach((el) => {
            const lbl = el.getAttribute('data-label') || '';
            mainScrollTl.add(
              scrollProxy,
              {
                id: 'tlproxy current time',
                composition: 'none',
                currentTime: [mainTl.labels[lbl], mainTl.labels[`${lbl}_END`]],
                duration: el.offsetHeight || 100,
              },
              offsetYAcc
            );
            offsetYAcc += el.offsetHeight;
          });

          if (!isFirstScopeRun) {
            jumpScrollToProgress(scrollProxy.progress);
            introPlayAnim.pause();
            scrollProxy.currentTime = mainTl.labels.INTRO_END;
            mainTl.seek(scrollProxy.currentTime);
            introH2Tl.seek(introH2Tl.duration);
            introPTl.seek(introPTl.duration);
            headingTimeline.play();
            renderFrame();
          } else if (window.scrollY > 0) {
            bodyScrollContainer?.updateScrollCoords?.();
            bodyScrollContainer?.scrollTicker?.onUpdate?.(bodyScrollContainer.scrollTicker);
          }
          isFirstScopeRun = false;

          scrollBarEl?.addEventListener('click', handleBarClick);
          scrollBarEl?.addEventListener('mousemove', handleBarMove);
          scrollBarEl?.addEventListener('mouseenter', showGhost);
          scrollBarEl?.addEventListener('mouseleave', hideGhost);
          const dragEl = scrollCursorDraggable.$target as HTMLElement | undefined;
          dragEl?.addEventListener('mouseenter', enlargeCursor);
          dragEl?.addEventListener('mouseleave', resetCursor);

          return () => {
            scrollBarEl?.removeEventListener('click', handleBarClick);
            scrollBarEl?.removeEventListener('mousemove', handleBarMove);
            scrollBarEl?.removeEventListener('mouseenter', showGhost);
            scrollBarEl?.removeEventListener('mouseleave', hideGhost);
            dragEl?.removeEventListener('mouseenter', enlargeCursor);
            dragEl?.removeEventListener('mouseleave', resetCursor);
            introPlayAnim.revert();
            mainScrollTl.revert();
            mainTl.revert();
            cursorTl.revert();
            progressConverter.revert();
            scrollCursorDraggable.revert();
          };
        });
      } catch (err) {
        if (!disposed) {
          console.error('EngineStage initialization error:', err);
          document.querySelector('.page')?.classList.add('is-ready');
        }
      }
    };

    void loadAllModelsAndStart();

    return () => {
      disposed = true;
      cleanups.forEach((fn) => fn());
      animationsToRevert.forEach((a) => {
        if (a.revert) a.revert();
        else if (a.cancel) a.cancel();
        else if (a.pause) a.pause();
      });
      dracoLoader.dispose();
      composer.dispose();
      renderer.dispose();
      outlineMaterial.dispose();
      outlineShaderMaterial.dispose();
      domViewportEl.innerHTML = '';
    };
  }, []);

  return <div ref={engineRef} id="engine" />;
}
