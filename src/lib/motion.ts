export const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const TRANSITION_FAST = { duration: 0.16, ease: EASE_OUT };
export const TRANSITION_BASE = { duration: 0.24, ease: EASE_OUT };

export const SPRING_SNAPPY = {
  type: "spring" as const,
  stiffness: 420,
  damping: 32,
  mass: 0.7,
};
