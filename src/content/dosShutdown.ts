// The Shut Down screen's script: a DOS machine closing up, too fast to read, too silly to trust.
// General computer humour only (docs/adr/0012-humour.md). Delays are ms after the previous line.
import { OS } from './copy';

export type DosLine =
	| { delay: number; text: string; bright?: boolean }
	/** This many lines of random hexadecimal nonsense. */
	| { delay: number; hex: number };

const NAME = `${OS.name.toUpperCase()}${OS.version}`;

export const dosShutdown: readonly DosLine[] = [
	{ delay: 0, text: `${OS.name} ${OS.version} is shutting down...`, bright: true },
	{ delay: 120, text: '' },
	{ delay: 60, text: 'Closing 47 programs you forgot were open ... OK' },
	{ delay: 90, text: 'Saving your settings ...................... there were none' },
	{ delay: 90, text: 'Telling the hamsters they can go home ..... OK' },
	{ delay: 90, text: 'Flushing the disk cache ................... flushed (twice)' },
	{ delay: 40, hex: 5 },
	{ delay: 60, text: `C:\\${NAME}>UNLOAD NONSENSE.SYS /FAST /LOUD /NO-QUESTIONS` },
	{ delay: 120, text: 'NONSENSE.SYS unloaded from 0DEA:DBEE. It was never sure why it was there.' },
	{ delay: 80, text: 'Defragmenting feelings .................... 12% fragmented, 88% fine' },
	{ delay: 80, text: 'Untangling cables ......................... FAILED (ignored)' },
	{ delay: 80, text: 'Checking for millennium bug ............... see you in 1999' },
	{ delay: 80, text: 'Counting to infinity ...................... 1, 2, 3... skipped' },
	{ delay: 80, text: 'Parking the hard disk heads ............... parked (no ticket)' },
	{ delay: 40, hex: 4 },
	{ delay: 100, text: '' },
	{ delay: 50, text: `C:\\${NAME}>MOTIVATION.EXE` },
	{ delay: 200, text: 'Bad command or file name' },
	{ delay: 100, text: '' },
	{ delay: 50, text: 'Not ready reading drive A' },
	{ delay: 60, text: 'Abort, Retry, Fail?F' },
	{ delay: 240, text: 'Fail? Fine. Nobody uses drive A anyway.' },
	{ delay: 100, text: '' },
	{ delay: 60, text: `C:\\${NAME}>EXIT`, bright: true },
	{
		delay: 260,
		text: 'You can turn off your computer now. It was always safe. We just like to say it.',
	},
];

/** How long the last line stays before the screen switches off, in ms. */
export const DOS_SHUTDOWN_PAUSE = 900;
