// Super Ale's pictures: the hero as pixel rows, and the world's pieces as small painters.
// Look A1: an architect's things under a blue sky. See docs/adr/0018-game-super-ale.md
import { icons } from '../../ui/icons';
import { type PixelRows, palette } from '../../ui/pixels';
import { TINY_HEIGHT, widthOf, write } from './tiny';

/** Paints one rectangle of game pixels. */
export type Rect = (x: number, y: number, width: number, height: number, colour: string) => void;

/** The owner as he is: bald, with a full beard. */
const HEAD: PixelRows = [
	'................',
	'....kkkkkkkk....',
	'...kppppppppk...',
	'...kppppppwpk...',
	'...kppppppppk...',
	'...kpppkppkpk...',
	'...kcccppccck...',
	'...kcccccccck...',
	'...kttccccttk...',
	'..kttttttttttk..',
	'..kttkttttkttk..',
	'..kttkttttkttk..',
	'..kppkttttkppk..',
];

/** Hero A, the hoodie, facing right: the head and body never change, only the legs. */
export const HERO = {
	stand: [...HEAD, '...kkknnnnkkk...', '....knnkknnk....', '...kmmkkkkmmk...'],
	walk: [...HEAD, '...kkknnnnkkk...', '...knnkkkknnk...', '..kmmk....kmmk..'],
	// Jumping, one fist goes up.
	jump: [
		...HEAD.slice(0, 3),
		'...kppppppwpkkk.',
		'...kppppppppkppk',
		'...kpppkppkpkppk',
		'...kcccppccckttk',
		'...kcccccccckttk',
		'...kttccccttkttk',
		'..ktttttttttttk.',
		'..kttkttttttkk..',
		'..kttkttttk.....',
		'..kppkttttk.....',
		'...kkknnnnkkk...',
		'..kmmknnnnkmmk..',
		'...kk.kkkk.kk...',
	],
} as const satisfies Record<string, PixelRows>;

export type Pose = keyof typeof HERO;

/** The Senior: the same man, eight pixels taller. */
export const SENIOR: Record<Pose, PixelRows> = (() => {
	// The same man, eight pixels taller, and rounder all over: wider on both sides, not a bump in
	// front (owner: "I want the guy to become round").
	const tall = (legs: readonly string[]): PixelRows => [
		...HEAD.slice(0, 12),
		'..kttkttttkttk..',
		'.kttkttttttkttk.',
		'.kttkttttttkttk.',
		'.kttkttttttkttk.',
		'..kppkttttkppk..',
		'...kkknnnnkkk...',
		'....knnkknnk....',
		'....knnkknnk....',
		'....knnkknnk....',
		'....knnkknnk....',
		...legs,
	];
	// His own last two rows: the shins and the shoes of each pose.
	return {
		stand: tall(HERO.stand.slice(14)),
		walk: tall(HERO.walk.slice(14)),
		// Jumping, one fist goes up, as it does when he is small.
		jump: [
			...HERO.jump.slice(0, 12),
			'..kttkttttk.....',
			'.kttkttttttk....',
			'.kttkttttttk....',
			'.kttkttttttk....',
			'..kppkttttk.....',
			'...kkknnnnkkk...',
			'....knnkknnk....',
			'....knnkknnk....',
			'....knnkknnk....',
			'....knnkknnk....',
			...HERO.jump.slice(14),
		],
	};
})();

/**
 * The four languages, facing left. Each is drawn towards its logo, so it reads at a glance: a
 * green hexagon, two snakes, a lavender oval with its name on (and a white beard and a brown cane:
 * he is PHP 4), a blue cup that steams red. And the recruiter: a headset, a suit and a wide smile.
 * Level 2's: iOS as a rainbow apple, Android as a green robot, Web and its banner, REST as a
 * pair of curly brackets, Kafka as linked dots, the third party as a big 3, and Kubernetes's
 * blue ship's wheel, which is the head of the demon (`demon`, below). REST, Kafka and the third
 * party are shown twice this size (`SCALE` in actors.ts).
 */
export const ENEMY = {
	node: [
		'................',
		'.....kk.........',
		'...kkllkk..kkkk.',
		'..kllllllk.kssk.',
		'.kllllllllkksdk.',
		'.klwkllwklkkssk.',
		'.klwkllwklkkddk.',
		'.kllllllllkkssk.',
		'.kllkkkkllkkkkk.',
		'.kllllllllk.....',
		'..kllllllk......',
		'...kkllkk.......',
		'.....kk.........',
		'...kk..kk.......',
		'..kkk..kkk......',
		'................',
	],
	python: [
		'................',
		'....kkkkkk......',
		'...kbbbbbbk.....',
		'...kbwbbbbk.....',
		'...kbbbbbbk.....',
		'.kkkkkkbbbkkk...',
		'kbbbbbbbbbkyyk..',
		'kbbbbbbbbkyyyk..',
		'kbbbkkkkkyyyyk..',
		'kbbkyyyyyyyyyk..',
		'.kkkyyykkkkkkk..',
		'...kyyyyyyk.....',
		'...kyyyywyk.....',
		'...kyyyyyyk.....',
		'....kkkkkk......',
		'................',
	],
	php: [
		'................',
		'................',
		'................',
		'...kkkkkkkkkk...',
		'.kkuuuuuuuuuukk.',
		'kuuuuuuuuuuuuuuk',
		'kuukkuukuuukkuuk',
		'kuukukukuuukukuk',
		'kuukkuukkuukkuuk',
		'kuukuuukukukuuuk',
		'kuukuuukukukuuuk',
		'.kkuuwwwwwwuukmm',
		'...kkkwwwwkkk..m',
		'...kk.kwwk.kk..m',
		'...kk..kk..kk..m',
		'................',
	],
	java: [
		'.......r........',
		'......r..r......',
		'.......r.r......',
		'......r.r.......',
		'..kkkkkkkkkkk...',
		'..kbbbbbbbbbkkk.',
		'..kbwkbbwkbbk.k.',
		'..kbbbbbbbbbk.k.',
		'..kbbbbwbbbbkkk.',
		'..kbbbwwwbbbk...',
		'...kbbwwwbbk....',
		'....kkkkkkk.....',
		'.kkkkkkkkkkkkk..',
		'..kssssssssk....',
		'...kk.....kk....',
		'................',
	],
	recruiter: [
		'................',
		'.....kkkkkk.....',
		'....kcccccckk...',
		'...kkppppppkdk..',
		'...kdpkppkpkdk..',
		'...kppppppppk...',
		'...kpwwwwwwpkd..',
		'....kpwwwwpk....',
		'...kkkpppkkkk...',
		'..kbbbwwwbbbbk..',
		'..kbbbwrwbbbbk..',
		'.kbbbbwrwbbbbbk.',
		'.kbbkbwrwbbkbbk.',
		'.kbbkbbbbbbkbbk.',
		'.kppkbbbbbbkppk.',
		'.kkkkkkkkkkkkkk.',
	],
	ios: [
		'.........kk.....',
		'........kvk.....',
		'.......kvk......',
		'....kkk.kkkk....',
		'...klllkllllkk..',
		'..klllllllllk...',
		'.kyyyyyyyyyyk...',
		'.kyywkyywkyk....',
		'.kffffffffffk...',
		'.kfffffffffffk..',
		'.krrrkkkkrrrrk..',
		'..krrrrrrrrrrk..',
		'..kxxxxxxxxxk...',
		'...kaakkkaaak...',
		'....kk...kkk....',
		'................',
	],
	android: [
		'..k..........k..',
		'...k........k...',
		'....kkkkkkkk....',
		'...kllllllllk...',
		'..kllwkllwkllk..',
		'..kllllllllllk..',
		'..kkkkkkkkkkkk..',
		'.kkkllllllllkkk.',
		'klkkllllllllkklk',
		'klkkllllllllkklk',
		'kkkkllllllllkkkk',
		'...kllllllllk...',
		'...kkkkkkkkkk...',
		'....kll..llk....',
		'....kkk..kkk....',
		'................',
	],
	web: [
		'................',
		'.....kkkkkk.....',
		'...kkbbabbbkk...',
		'..kbbbabbabbbk..',
		'..kbaaaaaaabbk..',
		'.kbbbabbabbbbbk.',
		'.kaaaaaaaaaaaak.',
		'.kbbbabbabbbbbk.',
		'..kbaaaaaaabbk..',
		'..kbbbabbabbbk..',
		'kkkkkkkkkkkkkkkk',
		'kwwwwwwwwwwwwwwk',
		'kwkkkkkwwvvvvwwk',
		'kwwwwwwwwwwwwwwk',
		'kkkkkkkkkkkkkkkk',
		'................',
	],
	rest: [
		'................',
		'....kkk..kkk....',
		'...kwwk..kwwk...',
		'...kwk....kwk...',
		'...kwk....kwk...',
		'...kwk....kwk...',
		'..kkwk....kwkk..',
		'..kwkk.vv.kkwk..',
		'..kkwk....kwkk..',
		'...kwk....kwk...',
		'...kwk....kwk...',
		'...kwk....kwk...',
		'...kwwk..kwwk...',
		'....kkk..kkk....',
		'................',
		'................',
	],
	kafka: [
		'................',
		'......kkkk......',
		'.....kwwwwk.....',
		'.....kwwwwk.....',
		'..kkk.kffk.kkk..',
		'.kwwwkkffkkwwwk.',
		'.kwwwffffffwwwk.',
		'.kwwwkkffkkwwwk.',
		'..kkk.kffk.kkk..',
		'.....kwwwwk.....',
		'.....kwkkwk.....',
		'.....kwwwwk.....',
		'......kkkk......',
		'................',
		'................',
		'................',
	],
	third: [
		'................',
		'..kkkkkkkkkkk...',
		'.kffffwkfwkfk...',
		'.kffffffffffkk..',
		'..kkkkkkkfffffk.',
		'........kffffk..',
		'....kkkkffffk...',
		'....kfffffffk...',
		'....kkkkffffk...',
		'........kffffk..',
		'..kkkkkkkfffffk.',
		'.kffffffffffkk..',
		'.kffffffffffk...',
		'..kkkkkkkkkkk...',
		'...kk.....kk....',
		'................',
	],
	k8s: [
		'......kkkk......',
		'....kkbbbbkk....',
		'..kkbbbwwbbbkk..',
		'.kbbbbbwwbbbbbk.',
		'.kbwwbbwwbbwwbk.',
		'kbbbwwbwwbwwbbbk',
		'kbbbbbwwwwbbbbbk',
		'kbwwwwwkkwwwwwbk',
		'kbwwwwwkkwwwwwbk',
		'kbbbbbwwwwbbbbbk',
		'kbbbwwbwwbwwbbbk',
		'.kbwwbbwwbbwwbk.',
		'.kbbbbbwwbbbbbk.',
		'..kkbbbwwbbbkk..',
		'....kkbbbbkk....',
		'......kkkk......',
	],
} as const satisfies Record<string, PixelRows>;

const BLANK = '................';

/** Android about to fire, and firing: the same robot, eyes red. */
export const ANDROID_HOT: PixelRows = ENEMY.android.map((row, y) =>
	y === 4 ? row.replaceAll('w', 'r') : row,
);

/** REST awake: the light between its brackets goes from a green dash to a red block. */
export const REST_AWAKE: PixelRows = ENEMY.rest.map((row, y) =>
	y === 6 ? '..kkwk.rr.kwkk..' : y === 7 ? '..kwkk.rr.kkwk..' : row,
);

/** A whale out of Kubernetes: containers on its back, its tail up. 24 wide, where most are 16. */
export const WHALE: PixelRows = [
	'........................',
	'........................',
	'........................',
	'........................',
	'....kkkkkkkkk......kk.kk',
	'....kwkwkwkwk.....kakkak',
	'....kkkkkkkkk......kaak.',
	'..kkkkkkkkkkkkkk...kaak.',
	'.kaaaaaaaaaaaaaakkkaak..',
	'kaawkaaaaaaaaaaaaaaaak..',
	'kaaaaaaaaaaaaaaaaaaak...',
	'kaakkkkaaaaaaaaaaaak....',
	'.kaaaaaaaaaaaaaaaak.....',
	'..kkkssssssssssskk......',
	'....kkkkkkkkkkk.........',
	'........................',
];

/**
 * What is sold separately, and falls out of iOS when it is stomped: a charger, a cable, a dongle
 * and a pair of earbuds. Each is painted in a 12×12 corner of its tile.
 */
export const EXTRAS: readonly ((rect: Rect, x: number, y: number) => void)[] = [
	(rect, x, y) => {
		rect(x, y + 3, 8, 8, BLACK);
		rect(x + 1, y + 4, 6, 6, WHITE);
		rect(x + 2, y, 1, 3, '#808080');
		rect(x + 5, y, 1, 3, '#808080');
		rect(x + 2, y + 6, 1, 1, BLACK);
		rect(x + 5, y + 6, 1, 1, BLACK);
	},
	(rect, x, y) => {
		for (const [dx, dy, width, height] of [
			[0, 8, 4, 2],
			[3, 4, 2, 6],
			[3, 4, 5, 2],
			[7, 4, 2, 6],
			[7, 8, 4, 2],
		] as const)
			rect(x + dx, y + dy, width, height, WHITE);
		rect(x + 10, y + 7, 3, 4, '#cccccc');
	},
	(rect, x, y) => {
		rect(x, y + 5, 11, 6, BLACK);
		rect(x + 1, y + 6, 9, 4, WHITE);
		rect(x + 7, y + 7, 2, 2, '#808080');
	},
	(rect, x, y) => {
		for (const dx of [0, 7]) {
			rect(x + dx, y + 2, 5, 5, BLACK);
			rect(x + dx + 1, y + 3, 3, 3, WHITE);
			rect(x + dx + 2, y + 6, 2, 5, BLACK);
			rect(x + dx + 2, y + 6, 1, 4, WHITE);
		}
	},
];

/** The DevOps guy: an orange hoodie, a pager in his hand, and eyes that have seen the logs. */
export const DEVOPS: PixelRows = [
	BLANK,
	'....kkkkkkkk....',
	'...kkkkkkkkkk...',
	'...kkmmmmmmkk...',
	'...kmkkmmkkmk...',
	'...kmmmmmmmmk...',
	'....kmmkkmmk....',
	'...kffffffffk...',
	'..kffffffffffk..',
	'..kffkffffkffk..',
	'..kffkfwwfkffk..',
	'..kmmkffffkmmk..',
	'...kkknnnnkkk...',
	'....knnkknnk....',
	'....knnkknnk....',
	'...kmmkkkkmmk...',
];

