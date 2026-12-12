// The boot screen's script: a DOS machine starting up, too fast to read, too silly to trust.
// General computer humour only (docs/adr/0012-humour.md). Delays are ms after the previous line.

export type DosLine =
	| { delay: number; text: string; bright?: boolean }
	/** A memory test counting up to this many KB. */
	| { delay: number; memory: number }
	/** This many lines of random hexadecimal nonsense. */
	| { delay: number; hex: number };

export const dosBoot: readonly DosLine[] = [
	{ delay: 0, text: 'Finestre Modular BIOS v4.51PG, A Mostly Energy-Efficient Ally', bright: true },
	{ delay: 60, text: 'Copyright (C) 1984-95, Finestre Software Ltd. All wrongs reserved.' },
	{ delay: 160, text: '' },
	{ delay: 60, text: 'FINESTRE-95 PCI/ISA SYSTEM BOARD REV. 0.9 (BETA, FOREVER)' },
	{ delay: 60, text: 'Main Processor : Pentium-ish 75MHz (on a good day)' },
	{ delay: 60, memory: 65536 },
	{ delay: 950, text: '' },
	{ delay: 60, text: 'Detecting IDE Primary Master   ... FINESTRE HDD 540MB' },
	{ delay: 240, text: 'Detecting IDE Primary Slave    ... None (it quit)' },
	{ delay: 240, text: 'Detecting IDE Secondary Master ... CD-ROM 2X (very loud)' },
	{ delay: 240, text: 'Detecting Floppy Drive A:      ... 1.44M, 3.5 in.' },
	{ delay: 120, text: 'Detecting Floppy Drive B:      ... a sandwich' },
	{ delay: 280, text: '' },
	{ delay: 80, text: 'Starting FIN-DOS...', bright: true },
	{ delay: 280, text: 'HIMEM is testing extended memory...done.' },
	{ delay: 120, text: '' },
	{ delay: 50, text: 'C:\\>SET BLASTER=A220 I5 D1 T4' },
	{ delay: 50, text: 'C:\\>LOADHIGH C:\\DOS\\MOUSE.COM' },
	{ delay: 120, text: 'Mouse driver installed. Mouse found. Mouse looks nervous.' },
	{ delay: 50, text: 'C:\\>DEVICE=C:\\FINESTRE\\NONSENSE.SYS /FAST /LOUD /NO-QUESTIONS' },
	{ delay: 40, hex: 6 },
	{ delay: 60, text: 'NONSENSE.SYS loaded at 0DEA:DBEE. It is not sure why.' },
	{ delay: 80, text: 'Feeding hamsters ................. OK' },
	{ delay: 80, text: 'Warming up pixels ................ OK' },
	{ delay: 80, text: 'Defragmenting feelings ........... 12% fragmented, 88% fine' },
	{ delay: 80, text: 'Compiling excuses ................ 1,024 compiled' },
	{ delay: 80, text: 'Untangling cables ................ FAILED (ignored)' },
	{ delay: 80, text: 'Checking for millennium bug ...... see you in 1999' },
	{ delay: 80, text: 'Counting to infinity ............. 1, 2, 3... skipped' },
	{ delay: 80, text: 'Reversing the polarity ........... OK' },
	{ delay: 80, text: 'Polishing the teal ............... OK' },
	{ delay: 40, hex: 4 },
	{ delay: 100, text: '' },
	{ delay: 50, text: 'C:\\>MOTIVATION.EXE' },
	{ delay: 220, text: 'Bad command or file name' },
	{ delay: 100, text: '' },
	{ delay: 50, text: 'Not ready reading drive A' },
	{ delay: 60, text: 'Abort, Retry, Fail?F' },
	{ delay: 260, text: 'Fail? Fine. Nobody uses drive A anyway.' },
	{ delay: 100, text: '' },
	{ delay: 60, text: 'C:\\>FINESTRE', bright: true },
];

/** How long the screen stays after the last line, in ms. */
export const DOS_BOOT_PAUSE = 900;
