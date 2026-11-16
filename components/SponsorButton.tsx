'use client';

import React, { useEffect, useRef } from 'react';
import { animate, createTimer, eases, utils } from 'animejs';

interface ParticleSlot {
  el: SVGSVGElement;
  inUse: boolean;
}

interface SponsorButtonProps {
  children: React.ReactNode;
  autoplay?: boolean;
  interval?: number;
  duration?: number;
  spread?: number;
  poolSize?: number;
}

const HEART_SVG_MARKUP =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" class="icon"><g fill="none" fill-rule="evenodd"><path fill="currentColor" fill-rule="nonzero" d="M12 18.445a.778.778 0 0 1-.34-.078C11.39 18.235 5 15.077 5 9.889a3.889 3.889 0 0 1 6.638-2.75L12 7.5l.362-.361A3.889 3.889 0 0 1 19 9.889c0 5.17-6.387 8.344-6.66 8.478a.778.778 0 0 1-.34.078z"></path></g></svg>';

export default function SponsorButton({
  children,
  autoplay = false,
  interval = 90,
  duration = 950,
  spread = 12,
  poolSize = 24,
}: SponsorButtonProps) {
  const wrapperRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    const svgEl = wrapper.querySelector('svg');
    let iconEl: SVGSVGElement;

    if (svgEl) {
      iconEl = svgEl as SVGSVGElement;
    } else {
      const link = wrapper.querySelector('a') || wrapper;
      const span = document.createElement('span');
      span.innerHTML = HEART_SVG_MARKUP;
      iconEl = span.querySelector('svg') as SVGSVGElement;
      link.appendChild(iconEl);
    }

    const pool: ParticleSlot[] = [];
    for (let i = 0; i < poolSize; i++) {
      const clone = iconEl.cloneNode(true) as SVGSVGElement;
      clone.style.cssText =
        'position: absolute; top: -12px; left: -12px; mix-blend-mode: plus-lighter; visibility: hidden;';
      clone.classList.add('particle');
      wrapper.appendChild(clone);
      pool.push({ el: clone, inUse: false });
    }

    const state = {
      pointerX: 0,
      pointerY: 0,
      isHovering: false,
      isVisible: false,
    };

    let iconAnimation: ReturnType<typeof animate> | null = null;
    let pointerAnimation: ReturnType<typeof animate> | null = null;
    let randomTimer: ReturnType<typeof createTimer> | null = null;

    const getParticle = () => {
      const slot = pool.find((p) => !p.inUse);
      if (!slot) return null;
      slot.inUse = true;
      slot.el.style.visibility = 'visible';
      return slot;
    };

    const releaseParticle = (slot: ParticleSlot) => {
      slot.inUse = false;
      slot.el.style.visibility = 'hidden';
    };

    const emitParticle = () => {
      const slot = getParticle();
      if (!slot) return;
      const dir1 = utils.randomPick(['-=', '+=']);
      const dir2 = dir1 === '-=' ? '+=' : '-=';

      animate(slot.el, {
        opacity: { to: [0, 1], duration: 150 },
        translateX: [
          state.pointerX + utils.random(-spread, spread),
          dir1 + (5 + utils.random(-2, 2, 2)),
          dir2 + (6 + utils.random(-2, 2, 2)),
          dir1 + (4 + utils.random(-2, 2, 2)),
        ],
        translateY: [{ from: state.pointerY + utils.random(-5, 5), to: '-=' + utils.random(30, 50) }],
        scale: [{ from: 0, to: 0.85 }, { to: 0 }],
        duration,
        onComplete: () => releaseParticle(slot),
      });
    };

    const heartsAnimation = createTimer({
      autoplay: false,
      duration: interval,
      loop: true,
      onLoop: emitParticle,
    });

    const startRandomAnimation = () => {
      if (state.isHovering || !state.isVisible) return;
      const { width, height } = wrapper.getBoundingClientRect();
      pointerAnimation?.revert();
      const side = utils.randomPick([0, 1]);
      const n = (1 - eases.out(2)(utils.random(0, 1, 3))) * width * 0.5;
      const x = side === 0 ? n : width - n;
      const y = utils.random(height * 1.2, 0);
      pointerAnimation = animate(state, {
        pointerX: [x, x],
        pointerY: [y, y],
        ease: 'linear',
        duration: interval,
        onBegin: () => heartsAnimation.play(),
        onComplete: () => {
          heartsAnimation.pause();
          randomTimer = createTimer({
            duration: 10,
            onComplete: startRandomAnimation,
          });
        },
      });
    };

    const stopRandomAnimation = () => {
      if (randomTimer) {
        randomTimer.revert();
        randomTimer = null;
      }
      if (pointerAnimation) {
        pointerAnimation.revert();
        pointerAnimation = null;
      }
      heartsAnimation.pause();
    };

    const handleMouseMove = (e: MouseEvent) => {
      const rect = wrapper.getBoundingClientRect();
      state.pointerX = utils.clamp(e.clientX - rect.left, spread, rect.width - spread);
      state.pointerY = utils.clamp(e.clientY - rect.top, 0, rect.height);
    };

    const handleMouseEnter = (e: MouseEvent) => {
      state.isHovering = true;
      stopRandomAnimation();
      handleMouseMove(e);
      iconAnimation?.revert();
      iconAnimation = animate(iconEl, { scale: [1, 1.25, 1], loop: true, duration: 900 });
      heartsAnimation.play();
    };

    const handleMouseLeave = () => {
      state.isHovering = false;
      iconAnimation?.revert();
      iconAnimation = animate(iconEl, { scale: 1, duration: 500 });
      heartsAnimation.pause();
      if (autoplay && state.isVisible) startRandomAnimation();
    };

    let observer: IntersectionObserver | null = null;
    if (autoplay) {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          state.isVisible = entry.isIntersecting;
          if (state.isVisible && !state.isHovering) {
            startRandomAnimation();
          } else if (!state.isVisible) {
            stopRandomAnimation();
          }
        },
        { threshold: 0 }
      );
      observer.observe(wrapper);
    }

    wrapper.addEventListener('mouseenter', handleMouseEnter);
    wrapper.addEventListener('mousemove', handleMouseMove);
    wrapper.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      wrapper.removeEventListener('mouseenter', handleMouseEnter);
      wrapper.removeEventListener('mousemove', handleMouseMove);
      wrapper.removeEventListener('mouseleave', handleMouseLeave);
      observer?.disconnect();
      stopRandomAnimation();
      heartsAnimation.revert();
      iconAnimation?.revert();
      utils.remove(iconEl);
      pool.forEach((p) => p.el.remove());
    };
  }, [autoplay, interval, duration, spread, poolSize]);

  return (
    <span ref={wrapperRef} className="sponsor-button-wrapper" data-color="0">
      {children}
    </span>
  );
}