// People, each a type and nobody in particular: who he talks to, and Management.

/**
 * The CTO: the one who hands out the assignments (owner). A Black woman with a big afro, a blue
 * blazer over a white shirt. A type, like everyone here, and nobody in particular.
 */
export const CTO: PixelRows = [
	'....kkkkkkkk....',
	'..kkcccccccckk..',
	'.kcccccccccccck.',
	'.kcccccccccccck.',
	'.kcccmmmmmmccck.',
	'.kccmkkmmkkmcck.',
	'.kyccmmmmmmccyk.',
	'..kkkmmrrmmkkk..',
	'...kbbbwwbbbk...',
	'..kbbbbywbbbbk..',
	'..kbbkbbbbkbbk..',
	'..kmmkbbbbkmmk..',
	'...kkxxxxxxkk...',
	'..kxxxxxxxxxxk..',
	'..kkkmmkkmmkkk..',
	'....kkk..kkk....',
];

/** The frontend lead: magenta hair, a pale yellow top, headphones round her neck. */
export const FE_LEAD: PixelRows = [
	'................',
	'....kkkkkkkk....',
	'...kxxxxxxxxk...',
	'..kxxppppppxxk..',
	'..kxpkkppkkpxk..',
	'..kxppppppppxk..',
	'...kkpprrppkk...',
	'...kdiiiiiidk...',
	'..kiiiiiiiiiik..',
	'..kiikiiiikiik..',
	'..kiikiqqikiik..',
	'..kppkiiiikppk..',
	'...kkknnnnkkk...',
	'....knnkknnk....',
	'....knnkknnk....',
	'...kkkk..kkkk...',
];

/** The backend lead: a navy beanie, a beard, a grey hoodie. */
export const BE_LEAD: PixelRows = [
	'................',
	'....kkkkkkkk....',
	'...knnnnnnnnk...',
	'...knnnnnnnnk...',
	'...khkkhhkkhk...',
	'...khhhhhhhhk...',
	'...kcccccccck...',
	'...kdcccccdk....',
	'..kddddddddddk..',
	'..kddkddddkddk..',
	'..kddkdlldkddk..',
	'..khhkddddkhhk..',
	'...kkknnnnkkk...',
	'....knnkknnk....',
	'....knnkknnk....',
	'...kkkk..kkkk...',
];

/**
 * The meeting room: where every conversation in the game happens, the same one each time (owner).
 * A wall with a whiteboard nobody may wipe, a window, a screen that is still connecting; a carpet,
 * and a table between the two sides. `floor` is where everybody's feet are.
 */
export const MEETING_FLOOR = 132;
export function meetingRoom(rect: Rect, width: number, height: number, tick: number) {
	rect(0, 0, width, height, '#ffffcc');
	rect(0, MEETING_FLOOR - 26, width, 2, '#cccc99');
	// The whiteboard.
	rect(14, 18, 78, 50, BLACK);
	rect(15, 19, 76, 48, WHITE);
	rect(22, 26, 16, 10, '#3399ff');
	rect(23, 27, 14, 8, WHITE);
	rect(38, 30, 10, 1, '#3399ff');
	rect(48, 26, 16, 10, '#3399ff');
	rect(49, 27, 14, 8, WHITE);
	rect(55, 36, 1, 8, '#3399ff');
	rect(46, 44, 20, 9, '#3399ff');
	rect(47, 45, 18, 7, WHITE);
	rect(70, 24, 8, 8, '#ffcc33');
	rect(72, 36, 8, 8, '#ff6666');
	write(rect, 'DO NOT ERASE', 21, 58, '#cc0000');
	rect(15, 67, 76, 2, '#999999');
	// The window: the same sky as outside, and two towers.
	rect(112, 18, 96, 50, BLACK);
	rect(113, 19, 94, 48, '#99ccff');
	rect(124, 40, 14, 27, '#6699cc');
	rect(144, 30, 18, 37, '#6699cc');
	rect(176, 46, 22, 21, '#6699cc');
	rect(160, 19, 1, 48, BLACK);
	rect(113, 42, 94, 1, BLACK);
	// The screen on the wall, which has been connecting since the meeting began.
	rect(228, 18, 78, 50, BLACK);
	rect(230, 20, 74, 42, '#000033');
	for (let dot = 0; dot < 8; dot++) {
		const angle = (dot * Math.PI) / 4;
		const lit = (dot + Math.floor(tick / 8)) % 8 < 3;
		rect(
			Math.round(266 + Math.cos(angle) * 8),
			Math.round(36 + Math.sin(angle) * 8),
			2,
			2,
			lit ? WHITE : '#336699',
		);
	}
	write(rect, 'CONNECTING...', 242, 52, '#99ccff');
	rect(262, 62, 10, 6, BLACK);
	// The carpet, and the table between them, with the thing everyone talks into.
	rect(0, MEETING_FLOOR - 2, width, height - MEETING_FLOOR + 2, '#666699');
	rect(0, MEETING_FLOOR - 2, width, 1, '#333366');
	rect(146, MEETING_FLOOR - 26, 44, 6, BLACK);
	rect(147, MEETING_FLOOR - 25, 42, 4, '#cc9966');
	rect(147, MEETING_FLOOR - 25, 42, 1, '#ffcc99');
	rect(152, MEETING_FLOOR - 20, 4, 20, '#996633');
	rect(180, MEETING_FLOOR - 20, 4, 20, '#996633');
	rect(160, MEETING_FLOOR - 30, 16, 4, BLACK);
	rect(162, MEETING_FLOOR - 29, 12, 2, '#666666');
	rect(167, MEETING_FLOOR - 29, 2, 1, LIGHTS.ok);
}

/**
 * The flame behind anything thrown that hurts (owner: "everything that kills me should have a
 * flame behind"): a short tail of fire, away from the way it is going. `x`, `y` is the thing's
 * middle.
 */
export function fireTail(rect: Rect, x: number, y: number, vx: number, vy: number, tick: number) {
	const pace = Math.hypot(vx, vy) || 1;
	const flick = Math.floor(tick / 3) % 2;
	// A ball of fire round the thing itself, then a tail that thins out behind it.
	rect(Math.round(x) - 6, Math.round(y) - 6, 12, 12, '#ff6600');
	rect(Math.round(x) - 7 + flick, Math.round(y) - 4, 14, 8, '#ff6600');
	rect(Math.round(x) - 4, Math.round(y) - 7 + flick, 8, 14, '#ff6600');
	rect(Math.round(x) - 5, Math.round(y) - 5, 10, 10, '#ffcc00');
	for (let step = 1; step <= 6; step++) {
		const size = 10 - step;
		const cx = x - (vx / pace) * step * 5;
		const cy = y - (vy / pace) * step * 5 + (step % 2 ? flick * 2 : -flick * 2);
		const colour = step < 3 ? '#ff6600' : step < 5 ? '#ff3300' : '#cc3300';
		rect(Math.round(cx - size / 2), Math.round(cy - size / 2), size, size, colour);
		if (step < 4)
			rect(Math.round(cx - size / 4), Math.round(cy - size / 4), size / 2, size / 2, '#ffcc00');
	}
}

/**
 * Something said without stopping the game: a white bubble with one line in it, broken over as
 * many rows of `wide` letters as it needs. A recruiter's offer, over his head. `x` is its middle,
 * `y` its bottom.
 */
export function speech(
	rect: Rect,
	text: string,
	x: number,
	y: number,
	view: { left: number; right: number },
	wide = 26,
) {
	const rows: string[] = [];
	let row = '';
	for (const word of text.split(' ')) {
		if (row.length + word.length + 1 > wide) {
			rows.push(row);
			row = word;
		} else row = row ? `${row} ${word}` : word;
	}
	rows.push(row);
	const width = Math.max(...rows.map((one) => widthOf(one))) + 8;
	const height = rows.length * (TINY_HEIGHT + 2) + 5;
	const left = Math.round(Math.min(Math.max(x - width / 2, view.left + 2), view.right - width - 2));
	const top = Math.round(y - height);
	rect(left, top, width, height, BLACK);
	rect(left + 1, top + 1, width - 2, height - 2, WHITE);
	rows.forEach((one, index) => {
		write(rect, one, left + 4, top + 3 + index * (TINY_HEIGHT + 2), BLACK);
	});
}

/**
 * The Gira board: three columns of tickets, each filled from the top down with no gaps, as a
 * board is, and fewer in each. It hangs on two ropes from a small aeroplane that flies above it,
 * Product at the stick, a banner with his name streaming from the tail. `edge` is the board's
 * right edge; `top` and `height` are the picture's.
 */
export function giraBoard(rect: Rect, edge: number, top: number, height: number, tick: number) {
	const width = 62;
	const left = edge - width;
	const head = top + 66;
	// The board, from under the aeroplane down to the bottom of the picture.
	rect(left, head, width, top + height - head, BLACK);
	rect(left + 1, head + 1, width - 2, top + height - head - 1, '#003366');
	rect(left + 1, head + 1, width - 2, 10, '#0066cc');
	write(rect, 'GIRA BOARD', left + 11, head + 4, WHITE);
	const cards = ['#ffcc33', '#ff6666', '#66cc33', '#3399ff', '#cc3399'];
	const room = Math.floor((top + height - head - 16) / 12);
	// To do is full, doing is half of it, done is two.
	[room, Math.ceil(room / 2), 2].forEach((count, column) => {
		const x = left + 3 + column * 19;
		rect(x, head + 13, 18, top + height - head - 13, '#000033');
		for (let card = 0; card < count; card++) {
			const y = head + 15 + card * 12;
			rect(x + 1, y, 16, 10, cards[(card + column * 2) % cards.length] ?? WHITE);
			rect(x + 3, y + 3, 9, 1, BLACK);
			rect(x + 3, y + 6, 6, 1, BLACK);
		}
	});
	// The leading edge, striped like anything that is coming for you.
	for (let stripe = 0; stripe < top + height - head; stripe += 8)
		rect(edge - 3, head + stripe, 3, 4, (stripe / 8) % 2 ? '#ffcc00' : BLACK);
	// The aeroplane, above it, nose to the right.
	const bob = Math.floor(tick / 14) % 2;
	const px = left + 12;
	const py = top + 36 + bob;
	// Two ropes, from its belly to the board's top corners.
	for (let step = 0; step <= 10; step++) {
		const down = py + 14 + ((head - py - 14) * step) / 10;
		rect(Math.round(px + 6 - ((px + 6 - left - 2) * step) / 10), Math.round(down), 1, 2, '#cc9966');
		rect(
			Math.round(px + 30 + ((edge - 4 - px - 30) * step) / 10),
			Math.round(down),
			1,
			2,
			'#cc9966',
		);
	}
	rect(px, py + 5, 38, 10, BLACK);
	rect(px + 1, py + 6, 36, 8, '#cccccc');
	rect(px + 1, py + 6, 36, 2, WHITE);
	rect(px + 1, py + 12, 36, 2, '#999999');
	// Its tail, its wing, its propeller.
	rect(px - 5, py, 8, 8, BLACK);
	rect(px - 4, py + 1, 6, 6, '#cc0000');
	rect(px + 10, py + 12, 20, 4, BLACK);
	rect(px + 11, py + 13, 18, 2, '#999999');
	rect(px + 38, py + 4 + (tick % 4 < 2 ? 0 : 3), 2, 9, BLACK);
	sprite(rect, PRODUCT.slice(0, 9), px + 12, py - 4);
	// The banner, streaming from the tail: his name, a letter at a time, on the wind.
	const name = 'PRODUCT';
	rect(px - 9, py + 4, 5, 1, BLACK);
	[...name].forEach((letter, index) => {
		const from = name.length - 1 - index;
		const x = px - 15 - from * 5;
		const wave = Math.round(Math.sin(tick / 7 + from * 0.9) * 2);
		rect(x - 1, py + wave, 6, 9, BLACK);
		rect(x, py + 1 + wave, 5, 7, '#ffcc00');
		write(rect, letter, x + 1, py + 2 + wave, BLACK);
	});
}

/** Product: a lilac jumper, and a ticket in his hand. */
export const PRODUCT: PixelRows = [
	'................',
	'....kkkkkkkk....',
	'...kkkkkkkkkk...',
	'...kkkkpppkkk...',
	'...kpkkppkkpk...',
	'...kppppppppk...',
	'....kppkkppk....',
	'...kuuuuuuuuk...',
	'..kuuuuuuuuuukkk',
	'..kuukuuuukuukak',
	'..kuukuuuukupaak',
	'..kppkuuuukkkaak',
	'...kkknnnnkkkkkk',
	'....knnkknnk....',
	'....knnkknnk....',
	'...kkkkkkkkkk...',
];

/** Marketing: orange hair, a pink blazer, and a megaphone. */
export const MARKETING: PixelRows = [
	'................',
	'....kkkkkkkk....',
	'...kffffffffk...',
	'..kffppppppffk..',
	'..kfpkkppkkpfk..',
	'..kfppppppppfk..',
	'..kffpprrppffk..',
	'..kfkxxxxxxkfkkk',
	'..kkxxxwwxxxkkwk',
	'..kxxkxwwxkxkrwk',
	'..kxxkxxxxkprrwk',
	'..kppkxxxxkkkrwk',
	'...kkkxxxxkk.kwk',
	'....kxxxxxxk..kk',
	'....kppkkppk....',
	'...kkkk..kkkk...',
];

/** Sales: great hair, a teal suit, a pink tie, a briefcase. He has already sold it. */
export const SALES: PixelRows = [
	'.....kkkkkk.....',
	'....kcccccckk...',
	'...kcccccccck...',
	'...kccpppppck...',
	'...kpkkppkkpk...',
	'...kppppppppk...',
	'....kpwwwwpk....',
	'...kqqwwxwqqk...',
	'..kqqqqwxwqqqk..',
	'..kqqkqqxqkqqk..',
	'..kqqkqqqqkqqk..',
	'..kppkqqqqkppk..',
	'...kkkqqqqkkkkk.',
	'....kqqkkqqkcck.',
	'....kqqkkqqkcck.',
	'...kkkkkkkkkkkk.',
];

