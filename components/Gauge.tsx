"use client";

import { useEffect, useState } from "react";
import type { Verdict } from "@/lib/types";

const CIRCUMFERENCE = 515; // ~2πr con r=82

const VERDICT_COLOR: Record<Verdict, string> = {
  critical: "var(--critical)",
  recovering: "var(--warn)",
  healthy: "var(--good)",
};

/** Cuenta ascendente respetando prefers-reduced-motion. */
function useCountUp(target: number): number {
  const [value, setValue] = useState(0);
  useEffect(() => {
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setValue(target);
      return;
    }
    let raf = 0;
    let cur = 0;
    const step = () => {
      cur += Math.max(1, Math.round((target - cur) / 6));
      if (cur >= target) {
        setValue(target);
        return;
      }
      setValue(cur);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return value;
}

export function Gauge({ score, verdict }: { score: number; verdict: Verdict }) {
  const value = useCountUp(score);
  const color = VERDICT_COLOR[verdict];
  const offset = CIRCUMFERENCE - (CIRCUMFERENCE * value) / 100;

  return (
    <div className="gauge">
      <svg viewBox="0 0 200 200" width={190} height={190} aria-hidden="true">
        <circle
          cx={100}
          cy={100}
          r={82}
          fill="none"
          stroke="var(--line-2)"
          strokeWidth={16}
        />
        <circle
          cx={100}
          cy={100}
          r={82}
          fill="none"
          stroke={color}
          strokeWidth={16}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={offset}
          transform="rotate(-90 100 100)"
          style={{ transition: "stroke-dashoffset .3s ease" }}
        />
      </svg>
      <div className="val">
        <span className="num mono-num">{value}</span>
        <span className="of">/ 100</span>
      </div>
    </div>
  );
}
