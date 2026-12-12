// The one phone breakpoint, shared with the CSS @media rules (docs/adr/0013-one-design-system.md).
export const PHONE_QUERY = '(max-width: 640px)';
export const TOUCH_QUERY = '(hover: none)';

export const isPhone = () => matchMedia(PHONE_QUERY).matches;
export const isTouch = () => matchMedia(TOUCH_QUERY).matches;