/** Legal: white hair, glasses, a grey suit, and a contract rolled up at his side. */
export const LEGAL: PixelRows = [
	'................',
	'....kkkkkkkk....',
	'...kwppppppwk...',
	'...kwppppppwk...',
	'...kkkkkkkkkk...',
	'...kpkwppkwpk...',
	'....kppkkppk....',
	'...kddwwwwddk...',
	'..kdddddrdddkkk.',
	'..kddkddrdkdkik.',
	'..kddkddddkpkik.',
	'..kppkddddkkkik.',
	'...kkkddddkkkik.',
	'....kddkkddkkik.',
	'....kddkkddkkkk.',
	'...kkkkkkkkkk...',
];

/** Customer care: a headset with a microphone, and a green top. */
export const CARE: PixelRows = [
	'................',
	'....kkkkkkkk....',
	'...kkggggggkk...',
	'..kgkkmmmmkkgk..',
	'..kgmkkmmkkmgk..',
	'..kkmmmmmmmmkk..',
	'..kgkmmwwmmk....',
	'..kwkllllllk....',
	'..kkllllllllk...',
	'..kllkllllkllk..',
	'..kllkllllkllk..',
	'..kmmkllllkmmk..',
	'...kkknnnnkkk...',
	'....knnkknnk....',
	'....knnkknnk....',
	'...kkkkkkkkkk...',
];

/** Management, the boss: a big man on his feet, 30×40, in a navy suit and a gold tie. (He sat on a throne at first; the owner wanted him up and moving.) */
export const MANAGEMENT: PixelRows = [
	'..............................',
	'..........kkkkkkkkkk..........',
	'.........kggggggggggk.........',
	'........kggggggggggggk........',
	'........kggppppppppggk........',
	'........kggppppppppggk........',
	'........kggpddppddpggk........',
	'........kggpkppppkpggk........',
	'.........kppkppppkppk.........',
	'.........kppppppppppk.........',
	'.........kppppppppppk.........',
	'.........kpppccccpppk.........',
	'.......kkkppppppppppkkk.......',
	'..kkkkknnnnnnwwwwnnnnnnkkkkk..',
	'.knnnnknnnnnnwyywnnnnnnknnnnk.',
	'.knnnnknnnnnnwyywnnnnnnknnnnk.',
	'.knnnnknnnnnnwyywnnnnnnknnnnk.',
	'.knnnnknnnnnnwyywnnnnnnknnnnk.',
	'.knnnnknnnnnnnyynnnnnnnknnnnk.',
	'.knnnnknnnnnnnyynnnnnnnknnnnk.',
	'.knnnnknnnnnnnyynnnnnnnknnnnk.',
	'.knnnnknnnnnnnyynnnnnnnknnnnk.',
	'.knnnnknnnnnnnyynnnnnnnknnnnk.',
	'.knnnnknnnnnnnnnnnnnnnnknnnnk.',
	'.kppppnnnnnnnnnnnnnnnnnnppppk.',
	'.kppppnnnnnnnnnnnnnnnnnnppppk.',
	'..kkkkknnnnnnnnnnnnnnnnkkkkk..',
	'......knnnnnnnnnnnnnnnnk......',
	'.......knnnnnnkknnnnnnk.......',
	'.......knnnnnnkknnnnnnk.......',
	'.......knnnnnnkknnnnnnk.......',
	'.......knnnnnnkknnnnnnk.......',
	'.......knnnnnnkknnnnnnk.......',
	'.......knnnnnnkknnnnnnk.......',
	'.......knnnnnnkknnnnnnk.......',
	'.......knnnnnnkknnnnnnk.......',
	'.......knnnnnnkknnnnnnk.......',
	'......kccccccckkccccccck......',
	'......kccccccckkccccccck......',
	'.......kkkkkkk..kkkkkkk.......',
];

/** The same man, a step on. */
export const MANAGEMENT_STEP: PixelRows = [
	'..............................',
	'..........kkkkkkkkkk..........',
	'.........kggggggggggk.........',
	'........kggggggggggggk........',
	'........kggppppppppggk........',
	'........kggppppppppggk........',
	'........kggpddppddpggk........',
	'........kggpkppppkpggk........',
	'.........kppkppppkppk.........',
	'.........kppppppppppk.........',
	'.........kppppppppppk.........',
	'.........kpppccccpppk.........',
	'.......kkkppppppppppkkk.......',
	'..kkkkknnnnnnwwwwnnnnnnkkkkk..',
	'.knnnnknnnnnnwyywnnnnnnknnnnk.',
	'.knnnnknnnnnnwyywnnnnnnknnnnk.',
	'.knnnnknnnnnnwyywnnnnnnknnnnk.',
	'.knnnnknnnnnnwyywnnnnnnknnnnk.',
	'.knnnnknnnnnnnyynnnnnnnknnnnk.',
	'.knnnnknnnnnnnyynnnnnnnknnnnk.',
	'.knnnnknnnnnnnyynnnnnnnknnnnk.',
	'.knnnnknnnnnnnyynnnnnnnknnnnk.',
	'.knnnnknnnnnnnyynnnnnnnknnnnk.',
	'.knnnnknnnnnnnnnnnnnnnnknnnnk.',
	'.kppppnnnnnnnnnnnnnnnnnnppppk.',
	'.kppppnnnnnnnnnnnnnnnnnnppppk.',
	'..kkkkknnnnnnnnnnnnnnnnkkkkk..',
	'......knnnnnnnnnnnnnnnnk......',
	'.......knnnnnnkknnnnnnk.......',
	'.......knnnnnnkknnnnnnk.......',
	'.......knnnnnnkknnnnnnk.......',
	'.......knnnnnnkknnnnnnk.......',
	'.......knnnnnnkknnnnnnk.......',
	'.......knnnnnnkknnnnnnk.......',
	'.......knnnnnnkknnnnnnk.......',
	'......kccccccckknnnnnnk.......',
	'......kccccccckknnnnnnk.......',
	'.......kkkkkkkkkccccccck......',
	'...............kccccccck......',
	'................kkkkkkk.......',
];

/** On the phone: his arm up and the phone at his ear, bobbing. The only time a stomp counts. */
export const MANAGEMENT_CALL: readonly PixelRows[] = [
	[
		'..............................',
		'..........kkkkkkkkkkkkk.......',
		'.........kggggggggggkkkk......',
		'........kgggggggggggkgkkkk....',
		'........kggppppppppgkgkpppk...',
		'........kggppppppppgkgkpppnk..',
		'........kggpddppddpgkgkpppnk..',
		'........kggpkppppkpgkgknnnnk..',
		'.........kppkppppkppkgknnnnk..',
		'.........kppppppppppkkknnnnk..',
		'.........kppppppppppkkknnnnk..',
		'.........kpppccccpppk.knnnnk..',
		'.......kkkppppppppppkkknnnnk..',
		'..kkkkknnnnnnwwwwnnnnnnnnnnnk.',
		'.knnnnknnnnnnwyywnnnnnnknnnnk.',
		'.knnnnknnnnnnwyywnnnnnnknnnnk.',
		'.knnnnknnnnnnwyywnnnnnnknnnnk.',
		'.knnnnknnnnnnwyywnnnnnnkkkkk..',
		'.knnnnknnnnnnnyynnnnnnnnk.....',
		'.knnnnknnnnnnnyynnnnnnnnk.....',
		'.knnnnknnnnnnnyynnnnnnnnk.....',
		'.knnnnknnnnnnnyynnnnnnnnk.....',
		'.knnnnknnnnnnnyynnnnnnnnk.....',
		'.knnnnknnnnnnnnnnnnnnnnnk.....',
		'.kppppnnnnnnnnnnnnnnnnnnk.....',
		'.kppppnnnnnnnnnnnnnnnnnnk.....',
		'..kkkkknnnnnnnnnnnnnnnnk......',
		'......knnnnnnnnnnnnnnnnk......',
		'.......knnnnnnkknnnnnnk.......',
		'.......knnnnnnkknnnnnnk.......',
		'.......knnnnnnkknnnnnnk.......',
		'.......knnnnnnkknnnnnnk.......',
		'.......knnnnnnkknnnnnnk.......',
		'.......knnnnnnkknnnnnnk.......',
		'.......knnnnnnkknnnnnnk.......',
		'.......knnnnnnkknnnnnnk.......',
		'.......knnnnnnkknnnnnnk.......',
		'......kccccccckkccccccck......',
		'......kccccccckkccccccck......',
		'.......kkkkkkk..kkkkkkk.......',
	],
	[
		'..............................',
		'..........kkkkkkkkkk..........',
		'.........kggggggggggkkk.......',
		'........kgggggggggggkkkk......',
		'........kggppppppppgkgkkkk....',
		'........kggppppppppgkgkpppk...',
		'........kggpddppddpgkgkpppnk..',
		'........kggpkppppkpgkgkpppnk..',
		'.........kppkppppkppkgknnnnk..',
		'.........kppppppppppkgknnnnk..',
		'.........kppppppppppkkknnnnk..',
		'.........kpppccccpppkkknnnnk..',
		'.......kkkppppppppppkkknnnnk..',
		'..kkkkknnnnnnwwwwnnnnnnnnnnnk.',
		'.knnnnknnnnnnwyywnnnnnnnnnnnk.',
		'.knnnnknnnnnnwyywnnnnnnknnnnk.',
		'.knnnnknnnnnnwyywnnnnnnknnnnk.',
		'.knnnnknnnnnnwyywnnnnnnkkkkk..',
		'.knnnnknnnnnnnyynnnnnnnnk.....',
		'.knnnnknnnnnnnyynnnnnnnnk.....',
		'.knnnnknnnnnnnyynnnnnnnnk.....',
		'.knnnnknnnnnnnyynnnnnnnnk.....',
		'.knnnnknnnnnnnyynnnnnnnnk.....',
		'.knnnnknnnnnnnnnnnnnnnnnk.....',
		'.kppppnnnnnnnnnnnnnnnnnnk.....',
		'.kppppnnnnnnnnnnnnnnnnnnk.....',
		'..kkkkknnnnnnnnnnnnnnnnk......',
		'......knnnnnnnnnnnnnnnnk......',
		'.......knnnnnnkknnnnnnk.......',
		'.......knnnnnnkknnnnnnk.......',
		'.......knnnnnnkknnnnnnk.......',
		'.......knnnnnnkknnnnnnk.......',
		'.......knnnnnnkknnnnnnk.......',
		'.......knnnnnnkknnnnnnk.......',
		'.......knnnnnnkknnnnnnk.......',
		'.......knnnnnnkknnnnnnk.......',
		'.......knnnnnnkknnnnnnk.......',
		'......kccccccckkccccccck......',
		'......kccccccckkccccccck......',
		'.......kkkkkkk..kkkkkkk.......',
	],
];

/** The colours of a word thrown as a plate: Management's priorities, the AI's apologies. */
export const PLATE = { priority: '#cc0000', sorry: '#9966cc' } as const;

/** A word thrown as a plate: white on a colour. `x` is its middle. */
export function wordPlate(rect: Rect, text: string, x: number, y: number, colour: string) {
	const width = widthOf(text) + 4;
	const left = Math.round(x - width / 2);
	rect(left, y - 1, width, TINY_HEIGHT + 4, BLACK);
	rect(left + 1, y, width - 2, TINY_HEIGHT + 2, colour);
	write(rect, text, left + 2, y + 1, WHITE);
}

/** From Management: money. */
export const MONEY: PixelRows = [
	'kkkkkkkkkkk',
	'kvvvvvvvvvk',
	'kvlvvyvvlvk',
	'kvvvyyyvvvk',
	'kvlvvyvvlvk',
	'kvvvvvvvvvk',
	'kkkkkkkkkkk',
];

/** From Management: a change of position, as a small org chart. */
const REORG: PixelRows = [
	'...kkkkk...',
	'...kaaak...',
	'...kkkkk...',
	'.....k.....',
	'.kkkkkkkkk.',
	'.k.......k.',
	'kkkkk.kkkkk',
	'kaaak.kaaak',
	'kkkkk.kkkkk',
];

/** Web without its cookie banner: just the globe, on two short legs. */
export const WEB_BARE: PixelRows = [
	BLANK,
	'.....kkkkkk.....',
	'...kkbbabbbkk...',
	'..kbbbabbabbbk..',
	'..kbaaaaaaabbk..',
	'.kbbbabbabbbbbk.',
	'.kaaaaaaaaaaaak.',
	'.kbbbabbabbbbbk.',
	'..kbaaaaaaabbk..',
	'..kbbbabbabbbk..',
	'...kkbbabbbkk...',
	'.....kkkkkk.....',
	'....kk....kk....',
	'....kk....kk....',
	'...kkk....kkk...',
	BLANK,
];

/** Knocked flat: every other row, on the floor. */
export const flat = (rows: PixelRows): PixelRows => [
	...Array.from({ length: 8 }, () => BLANK),
	...rows.filter((_, y) => y % 2 === 1),
];

/**
 * QA, the defeated hero: a knight, a head taller than anyone, in a closed helmet with a faded
 * plume. A dented shield in front, and a sword resting point down: he no longer raises it.
 * 24×24, where everyone else is 16×16.
 */
export const QA: PixelRows = [
	'...........rr...........',
	'.........kkrrkk.........',
	'........kddrrddk........',
	'.......kdddssdddk.......',
	'.......kddddddddk.......',
	'.......kkkkkkkddk...k...',
	'.......kddddddddk..kck..',
	'.......kdkdkdkddk..kck..',
	'........kddddddk.kkkkkkk',
	'..kkkkkkkksssssskddksk..',
	'.koooooooksssssskddksk..',
	'.kooyyyooksdssdskkkksk..',
	'.kooyyyooksssssskekksk..',
	'.kooodoooksdssdskekksk..',
	'..kooodooksssssskekksk..',
	'..kooooookddddddkekksk..',
	'...kooookksssksskekksk..',
	'....kook.ksssksskekksk..',
	'.....kk..kdddkddkkkksk..',
	'.........kssskssk..ksk..',
	'.........kssskssk..ksk..',
	'........kdddkkdddk.ksk..',
	'........kkkkkkkkkk..k...',
	'........................',
];

