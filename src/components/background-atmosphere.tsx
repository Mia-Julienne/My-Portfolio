"use client";

import { useEffect, useRef, type CSSProperties } from "react";

type CodeTone = "rose" | "violet" | "gold" | "plum" | "blue";

type CodeSymbol = {
  left: string;
  top: string;
  text: string;
  delay: string;
  duration: string;
  drift: string;
  rise: string;
  rotation: string;
  size: string;
  opacity: string;
  tone: CodeTone;
  mobileHidden?: boolean;
};

const symbols = [
  { left: "7%", top: "18%", text: "{ }", delay: "-5s", duration: "31s", drift: "14px", rise: "-22px", rotation: "-5deg", size: "1.25rem", opacity: "0.16", tone: "rose" },
  { left: "22%", top: "43%", text: "</>", delay: "-17s", duration: "38s", drift: "-18px", rise: "24px", rotation: "4deg", size: "1.05rem", opacity: "0.14", tone: "violet" },
  { left: "42%", top: "13%", text: "const", delay: "-9s", duration: "34s", drift: "20px", rise: "18px", rotation: "-3deg", size: "0.92rem", opacity: "0.13", tone: "gold", mobileHidden: true },
  { left: "68%", top: "21%", text: "< >", delay: "-22s", duration: "42s", drift: "-16px", rise: "-28px", rotation: "5deg", size: "1.3rem", opacity: "0.16", tone: "blue" },
  { left: "88%", top: "38%", text: "01", delay: "-12s", duration: "36s", drift: "-22px", rise: "20px", rotation: "-4deg", size: "1.1rem", opacity: "0.15", tone: "plum" },
  { left: "12%", top: "69%", text: "=>", delay: "-26s", duration: "40s", drift: "19px", rise: "-25px", rotation: "3deg", size: "1.2rem", opacity: "0.14", tone: "gold" },
  { left: "33%", top: "83%", text: "[ ]", delay: "-7s", duration: "33s", drift: "-12px", rise: "-18px", rotation: "-5deg", size: "1.15rem", opacity: "0.13", tone: "blue", mobileHidden: true },
  { left: "54%", top: "57%", text: "&&", delay: "-19s", duration: "44s", drift: "23px", rise: "26px", rotation: "4deg", size: "1.1rem", opacity: "0.15", tone: "rose" },
  { left: "77%", top: "76%", text: "function", delay: "-14s", duration: "39s", drift: "-18px", rise: "-22px", rotation: "-3deg", size: "0.9rem", opacity: "0.12", tone: "violet", mobileHidden: true },
  { left: "93%", top: "12%", text: "( )", delay: "-31s", duration: "35s", drift: "-14px", rise: "24px", rotation: "5deg", size: "1.2rem", opacity: "0.14", tone: "gold", mobileHidden: true },
  { left: "4%", top: "90%", text: "</div>", delay: "-11s", duration: "46s", drift: "20px", rise: "-20px", rotation: "-4deg", size: "0.88rem", opacity: "0.12", tone: "plum", mobileHidden: true },
  { left: "47%", top: "35%", text: "map()", delay: "-24s", duration: "37s", drift: "-21px", rise: "-24px", rotation: "3deg", size: "0.92rem", opacity: "0.13", tone: "blue", mobileHidden: true },
  { left: "63%", top: "91%", text: "return", delay: "-8s", duration: "43s", drift: "16px", rise: "-26px", rotation: "-4deg", size: "0.9rem", opacity: "0.13", tone: "rose", mobileHidden: true },
  { left: "27%", top: "8%", text: "[ ]", delay: "-28s", duration: "41s", drift: "17px", rise: "24px", rotation: "4deg", size: "1rem", opacity: "0.12", tone: "plum", mobileHidden: true },
  { left: "81%", top: "51%", text: "async", delay: "-16s", duration: "34s", drift: "-15px", rise: "-24px", rotation: "5deg", size: "0.88rem", opacity: "0.13", tone: "gold", mobileHidden: true },
] satisfies readonly CodeSymbol[];

const ACCESSIBILITY_CHANGE_EVENT = "mia-accessibility-change";

function animationStyle(
  properties: Record<string, string>,
): CSSProperties {
  return properties as CSSProperties;
}

export function BackgroundAtmosphere() {
  const atmosphereRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const atmosphere = atmosphereRef.current;
    if (!atmosphere) return;

    const pointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let pointerListening = false;
    let pointerFrame: number | null = null;
    let latestPointer: { x: number; y: number } | null = null;

    function handlePointerMove(event: PointerEvent) {
      latestPointer = { x: event.clientX, y: event.clientY };
      if (pointerFrame !== null) return;

      pointerFrame = window.requestAnimationFrame(() => {
        pointerFrame = null;
        if (!latestPointer) return;
        atmosphere?.style.setProperty(
          "--pointer-x",
          `${(latestPointer.x / window.innerWidth) * 100}%`,
        );
        atmosphere?.style.setProperty(
          "--pointer-y",
          `${(latestPointer.y / window.innerHeight) * 100}%`,
        );
      });
    }

    function updatePointerTracking() {
      const shouldTrack =
        pointerQuery.matches &&
        !reducedMotionQuery.matches &&
        document.documentElement.dataset.reduceMotion !== "true";

      if (shouldTrack && !pointerListening) {
        window.addEventListener("pointermove", handlePointerMove, {
          passive: true,
        });
        pointerListening = true;
      } else if (!shouldTrack && pointerListening) {
        window.removeEventListener("pointermove", handlePointerMove);
        pointerListening = false;
        atmosphere?.style.setProperty("--pointer-x", "50%");
        atmosphere?.style.setProperty("--pointer-y", "35%");
      }
    }

    updatePointerTracking();
    pointerQuery.addEventListener("change", updatePointerTracking);
    reducedMotionQuery.addEventListener("change", updatePointerTracking);
    window.addEventListener(ACCESSIBILITY_CHANGE_EVENT, updatePointerTracking);

    return () => {
      pointerQuery.removeEventListener("change", updatePointerTracking);
      reducedMotionQuery.removeEventListener("change", updatePointerTracking);
      window.removeEventListener(ACCESSIBILITY_CHANGE_EVENT, updatePointerTracking);
      if (pointerFrame !== null) window.cancelAnimationFrame(pointerFrame);
      if (pointerListening) {
        window.removeEventListener("pointermove", handlePointerMove);
      }
    };
  }, []);

  return (
    <div
      className="background-atmosphere"
      aria-hidden="true"
      ref={atmosphereRef}
    >
      <span className="background-atmosphere__ambient" />
      <span className="background-atmosphere__pointer" />
      {symbols.map((symbol) => (
        <span
          className="background-atmosphere__symbol"
          key={`${symbol.text}-${symbol.left}`}
          style={animationStyle({
            "--symbol-left": symbol.left,
            "--symbol-top": symbol.top,
            "--symbol-delay": symbol.delay,
            "--symbol-duration": symbol.duration,
            "--symbol-drift": symbol.drift,
            "--symbol-rise": symbol.rise,
            "--symbol-rotation": symbol.rotation,
            "--symbol-size": symbol.size,
            "--symbol-opacity": symbol.opacity,
            "--symbol-color": `var(--symbol-${symbol.tone})`,
          })}
          data-mobile-hidden={"mobileHidden" in symbol && symbol.mobileHidden ? "" : undefined}
        >
          {symbol.text}
        </span>
      ))}
    </div>
  );
}
