"use client";

// Endless 3D image corridor, ported from 21st.dev (@helloweblisy/endless).
// Planes alternate left/right, angled inward, and fly from far away past the
// camera on an infinite GSAP loop. Styles live in app/globals.css (.endless-*).
//
// Props:
//   images    array of image URLs (any length; 12+ looks best)
//   children  overlay content rendered in the centre of the corridor
//   className extra classes for the root section

import { useEffect, useRef } from "react";
import Image from "next/image";
import { gsap } from "gsap";

const Z_FAR = -2400;
const Z_NEAR = 780;
const RANGE = Z_NEAR - Z_FAR;
const DURATION = 16;
const FADE_IN = 0.06;
const FADE_OUT = 0.04;

function opacityForProgress(progress) {
  if (progress < FADE_IN) return Math.max(0, progress / FADE_IN);
  if (progress > 1 - FADE_OUT) return Math.max(0, (1 - progress) / FADE_OUT);
  return 1;
}

function getLayout() {
  const width = window.innerWidth;
  const planeW =
    width < 768 ? Math.min(width * 0.4, 220) : width < 1100 ? width * 0.3 : Math.min(width * 0.26, 440);
  return {
    planeW,
    planeH: planeW * (4 / 3),
    offsetX: width * 0.33,
    angle: 24,
  };
}

export default function Endless({ images = [], children, className = "", ...props }) {
  const rootRef = useRef(null);
  const worldRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    const world = worldRef.current;
    if (!root || !world) return undefined;

    const planes = Array.from(world.querySelectorAll(".endless-plane"));
    const total = planes.length;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tweens = [];

    gsap.set(world, { force3D: true });

    const applyLayout = () => {
      const { planeW, planeH, offsetX, angle } = getLayout();
      planes.forEach((plane, index) => {
        const isLeft = index % 2 === 0;
        plane.style.width = `${planeW}px`;
        plane.style.height = `${planeH}px`;
        gsap.set(plane, {
          xPercent: -50,
          yPercent: -50,
          x: isLeft ? -offsetX : offsetX,
          y: 0,
          rotationY: isLeft ? angle : -angle,
          force3D: true,
        });
      });
    };

    applyLayout();

    planes.forEach((plane, index) => {
      const img = plane.querySelector("img");
      const startProgress = index / total;

      gsap.set(plane, { z: Z_FAR + startProgress * RANGE });
      if (img) img.style.opacity = opacityForProgress(startProgress).toFixed(2);
      plane.style.zIndex = String(index);

      if (reduceMotion) return;

      // Only touch the DOM when a value actually changes. Rewriting zIndex
      // every frame forces the browser to re-sort and repaint all planes.
      let lastOpacity = img ? img.style.opacity : "";
      let lastZ = plane.style.zIndex;

      const tween = gsap.fromTo(
        plane,
        { z: Z_FAR },
        {
          z: Z_NEAR,
          duration: DURATION,
          ease: "none",
          repeat: -1,
          immediateRender: false,
          paused: true,
          onUpdate() {
            const progress = this.progress();
            const opacity = opacityForProgress(progress).toFixed(2);
            if (img && opacity !== lastOpacity) {
              img.style.opacity = opacity;
              lastOpacity = opacity;
            }
            // Depth order only changes when a plane passes another one.
            const z = String(Math.floor(progress * total));
            if (z !== lastZ) {
              plane.style.zIndex = z;
              lastZ = z;
            }
          },
        },
      );

      tween.progress(startProgress);
      tweens.push(tween);
    });

    // Only run the loop while the corridor is on screen.
    const observer = new IntersectionObserver(([entry]) => {
      tweens.forEach((tween) => (entry.isIntersecting ? tween.play() : tween.pause()));
    });
    observer.observe(root);

    window.addEventListener("resize", applyLayout);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", applyLayout);
      tweens.forEach((tween) => tween.kill());
      gsap.killTweensOf(planes);
    };
  }, [images]);

  return (
    <section ref={rootRef} className={`endless-root ${className}`.trim()} {...props}>
      <div className="endless-scene" aria-hidden="true">
        <div className="endless-world" ref={worldRef}>
          {images.map((url, index) => (
            <div className="endless-plane" key={`${url}-${index}`}>
              <Image src={url} alt="" fill sizes="(min-width: 1100px) 440px, (min-width: 768px) 330px, 220px" priority={index < 4 || index >= images.length - 4} />
            </div>
          ))}
        </div>
      </div>
      {children && <div className="endless-overlay">{children}</div>}
    </section>
  );
}

export { Endless };