/** Security, the old wise man: a pointed hood, a long beard, and a staff with a padlock on it. */
export const SECURITY: PixelRows = [
	'.....kk.....kkk.',
	'....knnk....kyk.',
	'...knnnnk...kkk.',
	'..knnnnnnk...k..',
	'..kkkkkkkk...m..',
	'..kppppppk...m..',
	'..kpkppkpk...m..',
	'..kwwwwwwk...m..',
	'..kwwwwwwkk..m..',
	'.knwwwwwwnnkkm..',
	'.knnwwwwnnnppm..',
	'.knnnwwnnnnkkm..',
	'.knnnnnnnnnk.m..',
	'.knnnnnnnnnk.m..',
	'.knnnnnnnnnk.m..',
	'.kkkkkkkkkkk.m..',
];

/**
 * The moka pot, the eight-sided kind: a pointed lid with a knob, a waist, a wide base, facets
 * down the middle and an angular black handle. One coffee and a Junior is a Senior.
 */
export const MOKA: PixelRows = [
	BLANK,
	'........k.......',
	'.......kkk......',
	'.....kkssskk....',
	'...kkssssssskk..',
	'..kssssdssssk.kk',
	'...ksssdsssk..kk',
	'...ksssdsssk..k.',
	'....kssdssk..kk.',
	'....kkkkkkkk.k..',
	'....kssdssk.....',
	'...ksssdsssk....',
	'...ksssdsssk....',
	'..kssssdssssk...',
	'..kkkkkkkkkkk...',
	BLANK,
];

/** One of Node's bugs, thrown: a small red beetle whose legs wriggle. */
export function bug(rect: Rect, x: number, y: number, tick: number) {
	const wriggle = Math.floor(tick / 6) % 2;
	for (const leg of [1, 3, 5]) {
		rect(x - 1, y + leg + wriggle, 1, 1, BLACK);
		rect(x + 7, y + leg + 1 - wriggle, 1, 1, BLACK);
	}
	rect(x + 1, y, 5, 8, BLACK);
	rect(x, y + 2, 7, 5, BLACK);
	rect(x + 1, y + 2, 5, 5, '#cc0000');
	rect(x + 3, y + 2, 1, 5, BLACK);
	rect(x + 1, y + 4, 1, 1, BLACK);
	rect(x + 5, y + 3, 1, 1, BLACK);
}

/** One of Kafka's events, sent along the floor: a small message with an orange stamp. */
export function event(rect: Rect, x: number, y: number) {
	rect(x, y, 8, 6, BLACK);
	rect(x + 1, y + 1, 6, 4, WHITE);
	rect(x + 1, y + 1, 2, 2, '#ff9900');
	rect(x + 4, y + 2, 2, 1, '#999999');
}

/** YAML, thrown by Kubernetes: a sheet of indented lines, one of them wrong. */
export function yaml(rect: Rect, x: number, y: number) {
	rect(x, y, 7, 8, BLACK);
	rect(x + 1, y + 1, 5, 6, WHITE);
	rect(x + 1, y + 2, 3, 1, '#0066cc');
	rect(x + 2, y + 4, 3, 1, '#0066cc');
	rect(x + 3, y + 6, 2, 1, '#cc0000');
}

/** A failed build, rolled along the floor by Kubernetes: a red disc with a white cross. */
export function build(rect: Rect, x: number, y: number) {
	rect(x + 2, y, 8, 12, BLACK);
	rect(x, y + 2, 12, 8, BLACK);
	rect(x + 2, y + 1, 8, 10, '#cc0000');
	rect(x + 1, y + 2, 10, 8, '#cc0000');
	for (let i = 0; i < 6; i++) {
		rect(x + 3 + i, y + 3 + i, 1, 1, WHITE);
		rect(x + 8 - i, y + 3 + i, 1, 1, WHITE);
	}
}

const FLAME = { edge: '#ff6600', core: '#ffcc00' } as const;

/** A ball of fire, `radius` across its middle at (`cx`, `cy`): orange, with a yellow heart. */
export function fireball(rect: Rect, cx: number, cy: number, radius: number) {
	disc(rect, Math.round(cx), Math.round(cy), radius + 1, BLACK);
	disc(rect, Math.round(cx), Math.round(cy), radius, FLAME.edge);
	disc(rect, Math.round(cx), Math.round(cy), Math.max(radius - 2, 1), FLAME.core);
}

/**
 * What Kubernetes throws: a fireball with its word written in it, to be read as it comes (owner:
 * "you need to read OOM"). `x`, `y` is where a shot is, like every other.
 */
export function wordBall(rect: Rect, x: number, y: number, word: string) {
	fireball(rect, x + 3, y + 4, 10);
	write(rect, word, Math.round(x + 3 - widthOf(word) / 2), Math.round(y + 2), BLACK);
}

/** What Management throws last: a change of position, on fire like the rest. */
export function reorgBall(rect: Rect, x: number, y: number) {
	fireball(rect, x + 3, y + 4, 9);
	sprite(rect, REORG, Math.round(x - 2), Math.round(y - 1));
}

/**
 * Android's eyes building up to a shot: a red glow on each that grows, `charge` going from 0 to 1.
 * This is the warning.
 */
export function glow(rect: Rect, x: number, y: number, charge: number) {
	const reach = Math.round(charge * 3);
	for (const eye of [6, 10]) {
		rect(x + eye - reach, y + 5 - reach, reach * 2, reach * 2, '#cc0000');
		if (reach > 1) rect(x + eye - 1, y + 4, 2, 2, '#ff9999');
	}
}

/** Android's laser in flight: a bolt, white at the tip and red behind, along the way it is going. */
export function laser(rect: Rect, x: number, y: number, towardsX: number, towardsY: number) {
	for (let behind = 5; behind >= 0; behind--)
		rect(
			x + 2 - towardsX * behind * 3,
			y + 2 - towardsY * behind * 3,
			3,
			3,
			behind < 2 ? WHITE : '#ff3333',
		);
}

/** Over something that is waiting on something else: eight dots in a ring, five lit, going round. */
export function spinner(rect: Rect, cx: number, cy: number, tick: number) {
	for (let dot = 0; dot < 8; dot++) {
		const angle = (dot * Math.PI) / 4;
		const lit = (dot + Math.floor(tick / 6)) % 8 < 5;
		const x = Math.round(cx + Math.cos(angle) * 5);
		rect(x, Math.round(cy + Math.sin(angle) * 5), 2, 2, lit ? WHITE : '#666666');
	}
}

/** Behind something going flat out: three lines. */
export function speedLines(rect: Rect, x: number, y: number) {
	for (const dy of [6, 14, 22]) rect(x, y + dy, 12, 2, '#ff9900');
}

/** The made-up characters of the backend's falling code: each a few strokes in a 3×4 box. */
const GLYPHS = [
	[
		[0, 0, 3, 1],
		[1, 1, 1, 3],
	],
	[
		[0, 0, 1, 4],
		[1, 2, 2, 1],
	],
	[
		[0, 0, 3, 1],
		[0, 2, 3, 1],
		[2, 0, 1, 4],
	],
	[
		[1, 0, 1, 4],
		[0, 1, 3, 1],
	],
	[
		[0, 0, 1, 2],
		[2, 2, 1, 2],
		[0, 3, 3, 1],
	],
	[
		[0, 0, 3, 1],
		[0, 3, 3, 1],
		[0, 0, 1, 4],
	],
] as const;
const CODE = ['#99ff99', '#00cc00', '#006600', '#003300'] as const;

/**
 * The backend's back wall: columns of writing that is not writing, falling, each with a bright
 * head and a trail that fades. `seconds` moves it; a fixed number holds it still.
 */
function fallingCode(rect: Rect, width: number, height: number, seconds: number) {
	for (let col = 0; col * 7 < width; col++) {
		const pace = 18 + ((col * 37) % 23);
		const head = ((seconds * pace + col * 53) % (height + 90)) - 20;
		for (let behind = 0; behind < 12; behind++) {
			const y = Math.floor((head - behind * 6) / 6) * 6;
			if (y < 0 || y > height - 5) continue;
			const shade = CODE[behind === 0 ? 0 : behind < 3 ? 1 : behind < 7 ? 2 : 3];
			const glyph = GLYPHS[(col * 7 + Math.floor(y / 6) * 13) % GLYPHS.length] ?? GLYPHS[0];
			for (const [dx, dy, w, h] of glyph) rect(col * 7 + 2 + dx, y + dy, w, h, shade);
		}
	}
}

/** How many stomps a boss still needs: a row of pips over its head, the spent ones dark. */
export function pips(rect: Rect, cx: number, y: number, left: number, of: number) {
	const x = Math.round(cx - (of * 4 - 1) / 2);
	for (let pip = 0; pip < of; pip++) {
		rect(x + pip * 4 - 1, y - 1, 5, 5, BLACK);
		rect(x + pip * 4, y, 3, 3, pip < left ? '#cc0000' : '#666666');
	}
}

/** One of the recruiter's job offers, thrown: a sheet with a blue letterhead. */
export function offer(rect: Rect, x: number, y: number) {
	rect(x, y, 7, 8, BLACK);
	rect(x + 1, y + 1, 5, 6, WHITE);
	rect(x + 1, y + 1, 5, 2, '#0066cc');
	rect(x + 2, y + 4, 3, 1, '#999999');
}

/** A story point: a coin with a 1 on it. */
export const POINT: PixelRows = [
	'................',
	'................',
	'.....kkkkkk.....',
	'....kyyyyyyk....',
	'...kyyiyyyyyk...',
	'...kyiyykyyyk...',
	'...kyiykkyyyk...',
	'...kyiyykyyyk...',
	'...kyiyykyyyk...',
	'...kyiyykyyyk...',
	'...kyiykkkyyk...',
	'...kyyyyyyyok...',
	'....kyyyyook....',
	'.....kkkkkk.....',
	'................',
	'................',
];

/**
 * LinkedIn's mark, as the desktop's shortcut already draws it: the connections counter, and the
 * 1kup that brings a thousand more (docs/adr/0007).
 */
export const LINKEDIN: PixelRows = icons.linkedin;

/** A sticky note with an empty checkbox: something still to do. */
export const NOTE: PixelRows = [
	'kkkkkkkkkkkkkkkk',
	'kiiiiiiiiiiiiiik',
	'kiyyyyyyyyyyyyok',
	'kiyykkkkkkkkyyok',
	'kiyykiiiiiikyyok',
	'kiyykiiiiiikyyok',
	'kiyykiiiiiikyyok',
	'kiyykiiiiiikyyok',
	'kiyykiiiiiikyyok',
	'kiyykiiiiiikyyok',
	'kiyykkkkkkkkyyok',
	'kiyyyyyyyyyyyook',
	'kiyyyyyyyyyyoook',
	'kiyyyyyyyyyooook',
	'kooooooooooooook',
	'kkkkkkkkkkkkkkkk',
];

/** The same note, ticked: DONE. */
export const NOTE_DONE: PixelRows = NOTE.map((row, y) => {
	const tick: Record<number, number[]> = {
		5: [10],
		6: [9, 10],
		7: [5, 8, 9],
		8: [5, 6, 7, 8],
		9: [6, 7],
	};
	return [...row].map((char, x) => (tick[y]?.includes(x) ? 'v' : char)).join('');
});

export function sprite(
	rect: Rect,
	rows: PixelRows,
	x: number,
	y: number,
	flip = false,
	scale = 1,
	colours: Record<string, string> = palette,
) {
	rows.forEach((row, dy) => {
		for (let dx = 0; dx < row.length; dx++) {
			const colour = colours[row[flip ? row.length - 1 - dx : dx] ?? '.'];
			if (colour) rect(x + dx * scale, y + dy * scale, scale, scale, colour);
		}
	});
}

const BLACK = '#000000';
const WHITE = '#ffffff';
const LIGHTS = { ok: '#66ff33', busy: '#ffcc00', down: '#ff3333' } as const;

/** One tile of server rack. The top one sits under a raised floor. `seed` picks its lights. */
export function rack(rect: Rect, x: number, y: number, top: boolean, seed: number) {
	rect(x, y, 16, 16, BLACK);
	rect(x + 1, y + 1, 14, 14, '#666666');
	let first = y + 2;
	if (top) {
		rect(x, y, 16, 3, '#cccccc');
		rect(x, y, 16, 1, WHITE);
		rect(x, y + 3, 16, 1, BLACK);
		first = y + 5;
	}
	for (let unit = 0; first + unit * 4 + 3 <= y + 15; unit++) {
		const uy = first + unit * 4;
		rect(x + 2, uy, 9, 3, '#333333');
		rect(x + 2, uy, 9, 1, '#999999');
		const state = (seed * 7 + unit * 3) % 9;
		rect(x + 12, uy + 1, 2, 1, state === 0 ? LIGHTS.down : state === 4 ? LIGHTS.busy : LIGHTS.ok);
	}
}

/** An orange shipping container, ribbed. */
export function container(rect: Rect, x: number, y: number) {
	rect(x, y, 16, 16, BLACK);
	rect(x + 1, y + 1, 14, 14, '#ff9900');
	rect(x + 1, y + 1, 14, 2, '#ffcc66');
	rect(x + 1, y + 13, 14, 2, '#cc6600');
	for (let rib = 3; rib < 14; rib += 3) rect(x + rib, y + 3, 1, 10, '#cc6600');
}

/** A database: a grey drum with three bands. */
export function database(rect: Rect, x: number, y: number) {
	rect(x + 1, y, 14, 16, BLACK);
	rect(x, y + 2, 16, 12, BLACK);
	rect(x + 2, y + 1, 12, 14, '#cccccc');
	rect(x + 1, y + 3, 14, 10, '#cccccc');
	rect(x + 2, y + 1, 12, 2, WHITE);
	rect(x + 12, y + 3, 3, 10, '#999999');
	for (const band of [5, 9, 13]) rect(x + 1, y + band, 14, 1, '#666666');
}

const PIPE = {
	green: { body: '#339933', light: '#66cc33', dark: '#006600' },
	pink: { body: '#ff66aa', light: '#ff99cc', dark: '#cc3388' },
} as const;

/**
 * A pipeline, two tiles wide, and green (owner, 2026-12-14: "it's so iconic"). Still ours: its
 * rim, `height`'s top, carries the three stage lights of a CI pipeline. On Berlin's street it is
 * `pink`, as that city's pipes above the ground are.
 */
