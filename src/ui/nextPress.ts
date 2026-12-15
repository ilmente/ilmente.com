// Waiting for the visitor to press something: on the blue screen, and during the DOS shutdown.

/**
 * Calls `then` on the next key or pointer press after `delay` ms, so the press that started
 * the screen doesn't count. Returns the cleanup.
 */
export function onNextPress(delay: number, then: () => void): () => void {
	const timer = setTimeout(() => {
		addEventListener('keydown', then, { once: true });
		addEventListener('pointerdown', then, { once: true });
	}, delay);
	return () => {
		clearTimeout(timer);
		removeEventListener('keydown', then);
		removeEventListener('pointerdown', then);
	};
}
