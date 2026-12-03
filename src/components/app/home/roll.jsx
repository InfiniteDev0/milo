"use client";

// A number that rolls to its new value, as the phone's RollingNumber does: the old one slides away and the
// new one comes in after it, out of a blur — up when it grows, down when it shrinks.

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";

const ROLL = {
  enter: (d) => ({ y: `${70 * d}%`, opacity: 0, filter: "blur(4px)" }),
  show: { y: "0%", opacity: 1, filter: "blur(0px)" },
  leave: (d) => ({ y: `${-70 * d}%`, opacity: 0, filter: "blur(4px)" }),
};

export function Roll({ n }) {
  // which way it went: up for more, down for fewer (worked out as the number changes)
  const [was, setWas] = useState(n);
  const [dir, setDir] = useState(1);
  if (n !== was) {
    setWas(n);
    setDir(n > was ? 1 : -1);
  }
  return (
    <span className="relative inline-flex overflow-hidden tabular-nums">
      <AnimatePresence mode="popLayout" initial={false} custom={dir}>
        <motion.span
          key={n}
          custom={dir}
          variants={ROLL}
          initial="enter"
          animate="show"
          exit="leave"
          transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
          className="inline-block"
        >
          {n}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