export function pipeline(rect: Rect, x: number, y: number, height: number, pink = false) {
	const { body, light, dark } = pink ? PIPE.pink : PIPE.green;
	rect(x, y, 32, 12, BLACK);
	rect(x + 1, y + 1, 30, 10, body);
	rect(x + 3, y + 1, 3, 10, light);
	rect(x + 25, y + 1, 5, 10, dark);
	rect(x + 2, y + 12, 28, height - 12, BLACK);
	rect(x + 3, y + 12, 26, height - 12, body);
	rect(x + 5, y + 12, 3, height - 12, light);
	rect(x + 23, y + 12, 5, height - 12, dark);
	[LIGHTS.ok, LIGHTS.busy, LIGHTS.down].forEach((colour, stage) => {
		rect(x + 9 + stage * 5, y + 4, 4, 4, BLACK);
		rect(x + 10 + stage * 5, y + 5, 2, 2, colour);
	});
}

const LABEL = { enemy: '#cc0000', friend: '#339933', neutral: '#003366' } as const;
export type Tone = keyof typeof LABEL;

/** A name plate, centred on `cx`: red for enemies, green for friends, navy for places and doors. */
export function label(rect: Rect, text: string, cx: number, y: number, tone: Tone) {
	const width = widthOf(text) + 4;
	const x = Math.round(cx - width / 2);
	rect(x, y, width, TINY_HEIGHT + 4, BLACK);
	rect(x + 1, y + 1, width - 2, TINY_HEIGHT + 2, LABEL[tone]);
	write(rect, text, x + 2, y + 2, WHITE);
}

const SKY = { fill: '#99ccff', line: '#3366cc' } as const;

function box(rect: Rect, x: number, y: number, width: number, height: number) {
	rect(x, y, width, height, SKY.line);
	rect(x + 1, y + 1, width - 2, height - 2, SKY.fill);
	rect(x + 3, y + 3, width - 6, 1, SKY.line);
	rect(x + 3, y + 6, width - 10, 1, SKY.line);
}

function arrowRight(rect: Rect, x: number, y: number, length: number) {
	rect(x, y, length, 1, SKY.line);
	rect(x + length - 2, y - 1, 1, 3, SKY.line);
	rect(x + length - 3, y - 2, 1, 5, SKY.line);
}

function arrowDown(rect: Rect, x: number, y: number, length: number) {
	rect(x, y, 1, length, SKY.line);
	rect(x - 1, y + length - 2, 3, 1, SKY.line);
	rect(x - 2, y + length - 3, 5, 1, SKY.line);
}

function drum(rect: Rect, x: number, y: number) {
	rect(x, y + 1, 18, 20, SKY.fill);
	rect(x + 2, y, 14, 1, SKY.line);
	rect(x, y + 1, 2, 1, SKY.line);
	rect(x + 16, y + 1, 2, 1, SKY.line);
	rect(x, y + 2, 1, 18, SKY.line);
	rect(x + 17, y + 2, 1, 18, SKY.line);
	for (const band of [3, 9, 15]) {
		rect(x + 2, y + band, 14, 1, SKY.line);
		rect(x + 1, y + band - 1, 1, 1, SKY.line);
		rect(x + 16, y + band - 1, 1, 1, SKY.line);
	}
	rect(x + 1, y + 20, 16, 1, SKY.line);
}

/** How wide one stretch of backdrop diagram is before it repeats. */
export const DIAGRAM_WIDTH = 320;

/** A pale architecture diagram, far away: three services, a database, and two more up high. */
function diagram(rect: Rect, x: number, ground: number) {
	const y = ground - 34;
	box(rect, x + 8, y, 30, 14);
	arrowRight(rect, x + 39, y + 7, 17);
	box(rect, x + 57, y, 30, 14);
	arrowDown(rect, x + 72, y + 15, 8);
	box(rect, x + 57, y + 24, 30, 10);
	arrowRight(rect, x + 88, y + 7, 30);
	drum(rect, x + 120, y - 3);
	box(rect, x + 200, y - 30, 30, 14);
	arrowRight(rect, x + 231, y - 23, 20);
	box(rect, x + 252, y - 30, 30, 14);
}

/** "The cloud": a cloud with a small server in it. */
export function cloud(rect: Rect, x: number, y: number) {
	rect(x + 8, y, 18, 4, WHITE);
	rect(x + 3, y + 4, 30, 4, WHITE);
	rect(x, y + 8, 38, 9, WHITE);
	rect(x + 13, y + 5, 12, 10, BLACK);
	for (const [unit, colour] of [LIGHTS.ok, LIGHTS.ok, LIGHTS.busy].entries()) {
		rect(x + 14, y + 6 + unit * 3, 10, 2, '#999999');
		rect(x + 21, y + 6 + unit * 3, 2, 1, colour);
	}
}

const SKY_COLOUR = '#3399ff';
/** The sparks round a hero with sudo, and the dots over Java while he warms up. */
export const SUDO_COLOUR = '#ffcc00';

const mixed = (colour: string, tint: string, part: number): string => {
	const channel = (hex: string, at: number) => Number.parseInt(hex.slice(at, at + 2), 16);
	const blend = (at: number) =>
		Math.round(channel(colour, at) * (1 - part) + channel(tint, at) * part)
			.toString(16)
			.padStart(2, '0');
	return `#${blend(1)}${blend(3)}${blend(5)}`;
};

const tinted = (tint: string, part: number): Record<string, string> =>
	Object.fromEntries(
		Object.entries(palette).map(([char, colour]) => [
			char,
			char === 'k' || !/^#[0-9a-f]{6}$/i.test(colour) ? colour : mixed(colour, tint, part),
		]),
	);

/**
 * Sudo, as it looks on him (owner: "I want this thing to really glow and blink because I'm
 * sudo"): his own drawing through one colour after another, quickly, and the same colours flat,
 * for the glow round him. Gold, white, cyan, pink.
 */
const SUDO_TINTS = [SUDO_COLOUR, WHITE, '#33ccff', '#ff66cc'] as const;
export const SUDO_FLASH = SUDO_TINTS.map((tint) => tinted(tint, 0.6));
export const SUDO_GLOW = SUDO_TINTS.map(
	(tint): Record<string, string> =>
		Object.fromEntries(Object.keys(palette).map((char) => [char, tint])),
);
export const WARMING_COLOUR = WHITE;
/** Behind words: the score's band, and the dimming over the level. The game's night colour. */
export const NIGHT_COLOUR = '#000033';

/** A way down a pipeline: an arrow over it, pointing in. */
export function wayDown(rect: Rect, x: number, y: number) {
	rect(x + 3, y, 10, 2, BLACK);
	rect(x + 5, y + 2, 6, 2, BLACK);
	rect(x + 7, y + 4, 2, 2, BLACK);
}

type Ground = (rect: Rect, x: number, y: number, top: boolean, seed: number) => void;
type Block = (rect: Rect, x: number, y: number) => void;

/**
 * Level 1's ground: warm clay brickwork, two courses to a tile, with a pale edge along the top.
 * The oldest ground there is in this kind of game, laid our own way.
 */
const clay: Ground = (rect, x, y, top, seed) => {
	rect(x, y, 16, 16, '#cc6633');
	for (const course of [0, 8]) {
		rect(x, y + course + 7, 16, 1, '#663300');
		rect(x, y + course, 16, 1, '#ff9966');
		// Each course starts half a brick along from the one above it.
		rect(x + (course ? 3 : 11), y + course, 1, 7, '#663300');
		rect(x + (course ? 4 : 12), y + course + 1, 1, 6, '#ff9966');
	}
	rect(x + ((seed * 5) % 9) + 1, y + 3 + (seed % 2) * 8, 2, 1, '#993300');
	if (top) rect(x, y, 16, 2, '#ffcc99');
};

/** How far below the ground line a backdrop carries on: deeper than any gap in the floor. */
const BELOW = 48;

/**
 * A rounded mound, rising from `base`: the shape of every hill here. It carries on straight down
 * below `base`, so that seen through a gap in the floor it is still there.
 */
function mound(
	rect: Rect,
	cx: number,
	base: number,
	width: number,
	height: number,
	colour: string,
) {
	for (let row = 0; row < height; row++) {
		const part = 1 - row / height;
		const half = Math.round((width / 2) * Math.sqrt(1 - part * part));
		rect(cx - half, base - height + row, half * 2, 1, colour);
	}
	const half = Math.round(width / 2);
	rect(cx - half, base, half * 2, BELOW, colour);
}

/** Level 1's hills are circuit boards: green, with gold traces and a chip on the slope. */
function boardHill(rect: Rect, cx: number, base: number, width: number, height: number) {
	mound(rect, cx, base, width + 2, height + 1, BLACK);
	mound(rect, cx, base, width, height, '#339933');
	mound(rect, cx - 2, base, width - 10, height - 4, '#33aa33');
	const gold = '#ffcc00';
	rect(cx - width / 4, base - height / 2, width / 3, 1, gold);
	rect(cx - width / 4, base - height / 2, 1, height / 3, gold);
	rect(cx + width / 8, base - height / 3, 1, height / 4, gold);
	rect(cx + width / 8, base - height / 3, width / 6, 1, gold);
	rect(cx - 5, base - height + 6, 10, 6, BLACK);
	rect(cx - 4, base - height + 7, 8, 4, '#666666');
	for (let pin = 0; pin < 4; pin++) rect(cx - 4 + pin * 2, base - height + 12, 1, 2, '#cccccc');
}

/** And its bushes are cables nobody has tidied: loops of green, with a plug sticking out. */
function cableBush(rect: Rect, x: number, base: number) {
	for (const [dx, width, height] of [
		[0, 22, 12],
		[14, 26, 17],
		[32, 20, 11],
	] as const) {
		mound(rect, x + dx + width / 2, base, width + 2, height + 1, BLACK);
		mound(rect, x + dx + width / 2, base, width, height, '#66cc33');
		mound(rect, x + dx + width / 2, base, width - 8, height - 5, '#339933');
		mound(rect, x + dx + width / 2, base, width - 12, height - 7, '#66cc33');
	}
	rect(x + 46, base - 6, 6, 3, BLACK);
	rect(x + 52, base - 7, 3, 5, '#cccccc');
	rect(x + 55, base - 6, 2, 1, '#cccccc');
	rect(x + 55, base - 4, 2, 1, '#cccccc');
}

/** Lava, at the bottom of a gap in the backend's floor: two tiles of it, bright on top. */
export function lava(rect: Rect, x: number, y: number, seed: number) {
	rect(x, y, 16, 32, '#cc3300');
	rect(x, y + 3, 16, 4, '#ff6600');
	rect(x, y + 2, 16, 2, '#ffcc00');
	rect(x + ((seed * 5) % 10), y + 1, 5, 1, '#ffff99');
	rect(x + ((seed * 7) % 11), y + 9, 4, 2, '#ff6600');
	rect(x + ((seed * 3) % 12), y + 17, 3, 2, '#ff6600');
	rect(x + ((seed * 11) % 13), y + 25, 2, 1, '#ff9900');
}

/** Frontend ground: white cards with a coloured header and two lines of text, each a little off. */
const card: Ground = (rect, x, y, _top, seed) => {
	const off = [0, 2, 1, 3, 0, 1][seed % 6] ?? 0;
	rect(x, y, 16, 16, '#9999ff');
	rect(x + 1, y + 1, 14, 14, WHITE);
	rect(x + 1, y + 1, 14, 3, ['#ff99cc', '#99ccff', '#ccff99'][seed % 3] ?? WHITE);
	rect(x + 3, y + 6 + off, 8, 1, '#ccccff');
	rect(x + 3, y + 9 + off, 10, 1, '#ccccff');
};

/** Frontend block: a pink button. */
const button: Block = (rect, x, y) => {
	rect(x, y, 16, 16, BLACK);
	rect(x + 1, y + 1, 14, 14, '#ff6699');
	rect(x + 2, y + 2, 12, 2, '#ffccdd');
	rect(x + 2, y + 12, 12, 2, '#cc3366');
	rect(x + 4, y + 7, 8, 2, WHITE);
};

/** Backend ground and block: plain grey boxes. Nobody has styled anything down here. */
const plain: Ground = (rect, x, y) => {
	rect(x, y, 16, 16, '#666666');
	rect(x + 1, y + 1, 14, 14, '#cccccc');
};
const crate: Block = (rect, x, y) => {
	rect(x, y, 16, 16, BLACK);
	rect(x + 1, y + 1, 14, 14, '#999999');
	rect(x + 1, y + 1, 14, 1, '#cccccc');
};

/** A pastel hill with dots on it, far behind the frontend. */
function softHill(
	rect: Rect,
	cx: number,
	base: number,
	width: number,
	height: number,
	colour: string,
	dot: string,
) {
	mound(rect, cx, base, width, height, colour);
	for (let y = base - height + 9; y < base + BELOW; y += 9) {
		const part = Math.max(1 - (y - (base - height)) / height, 0);
		const half = (width / 2) * Math.sqrt(1 - part * part);
		for (let x = cx - width / 2 + 8 + (y % 2) * 6; x < cx + width / 2 - 8; x += 14)
			if (Math.abs(x - cx) < half - 6) rect(x, y, 2, 2, dot);
	}
}

/** A treetop to walk on: one rounded pastel crown, `width` wide, its top at `y`. */
const CROWNS = [
	['#99ffcc', '#ccffee', '#66cc99'],
	['#ff99cc', '#ffccdd', '#cc6699'],
	['#99ccff', '#ccffff', '#6699cc'],
] as const;

export function canopy(rect: Rect, x: number, y: number, width: number, seed: number) {
	const [fill, light, dark] = CROWNS[seed % CROWNS.length] ?? CROWNS[0];
	rect(x + 3, y, width - 6, 16, BLACK);
	rect(x, y + 3, width, 10, BLACK);
	rect(x + 3, y + 1, width - 6, 14, fill);
	rect(x + 1, y + 4, width - 2, 8, fill);
	rect(x + 5, y + 2, width - 12, 2, light);
	rect(x + 3, y + 12, width - 6, 2, dark);
	for (let leaf = 8; leaf < width - 8; leaf += 10)
		rect(x + leaf, y + 6 + ((leaf / 10) % 2) * 3, 3, 2, light);
}

/** The trunk under a treetop, from `y` down for `height`. */
export function trunk(rect: Rect, x: number, y: number, height: number) {
	rect(x - 3, y, 6, height, BLACK);
	rect(x - 2, y, 4, height, '#cc99ff');
	rect(x - 2, y, 1, height, '#ffccff');
}

