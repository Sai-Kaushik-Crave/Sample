// Vibration works on Android browsers; elsewhere (iPhone, laptops) these do nothing.

function vibrate(pattern: number | number[]): void {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // Not supported or blocked.
  }
}

export const haptics = {
  tap: () => vibrate(12),
  reveal: () => vibrate(25),
  eliminate: () => vibrate([60, 40, 90]),
  win: () => vibrate([80, 50, 80, 50, 200]),
};
