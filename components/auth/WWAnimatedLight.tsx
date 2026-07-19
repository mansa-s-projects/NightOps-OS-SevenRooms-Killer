"use client";

import { motion, useReducedMotion } from "framer-motion";

const ARC_PATH =
  "M -20 270 C 35 500 150 700 360 820 C 555 930 820 940 1160 920";

export function WWAnimatedLight() {
  const reduceMotion = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[12] overflow-hidden"
    >
      <svg
        viewBox="0 0 1586 992"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
      >
        <motion.path
          d={ARC_PATH}
          fill="none"
          stroke="#fff5d6"
          strokeWidth="3"
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray="0.12 0.88"
          initial={{ strokeDashoffset: 1 }}
          animate={reduceMotion ? {} : { strokeDashoffset: 0 }}
          transition={{
            duration: 8,
            repeat: Infinity,
            ease: "linear",
          }}
          style={{
            filter:
              "drop-shadow(0 0 4px #fff5d6) drop-shadow(0 0 10px #d7a653) drop-shadow(0 0 20px rgba(202,139,55,0.55))",
          }}
        />

        <motion.path
          d={ARC_PATH}
          fill="none"
          stroke="#d9a85d"
          strokeWidth="10"
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray="0.18 0.82"
          initial={{ strokeDashoffset: 1, opacity: 0.28 }}
          animate={
            reduceMotion
              ? {}
              : { strokeDashoffset: 0, opacity: [0.28, 0.45, 0.28] }
          }
          transition={{
            strokeDashoffset: {
              duration: 8,
              repeat: Infinity,
              ease: "linear",
            },
            opacity: {
              duration: 4,
              repeat: Infinity,
              ease: "easeInOut",
            },
          }}
          style={{
            filter: "blur(7px)",
          }}
        />

        {!reduceMotion && (
          <circle r="3" fill="#ffffff" filter="drop-shadow(0 0 4px #ffffff)">
            <animateMotion
              dur="8s"
              repeatCount="indefinite"
              path={ARC_PATH}
            />
          </circle>
        )}
      </svg>
    </div>
  );
}