/** A checkbox, as a block: ticked or not. */
export function checkbox(rect: Rect, x: number, y: number, on: boolean) {
	rect(x, y, 16, 16, BLACK);
	rect(x + 1, y + 1, 14, 14, on ? '#99ffcc' : WHITE);
	rect(x + 2, y + 2, 12, 2, on ? '#ccffee' : '#ccccff');
	if (!on) return;
	rect(x + 4, y + 8, 2, 2, BLACK);
	rect(x + 6, y + 10, 2, 2, BLACK);
	rect(x + 8, y + 8, 2, 2, BLACK);
	rect(x + 10, y + 6, 2, 2, BLACK);
}

const TRACK = '#9999ff';

/** What a moving platform runs along, painted once with the level. */
export const TRACKS = {
	// Where a light's chain hangs from: a bracket on the ceiling.
	swing: (rect: Rect, x: number, y: number) => {
		rect(x - 4, y - 3, 8, 4, BLACK);
		rect(x - 3, y - 2, 6, 2, '#808080');
	},
	slider: (rect: Rect, x: number, y: number, length: number) => {
		rect(x, y + 3, length, 3, BLACK);
		rect(x + 1, y + 4, length - 2, 1, '#ccccff');
	},
	progress: (rect: Rect, x: number, y: number, length: number) => {
		rect(x, y, length, 9, BLACK);
		rect(x + 1, y + 1, length - 2, 7, WHITE);
		for (let dash = 5; dash < length - 4; dash += 6) rect(x + dash, y + 4, 3, 1, '#ccccff');
	},
	scroll: (rect: Rect, x: number, y: number, length: number) => {
		rect(x + 2, y - 4, 12, length + 16, BLACK);
		rect(x + 3, y - 3, 10, length + 14, '#ccccff');
		rect(x + 5, y - 1, 6, 1, TRACK);
		rect(x + 5, y + length + 8, 6, 1, TRACK);
	},
	spinner: (rect: Rect, cx: number, cy: number, radius: number) => {
		for (let dot = 0; dot < 40; dot++) {
			const angle = (dot / 40) * Math.PI * 2;
			rect(
				Math.round(cx + Math.cos(angle) * radius),
				Math.round(cy + Math.sin(angle) * radius) + 4,
				1,
				1,
				TRACK,
			);
		}
		rect(cx - 2, cy + 2, 4, 4, BLACK);
	},
} as const;

/** The moving platforms themselves: `x`, `y` is the top left of what he stands on. */
export const PLATFORMS = {
	// A ceiling light on its chain: a long flat lamp, lit from underneath.
	swing: (rect: Rect, x: number, y: number, width: number) => {
		rect(x - 1, y - 1, width + 2, 8, BLACK);
		rect(x, y, width, 6, '#cccccc');
		rect(x, y, width, 1, WHITE);
		rect(x + 1, y + 4, width - 2, 2, '#ffff99');
	},
	slider: (rect: Rect, x: number, y: number, width: number) => {
		rect(x, y, width, 9, BLACK);
		rect(x + 1, y + 1, width - 2, 7, '#ff6699');
		rect(x + 2, y + 2, width - 4, 2, '#ffccdd');
		rect(x + width / 2 - 3, y + 3, 6, 3, WHITE);
	},
	scroll: (rect: Rect, x: number, y: number, width: number) => {
		rect(x, y, width, 9, BLACK);
		rect(x + 1, y + 1, width - 2, 7, '#99ccff');
		rect(x + 2, y + 2, width - 4, 2, WHITE);
		for (let grip = -3; grip <= 3; grip += 3) rect(x + width / 2 + grip, y + 5, 1, 2, '#6699cc');
	},
	progress: (rect: Rect, x: number, y: number, width: number) => {
		if (width < 3) return;
		rect(x + 1, y + 1, width - 2, 7, '#66cc99');
		rect(x + 2, y + 2, width - 3, 2, '#99ffcc');
	},
	spinner: (rect: Rect, x: number, y: number, width: number) => {
		rect(x, y, width, 8, BLACK);
		rect(x + 1, y + 1, width - 2, 6, TRACK);
		rect(x + 2, y + 2, width - 4, 1, '#ccccff');
	},
} as const;

function browser(rect: Rect, x: number, y: number, width: number, height: number, bar: string) {
	rect(x, y, width, height, '#cc99ff');
	rect(x + 1, y + 1, width - 2, height - 2, WHITE);
	rect(x + 1, y + 1, width - 2, 4, bar);
	rect(x + 3, y + 8, width - 12, 2, '#ffccff');
	rect(x + 3, y + 12, width - 6, 1, '#ccccff');
	rect(x + 3, y + 15, width - 9, 1, '#ccccff');
	rect(x + 3, y + 19, 10, 4, '#ff99cc');
}

/**
 * Berlin at dusk (level 3): the owner's pick of three colourings, "pink dusk". Deep purple down
 * to orange, dark buildings with yellow windows. Our own drawing of a real city's landmarks.
 */
const DUSK = {
	sky: ['#330066', '#663399', '#993399', '#cc3399', '#ff6666', '#ff9933'],
	sun: '#ffcc33',
	far: '#4d1a66',
	mid: '#26004d',
	gate: '#993366',
	window: '#ffcc33',
	brick: '#993333',
} as const;

/** A filled circle, a row at a time. */
function disc(rect: Rect, cx: number, cy: number, radius: number, colour: string) {
	for (let y = -radius; y <= radius; y++) {
		const half = Math.floor(Math.sqrt(radius * radius - y * y));
		rect(cx - half, cy + y, half * 2 + 1, 1, colour);
	}
}

/**
 * Berlin's ground: paving stones (owner: "just stone... it's less distracting"). Two courses to a
 * tile, grey on grey, a paler edge along the top. Racks with red lights were the first version.
 */
export const paving: Ground = (rect, x, y, top, seed) => {
	rect(x, y, 16, 16, '#666666');
	for (const course of [0, 8]) {
		const shift = course ? 4 : 0;
		rect(x, y + course, 16, 7, '#808080');
		rect(x + ((shift + 7) % 16), y + course, 1, 7, '#666666');
		rect(x + ((shift + 15) % 16), y + course, 1, 7, '#666666');
	}
	rect(x + ((seed * 5) % 11) + 2, y + 3 + (seed % 2) * 8, 2, 1, '#999999');
	if (top) rect(x, y, 16, 1, '#b3b3b3');
};

/** Fire on the street: flames that come and go. `lit` 0 is embers only, 1 is full. */
export function flames(rect: Rect, x: number, y: number, lit: number, tick: number) {
	rect(x + 2, y + 13, 12, 3, BLACK);
	rect(x + 3, y + 14, 10, 1, lit > 0 ? '#ff6600' : '#993300');
	if (lit <= 0) return;
	const flick = Math.floor(tick / 6) % 2;
	const tall = Math.round(10 * lit);
	rect(x + 3, y + 14 - tall, 10, tall, '#ff6600');
	rect(x + 5 - flick, y + 11 - tall, 3, 4, '#ff6600');
	rect(x + 9 + flick, y + 12 - tall, 3, 3, '#ff6600');
	rect(x + 5, y + 16 - tall, 6, tall - 2, '#ffcc00');
	rect(x + 7, y + 13 - tall + flick, 2, 3, '#ffcc00');
	rect(x + 7, y + 11, 2, 3, WHITE);
}

/** The red Deploy button, on its striped stand: where level 3 ends. `base` is the floor. */
export function deployButton(rect: Rect, x: number, base: number, pressed: boolean) {
	rect(x - 8, base - 10, 30, 10, BLACK);
	for (let stripe = 0; stripe < 28; stripe += 4)
		rect(x - 7 + stripe, base - 9, 4, 8, (stripe / 4) % 2 ? BLACK : '#ffcc00');
	const top = base - (pressed ? 14 : 20);
	rect(x - 5, top, 24, base - 10 - top, BLACK);
	rect(x - 4, top + 1, 22, base - 11 - top, pressed ? '#990000' : '#cc0000');
	rect(x - 3, top + 1, 20, 2, pressed ? '#cc0000' : '#ff6666');
	write(rect, 'DEPLOY', x - 4, base - 28 - (pressed ? 0 : 6), WHITE);
}

/**
 * The building's own thing that moves, in place of the frontend's progress bar: what Marketing
 * says is "coming soon". See `TRACKS` and `PLATFORMS`.
 */
export const BERLIN_TRACKS = {
	...TRACKS,
	// "Coming soon": an outline, and nothing in it.
	progress: (rect: Rect, x: number, y: number, length: number) => {
		for (let dash = 0; dash < length; dash += 4) {
			rect(x + dash, y, 2, 1, WHITE);
			rect(x + dash, y + 8, 2, 1, WHITE);
		}
		rect(x, y, 1, 9, WHITE);
		rect(x + length - 1, y, 1, 9, WHITE);
	},
} as const;

export const BERLIN_PLATFORMS = {
	...PLATFORMS,
	// What was announced, for as long as it lasts.
	progress: (rect: Rect, x: number, y: number, width: number) => {
		if (width < 3) return;
		rect(x + 1, y + 1, width - 2, 7, '#cc3399');
		rect(x + 2, y + 2, width - 3, 2, '#ff99cc');
	},
} as const;

/** A piece of the Wall, painted: grey concrete under three patches of colour. */
const WALL_PAINT = ['#ff3399', '#33cccc', '#ffcc33', '#66cc33', '#9966ff'] as const;
const wallPiece: Block = (rect, x, y) => {
	// Which colours a piece gets depends on where it stands, so a row of them is not a pattern.
	const turn = Math.abs(Math.floor(x / 16) + Math.floor(y / 16) * 3);
	const paint = (n: number) => WALL_PAINT[(turn + n) % WALL_PAINT.length] ?? WALL_PAINT[0];
	rect(x, y, 16, 16, BLACK);
	rect(x + 1, y + 1, 14, 14, '#cccccc');
	rect(x + 2, y + 3, 5, 4, paint(0));
	rect(x + 8, y + 6, 6, 5, paint(2));
	rect(x + 4, y + 10, 4, 3, paint(3));
	rect(x + 1, y + 1, 14, 1, WHITE);
};

/** The far skyline: towers with some windows lit, balloons, and a moon that is a disco ball. */
function skyline(rect: Rect, ground: number) {
	const heights = [30, 46, 24, 52, 38, 60, 28, 44, 34, 56, 26, 48, 40, 30, 54, 36, 44, 28, 50, 32];
	let x = 0;
	heights.forEach((height, index) => {
		const width = 14 + ((index * 7) % 10);
		rect(x, ground - height, width, height + BELOW, DUSK.far);
		for (let wy = ground - height + 4; wy < ground - 6; wy += 7)
			for (let wx = x + 3; wx < x + width - 3; wx += 5)
				if ((wx * 7 + wy * 3 + index) % 5 < 2) rect(wx, wy, 2, 3, DUSK.window);
		x += width + 2;
	});
	disc(rect, 284, 26, 9, '#cccccc');
	for (let dy = -6; dy <= 6; dy += 4)
		for (let dx = -6; dx <= 6; dx += 4) rect(284 + dx, 26 + dy, 2, 2, WHITE);
	rect(284, 8, 1, 9, '#cccccc');
	for (const [bx, by, colour] of [
		[104, 40, '#ff3399'],
		[116, 58, '#33cccc'],
		[96, 66, '#ffcc33'],
		[176, 34, '#66cc33'],
	] as const) {
		disc(rect, bx, by, 4, colour);
		rect(bx - 2, by - 2, 1, 1, WHITE);
		for (let knot = 0; knot < 10; knot++)
			rect(bx + (knot % 4 < 2 ? 0 : 1), by + 5 + knot, 1, 1, BLACK);
	}
}

/** The landmarks: the Reichstag and its dome, the Brandenburg Gate, the TV tower, the viaduct. */
function landmarks(rect: Rect, ground: number) {
	const deep = ground + BELOW;
	// The TV tower.
	const tower = 226;
	rect(tower - 2, ground - 108, 5, 108 + BELOW, DUSK.mid);
	rect(tower - 4, ground - 18, 9, 18 + BELOW, DUSK.mid);
	disc(rect, tower, ground - 116, 9, DUSK.mid);
	rect(tower - 9, ground - 117, 19, 2, DUSK.window);
	for (let light = 0; light < 4; light++)
		rect(tower - 7 + light * 4, ground - 121, 2, 2, DUSK.window);
	rect(tower - 1, ground - 142, 3, 18, DUSK.mid);
	for (let y = ground - 162; y < ground - 142; y += 4) {
		rect(tower, y, 1, 2, '#cc0000');
		rect(tower, y + 2, 1, 2, WHITE);
	}
	rect(tower, ground - 164, 1, 2, '#ff3333');
	// The Reichstag.
	const house = 8;
	rect(house, ground - 40, 84, deep - ground + 40, DUSK.mid);
	rect(house - 2, ground - 44, 88, 5, DUSK.mid);
	rect(house, ground - 52, 10, 10, DUSK.mid);
	rect(house + 74, ground - 52, 10, 10, DUSK.mid);
	disc(rect, house + 42, ground - 44, 13, '#99ccff');
	rect(house + 28, ground - 43, 30, 14, DUSK.mid);
	for (let rib = -10; rib <= 10; rib += 5) rect(house + 42 + rib, ground - 56, 1, 12, '#3366cc');
	rect(house + 30, ground - 50, 25, 1, '#3366cc');
	rect(house + 42, ground - 64, 1, 8, DUSK.mid);
	rect(house + 43, ground - 64, 5, 3, DUSK.sun);
	for (let column = 0; column < 9; column++)
		rect(house + 6 + column * 9, ground - 34, 3, 26, DUSK.far);
	for (let pane = 0; pane < 8; pane++) rect(house + 10 + pane * 9, ground - 28, 3, 4, DUSK.window);
	// The Brandenburg Gate.
	const gate = 102;
	rect(gate, ground - 32, 52, 6, DUSK.gate);
	rect(gate + 4, ground - 38, 44, 6, DUSK.gate);
	for (let column = 0; column < 6; column++)
		rect(gate + 2 + column * 9, ground - 26, 4, 26 + BELOW, DUSK.gate);
	rect(gate + 18, ground - 46, 16, 8, DUSK.gate);
	rect(gate + 20, ground - 50, 3, 5, DUSK.gate);
	rect(gate + 25, ground - 52, 3, 7, DUSK.gate);
	rect(gate + 30, ground - 50, 3, 5, DUSK.gate);
	rect(gate + 22, ground - 54, 9, 2, '#33cc99');
	// The viaduct.
	rect(236, ground - 36, 84, 5, DUSK.brick);
	for (let arch = 0; arch < 4; arch++) {
		rect(236 + arch * 22, ground - 31, 4, 31 + BELOW, DUSK.brick);
		rect(240 + arch * 22, ground - 31, 18, 3, DUSK.brick);
	}
	rect(316, ground - 31, 4, 31 + BELOW, DUSK.brick);
}

