export interface TouchControlState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  steerAxis: number; // continuous analog steering [-1 (right) .. +1 (left)] for wheel/tilt
  handbrake: boolean;
  nitro: boolean;
}

export const touchControlsState: TouchControlState = {
  forward: false,
  backward: false,
  left: false,
  right: false,
  steerAxis: 0,
  handbrake: false,
  nitro: false,
};

export function resetTouchControls() {
  touchControlsState.forward = false;
  touchControlsState.backward = false;
  touchControlsState.left = false;
  touchControlsState.right = false;
  touchControlsState.steerAxis = 0;
  touchControlsState.handbrake = false;
  touchControlsState.nitro = false;
}

export function isTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0 ||
    window.matchMedia?.('(pointer: coarse)').matches
  );
}

export function isMobilePortraitViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return isTouchDevice() && window.innerWidth <= 920 && window.innerHeight > window.innerWidth;
}

export async function requestMobileLandscapeLock(): Promise<void> {
  if (!isTouchDevice() || typeof document === 'undefined') return;
  try {
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      await document.documentElement.requestFullscreen();
    }
    const orientation = window.screen?.orientation as
      | (ScreenOrientation & { lock?: (mode: 'landscape') => Promise<void> })
      | undefined;
    if (orientation?.lock) {
      await orientation.lock('landscape');
    }
  } catch {
    // Unsupported or blocked by mobile OS browser policy; LandscapeGuard handles guidance cleanly
  }
}
