/** The songs in static/music, listed by the build (src/build/songs.ts). */
declare module 'virtual:songs' {
	export const songs: readonly import('./build/songs').Song[];
}