/**
 * The AI, level 1's boss: a wide, friendly smile on a screen, on the body of a chrome skeleton
 * with a red light in its chest (owner: a machine that will end us, "but with a nice face").
 * Our own drawing of a skeleton robot: nobody's logo and no film's design ([0007]). Shown three
 * times this size, then twice, then as it is (`aiScale` in actors.ts). Its sub-agents are the
 * same drawing, small.
 */
export const AI: PixelRows = [
	'.......y........',
	'..kkkkkykkkkk...',
	'.kuuuuuuuuuuuk..',
	'.kuwwuuuuuwwuk..',
	'.kuwkuuuuuwkuk..',
	'.kuuuuuuuuuuuk..',
	'.kukkkkkkkkkuk..',
	'.kuuwwwwwwwuuk..',
	'..kkkkkkkkkkk...',
	'......kddk......',
	'.kssksssssskssk.',
	'.kskkskrrkskksk.',
	'.kdk.kssssk.kdk.',
	'.kkk..kddk..kkk.',
	'.....ksk.ksk....',
	'....kkkk.kkkk...',
];

/** Thinking: its eyes shut and its mouth small. The only time it is not talking. */
export const AI_THINKING: PixelRows = AI.map((row, y) => {
	if (y === 3 || y === 6) return '.kuuuuuuuuuuuk..';
	if (y === 4) return '.kukkkuuukkkuk..';
	if (y === 7) return '.kuuuukkkuuuuk..';
	return row;
});

/**
 * The prompt engineer, who sends him in to the AI: a red cap on backwards, sunglasses indoors, a
 * spark on his shirt. Ten years of experience in a job that has existed for three.
 */
export const PROMPTER: PixelRows = [
	'................',
	'....krrrrrrk....',
	'...krrrrrrrrkkk.',
	'...khhhhhhhhk...',
	'...kkkkkkkkkk...',
	'...khkkhhkkhk...',
	'....khhwwhhk....',
	'...knnnnnnnnk...',
	'..knnnnnnnnnnk..',
	'..knnknnynknnk..',
	'..knnkyyynknnk..',
	'..khhknnnnkhhk..',
	'...kkkbbbbkkk...',
	'....kbbkkbbk....',
	'....kbbkkbbk....',
	'...kwwkkkkwwk...',
];

/** A wall of text, as the AI sends it along the floor: a page of lines, to be jumped. */
export function textWall(rect: Rect, x: number, y: number) {
	rect(x - 2, y - 5, 11, 15, BLACK);
	rect(x - 1, y - 4, 9, 13, WHITE);
	for (let line = 0; line < 6; line++)
		rect(x, y - 3 + line * 2, line % 3 === 2 ? 4 : 7, 1, '#9999cc');
}

/** A platform the AI made up: an outline of a block, and nothing to stand on. */
export function madeUp(rect: Rect, x: number, y: number, width: number) {
	for (let dash = 0; dash < width; dash += 4) {
		rect(x + dash, y, 2, 1, '#9999cc');
		rect(x + dash + 2, y + 15, 2, 1, '#9999cc');
	}
	for (let dash = 0; dash < 16; dash += 4) {
		rect(x, y + dash + 2, 1, 2, '#9999cc');
		rect(x + width - 1, y + dash, 1, 2, '#9999cc');
	}
	rect(x + width / 2 - 1, y + 5, 2, 4, '#ffcc33');
	rect(x + width / 2 - 3, y + 6, 6, 2, '#ffcc33');
}

const DEMON = { dark: '#660000', body: '#990000', light: '#cc3300', horn: '#ffffcc' } as const;

/**
 * Kubernetes, gone feral: a red monster with horns, fists, legs, a tail and a pair of bat's
 * wings, and the blue wheel for a head (owner: legs and wings that flap, "not a rocket"). A box
 * 48 `unit`s square, from `x`, `y`; `unit` is 1 in the level, more close up. In the air its
 * wings beat, up and down; on its feet they hang.
 */
export function demon(rect: Rect, x: number, y: number, unit: number, tick: number, flying = true) {
	const at = (dx: number, dy: number, width: number, height: number, colour: string) =>
		rect(x + dx * unit, y + dy * unit, width * unit, height * unit, colour);
	// The wings, behind everything: a column at a time from the shoulder out to the tip, with a
	// scalloped lower edge. Up on one beat, down on the next.
	const up = flying && Math.floor(tick / 12) % 2 === 0;
	for (const outline of [true, false])
		for (const side of [-1, 1])
			for (let out = 0; out < 20; out++) {
				const top = 19 + ((up ? -17 : 8) * out) / 19;
				const tall = Math.max(3, 13 - out * 0.5) - (out % 6 < 2 ? 3 : 0);
				const col = 24 + side * (7 + out) - (side > 0 ? 1 : 0);
				if (outline) at(col, top - 1, 1, tall + 2, BLACK);
				else {
					at(col, top, 1, tall, out % 6 === 2 ? DEMON.body : DEMON.dark);
					at(col, top, 1, 1, DEMON.light);
				}
			}
	// The body, back to front: outlines first, then what goes in them.
	const body = [
		[32, 34, 9, 2, DEMON.body],
		[40, 30, 2, 6, DEMON.body],
		[16, 34, 6, 10, DEMON.body],
		[26, 34, 6, 10, DEMON.body],
		[14, 44, 9, 3, DEMON.dark],
		[25, 44, 9, 3, DEMON.dark],
		[10, 20, 6, 11, DEMON.body],
		[32, 20, 6, 11, DEMON.body],
		[9, 30, 7, 5, DEMON.dark],
		[32, 30, 7, 5, DEMON.dark],
		[16, 19, 16, 16, DEMON.body],
	] as const;
	for (const [dx, dy, width, height] of body) at(dx - 1, dy - 1, width + 2, height + 2, BLACK);
	for (const [dx, dy, width, height, colour] of body) at(dx, dy, width, height, colour);
	// The tip of the tail, the chest, the belly, the shoulders, and claws on the feet.
	at(40, 28, 3, 3, BLACK);
	at(41, 29, 1, 1, '#ffcc00');
	at(17, 20, 6, 4, DEMON.light);
	at(25, 20, 6, 4, DEMON.light);
	at(23, 25, 2, 9, DEMON.dark);
	at(17, 28, 6, 1, DEMON.dark);
	at(25, 28, 6, 1, DEMON.dark);
	at(17, 31, 6, 1, DEMON.dark);
	at(25, 31, 6, 1, DEMON.dark);
	at(11, 21, 3, 2, DEMON.light);
	at(34, 21, 3, 2, DEMON.light);
	for (const claw of [14, 17, 20, 25, 28, 31]) at(claw, 46, 1, 1, '#ffcc00');
	// Horns, curving out and up, either side of the head.
	for (const side of [0, 1]) {
		const flip = (dx: number, width: number) => (side ? 48 - dx - width : dx);
		at(flip(12, 5), 4, 5, 8, BLACK);
		at(flip(13, 3), 5, 3, 6, DEMON.horn);
		at(flip(10, 5), 0, 5, 6, BLACK);
		at(flip(11, 3), 1, 3, 4, DEMON.horn);
	}
	// The head: the wheel itself, small, with two red eyes where its hub is.
	sprite(rect, ENEMY.k8s, x + 16 * unit, y + 2 * unit, false, unit);
	at(21, 9, 2, 2, '#ff3300');
	at(25, 9, 2, 2, '#ff3300');
}

/** Lift doors: steel, a seam down the middle, and a light over them. `base` is the floor. */
export function liftDoor(rect: Rect, x: number, base: number, width: number, here: boolean) {
	const height = 30;
	rect(x - 2, base - height - 6, width + 4, height + 6, BLACK);
	rect(x - 1, base - height - 5, width + 2, height + 5, '#666666');
	rect(x, base - height, width, height, '#cccccc');
	rect(x, base - height, width, 1, WHITE);
	rect(x + width / 2 - 1, base - height, 2, height, '#666666');
	for (const dx of [width / 4 - 1, (width * 3) / 4 - 1])
		rect(x + dx, base - height + 4, 2, height - 8, '#999999');
	// The light: yellow where it is waiting for him, dark where he has just stepped out.
	rect(x + width / 2 - 3, base - height - 4, 6, 3, BLACK);
	rect(x + width / 2 - 2, base - height - 3, 4, 1, here ? '#ffcc00' : '#990000');
}

const HELL = {
	sky: ['#1a0000', '#330000', '#4d0000', '#660000', '#990000', '#cc3300'],
	rock: '#1a0000',
	far: '#330d00',
	dirt: ['#4d2600', '#663300', '#331a00'],
} as const;

/** Hell's ground: dirt, with stones in it and a scorched edge along the top. */
const dirt: Ground = (rect, x, y, top, seed) => {
	rect(x, y, 16, 16, HELL.dirt[0]);
	rect(x + ((seed * 5) % 11), y + 4 + (seed % 3) * 3, 4, 2, HELL.dirt[1]);
	rect(x + ((seed * 7) % 12), y + 10, 3, 2, HELL.dirt[2]);
	rect(x + ((seed * 3) % 13), y + 7, 2, 1, '#804000');
	if (top) {
		rect(x, y, 16, 2, BLACK);
		rect(x + ((seed * 3) % 10), y + 1, 4, 1, '#cc3300');
	}
};

/** Hell's block: a charred rock with a crack that still glows. */
const cinder: Block = (rect, x, y) => {
	rect(x, y, 16, 16, BLACK);
	rect(x + 1, y + 1, 14, 14, '#331a1a');
	rect(x + 1, y + 1, 14, 1, '#663333');
	rect(x + 4, y + 5, 2, 5, '#ff6600');
	rect(x + 6, y + 9, 5, 1, '#ff6600');
	rect(x + 10, y + 10, 1, 3, '#ffcc00');
};

/** A spire of rock, rising from `base` and carrying on below it. */
function spire(
	rect: Rect,
	cx: number,
	base: number,
	width: number,
	height: number,
	colour: string,
) {
	for (let row = 0; row < height; row++) {
		const half = Math.max(Math.round(((width / 2) * row) / height), 1);
		rect(cx - half, base - height + row, half * 2, 1, colour);
	}
	rect(cx - width / 2, base, width, BELOW, colour);
}

/** Sparks going up, behind everything in hell: the same ones round and round. */
export function embers(rect: Rect, width: number, height: number, seconds: number) {
	for (let spark = 0; spark < 26; spark++) {
		const x = (spark * 53 + Math.round(Math.sin(seconds + spark) * 3)) % width;
		const rise = (seconds * (14 + (spark % 5) * 5) + spark * 37) % height;
		rect(x, height - rise, 1 + (spark % 2), 1, spark % 3 ? '#ff6600' : '#ffcc00');
	}
}

/** Hell's own bridge: ground that Terraform destroys and puts back, with its purple on top. */
export const HELL_PLATFORMS = {
	...PLATFORMS,
	progress: (rect: Rect, x: number, y: number, width: number) => {
		if (width < 3) return;
		rect(x, y, width, 9, BLACK);
		rect(x + 1, y + 1, width - 2, 7, HELL.dirt[1]);
		rect(x + 1, y + 1, width - 2, 2, '#9966ff');
	},
} as const;
export const HELL_TRACKS = {
	...TRACKS,
	// What is to be created: an outline in Terraform's purple.
	progress: (rect: Rect, x: number, y: number, length: number) => {
		for (let dash = 0; dash < length; dash += 4) {
			rect(x + dash, y, 2, 1, '#9966ff');
			rect(x + dash, y + 8, 2, 1, '#9966ff');
		}
	},
} as const;

const OFFICE = { wall: '#ffe6cc', dado: '#cc9966', frame: '#663300' } as const;

/** An office floor: carpet tiles, two blues, a seam where they meet. */
const carpet: Ground = (rect, x, y, top, seed) => {
	rect(x, y, 16, 16, seed % 2 ? '#336699' : '#2d5c8a');
	rect(x, y, 1, 16, '#26507a');
	rect(x + 4 + ((seed * 3) % 7), y + 5 + (seed % 3) * 3, 2, 1, '#4d80b3');
	if (top) rect(x, y, 16, 1, '#6699cc');
};

/** An office block: a filing cabinet, two drawers, a handle on each. */
const cabinet: Block = (rect, x, y) => {
	rect(x, y, 16, 16, BLACK);
	rect(x + 1, y + 1, 14, 14, '#999999');
	rect(x + 1, y + 1, 14, 1, '#cccccc');
	rect(x + 1, y + 8, 14, 1, '#666666');
	rect(x + 6, y + 4, 4, 1, BLACK);
	rect(x + 6, y + 11, 4, 1, BLACK);
};

/**
 * What is drawn over a scenery's block when it is a broken one: a crack from top to bottom, and
 * a piece gone from two corners.
 */
export function crack(rect: Rect, x: number, y: number) {
	rect(x + 8, y + 1, 1, 3, BLACK);
	rect(x + 6, y + 4, 3, 1, BLACK);
	rect(x + 6, y + 5, 1, 3, BLACK);
	rect(x + 6, y + 8, 4, 1, BLACK);
	rect(x + 9, y + 9, 1, 3, BLACK);
	rect(x + 7, y + 12, 3, 1, BLACK);
	rect(x + 7, y + 13, 1, 2, BLACK);
	rect(x + 12, y + 1, 3, 1, BLACK);
	rect(x + 14, y + 2, 1, 2, BLACK);
	rect(x + 1, y + 13, 1, 2, BLACK);
	rect(x + 2, y + 14, 2, 1, BLACK);
}

