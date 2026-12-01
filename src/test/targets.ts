/**
 * The smallest a control may be. On a phone every tap target is at least 44 px. From 640 px wide (a tablet, or the desktop modal Reddit
 * shows) the game's round buttons are a little smaller, at least 36 px, because the author asked for a lighter interface there.
 */
export const minTarget = (width: number): number => width < 640 ? 44 : 36;
