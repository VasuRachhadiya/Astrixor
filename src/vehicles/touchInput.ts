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