/** A window in the office wall: the dusk outside, and roofs along the bottom of it. */
function officeWindow(rect: Rect, x: number, y: number, width: number, height: number) {
	rect(x - 2, y - 2, width + 4, height + 4, OFFICE.frame);
	const band = Math.ceil(height / 4);
	for (let part = 0; part < 4; part++)
		rect(
			x,
			y + part * band,
			width,
			Math.min(band, height - part * band),
			DUSK.sky[part + 2] ?? DUSK.sun,
		);
	for (let roof = 0; roof < width; roof += 9)
		rect(
			x + roof,
			y + height - 6 - ((roof * 7) % 9),
			Math.min(8, width - roof),
			6 + ((roof * 7) % 9),
			DUSK.mid,
		);
	rect(x + width / 2 - 1, y, 2, height, OFFICE.frame);
}

/**
 * A steel chain from (`x0`, `y0`) to (`x1`, `y1`): a link, a bar, a link, a bar. What a swinging
 * light hangs on (owner: "a chain", not a rope).
 */
export function chain(rect: Rect, x0: number, y0: number, x1: number, y1: number) {
	const links = Math.max(Math.floor(Math.hypot(x1 - x0, y1 - y0) / 4), 1);
	for (let link = 0; link <= links; link++) {
		const x = Math.round(x0 + ((x1 - x0) * link) / links);
		const y = Math.round(y0 + ((y1 - y0) * link) / links);
		if (link % 2 === 0) {
			rect(x - 1, y - 1, 3, 4, BLACK);
			rect(x, y, 1, 2, '#cccccc');
		} else rect(x, y - 1, 1, 4, '#808080');
	}
}

/** A thin brown rope, two pixels wide, straight down from `y0` to `y1`: what a recruiter slides on. */
export function rope(rect: Rect, x: number, y0: number, y1: number) {
	for (let y = Math.round(y0); y < y1; y++) {
		rect(x, y, 2, 1, '#996633');
		if (y % 3 === 0) rect(x, y, 1, 1, '#663300');
	}
}

/**
 * The recruiter on his rope: as small as he is anywhere, 16 pixels each way, curled up with his
 * knees and his arms bent close (owner), his face to the viewer and a little shirt and tie
 * showing. The rope runs down his left side, at `x` + 2. `throwing`: one arm out past the rope.
 */
export function curled(rect: Rect, x: number, y: number, throwing: boolean) {
	const at = (dx: number, dy: number, width: number, height: number, colour: string) =>
		rect(Math.round(x) + dx, Math.round(y) + dy, width, height, colour);
	// The body, and the shirt and tie at its opening.
	at(5, 7, 8, 7, BLACK);
	at(6, 7, 6, 6, '#0066cc');
	at(11, 8, 1, 4, '#004c99');
	at(6, 7, 3, 3, WHITE);
	at(7, 7, 1, 3, '#cc0000');
	// A thigh forward, a shin down the rope, a shoe on it.
	at(1, 10, 10, 4, BLACK);
	at(2, 11, 8, 2, '#000080');
	at(1, 12, 4, 4, BLACK);
	at(2, 13, 2, 1, '#000080');
	at(1, 14, 5, 2, BLACK);
	at(2, 14, 3, 1, '#333333');
	// The head: hair, two eyes, the smile, the headset.
	at(4, 0, 8, 7, BLACK);
	at(5, 1, 6, 5, '#ffcc99');
	at(5, 1, 6, 1, '#663300');
	at(6, 3, 1, 1, BLACK);
	at(9, 3, 1, 1, BLACK);
	at(6, 5, 4, 1, WHITE);
	at(4, 3, 1, 2, '#808080');
	at(11, 3, 1, 2, '#808080');
	// The arm: bent and holding on, or out to throw.
	if (throwing) {
		at(-4, 6, 10, 3, BLACK);
		at(-1, 7, 6, 1, '#0066cc');
		at(-3, 7, 2, 1, '#ffcc99');
	} else {
		at(1, 8, 5, 3, BLACK);
		at(4, 9, 1, 1, '#0066cc');
		at(1, 9, 3, 1, '#ffcc99');
	}
}

/** How big a recruiter's card in the sky is, and where it starts from his own 16×16 place. */
const CARD = { dx: -44, dy: -14, width: 104, height: 46 } as const;

/**
 * A recruiter's card: a notification that slides in up in the sky (level 2 only). A header with
 * the app's mark, his face, his offer written in it, and two buttons nobody can press. `x`, `y`
 * is the recruiter's own place: the card is drawn round it. `words` are all from copy.ts.
 */
export function offerCard(
	rect: Rect,
	x: number,
	y: number,
	words: { app: string; when: string; offer: string; yes: string; no: string },
) {
	const left = Math.round(x) + CARD.dx;
	const top = Math.round(y) + CARD.dy;
	const { width, height } = CARD;
	// A shadow, a rounded outline, the card.
	rect(left + 2, top + height, width - 2, 2, '#9999cc');
	rect(left + width, top + 2, 2, height, '#9999cc');
	rect(left + 2, top, width - 4, height, BLACK);
	rect(left, top + 2, width, height - 4, BLACK);
	rect(left + 1, top + 1, width - 2, height - 2, BLACK);
	rect(left + 2, top + 1, width - 4, height - 2, WHITE);
	rect(left + 1, top + 2, width - 2, height - 4, WHITE);
	// The header.
	rect(left + 2, top + 1, width - 4, 9, '#e6e6f5');
	rect(left + 1, top + 2, width - 2, 8, '#e6e6f5');
	rect(left + 4, top + 3, 6, 6, '#0066cc');
	rect(left + 5, top + 4, 4, 4, WHITE);
	rect(left + 6, top + 5, 2, 2, '#0066cc');
	write(rect, words.app, left + 13, top + 4, '#333366');
	write(rect, words.when, left + width - 5 - widthOf(words.when), top + 4, '#9999cc');
	// All of him that there is, face and suit, and the offer beside it, over as many rows as it
	// needs: three at most.
	sprite(rect, ENEMY.recruiter, left + 3, top + 13);
	const rows: string[] = [];
	let row = '';
	for (const word of words.offer.split(' ')) {
		if (row.length + word.length + 1 > 20) {
			rows.push(row);
			row = word;
		} else row = row ? `${row} ${word}` : word;
	}
	rows.push(row);
	rows.slice(0, 3).forEach((one, index) => {
		write(rect, one, left + 21, top + 13 + index * 7, BLACK);
	});
	// Two buttons.
	const half = 36;
	rect(left + 21, top + 35, half, 9, '#0066cc');
	write(rect, words.yes, left + 21 + Math.round((half - widthOf(words.yes)) / 2), top + 37, WHITE);
	rect(left + 61, top + 35, half, 9, '#9999cc');
	rect(left + 62, top + 36, half - 2, 7, WHITE);
	write(
		rect,
		words.no,
		left + 61 + Math.round((half - widthOf(words.no)) / 2),
		top + 37,
		'#666699',
	);
}

/**
 * A deadline clock: a small white face on the wall, its own hand stopped, and (drawn by whoever
 * knows the time, with `fireball`) a long hand of fire turning round it. `cx`, `cy` is its middle.
 */
export function clockFace(rect: Rect, cx: number, cy: number) {
	disc(rect, cx, cy, 8, BLACK);
	disc(rect, cx, cy, 7, WHITE);
	for (let hour = 0; hour < 12; hour++) {
		const angle = (hour * Math.PI) / 6;
		rect(
			Math.round(cx + Math.cos(angle) * 6),
			Math.round(cy + Math.sin(angle) * 6),
			1,
			1,
			hour % 3 ? '#808080' : BLACK,
		);
	}
	rect(cx, cy - 5, 1, 5, BLACK);
	disc(rect, cx, cy, 1, '#cc0000');
}

/** A scenery: how the sky, the two far layers, the ground and the blocks are painted. */
export interface Scenery {
	sky: (rect: Rect, width: number, height: number) => void;
	/** The furthest layer and the nearer one, each one stretch that repeats (DIAGRAM_WIDTH wide). */
	far: (rect: Rect) => void;
	near: (rect: Rect, ground: number) => void;
	ground: Ground;
	block: Block;
	/** Something behind everything that moves by itself, painted every frame. */
	live?: (rect: Rect, width: number, height: number, seconds: number) => void;
}

export const SCENERY = {
	'server-room': {
		sky: (rect, width, height) => rect(0, 0, width, height, SKY_COLOUR),
		far: (rect) => {
			cloud(rect, 30, 22);
			cloud(rect, 190, 40);
		},
		near: (rect, ground) => {
			diagram(rect, 0, ground);
			boardHill(rect, 164, ground, 76, 34);
			cableBush(rect, 236, ground);
			cableBush(rect, 24, ground);
		},
		ground: clay,
		block: container,
	},
	frontend: {
		sky: (rect, width, height) => {
			rect(0, 0, width, height, '#ffccff');
			rect(0, 0, width, 80, '#ccccff');
			for (let y = 76; y < 84; y += 2)
				for (let x = (y / 2) % 2 ? 0 : 2; x < width; x += 4) rect(x, y, 2, 2, '#ffccff');
		},
		// Soft hills, and a loading spinner that never finishes.
		far: (rect) => {
			softHill(rect, 70, 168, 150, 58, '#ffccdd', '#ff99cc');
			softHill(rect, 236, 168, 168, 80, '#ccffee', '#99ffcc');
			for (const [cx, cy] of [
				[108, 44],
				[262, 30],
			] as const)
				for (let dot = 0; dot < 8; dot++) {
					const angle = (dot * Math.PI) / 4;
					const colour = dot < 5 ? '#9999ff' : '#ffffff';
					rect(
						Math.round(cx + Math.cos(angle) * 7),
						Math.round(cy + Math.sin(angle) * 7),
						2,
						2,
						colour,
					);
				}
		},
		near: (rect, ground) => {
			browser(rect, 14, ground - 96, 46, 30, '#ff99cc');
			browser(rect, 150, ground - 72, 52, 32, '#99ccff');
			browser(rect, 246, ground - 106, 40, 28, '#ccff99');
		},
		ground: card,
		block: button,
	},
	backend: {
		sky: (rect, width, height) => rect(0, 0, width, height, BLACK),
		// Its back wall is the falling code (`live`): nothing else that far away.
		far: () => {},
		live: fallingCode,
		// A pipe along the ceiling, and cables hanging off it.
		near: (rect) => {
			rect(0, 22, DIAGRAM_WIDTH, 8, BLACK);
			rect(0, 23, DIAGRAM_WIDTH, 6, '#999999');
			rect(0, 24, DIAGRAM_WIDTH, 1, '#cccccc');
			rect(0, 27, DIAGRAM_WIDTH, 2, '#666666');
			for (const x of [40, 136, 232]) {
				rect(x, 21, 8, 10, BLACK);
				rect(x + 1, 22, 6, 8, '#cccccc');
			}
			for (const [x, length] of [
				[70, 24],
				[190, 34],
				[296, 18],
			] as const) {
				rect(x, 30, 2, length, '#333333');
				rect(x - 1, 30 + length, 4, 3, '#ff9900');
			}
		},
		ground: plain,
		block: crate,
	},
	// Level 3: Berlin at dusk, standing on production.
	berlin: {
		sky: (rect, width, height) => {
			const band = 28;
			DUSK.sky.forEach((colour, index) => {
				rect(0, index * band, width, index === DUSK.sky.length - 1 ? height : band, colour);
				if (index === 0) return;
				// One dithered row where two bands meet.
				for (let x = 0; x < width; x += 2) {
					rect(x, index * band, 1, 1, DUSK.sky[index - 1] ?? colour);
					rect(x + 1, index * band - 1, 1, 1, colour);
				}
			});
			disc(rect, 196, 152, 20, DUSK.sun);
		},
		far: (rect) => skyline(rect, 168),
		near: landmarks,
		ground: paving,
		block: wallPiece,
	},
	// Level 2, all the way down: where the infrastructure lives. Dirt, rock and fire.
	hell: {
		sky: (rect, width, height) => {
			const band = 34;
			HELL.sky.forEach((colour, index) => {
				rect(0, index * band, width, index === HELL.sky.length - 1 ? height : band, colour);
				if (index === 0) return;
				for (let x = 0; x < width; x += 2) {
					rect(x, index * band, 1, 1, HELL.sky[index - 1] ?? colour);
					rect(x + 1, index * band - 1, 1, 1, colour);
				}
			});
		},
		// Rock hanging from the roof, and spires far off.
		far: (rect) => {
			for (const [x, width, length] of [
				[20, 18, 34],
				[92, 26, 52],
				[170, 14, 26],
				[228, 30, 44],
				[290, 16, 30],
			] as const)
				for (let row = 0; row < length; row++) {
					const half = Math.max(Math.round((width / 2) * (1 - row / length)), 1);
					rect(x - half, row, half * 2, 1, HELL.rock);
				}
			spire(rect, 60, 168, 40, 70, HELL.far);
			spire(rect, 250, 168, 56, 96, HELL.far);
		},
		near: (rect, ground) => {
			spire(rect, 20, ground, 30, 44, HELL.rock);
			spire(rect, 150, ground, 44, 62, HELL.rock);
			spire(rect, 296, ground, 26, 36, HELL.rock);
		},
		live: embers,
		ground: dirt,
		block: cinder,
	},
	// Level 3, indoors: a floor of the building. A wall, windows onto the dusk, office things.
	office: {
		sky: (rect, width, height) => {
			rect(0, 0, width, height, OFFICE.wall);
			rect(0, 120, width, height - 120, OFFICE.dado);
			rect(0, 118, width, 2, OFFICE.frame);
		},
		far: (rect) => {
			for (const x of [18, 124, 230]) officeWindow(rect, x, 34, 70, 60);
		},
		// A plant, a water cooler, and a desk with a screen on it.
		near: (rect, ground) => {
			rect(40, ground - 12, 12, 12 + BELOW, '#993300');
			mound(rect, 46, ground - 10, 26, 22, '#339933');
			rect(150, ground - 40, 14, 40 + BELOW, '#cccccc');
			rect(151, ground - 52, 12, 12, '#99ccff');
			rect(151, ground - 54, 12, 2, '#6699cc');
			rect(230, ground - 20, 60, 4, OFFICE.frame);
			rect(234, ground - 16, 4, 16 + BELOW, OFFICE.frame);
			rect(282, ground - 16, 4, 16 + BELOW, OFFICE.frame);
			rect(250, ground - 42, 26, 18, BLACK);
			rect(252, ground - 40, 22, 14, '#003366');
			rect(261, ground - 24, 4, 4, BLACK);
		},
		ground: carpet,
		block: cabinet,
	},
} as const satisfies Record<string, Scenery>;
