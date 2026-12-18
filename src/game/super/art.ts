// Super Ale's pictures: the hero as pixel rows, and the world's pieces as small painters.
// Look A1: an architect's things under a blue sky. See docs/adr/0018-game-super-ale.md
import { copy } from '../../content/copy';
import { icons } from '../../ui/icons';
import { type PixelRows, palette } from '../../ui/pixels';
import type { Lift } from './level';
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

/**
 * Jumping, his front fist up beside his face: the arm forward to the elbow, then up (owner: "the
 * arm goes 90 degrees and up").
 */
const LEAP_FIST: PixelRows = [
	'...kpppkppkpkkk.',
	'...kcccppccckppk',
	'...kcccccccckppk',
	'...kttccccttkttk',
];

/** Hero A, the hoodie, facing right: the head and body never change, only the legs. */
export const HERO = {
	stand: [...HEAD, '...kkknnnnkkk...', '....knnkknnk....', '...kmmkkkkmmk...'],
	walk: [...HEAD, '...kkknnnnkkk...', '...knnkkkknnk...', '..kmmk....kmmk..'],
	// Jumping, a running leap (owner's pick, "B"): his front knee up to his waist, the back leg
	// straight behind, the front fist up beside his face, the back arm swung back.
	jump: [
		...HEAD.slice(0, 5),
		...LEAP_FIST,
		'..kttttttttttttk',
		'.kkttttttttttkk.',
		'kttkttttttttk...',
		'kppkknnnnnnnnk..',
		'.kk.knnkkkknnk..',
		'...knnk....kmmk.',
		'..kmmk..........',
	],
} as const satisfies Record<string, PixelRows>;

export type Pose = keyof typeof HERO;

/** The Senior: the same man, eight pixels taller, and no wider (owner: "just taller"). */
export const SENIOR: Record<Pose, PixelRows> = (() => {
	const body: PixelRows = [
		'..kttttttttttk..',
		'..kttkttttkttk..',
		'..kttkttttkttk..',
		'..kttkttttkttk..',
		'..kttkttttkttk..',
		'..kttkttttkttk..',
		'..kttkttttkttk..',
		'..kppkttttkppk..',
		'...kkknnnnkkk...',
		'....knnkknnk....',
		'....knnkknnk....',
		'....knnkknnk....',
		'....knnkknnk....',
	];
	return {
		stand: [...HEAD.slice(0, 9), ...body, ...HERO.stand.slice(14)],
		walk: [...HEAD.slice(0, 9), ...body, ...HERO.walk.slice(14)],
		jump: [
			...HEAD.slice(0, 5),
			...LEAP_FIST,
			'..kttttttttttttk',
			'..kttttttttttkk.',
			'.kkttttttttttk..',
			'kttkttttttttk...',
			'kttkttttttttk...',
			'kppkttttttttk...',
			'.kk.kttttttk....',
			'....kknnnnkk....',
			'....knnnnnnnnnk.',
			'...knnkkkkkknnk.',
			'...knnk....knnk.',
			'..knnk.....kmmk.',
			'..knnk..........',
			'.knnk...........',
			'kmmk............',
		],
	};
})();

/** A row from its left half: the right half is the same, the other way round. */
const mirrored = (half: string) => half + [...half].reverse().join('');

/**
 * The Principal: a moka pot more than a Senior (the owner's pick of ten, from the spirit of the
 * golden armours in an old anime, our own drawing). Gold armour: a crown with a red stone, his
 * beard under it, shoulders flat on top and straight out from his neck, closing in a triangle to
 * his arm, a breastplate, gauntlets, a belt and greaves. As tall as a Senior, and 20 wide.
 */
export const PRINCIPAL: Record<Pose, PixelRows> = (() => {
	const crown = ['.....k..k.', '....kikkik', '....kyyyyy', '....koooor', '.....kpppp'].map(
		mirrored,
	);
	const face = ['.....kpppkppkpk.....', '.....kcccppccck.....', '.....kcccccccck.....'];
	const armour = [
		'kkkkkkkkcc',
		'kiiiiiikcc',
		'.kyyyyykyc',
		'..kyyyykyy',
		'...koykyiy',
		'...kkykyyy',
		'...kykyooy',
		'...kykyyyy',
		'...kpkkooo',
		'.....kkyyy',
		'......knnk',
	].map(mirrored);
	const top = ['....................', ...crown, ...face, ...armour];
	const stand = [...top, ...['......kyyk', '......kiyk', '......koyk', '.....kmmkk'].map(mirrored)];
	const walk = [
		...top,
		'.....kyyk..kyyk.....',
		'.....kiyk..kyik.....',
		'....koyk....kyok....',
		'....kmmk....kmmk....',
	];
	// Jumping: the front arm out under the shoulder to the elbow and up, a gold fist beside his
	// face; the front knee up, the back leg straight behind.
	const jump = stand.map((row) => [...row]);
	const put = (r: number, c: number, text: string) =>
		[...text].forEach((ch, i) => {
			const line = jump[r];
			if (line) line[c + i] = ch;
		});
	for (let r = 14; r <= 17; r++) put(r, 15, '..');
	put(14, 14, 'yyyk');
	for (let r = 9; r <= 13; r++) put(r, 16, 'kyyk');
	put(6, 16, 'kkkk');
	put(7, 16, 'kiik');
	put(8, 16, 'kiyk');
	put(19, 0, '......knnnnnnk......');
	put(20, 0, '......kyykyyyyyyk...');
	put(21, 0, '.....kyyk....kmmk...');
	put(22, 0, '....kiyk............');
	put(23, 0, '...kmmk.............');
	return { stand, walk, jump: jump.map((row) => row.join('')) };
})();

/**
 * The four languages, facing left. Each is drawn towards its logo, so it reads at a glance: a
 * green hexagon, two snakes, a lavender oval with its name on (and a white beard and a brown cane:
 * he is PHP 4), a blue cup that steams red. And the recruiter: a headset, a suit and a wide smile.
 * Level 2's: iOS as a rainbow apple, Android as a green robot, the four browsers, the third
 * party as a big goblin, and Kubernetes's blue ship's wheel, which is the pupil of its eye (`eyeTower`,
 * below), and Kafka as a beetle. Some are shown bigger than they are drawn (`SCALE` in
 * actors.ts). The rest of what lives in level 2's jungle is not 16×16, and is drawn further down.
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
	// A size up from everyone else (owner: "slightly bigger"): 20×20, standing on the same floor.
	ios: [
		'.............kk.....',
		'............kvk.....',
		'...........kvvk.....',
		'..........kvk.......',
		'.....kkkk..kkkkk....',
		'....kllllkklllllkk..',
		'...kllllllllllllk...',
		'..kllllllllllllk....',
		'..kyyyyyyyyyyyyk....',
		'..kyywkyyyyywkyk....',
		'..kffffffffffffk....',
		'..kfffffffffffffk...',
		'..krrrrrrrrrrrrrk...',
		'..krrrrkkkkkrrrrk...',
		'...kxxxxxxxxxxxk....',
		'...kxxxxxxxxxxxk....',
		'....kaaaaaaaaak.....',
		'.....kaakkkaak......',
		'.....kkkk.kkkk......',
		'....................',
	],
	// A size up too: 18×20.
	android: [
		'..k............k..',
		'...k..........k...',
		'....kkkkkkkkkk....',
		'...kllllllllllk...',
		'..kllllllllllllk..',
		'..kllwkllllwkllk..',
		'..kllllllllllllk..',
		'..kkkkkkkkkkkkkk..',
		'.kkkllllllllllkkk.',
		'klkkllllllllllkklk',
		'klkkllllllllllkklk',
		'klkkllllllllllkklk',
		'kkkkllllllllllkkkk',
		'...kllllllllllk...',
		'...kllllllllllk...',
		'...kkkkkkkkkkkk...',
		'....kllk..kllk....',
		'....kllk..kllk....',
		'....kkkk..kkkk....',
		'..................',
	],
	// Chrome, as its mark (owner: "it needs to be that one"): red over green and yellow, a blue
	// middle in a white ring. On two legs.
	chrome: [
		'................',
		'.....kkkkkk.....',
		'...kkrrrrrrkk...',
		'..krrrrrrrrrrk..',
		'.kvrrrrrrrrrrrk.',
		'.kvvrrwwwwrrryk.',
		'.kvvvwbbbbwyyyk.',
		'.kvvvwbbbbwyyyk.',
		'.kvvvwbbbbwyyyk.',
		'.kvvvvwwwwyyyyk.',
		'..kvvvvvyyyyyk..',
		'...kkvvvyyykk...',
		'.....kkkkkk.....',
		'....kk....kk....',
		'...kkk...kkk....',
		'................',
	],
	// Internet Explorer: the blue letter e, with the yellow ring that goes round it.
	explorer: [
		'...........yyy..',
		'....kkkkkkkk.yy.',
		'..kkbbbbbbbbkky.',
		'.kbbbbkkkkbbbbky',
		'.kbbbk....kbbbk.',
		'kbbbkkkkkkkkbbbk',
		'kbbwkbbbbbwkbbbk',
		'kbbbbbbbbbbbbbbk',
		'kbbbkkkkkkkkkkkk',
		'kbbbk...........',
		'ykbbbk....kkkk..',
		'ykbbbbkkkkbbbk..',
		'yykkbbbbbbbbkk..',
		'.yyykkkkkkkk....',
		'...kk......kk...',
		'................',
	],
	// Safari, as its mark: a compass, blue in a white ring, the needle red one way and white the
	// other. On two legs.
	safari: [
		'................',
		'.....kkkkkk.....',
		'...kkwwwwwwkk...',
		'..kwaaaaaaarwk..',
		'.kwaaaaaaarrawk.',
		'.kwaaaaaarraawk.',
		'.kwaaaaarraaawk.',
		'.kwaaaawwaaaawk.',
		'.kwaaawwaaaaawk.',
		'.kwaawwaaaaaawk.',
		'..kwwaaaaaaawk..',
		'...kkwwwwwwkk...',
		'.....kkkkkk.....',
		'....kk....kk....',
		'...kkk...kkk....',
		'................',
	],
	// The Nokia 3310 (owner's pick, the classic blue of three): drawn at its size, 22×32, as big
	// again as he is. A rounded top with the logo strip, the grey-green screen with signal and
	// battery down its sides and a face in it, the curved navi key, the keypad, on two legs.
	nokia: [
		'.......kkkkkkkk.......',
		'.....kkaaaaaaaakk.....',
		'....kaaabbbbbbaaak....',
		'...kabbbbbbbbbbbbak...',
		'..kbbbbwswswswsbbbbk..',
		'..kbnnnnnnnnnnnnnnbk..',
		'..kbnHHHHHHHHHHHHnbk..',
		'..kbnJHHHHHHHHHHJnbk..',
		'..kbnJJHHHHHHHHJJnbk..',
		'..kbnJJHJJHHJJHJJnbk..',
		'..kbnJJHJJHHJJHJJnbk..',
		'..kbnJJHHHHHHHHJJnbk..',
		'..kbnJJHHHJJHHHJJnbk..',
		'..kbnHHHHHHHHHHHHnbk..',
		'..kbnnnnnnnnnnnnnnbk..',
		'..kbbbbbbbbbbbbbbbbk..',
		'..kbkkkkkkkkkkkkkkbk..',
		'..kbkWWWWWWWWWWWWkbk..',
		'..kbbkWWWWWWWWWWkbbk..',
		'..kbbbbkkkkkkkkbbbbk..',
		'..kbWWWWbWWWWbWWWWbk..',
		'..kbbbbbbbbbbbbbbbbk..',
		'..kbWWWWbWWWWbWWWWbk..',
		'..kbbbbbbbbbbbbbbbbk..',
		'..kbWWWWbWWWWbWWWWbk..',
		'..kbbbbbbbbbbbbbbbbk..',
		'..kbWWWWbWWWWbWWWWbk..',
		'...kbbbbbbbbbbbbbbk...',
		'....kkkkkkkkkkkkkk....',
		'......kbbk..kbbk......',
		'.....kkkkk..kkkkk.....',
		'......................',
	],
	// Firefox: a fox, and really on fire (owner).
	firefox: [
		'.............y..',
		'.k.....k....yry.',
		'kfk...kfk..yyrry',
		'kffkkkffk.yrrrry',
		'kfffffffkyyrrrry',
		'kfkffkffkyrrrrk.',
		'kffffffffkrrffk.',
		'kwwfffffffffffk.',
		'.kwwkfffffffffk.',
		'..kkkffffffffk..',
		'...kffffffffk...',
		'...kffkkkkffk...',
		'...kfk....kfk...',
		'...kkk....kkk...',
		'................',
		'................',
	],
	// Kafka: a beetle, after the story. An orange shell, and wings that are out.
	kafka: [
		'................',
		'..kk........kk..',
		'.kqqk......kqqk.',
		'.kqqqk.kk.kqqqk.',
		'..kqqqkffkqqqk..',
		'...kqqkffkqqk...',
		'....kkwffwkk....',
		'...kffffffffk...',
		'..kffkffffkffk..',
		'..kffkffffkffk..',
		'..kffffkkffffk..',
		'...kfffkkfffk...',
		'..k.kffffffk.k..',
		'.k...kkkkkk...k.',
		'................',
		'................',
	],
	// The third party: a big goblin, in armour. Nobody can get rid of one.
	third: [
		'................',
		'....kkkkkkk.....',
		'...kvvvvvvvk....',
		'..kvrkvvvrkvk...',
		'..kvvvvvvvvvk...',
		'..kvwkwkwkwvk...',
		'...kvvvvvvvk....',
		'..kkddddddddk.k.',
		'.kvkdsddddskkck.',
		'.kvkddddddddkck.',
		'.kvkddkkkkddkck.',
		'..kkdddddddk.kk.',
		'...kvvk..kvvk...',
		'...kddk..kddk...',
		'..kkkkk..kkkkk..',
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

/** Where Android's eyes are in its picture: the row, and the column of each one's white. */
export const ANDROID_EYES = { row: 5, cols: [5, 11] } as const;

/**
 * Its picture half as big again, nearest pixel: every other pixel of it doubled, so it stays
 * sharp.
 */
const halfAgain = (rows: PixelRows): PixelRows => {
	const span = (index: number) => Math.floor((index + 1) * 1.5) - Math.floor(index * 1.5);
	return rows.flatMap((row, index) => {
		const line = [...row].map((pixel, col) => pixel.repeat(span(col))).join('');
		return Array.from({ length: span(index) }, () => line);
	});
};

/** iOS as it is drawn in the level: 30×30 (owner: "I would make it 30 by 30"). */
export const IOS: PixelRows = halfAgain(ENEMY.ios);

/** Android about to fire, and firing: the same robot, eyes red. */
export const ANDROID_HOT: PixelRows = ENEMY.android.map((row, y) =>
	y === ANDROID_EYES.row ? row.replaceAll('w', 'r') : row,
);

/**
 * iOS and Android as they were, 16×16: on the map they are only pictures on two phones, whose
 * screens they fit.
 */
export const PHONE_FACES = {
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
} as const satisfies Record<string, PixelRows>;

/** An endpoint's head, shut: a flytrap's two jaws, teeth locked. Its stem is painted (`flytrapRoot`). */
export const ENDPOINT: PixelRows = [
	'....kkkkkkkk....',
	'..kkrrrrrrrrkk..',
	'.krrrrrrrrrrrrk.',
	'krrerrrrrrrerrrk',
	'kwkwkwkwkwkwkwkk',
	'krrrrrrrrrrrrrrk',
	'.krrrrrrrrrrrrk.',
	'..kkrrrrrrrrkk..',
	'....kkkvvkkk....',
	'......kvvk......',
];

/** Postgres: an elephant, 28×14, shown three times this size. Our own drawing, nobody's logo. */
export const POSTGRES: PixelRows = [
	'..........kkkkkkkkkkk.......',
	'...kkkk..kaaaaaaaaaaakk.....',
	'..kaaaakkaaaaaaaaaaaaaak....',
	'.kabbbaakaaaaaaaaaaaaaaakk..',
	'.kawkbbakaaaaaaaaaaaaaaak.k.',
	'.kaaabbakaaaaaaaaaaaaaaak.k.',
	'.kaaaaakaaaaaaaaaaaaaaaak.k.',
	'kwkaakkaaaaaaaaaaaaaaaaak.kk',
	'kwwkak.kaaaaaaaaaaaaaaaak...',
	'.kkkak.kaakbbkkkkkkaakbbk...',
	'..kaak.kaakbbk....kaakbbk...',
	'..kak..kaakbbk....kaakbbk...',
	'.kaak..kaakbbk....kaakbbk...',
	'.kkk...kkkkkkk....kkkkkkk...',
];

/** A microservice: a small bird of prey, 12×8, shown twice this size. `X` is its own colour. */
export const SERVICE: PixelRows = [
	'.kk.......kk',
	'.kXk.....kXk',
	'.kXXk...kXXk',
	'.kkXXkkkXXk.',
	'.kkkXXXXXk..',
	'kyykXrXXXk..',
	'.kykkXXXk...',
	'..k.kk.kk...',
];

/** A batch job: a bat, in flight. */
export const BATCH: PixelRows = [
	'k.....kkkk.....k',
	'kk...kuuuuk...kk',
	'kuk.kuruuruk.kuk',
	'kuukkuuuuuukkuuk',
	'kuuuuuuuuuuuuuuk',
	'.kukukuuuukukuk.',
	'..k.k.kuuk.k.k..',
	'.......kk.......',
];

/** A piranha, head up: a very small fish (owner: "you design them like they're massive"). */
export const PIRANHA: PixelRows = [
	'.kkk.',
	'kwrwk',
	'krrrk',
	'krrrk',
	'.krk.',
	'.krk.',
	'krkrk',
	'kk.kk',
];

/** An endpoint, open: the jaws apart, and what is between them. */
export const ENDPOINT_OPEN: PixelRows = [
	'..kkrrrrrrrrkk..',
	'.krrerrrrrrerrk.',
	'krrrrrrrrrrrrrrk',
	'kwkwkwkwkwkwkwkk',
	'kxxxxxxxxxxxxxxk',
	'kwkwkwkwkwkwkwkk',
	'krrrrrrrrrrrrrrk',
	'.kkrrrrrrrrrrkk.',
	'....kkkvvkkk....',
	'......kvvk......',
];

/** Postgres asleep: the same elephant, its eye shut. */
export const POSTGRES_ASLEEP: PixelRows = POSTGRES.map((row, y) =>
	y === 4 ? row.replace('w', 'b') : row,
);

/** A batch job waiting for its time: hanging by its feet, wings folded. */
export const BATCH_HANGING: PixelRows = [
	'......kk........',
	'.....kuuk.......',
	'....kuuuuk......',
	'....kuuuuk......',
	'....kuuuuk......',
	'....kruurk......',
	'.....kuuk.......',
	'......kk........',
];

/** The colours of a flock: every team picked its own. */
export const FLOCK = ['#ff6699', '#33ccff', '#ffcc00', '#66ff99', '#ff9933'].map(
	(colour): Record<string, string> => ({ ...palette, X: colour }),
);

/** A chameleon and a frog: nobody's enemy, only what else lives in the jungle. */
const CHAMELEON: PixelRows = [
	'....kkkkkk......',
	'..kkvvvvvvkk....',
	'.kvvvvvvvvvvkkk.',
	'kvvlvvlvvvvvwkvk',
	'kvlvvlvvvvvvkkvk',
	'kvvvvvvvvvvvvvk.',
	'.kvkkkvvkkvvkk..',
	'kvk..kvk.kvk....',
	'kkk..kk..kk.....',
];
const FROG: PixelRows = [
	'.kk....kk..',
	'kwkk..kwkk.',
	'kklvkklvvk.',
	'klllllllllk',
	'klrrrrrrllk',
	'klllllllllk',
	'.klklllklk.',
	'kllk.kkkllk',
	'kkk.....kkk',
];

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

/** The DevOps guy, a grey wizard: a big head under a pointed grey hat, a beard to his feet, a grey
 * robe, and a staff taller than he is. */
export const DEVOPS: PixelRows = [
	'........kk......',
	'.......kddk...k.',
	'......kdddk..kck',
	'.....kddddk...c.',
	'..kkkkkkkkkkk.c.',
	'...kppppppk...c.',
	'...kpkppkpk...c.',
	'...kssssssk...c.',
	'..ksswwwwssk..c.',
	'.kdswwwwwwsdk.c.',
	'.kddswwwwsddkkck',
	'.kdddswwsdddk.c.',
	'.kddddswsdddk.c.',
	'.kdddddwddddk.c.',
	'.kdddddddddddkc.',
	'.kkkkkkkkkkkkkc.',
];

// People, each a type and nobody in particular: who he talks to, and Management.

/** The CTO: the same woman, the same afro, in black leather. Sunglasses, boots, a riding crop. */
export const CTO: PixelRows = [
	'...kkkkkkkkk....',
	'..kcccccccccck..',
	'.kccccccccccck..',
	'.kccmmmmmmmcck..',
	'.kcmkkkmkkkmck..',
	'.kccmmmmmmmcck..',
	'..kckmmrrmmkck..',
	'...kAkmmmmkAk...',
	'..kAAAAQAAAAAk..',
	'.kAQkAAAAAkQAk..',
	'kmkAAkAAAAkAAkk.',
	'k.kAAkQAAAkAAk.k',
	'...kAAAAAAAAk...',
	'...kAAk..kAAk...',
	'...kAAk..kAAk...',
	'..kkAAk..kAAkk..',
];

/** The frontend lead: a big bearded man dressed as a fairy. Wings, a tiara, a pink tutu, a wand. */
export const FE_LEAD: PixelRows = [
	'.......kyk......',
	'.WW...kyyyk..WW.',
	'WwWk.kkkkkkkkWwW',
	'WwWWkMMMMMMkWWwW',
	'.WWkpppppppppkW.',
	'y.Wkpkkppkkppk..',
	'ykykpppppppppk..',
	'.k.kMMMprrMMMk..',
	'.k..kMMMMMMMk...',
	'.kkkFFFFFFFFFk..',
	'.kpkFFjFFjFFFk..',
	'jjFFFFFFFFFFFFjj',
	'.jFjFjFjFjFjFjj.',
	'...kppk..kppk...',
	'...kppk..kppk...',
	'..kkFFk..kFFkk..',
];

/** The backend lead, at home in the jungle: long hair, bare chest, a spotted loincloth. */
export const BE_LEAD: PixelRows = [
	'....kkkkkkk.....',
	'...kMMMMMMMk....',
	'..kMMMMMMMMMk...',
	'..kMMppppppMMk..',
	'..kMpkppkppMMk..',
	'..kMpppppppMMk..',
	'..kMMpprrppMMk..',
	'..kMMkppppkMMk..',
	'.kpppppppppppk..',
	'kppkpppppppkppk.',
	'kppkppkkpppkppk.',
	'.kkkppppppppkk..',
	'...kLLVLLVLLk...',
	'...kLVLLLVLLk...',
	'....kppk.kppk...',
	'...kkkkk.kkkkk..',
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
	write(rect, copy.superGame.scenery.whiteboard, 21, 58, '#cc0000');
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
	write(rect, copy.superGame.scenery.screen, 242, 52, '#99ccff');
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

/** The colours of a tail: its ball, the ball's core, and the tail from near to far. */
interface TailColours {
	ball: string;
	core: string;
	tail: readonly [string, string, string];
}

const FIRE_TAIL: TailColours = {
	ball: '#ff6600',
	core: '#ffcc00',
	tail: ['#ff6600', '#ff3300', '#cc3300'],
};

/**
 * The wind behind a recruiter's job offer: the shape of a flame, in white. What has it can be
 * landed on; what has a flame cannot.
 */
export const WIND_TAIL: TailColours = {
	ball: '#ffffff',
	core: '#e6eeff',
	tail: ['#ffffff', '#cfdcf5', '#9fb3d9'],
};

/**
 * The flame behind anything thrown that hurts (owner: "everything that kills me should have a
 * flame behind"): a short tail of fire, away from the way it is going. `x`, `y` is the thing's
 * middle. In other colours, the same shape is the wind behind a job offer.
 */
export function fireTail(
	rect: Rect,
	x: number,
	y: number,
	vx: number,
	vy: number,
	tick: number,
	colours: TailColours = FIRE_TAIL,
) {
	const pace = Math.hypot(vx, vy) || 1;
	const flick = Math.floor(tick / 3) % 2;
	// A ball of fire round the thing itself, then a tail that thins out behind it.
	rect(Math.round(x) - 6, Math.round(y) - 6, 12, 12, colours.ball);
	rect(Math.round(x) - 7 + flick, Math.round(y) - 4, 14, 8, colours.ball);
	rect(Math.round(x) - 4, Math.round(y) - 7 + flick, 8, 14, colours.ball);
	rect(Math.round(x) - 5, Math.round(y) - 5, 10, 10, colours.core);
	for (let step = 1; step <= 6; step++) {
		const size = 10 - step;
		const cx = x - (vx / pace) * step * 5;
		const cy = y - (vy / pace) * step * 5 + (step % 2 ? flick * 2 : -flick * 2);
		const colour = colours.tail[step < 3 ? 0 : step < 5 ? 1 : 2];
		rect(Math.round(cx - size / 2), Math.round(cy - size / 2), size, size, colour);
		if (step < 4)
			rect(Math.round(cx - size / 4), Math.round(cy - size / 4), size / 2, size / 2, colours.core);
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
	write(rect, copy.superGame.scenery.board, left + 11, head + 4, WHITE);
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
	const name = copy.superGame.names.product.toUpperCase();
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

/**
 * Management, the boss: a big man on his feet, 30×40, in a navy suit and a gold tie. (He sat on a
 * throne at first; the owner wanted him up and moving.)
 */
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

/**
 * A recruiter on a winged beast, over the Docker pen in hell: our own dark beast, long neck,
 * horns and red eye, lit grey along its top so it shows on hell's sky, its grey wing up and then
 * down, and the recruiter on its back. Facing left, like everyone.
 */
export const RIDER: readonly [PixelRows, PixelRows] = [
	[
		'.........................kkkk...............',
		'........................kddddkkkkkkkkk......',
		'........................kddDDdddddddddkkkk..',
		'.......................kDddDDDDDDDDDDDddddk.',
		'.......................kdDddDDDDDDDDDDDDkk..',
		'.......k..k..........kkkkkkDdDDDDDDDDDDDk...',
		'......kDkkDk........kcccccckkDDDDDDDDDDk....',
		'.....kDkkDk........kkppppppkdkDDDDDDDDDk....',
		'...kkkDkDk.........kdpkppkpkdkdDDDDDDDDk....',
		'.kkDDDADkk.........kppppppppkDdDDDDDDDk.....',
		'kDDArAAADDk........kpwwwwwwpkdDdDDDDDDk.....',
		'DAAAAAAAAAk.........kpwwwwpkdDDdDDDDDk......',
		'AAAAAAAAAADkk......kkkpppkkkkDDDdDDDDk......',
		'kekAAAAAAAADDk....kbbbwwwbbbbkDDDdDDk...kk..',
		'.k.kkkkkAAAAADkk..kbbbwrwbbbbkDDDdDDk..kDDk.',
		'........kAAAAADDkkbbbbwrwbbbbbkDDDdDk..kAADk',
		'.........kkAAAAADDDDDDDDDDDDDDDDDDDkkkkkAAk.',
		'...........kAAAAAAAAAAAAAAAAAAAkkkkkDDDDkk..',
		'............kkAAAAAAAAAAAAAAAAADDkkDAAAk....',
		'..............kAAAAAAAAAAAAAAAAAADDAAkk.....',
		'.............kDAAAAAAAAAAAAAAAAAAAAAk.......',
		'..............kAAAAAAAAAAAAAAAAAAAkk........',
		'...............kAAAAAAAAAAAAAAAAAk..........',
		'................kkAAAAAAAAAAAAAkk...........',
		'.................kAAkAAAAAAAAkk.............',
		'................kDAAkkkkkkkAADk.............',
		'................kAAk.......kAAk.............',
		'................kAAk.......kAAk.............',
		'.................kk.........kk..............',
		'............................................',
	],
	[
		'............................................',
		'............................................',
		'............................................',
		'............................................',
		'............................................',
		'.......k..k..........kkkkkk.................',
		'......kDkkDk........kcccccckk...............',
		'.....kDkkDk........kkppppppkdk..............',
		'...kkkDkDk.........kdpkppkpkdk..............',
		'.kkDDDADkk.........kppppppppk...............',
		'kDDArAAADDk........kpwwwwwwpkd..............',
		'DAAAAAAAAAk.........kpwwwwpk................',
		'AAAAAAAAAADkk......kkkpppkkkk...............',
		'kekAAAAAAAADDk....kbbbwwwbbbbk..........kk..',
		'.k.kkkkkAAAAADkk..kbbbwrwbbbbk.........kDDk.',
		'........kAAAAADDkkbbbbwrwbbbbbk........kAADk',
		'.........kkAAAAADDDDDDDDDDDDDDDk....kkkkAAk.',
		'...........kAAAAAAAAAAAAAAAAAAAkkkkkDDDDkk..',
		'............kkAAAAAADDDDDDDDDDDDDDdDAAAk....',
		'..............kAAAAAADDDDDDDDDDDDdddAkk.....',
		'.............kDAAAAAAADDDDDDDDDDdDddk.......',
		'..............kAAAAAAAADDDDDDDDDdDdDdk......',
		'...............kAAAAAAADDDDDDDDdDDdDdk......',
		'................kkAAAAAADDDDDDdDDDdDDdk.....',
		'.................kAAkAAAADDDDdDDDdDDDdk.....',
		'................kDAAkkkkkkDDDdDDDdDDDDdk....',
		'................kAAk......kDdDDDDdDDDDdk....',
		'................kAAk......kdAADDDdDDDDDdk...',
		'.................kk........kkkkkkdkkkDDdk...',
		'.................................k...kkkdk..',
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

/**
 * A window that will not go away until OK is pressed: grey, a navy title bar, a red mark, what it
 * has to say and its OK button, greyed out until it can be pressed (`ready`), then the default
 * button, with the thick border of the one Enter presses. Drawn in the middle of a picture `width`
 * by `height`.
 */
export function crashWindow(
	rect: Rect,
	width: number,
	height: number,
	words: { title: string; lines: readonly string[]; ok: string; ready: boolean },
) {
	const wide = 204;
	const tall = 40 + words.lines.length * 8;
	const x = Math.round((width - wide) / 2);
	const y = Math.round((height - tall) / 2);
	rect(x + 3, y + 3, wide, tall, '#000033');
	rect(x, y, wide, tall, BLACK);
	rect(x + 1, y + 1, wide - 2, tall - 2, '#c0c0c0');
	rect(x + 1, y + 1, wide - 2, 1, WHITE);
	rect(x + 1, y + 1, 1, tall - 2, WHITE);
	rect(x + 3, y + 3, wide - 6, 11, '#000080');
	// In capitals: the alphabet's small x is a times sign, and this is no place for one.
	write(rect, words.title.toUpperCase(), x + 6, y + 6, WHITE);
	rect(x + wide - 14, y + 5, 9, 7, '#c0c0c0');
	rect(x + wide - 11, y + 8, 3, 1, BLACK);
	// The mark: a white cross on red.
	rect(x + 9, y + 19, 12, 12, '#cc0000');
	rect(x + 8, y + 20, 14, 10, '#cc0000');
	for (let step = 0; step < 6; step++) {
		rect(x + 12 + step, y + 22 + step, 1, 1, WHITE);
		rect(x + 17 - step, y + 22 + step, 1, 1, WHITE);
	}
	words.lines.forEach((line, index) => {
		write(rect, line.toUpperCase(), x + 28, y + 20 + index * 8, BLACK);
	});
	const button = { x: x + wide / 2 - 20, y: y + tall - 16 };
	if (words.ready) rect(button.x - 1, button.y - 1, 42, 13, BLACK);
	rect(button.x, button.y, 40, 11, BLACK);
	rect(button.x, button.y, 39, 10, WHITE);
	rect(button.x + 1, button.y + 1, 38, 9, '#808080');
	rect(button.x + 1, button.y + 1, 37, 8, '#c0c0c0');
	const label = words.ready ? BLACK : '#808080';
	write(rect, words.ok, button.x + 20 - Math.round(widthOf(words.ok) / 2), button.y + 3, label);
}

/** Knocked flat: every other row, on the floor. */
export const flat = (rows: PixelRows): PixelRows => [
	...Array.from({ length: 8 }, () => BLANK),
	...rows.filter((_, y) => y % 2 === 1),
];

/** QA: a soldier. A long blonde braid down her back, camouflage, and a machine gun. Our own drawing. */
export const QA: PixelRows = [
	'.....kkkkkk.....',
	'....kyyyyyyk....',
	'...kyyyyyyyyk...',
	'...kypppyyyyk...',
	'...kpkppkpyyk...',
	'...kppppppyyk...',
	'....kprrppkyk...',
	'...kGGJGGGkyk...',
	'..kGJGGHJGGkyk..',
	'kkkkkkkkHJGkok..',
	'kDDDDDDkJGGkyk..',
	'.kkkpkkGGJGkyk..',
	'...kJGHGGJGkok..',
	'...kGGkkGHJk.k..',
	'...kBBk.kBBk....',
	'..kkkkk.kkkkk...',
];

/**
 * Security, the superuser, in the air: a mask, a purple suit with a padlock on it, yellow pants over
 * the top and a green cape. Our own costume, no one else's. Wider than he is tall, as he flies.
 */
const SUPERUSER: PixelRows = [
	'..kkwkkwkkpkkkkkkkkkkkkkkkkk..',
	'..kpppppppkUUUUUUUUyyyUUUUfffk',
	'..kkwwwwppkUUyyyUUUyyyyUUUfffk',
	'...kpppppkUUykkkyUUyyyyyUIIkk.',
	'kkkkkkkkkUUUyyyyyUUyyyykkkkkk.',
	'kpppkUUUUUUUyykyyUUyyyyyUUfffk',
	'kpppkUUUUUUUUUUUUIkyyykUUUfffk',
	'kkkkkkkkkkkIIIIIkk.kkk.kkkkkk.',
	'..........kkkkkk..............',
];

export const SECURITY: PixelRows = [
	'...........kkkkkkkkk..........',
	'....kkkkk.klllllllllkkkk......',
	'...kMMMMMkkllllllllllllvkkk...',
	'..kMMMMMMMklllllllllllllvvvkk.',
	'..kMppppMMkllllllllllkkkkkkk..',
	'..kkkkkkkkkklllllkkkk.........',
	...SUPERUSER,
];

/** The same, the end of his cape blown up: the two take turns. */
export const SECURITY_FLAP: PixelRows = [
	'...........kkkkkkkk....kkkkk..',
	'....kkkkk.klllllllkkkkkvvvk...',
	'...kMMMMMkkllllllllllllvkk....',
	'..kMMMMMMMkllllllllllllkk.....',
	'..kMppppMMklllllllllkkkk......',
	'..kkkkkkkkkklllllkkkk.........',
	...SUPERUSER,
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
	const middle = y + ANDROID_EYES.row + 1;
	for (const col of ANDROID_EYES.cols) {
		const eye = x + col + 1;
		rect(eye - reach, middle - reach, reach * 2, reach * 2, '#cc0000');
		if (reach > 1) rect(eye - 1, middle - 1, 2, 2, '#ff9999');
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

/** How many stomps a boss still needs: a row of pips over its head, the spent ones dark. */
export function pips(rect: Rect, cx: number, y: number, left: number, of: number) {
	const x = Math.round(cx - (of * 4 - 1) / 2);
	for (let pip = 0; pip < of; pip++) {
		rect(x + pip * 4 - 1, y - 1, 5, 5, BLACK);
		rect(x + pip * 4, y, 3, 3, pip < left ? '#cc0000' : '#666666');
	}
}

/** A recruiter's job offer, thrown: its words on his letterhead's blue. */
export const OFFER_BLUE = '#0066cc';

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

/**
 * The shared palette, and a few colours of the game's own for its people: camouflage, a
 * superhero's suit, a tutu and fairy wings, a spotted loincloth, black leather.
 */
export const COLOURS: Record<string, string> = {
	...palette,
	G: '#6b7a3a',
	J: '#3b4a24',
	H: '#9aa35c',
	B: '#4d3319',
	D: '#4d4d4d',
	U: '#6a3fd0',
	I: '#4a2a9a',
	A: '#1a1a1a',
	Q: '#4a4a4a',
	F: '#ff88c4',
	W: '#c4f0ff',
	M: '#4d2b14',
	L: '#e6a040',
	V: '#1a0d00',
};

export function sprite(
	rect: Rect,
	rows: PixelRows,
	x: number,
	y: number,
	flip = false,
	scale = 1,
	colours: Record<string, string> = COLOURS,
) {
	rows.forEach((row, dy) => {
		for (let dx = 0; dx < row.length; dx++) {
			const colour = colours[row[flip ? row.length - 1 - dx : dx] ?? '.'];
			if (colour) rect(x + dx * scale, y + dy * scale, scale, scale, colour);
		}
	});
}

export const BLACK = '#000000';
export const WHITE = '#ffffff';
export const LIGHTS = { ok: '#66ff33', busy: '#ffcc00', down: '#ff3333' } as const;

/**
 * Level 1's block: a brick, red-brown, in two courses with dark mortar between, lit along the
 * top. The genre's oldest block, laid our own way.
 */
function brick(rect: Rect, x: number, y: number) {
	rect(x, y, 16, 16, '#4d1f0d');
	for (const [row, from, wide] of [
		[1, 1, 14],
		[9, 1, 6],
		[9, 8, 7],
	] as const) {
		rect(x + from, y + row, wide, 6, '#b5502a');
		rect(x + from, y + row, wide, 1, '#d9713f');
	}
	rect(x, y, 16, 1, '#e08050');
}

/**
 * Over whoever has something to say and has not said it yet: a yellow exclamation mark, bobbing.
 * `cx` is its middle, `y` its top.
 */
export function talkMark(rect: Rect, cx: number, y: number) {
	rect(cx - 3, y, 6, 11, BLACK);
	rect(cx - 2, y + 1, 4, 6, '#ffcc33');
	rect(cx - 2, y + 8, 4, 2, '#ffcc33');
}

/**
 * The flag near the end of level 1, before the AI: a pole `height` tall from `foot`, a ball on top, and a
 * triangular green flag with a white tick on it, `part` of the way up (0 at the bottom, 1 at the top).
 */
export function flagPole(rect: Rect, x: number, foot: number, height: number, part: number) {
	rect(x + 6, foot - height, 4, height, BLACK);
	rect(x + 7, foot - height, 2, height, '#99cc99');
	for (let row = -4; row <= 4; row++) {
		const half = Math.floor(Math.sqrt(16 - row * row));
		rect(x + 8 - half - 1, foot - height - 4 + row, half * 2 + 2, 1, BLACK);
	}
	for (let row = -3; row <= 3; row++) {
		const half = Math.floor(Math.sqrt(9 - row * row));
		rect(x + 8 - half, foot - height - 4 + row, half * 2, 1, '#66cc33');
	}
	const top = Math.round(foot - 22 - part * (height - 30));
	for (let row = 0; row < 16; row++) {
		const reach = Math.round(28 * (1 - Math.abs(row - 7.5) / 8));
		rect(x + 6 - reach - 1, top + row, reach + 1, 1, BLACK);
		rect(x + 6 - reach + 1, top + row, reach - 2, 1, '#339933');
	}
	// A tick on it, in white.
	for (const [dx, dy, tall] of [
		[-17, 7, 2],
		[-16, 8, 2],
		[-15, 9, 2],
		[-14, 8, 2],
		[-13, 7, 2],
		[-12, 6, 2],
		[-11, 5, 2],
		[-10, 4, 2],
	] as const)
		rect(x + 6 + dx, top + dy, 1, tall, WHITE);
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
/** The sparks round a hero with sudo. */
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

const JUNGLE = {
	sky: '#001a33',
	far: '#003344',
	mid: '#004433',
	near: '#00331a',
	leaf: '#339933',
	lit: '#66cc33',
	water: '#003366',
	ripple: '#3399cc',
	stone: ['#665544', '#776655', '#5c4c3d'],
	mortar: '#1a120d',
	firefly: '#ffff66',
} as const;

/** Water, where the jungle's floor has a gap: two tiles of it, the moon on its surface. */
export function water(rect: Rect, x: number, y: number, seed: number) {
	rect(x, y, 16, 32, JUNGLE.water);
	rect(x, y + 2, 16, 1, JUNGLE.ripple);
	rect(x, y + 3, 16, 2, '#006699');
	rect(x + ((seed * 5) % 10), y + 1, 5, 1, '#99ccff');
	rect(x + ((seed * 7) % 11), y + 10, 4, 1, '#006699');
	rect(x + ((seed * 3) % 12), y + 18, 3, 1, '#006699');
	rect(x + ((seed * 11) % 13), y + 26, 2, 1, '#006699');
}

/**
 * A memory leak, as it looks: the same water, as high as it has come, across the picture from
 * `x` for `width`. Whatever is under it shows through.
 */
export function flood(rect: Rect, x: number, y: number, width: number, height: number) {
	rect(x, y + 2, width, height, 'rgba(0, 51, 102, 0.8)');
	rect(x, y, width, 1, '#99ccff');
	rect(x, y + 1, width, 1, JUNGLE.ripple);
}

/**
 * The jungle's ground: stone blocks, two courses to a tile, and moss over the top of it that
 * hangs down the face.
 */
const mossy: Ground = (rect, x, y, top, seed) => {
	rect(x, y, 16, 16, JUNGLE.mortar);
	for (const course of [0, 8]) {
		const joint = (seed + (course ? 1 : 0)) % 2 ? 5 : 11;
		const stone = JUNGLE.stone[(seed + course) % JUNGLE.stone.length] ?? JUNGLE.stone[0];
		rect(x, y + course, joint, 7, stone);
		rect(x + joint + 1, y + course, 15 - joint, 7, stone);
		rect(x, y + course, joint, 1, '#998877');
		rect(x + joint + 1, y + course, 15 - joint, 1, '#998877');
	}
	if (!top) return;
	rect(x, y, 16, 4, JUNGLE.leaf);
	rect(x, y, 16, 1, JUNGLE.lit);
	rect(x + ((seed * 5) % 12), y + 4, 2, 2 + (seed % 3), JUNGLE.leaf);
	rect(x + ((seed * 3 + 7) % 13), y + 4, 1, 1 + (seed % 2), JUNGLE.leaf);
	rect(x + ((seed * 7) % 13), y - 2, 1, 2, JUNGLE.lit);
};

/** The jungle's block: a clod of earth with moss on it. What hangs from the vines. */
const clod: Block = (rect, x, y) => {
	rect(x, y, 16, 16, BLACK);
	rect(x + 1, y + 1, 14, 14, '#664422');
	rect(x + 1, y + 12, 14, 3, '#4d3319');
	rect(x + 4, y + 8, 3, 1, '#80592d');
	rect(x + 10, y + 10, 2, 1, '#80592d');
	rect(x + 1, y + 1, 14, 4, JUNGLE.leaf);
	rect(x + 1, y + 1, 14, 1, JUNGLE.lit);
	rect(x + 3, y + 5, 2, 2, JUNGLE.leaf);
	rect(x + 11, y + 5, 1, 2, JUNGLE.leaf);
};

/** A vine, straight down from `y0` to `y1`, a leaf to one side or the other every so often. */
export function vine(rect: Rect, x: number, y0: number, y1: number) {
	rect(x, y0, 1, y1 - y0, '#1a6633');
	for (let y = Math.round(y0) + 4; y < y1 - 2; y += 7)
		rect(x + (y % 2 ? 1 : -2), y, 2, 1, JUNGLE.leaf);
}

/** What a run of the jungle's blocks hangs from: a vine at each end, from the top of the level. */
function hung(rect: Rect, x: number, y: number, width: number) {
	vine(rect, x + 2, 0, y);
	vine(rect, x + width - 3, 0, y);
}

/**
 * A lily pad: what a broken block is in the jungle, as wide as the run of them. Round, seen a
 * little from above, a notch in it and a white flower on it. `sunk`: only the ring it left.
 */
function lilyPad(rect: Rect, x: number, y: number, width: number, sunk: boolean) {
	if (sunk) {
		rect(x + 4, y + 3, width - 8, 1, JUNGLE.ripple);
		rect(x + 8, y + 6, width - 16, 1, JUNGLE.ripple);
		return;
	}
	rect(x + 5, y, width - 10, 9, BLACK);
	rect(x + 2, y + 1, width - 4, 7, BLACK);
	rect(x, y + 3, width, 3, BLACK);
	rect(x + 5, y + 1, width - 10, 7, JUNGLE.leaf);
	rect(x + 2, y + 2, width - 4, 5, JUNGLE.leaf);
	rect(x + 1, y + 3, width - 2, 3, JUNGLE.leaf);
	rect(x + 5, y + 1, width - 10, 2, JUNGLE.lit);
	rect(x + 2, y + 2, width - 8, 2, JUNGLE.lit);
	// The notch, and the flower.
	rect(x + width - 9, y + 3, 5, 1, BLACK);
	rect(x + width - 6, y + 4, 4, 1, BLACK);
	const flower = x + Math.round(width / 3);
	rect(flower - 1, y - 2, 5, 4, BLACK);
	rect(flower, y - 1, 3, 2, WHITE);
	rect(flower + 1, y - 1, 1, 1, '#ffcc33');
}

/**
 * The monolith: one stone, `width` by `height`, older than everything that leans on it. Lines
 * cut into its face, a crack, moss on top of it and vines down its sides.
 */
export function monolith(rect: Rect, x: number, y: number, width: number, height: number) {
	rect(x, y, width, height, BLACK);
	rect(x + 1, y + 1, width - 2, height - 1, '#999999');
	rect(x + 1, y + 1, 2, height - 1, '#cccccc');
	rect(x + width - 7, y + 1, 6, height - 1, '#666666');
	for (let line = y + 13; line < y + height - 6; line += 10) {
		rect(x + 7, line, width - 20, 2, '#666666');
		rect(x + 7, line + 4, Math.round((width - 20) * 0.6), 2, '#666666');
	}
	for (const [dx, dy, tall] of [
		[0.6, 6, 7],
		[0.6, 13, 6],
		[0.3, height - 20, 9],
	] as const) {
		const cx = x + Math.round(width * dx);
		rect(cx + (dy === 13 ? 1 : 0), y + dy, 1, tall, '#333333');
	}
	rect(x - 1, y - 2, width + 2, 6, JUNGLE.leaf);
	rect(x - 1, y - 2, width + 2, 1, JUNGLE.lit);
	for (let drip = 0; drip < width; drip += 3)
		rect(x + drip, y + 4, 2, 1 + ((drip * 7) % 5), JUNGLE.leaf);
	vine(rect, x + 4, y + 4, y + Math.round(height * 0.75));
	vine(rect, x + width - 4, y + 4, y + Math.round(height * 0.55));
}

/**
 * A palm, standing on (`x`, `base`) and carrying on below it: a trunk that leans by `lean` at its
 * top, and seven fronds. `size` scales the fronds.
 */
function palm(
	rect: Rect,
	x: number,
	base: number,
	height: number,
	lean: number,
	colours: { trunk: string; leaf: string; lit: string },
	size = 1,
) {
	rect(x, base, 3, BELOW, colours.trunk);
	for (let up = 0; up < height; up++)
		rect(x + Math.round(lean * (up / height) ** 2), base - up, 3, 1, colours.trunk);
	const cx = x + lean + 1;
	const cy = base - height;
	for (let frond = 0; frond < 7; frond++) {
		const angle = -Math.PI + (frond * Math.PI) / 6;
		const length = (18 + (frond % 2) * 5) * size;
		for (let out = 0; out < length; out++) {
			const px = Math.round(cx + Math.cos(angle) * out);
			const py = Math.round(cy + Math.sin(angle) * out * 0.6 + (out * out * 0.035) / size);
			rect(px, py + 1, 1, 2 + (out % 3), colours.leaf);
			rect(px, py, 2, 1, colours.lit);
		}
	}
}

/**
 * Leaves along the top of the picture, from `top` down: the canopy, as wide as the picture, with
 * a few vines hanging out of it.
 */
function leafRoof(rect: Rect, width: number, top: number) {
	rect(0, 0, width, top, JUNGLE.near);
	for (let x = 0; x <= width; x += 16) disc(rect, x, top + ((x * 5) % 7), 11, JUNGLE.near);
	for (let leaf = 0; leaf < 44; leaf++)
		rect((leaf * 53) % width, top - 2 + ((leaf * 7) % 13), 3, 1, '#1a6633');
	for (const [x, length] of [
		[36, 46],
		[150, 30],
		[268, 58],
	] as const)
		vine(rect, x, top + 6, top + 6 + length);
}

/**
 * Fireflies, behind everything in the jungle: two lots of them, blinking in turn, as regular as
 * a heartbeat. `seconds` moves them; a fixed number holds them still, and lit.
 */
function fireflies(rect: Rect, width: number, height: number, seconds: number) {
	for (let fly = 0; fly < 16; fly++) {
		const beat = (seconds + (fly % 2) * 0.6) % 1.2;
		if (beat > 0.3) continue;
		const x = (fly * 53 + Math.round(Math.sin(seconds * 0.5 + fly) * 6) + width) % width;
		const y = 34 + ((fly * 37) % (height - 60)) + Math.round(Math.cos(seconds * 0.7 + fly) * 4);
		rect(x, y, 2, 2, JUNGLE.firefly);
	}
}

/** An endpoint's root: two leaves on the floor at `base`, and a stem up to `top` under its head. */
export function flytrapRoot(rect: Rect, x: number, base: number, headX: number, top: number) {
	// The stem leans to wherever the head has got to.
	for (let up = 0; up <= base - top; up += 2) {
		const lean = Math.round(((headX - x) * up) / Math.max(base - top, 1));
		rect(x + lean - 2, base - up - 2, 4, 2, BLACK);
		rect(x + lean - 1, base - up - 2, 2, 2, JUNGLE.leaf);
	}
	for (const side of [-1, 1]) {
		rect(x + (side < 0 ? -10 : 2), base - 5, 9, 5, BLACK);
		rect(x + (side < 0 ? -9 : 3), base - 4, 7, 3, JUNGLE.leaf);
		rect(x + (side < 0 ? -9 : 5), base - 4, 5, 1, JUNGLE.lit);
	}
}

/**
 * A queue: a centipede, `segments` long behind its head, walking left or (`right`) the other
 * way. `x`, `y` is the top left of all of it. Its legs take turns.
 */
export function centipede(
	rect: Rect,
	x: number,
	y: number,
	segments: number,
	right: boolean,
	tick: number,
) {
	const length = 6 + segments * 5;
	const step = Math.floor(tick / 6) % 2;
	for (let part = 0; part < segments; part++) {
		const sx = right ? x + length - 11 - part * 5 : x + 6 + part * 5;
		rect(sx, y + 1, 5, 6, BLACK);
		rect(sx, y + 2, 4, 4, part % 2 ? '#cc6600' : '#ff9900');
		rect(sx + 1, y + 2, 2, 1, '#ffcc66');
		rect(sx + 1 + ((part + step) % 2) * 2, y + 7, 1, 1, BLACK);
	}
	const hx = right ? x + length - 6 : x;
	rect(hx, y, 6, 7, BLACK);
	rect(hx + 1, y + 1, 4, 5, '#cc0000');
	rect(hx + (right ? 3 : 1), y + 2, 2, 2, WHITE);
	rect(hx + (right ? 4 : 1), y + 3, 1, 1, BLACK);
	rect(hx + (right ? 5 : 0), y - 2, 1, 2, BLACK);
	rect(hx + (right ? 3 : 2), y - 1, 1, 1, BLACK);
}

const FROST = {
	edge: '#3a78c2',
	pale: '#bfe6ff',
	deep: '#7cc4f5',
	gloss: '#e8f8ff',
	ink: '#7a68b0',
	fog: '#fff0f8',
} as const;

/**
 * The frontend's ground: ice. White and glossy on top, pale blue underneath, a fleck or two in
 * it. He is slow to get going on it, and slower to stop (hero.ts).
 */
const iceGround: Ground = (rect, x, y, top, seed) => {
	rect(x, y, 16, 16, FROST.pale);
	rect(x + ((seed * 5) % 11), y + 5 + (seed % 3) * 3, 4, 1, FROST.gloss);
	rect(x + ((seed * 7) % 12), y + 12, 3, 1, FROST.deep);
	if (!top) return;
	rect(x, y, 16, 8, WHITE);
	rect(x, y, 16, 1, FROST.edge);
	rect(x + ((seed * 3) % 8) + 2, y + 4, 6, 1, FROST.gloss);
};

/** The frontend's block: an ice cube. */
const iceCube: Block = (rect, x, y) => {
	rect(x, y, 16, 16, FROST.edge);
	rect(x + 1, y + 1, 14, 14, WHITE);
	rect(x + 1, y + 10, 14, 5, FROST.pale);
	rect(x + 1, y + 13, 14, 2, FROST.deep);
	rect(x + 3, y + 3, 5, 1, FROST.pale);
	rect(x + 3, y + 5, 2, 1, FROST.pale);
};

/**
 * A slope of ice, corner to corner of its tile: up to the right (`rise`) or down to the right.
 * White for a little way under its surface, pale below that.
 */
export function iceSlope(rect: Rect, x: number, y: number, rise: boolean) {
	for (let along = 0; along < 16; along++) {
		const top = y + (rise ? 15 - along : along);
		const tall = y + 16 - top;
		rect(x + along, top, 1, tall, FROST.pale);
		rect(x + along, top, 1, Math.min(tall, 8), WHITE);
		rect(x + along, top, 1, 1, FROST.edge);
	}
}

/**
 * A shelf of ice to walk on, `width` wide, its top at `y`: what a treetop is in the frontend
 * now. It floats, and icicles hang from it.
 */
export function canopy(rect: Rect, x: number, y: number, width: number, seed: number) {
	rect(x + 2, y, width - 4, 12, FROST.edge);
	rect(x, y + 2, width, 8, FROST.edge);
	rect(x + 2, y + 1, width - 4, 10, WHITE);
	rect(x + 1, y + 2, width - 2, 8, WHITE);
	rect(x + 2, y + 7, width - 4, 3, FROST.pale);
	rect(x + 3, y + 9, width - 6, 2, FROST.deep);
	rect(x + 5, y + 2, Math.min(10, width - 10), 1, FROST.gloss);
	for (let icicle = 0; 5 + icicle * 9 < width - 4; icicle++)
		rect(x + 5 + icicle * 9, y + 12, 2, 2 + ((icicle + seed) % 3), FROST.pale);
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

/** How a moving platform is painted: `back` when it is on its way back to where it started. */
type Mover = (rect: Rect, x: number, y: number, width: number, back?: boolean) => void;

/**
 * The forge Docker's whales are cast in, at the right end of their stream, on the ground. It goes
 * unnamed: the whales are each a Docker, and it is not the enemy (owner).
 */
export const FORGE = { width: 52, height: 50 } as const;

/**
 * The forge (owner's pick of three): a furnace of dark stone with a chimney, molten metal behind a
 * window with a whale-shaped mould in it, and low on its left the mouth the whales come out of,
 * onto the lava. `x` is its left side, `base` the floor it stands on. `docker build`, the old way.
 */
function forge(rect: Rect, x: number, base: number) {
	const { width, height } = FORGE;
	const top = base - height;
	// The chimney, with smoke that has stopped where it was.
	rect(x + 32, top - 26, 12, 27, BLACK);
	rect(x + 33, top - 25, 10, 26, '#2a2a30');
	rect(x + 31, top - 28, 14, 3, BLACK);
	rect(x + 32, top - 27, 12, 1, '#4a4a52');
	rect(x + 34, top - 35, 7, 4, '#444444');
	rect(x + 29, top - 43, 9, 5, '#3a3a3a');
	rect(x + 33, top - 50, 6, 4, '#333333');
	// The furnace, stone in courses.
	rect(x, top, width, height, BLACK);
	rect(x + 1, top + 1, width - 2, height - 1, '#3a3a40');
	rect(x + 1, top + 1, width - 2, 2, '#55555e');
	for (let course = top + 8; course < base - 2; course += 7) {
		rect(x + 1, course, width - 2, 1, '#2e2e34');
		const shift = ((course - top) / 7) % 2 ? 0 : 6;
		for (let joint = x + 4 + shift; joint < x + width - 2; joint += 12)
			rect(joint, course - 6, 1, 6, '#2e2e34');
	}
	// The window onto the molten metal, and the mould in it.
	rect(x + 6, top + 8, 40, 20, BLACK);
	rect(x + 7, top + 9, 38, 18, '#ff8a1a');
	rect(x + 9, top + 11, 34, 14, '#ffd23f');
	rect(x + 13, top + 15, 18, 6, '#ff6a00');
	rect(x + 12, top + 16, 1, 4, '#ff6a00');
	rect(x + 31, top + 13, 3, 3, '#ff6a00');
	rect(x + 33, top + 12, 2, 2, '#ff6a00');
	rect(x + 15, top + 20, 12, 2, '#ff8a1a');
	// A ledge under it, and the mouth, low on the left, glowing.
	rect(x, top + 30, width, 3, '#55555e');
	rect(x, base - 15, 20, 15, BLACK);
	rect(x + 1, base - 14, 18, 14, '#1a1a1e');
	for (let line = base - 12; line < base; line += 3) rect(x + 2, line, 16, 1, '#ff6a00');
}

/** What a moving platform runs along, painted once with the level. */
export const TRACKS = {
	// Docker's whales swim: what they come out of is the forge, at the stream's right end.
	stream: (rect: Rect, x: number, y: number, length: number) => forge(rect, x + length, y),
	// A tortoise runs along nothing: it swims.
	tortoise: () => {},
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
export const PLATFORMS: Record<Lift['kind'], Mover> = {
	// One of Docker's whales, swimming left, the containers on its back what he stands on.
	stream: (rect, x, y) => sprite(rect, WHALE, x - 2, y - 4),
	// A legacy system: a tortoise, its shell just out of the water, its head the way it is going.
	tortoise: (rect, x, y, width, back) => {
		const head = back ? x - 5 : x + width - 1;
		rect(head, y + 1, 6, 6, BLACK);
		rect(head + 1, y + 2, 4, 4, JUNGLE.lit);
		rect(head + (back ? 1 : 3), y + 3, 1, 1, BLACK);
		rect(x + 3, y, width - 6, 8, BLACK);
		rect(x, y + 3, width, 6, BLACK);
		rect(x + 3, y + 1, width - 6, 7, '#669933');
		rect(x + 1, y + 4, width - 2, 4, '#669933');
		rect(x + 4, y + 1, width - 8, 1, '#99cc33');
		for (let plate = 5; plate < width - 6; plate += 7) {
			rect(x + plate, y + 3, 5, 3, '#99cc33');
			rect(x + plate + 1, y + 4, 3, 1, '#669933');
		}
	},
	// A ceiling light on its chain: a long flat lamp, lit from underneath.
	swing: (rect, x, y, width) => {
		rect(x - 1, y - 1, width + 2, 8, BLACK);
		rect(x, y, width, 6, '#cccccc');
		rect(x, y, width, 1, WHITE);
		rect(x + 1, y + 4, width - 2, 2, '#ffff99');
	},
	slider: (rect, x, y, width) => {
		rect(x, y, width, 9, BLACK);
		rect(x + 1, y + 1, width - 2, 7, '#ff6699');
		rect(x + 2, y + 2, width - 4, 2, '#ffccdd');
		rect(x + width / 2 - 3, y + 3, 6, 3, WHITE);
	},
	scroll: (rect, x, y, width) => {
		rect(x, y, width, 9, BLACK);
		rect(x + 1, y + 1, width - 2, 7, '#99ccff');
		rect(x + 2, y + 2, width - 4, 2, WHITE);
		for (let grip = -3; grip <= 3; grip += 3) rect(x + width / 2 + grip, y + 5, 1, 2, '#6699cc');
	},
	progress: (rect, x, y, width) => {
		if (width < 3) return;
		rect(x + 1, y + 1, width - 2, 7, '#66cc99');
		rect(x + 2, y + 2, width - 3, 2, '#99ffcc');
	},
	spinner: (rect, x, y, width) => {
		rect(x, y, width, 8, BLACK);
		rect(x + 1, y + 1, width - 2, 6, TRACK);
		rect(x + 2, y + 2, width - 4, 1, '#ccccff');
	},
};

/** In the jungle nothing runs on rails: what a slider is there floats. */
export const JUNGLE_TRACKS = { ...TRACKS, slider: () => {} } as const;

export const JUNGLE_PLATFORMS: Record<Lift['kind'], Mover> = {
	...PLATFORMS,
	// A log: bark, moss, the pale rings where it was cut, and a twig still on it.
	slider: (rect, x, y, width) => {
		rect(x + 1, y, width - 2, 9, BLACK);
		rect(x, y + 1, width, 7, BLACK);
		rect(x + 1, y + 1, width - 2, 7, '#996633');
		rect(x + 5, y + 6, width - 6, 2, '#663300');
		rect(x + 1, y + 1, 3, 7, '#ffcc99');
		rect(x + 2, y + 3, 1, 3, '#cc9966');
		rect(x + 4, y + 1, 1, 7, BLACK);
		rect(x + 8, y + 3, 4, 1, '#663300');
		rect(x + 18, y + 4, 6, 1, '#663300');
		rect(x + 6, y + 1, 6, 1, JUNGLE.leaf);
		rect(x + width - 9, y + 1, 5, 1, JUNGLE.leaf);
		rect(x + width - 12, y - 3, 2, 3, BLACK);
		rect(x + width - 14, y - 4, 3, 2, JUNGLE.leaf);
	},
};

/** A rectangle with its corners off: what a phone, a bubble and a button are. */
function rounded(rect: Rect, x: number, y: number, width: number, height: number, colour: string) {
	rect(x + 2, y, width - 4, height, colour);
	rect(x + 1, y + 1, width - 2, height - 2, colour);
	rect(x, y + 2, width, height - 4, colour);
}

const APPS = ['#ff8fb8', '#7fd8ff', '#ffd966', '#9ef0c0', '#c9a8ff', '#ffb38a'] as const;

/** What is stuck in the frontend's mountains, each drawn upright in its own box. */
const DEVICES = {
	// A phone, 36×76: a home screen full of apps.
	phone: (body: string) => (rect: Rect) => {
		rounded(rect, 0, 0, 36, 76, FROST.ink);
		rounded(rect, 1, 1, 34, 74, body);
		rect(3, 6, 30, 62, WHITE);
		rect(14, 2, 8, 2, FROST.ink);
		rect(15, 71, 6, 2, WHITE);
		let app = 0;
		for (let y = 9; y < 60; y += 8)
			for (let x = 6; x < 28; x += 8) rect(x, y, 5, 5, APPS[app++ % APPS.length] ?? WHITE);
	},
	// A browser window, 70×44.
	browser: (bar: string) => (rect: Rect) => {
		rect(0, 0, 70, 44, FROST.ink);
		rect(1, 1, 68, 42, WHITE);
		rect(1, 1, 68, 7, bar);
		for (const [dot, colour] of ['#ff6b8a', '#ffd966', '#7fe0a0'].entries())
			rect(3 + dot * 4, 3, 2, 3, colour);
		rect(17, 2, 49, 5, WHITE);
		rect(4, 11, 28, 28, '#bfe6ff');
		rect(36, 11, 28, 3, '#d9c8ff');
		rect(36, 17, 22, 3, '#d9c8ff');
		rect(36, 23, 28, 3, '#d9c8ff');
		rect(36, 32, 14, 6, '#ff8fb8');
	},
	// A dialog, 54×32: a question, and two buttons.
	dialog: (rect: Rect) => {
		rect(0, 0, 54, 32, FROST.ink);
		rect(1, 1, 52, 30, WHITE);
		rect(1, 1, 52, 6, '#9ee8ff');
		rect(48, 2, 4, 4, '#ff6b8a');
		rect(6, 11, 8, 8, '#ffd966');
		rect(18, 11, 28, 2, '#d9c8ff');
		rect(18, 15, 20, 2, '#d9c8ff');
		rect(10, 23, 14, 5, '#c9a8ff');
		rect(30, 23, 14, 5, '#e6e6f5');
	},
	// A folder, 44×34.
	folder: (rect: Rect) => {
		rect(0, 4, 44, 30, FROST.ink);
		rect(0, 0, 18, 6, FROST.ink);
		rect(1, 1, 16, 5, '#ffd966');
		rect(1, 5, 42, 28, '#ffe08a');
		rect(1, 11, 42, 22, '#ffd966');
		rect(6, 17, 22, 2, WHITE);
	},
} as const;

/**
 * Something `width` by `height`, painted by `paint` in its own box, shown tilted by `degrees`
 * about its middle at (`cx`, `cy`), and faded towards the fog it stands in. The only thing in
 * the game drawn at an angle: it is turned a pixel at a time, so it stays pixels.
 */
function lodged(
	rect: Rect,
	cx: number,
	cy: number,
	degrees: number,
	width: number,
	height: number,
	paint: (rect: Rect) => void,
) {
	const grid = new Map<number, string>();
	paint((x, y, w, h, colour) => {
		for (let row = Math.max(y, 0); row < Math.min(y + h, height); row++)
			for (let col = Math.max(x, 0); col < Math.min(x + w, width); col++)
				grid.set(row * width + col, colour);
	});
	const angle = (degrees * Math.PI) / 180;
	const reach = Math.ceil(Math.hypot(width, height) / 2);
	const faded = new Map<string, string>();
	for (let dy = -reach; dy <= reach; dy++)
		for (let dx = -reach; dx <= reach; dx++) {
			const col = Math.round(dx * Math.cos(angle) + dy * Math.sin(angle) + width / 2);
			const row = Math.round(-dx * Math.sin(angle) + dy * Math.cos(angle) + height / 2);
			if (col < 0 || col >= width || row < 0 || row >= height) continue;
			const colour = grid.get(row * width + col);
			if (!colour) continue;
			if (!faded.has(colour)) faded.set(colour, mixed(colour, FROST.fog, 0.3));
			rect(cx + dx, cy + dy, 1, 1, faded.get(colour) ?? colour);
		}
}

/** A number between 0 and 1 that is always the same for the same `n`: for jagged edges. */
const rough = (n: number) => {
	const value = Math.sin(n * 12.9898) * 43758.5453;
	return value - Math.floor(value);
};

/**
 * A mountain, its peak over `cx`, rising `height` from `base` and carrying on below it: a lit
 * face and a shaded one either side of a ridge, ragged edges, and snow on top.
 */
function peak(
	rect: Rect,
	cx: number,
	base: number,
	width: number,
	height: number,
	lit: string,
	shade: string,
	seed: number,
) {
	for (let row = 0; row < height + BELOW; row++) {
		const part = Math.min(row / height, 1.3);
		const ragged = (rough(seed + Math.floor(row / 5)) - 0.5) * 7 * part;
		const half = Math.max(1, Math.round((part * width) / 2 + ragged));
		const ridge = Math.round(cx + (rough(seed * 3 + Math.floor(row / 7)) - 0.5) * 10 * part);
		const y = base - height + row;
		rect(cx - half, y, ridge - (cx - half), 1, lit);
		rect(ridge, y, cx + half - ridge, 1, shade);
		// Snow: all of the top, and ragged where it ends.
		const snow = row < height * 0.2 || (row < height * 0.27 && (cx + row) % 4 < 2);
		if (snow) rect(cx - half, y, half * 2, 1, WHITE);
	}
}

/** A cloud of chat bubbles, each with its three dots: someone is typing. */
function bubbleCloud(rect: Rect, x: number, y: number) {
	for (const [dx, dy, width, height] of [
		[8, 0, 26, 11],
		[0, 7, 22, 10],
		[18, 8, 30, 11],
		[40, 4, 18, 10],
	] as const) {
		rounded(rect, x + dx, y + dy, width, height, WHITE);
		for (let dot = 0; dot < 3; dot++)
			rect(
				x + dx + Math.round(width / 2) - 5 + dot * 4,
				y + dy + Math.round(height / 2) - 1,
				2,
				2,
				'#d6c4ff',
			);
	}
	rect(x + 10, y + 18, 3, 2, WHITE);
	rect(x + 9, y + 20, 1, 1, WHITE);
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

/**
 * A sky in bands of `colours`, top to bottom, each `band` tall and the last down to the bottom,
 * with one dithered row where two meet.
 */
function bandedSky(
	rect: Rect,
	colours: readonly string[],
	band: number,
	width: number,
	height: number,
) {
	colours.forEach((colour, index) => {
		rect(0, index * band, width, index === colours.length - 1 ? height : band, colour);
		if (index === 0) return;
		for (let x = 0; x < width; x += 2) {
			rect(x, index * band, 1, 1, colours[index - 1] ?? colour);
			rect(x + 1, index * band - 1, 1, 1, colour);
		}
	});
}

/** A filled circle, a row at a time. */
export function disc(rect: Rect, cx: number, cy: number, radius: number, colour: string) {
	for (let y = -radius; y <= radius; y++) {
		const half = Math.floor(Math.sqrt(radius * radius - y * y));
		rect(cx - half, cy + y, half * 2 + 1, 1, colour);
	}
}

/**
 * Berlin's ground: paving stones (owner: "just stone... it's less distracting"). Two courses to a
 * tile, grey on grey, a paler edge along the top. Racks with red lights were the first version.
 */
const paving: Ground = (rect, x, y, top, seed) => {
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

/**
 * The red button on the roof, on its striped stand: where level 3 ends. Nothing on it says what it
 * does. `base` is the floor.
 */
export function redButton(rect: Rect, x: number, base: number, pressed: boolean) {
	rect(x - 8, base - 10, 30, 10, BLACK);
	for (let stripe = 0; stripe < 28; stripe += 4)
		rect(x - 7 + stripe, base - 9, 4, 8, (stripe / 4) % 2 ? BLACK : '#ffcc00');
	const top = base - (pressed ? 14 : 20);
	rect(x - 5, top, 24, base - 10 - top, BLACK);
	rect(x - 4, top + 1, 22, base - 11 - top, pressed ? '#990000' : '#cc0000');
	rect(x - 3, top + 1, 20, 2, pressed ? '#cc0000' : '#ff6666');
}

/** A filled polygon, a row at a time. */
function polygon(rect: Rect, points: readonly (readonly [number, number])[], colour: string) {
	const ys = points.map(([, y]) => y);
	for (let y = Math.floor(Math.min(...ys)); y < Math.max(...ys); y++) {
		const middle = y + 0.5;
		const cuts: number[] = [];
		points.forEach(([x1, y1], index) => {
			const [x2, y2] = points[(index + 1) % points.length] ?? [x1, y1];
			if (y1 <= middle !== y2 <= middle)
				cuts.push(Math.round(x1 + ((middle - y1) / (y2 - y1)) * (x2 - x1)));
		});
		cuts.sort((a, b) => a - b);
		for (let cut = 0; cut + 1 < cuts.length; cut += 2) {
			const from = cuts[cut] ?? 0;
			rect(from, y, (cuts[cut + 1] ?? from) - from, 1, colour);
		}
	}
}

const ROBOT = {
	line: '#12052b',
	steel: '#5a5796',
	shine: '#7f7cc0',
	dark: '#3b3a6b',
	hand: '#6d6aa8',
	red: '#a3172e',
	light: '#d8475a',
	horn: '#c9a227',
} as const;

/**
 * The release: a robot as tall as the sky, standing in the middle of Berlin. Our own drawing of an old kind
 * of thing, horns and fists and all. In parts, each painted once by render.ts, which moves them: its
 * middle is at `ROBOT_SIZE.middle`, its feet behind the houses. What is lit (`robotEyes`,
 * `robotChest`) is drawn over them.
 */
export const ROBOT_SIZE = { width: 160, height: 180, middle: 80 } as const;

/** Draws a shape with a dark line round it, and the same on the other side of the robot's middle. */
const robotPaint = (rect: Rect) => {
	const X = ROBOT_SIZE.middle;
	const shape = (points: readonly (readonly [number, number])[], colour: string) => {
		for (const [dx, dy] of [
			[-1, 0],
			[1, 0],
			[0, -1],
			[0, 1],
		] as const)
			polygon(
				rect,
				points.map(([x, y]) => [x + dx, y + dy] as const),
				ROBOT.line,
			);
		polygon(rect, points, colour);
	};
	const at = (side: 1 | -1, points: readonly (readonly [number, number])[]) =>
		points.map(([x, y]) => [X + side * x, y] as const);
	return {
		/** In the middle. */
		one: (points: readonly (readonly [number, number])[], colour: string) =>
			shape(at(1, points), colour),
		/** No line round it. */
		flat: (points: readonly (readonly [number, number])[], colour: string) =>
			polygon(rect, at(1, points), colour),
		both: (points: readonly (readonly [number, number])[], colour: string) => {
			shape(at(-1, points), colour);
			shape(at(1, points), colour);
		},
		side: (side: 1 | -1, points: readonly (readonly [number, number])[], colour: string) =>
			shape(at(side, points), colour),
		bar: (
			side: 1 | -1,
			x: number,
			y: number,
			width: number,
			height: number,
			colour: string = ROBOT.line,
		) => rect(side < 0 ? X - x - width : X + x, y, width, height, colour),
	};
};

/** One of its arms, from under the shoulder to the fist. `side`: -1 on the left, 1 on the right. */
export function robotArm(rect: Rect, side: 1 | -1) {
	const draw = robotPaint(rect);
	draw.side(
		side,
		[
			[40, 58],
			[58, 54],
			[64, 96],
			[48, 98],
		],
		ROBOT.dark,
	);
	draw.side(
		side,
		[
			[46, 92],
			[70, 88],
			[74, 128],
			[50, 132],
		],
		ROBOT.red,
	);
	draw.bar(side, 50, 96, 3, 30, ROBOT.light);
	draw.side(
		side,
		[
			[50, 130],
			[74, 127],
			[72, 148],
			[54, 150],
		],
		ROBOT.hand,
	);
	draw.bar(side, 56, 134, 2, 13);
	draw.bar(side, 62, 133, 2, 13);
}

/** Its legs, its body and its shoulders. */
export function robotBody(rect: Rect) {
	const draw = robotPaint(rect);
	draw.both(
		[
			[4, 118],
			[26, 118],
			[30, 180],
			[6, 180],
		],
		ROBOT.dark,
	);
	draw.one(
		[
			[-22, 105],
			[22, 105],
			[16, 124],
			[-16, 124],
		],
		ROBOT.horn,
	);
	draw.one(
		[
			[-44, 54],
			[44, 54],
			[24, 106],
			[-24, 106],
		],
		ROBOT.steel,
	);
	draw.flat(
		[
			[-40, 56],
			[-30, 56],
			[-18, 104],
			[-22, 104],
		],
		ROBOT.shine,
	);
	draw.both(
		[
			[36, 46],
			[60, 36],
			[72, 52],
			[66, 66],
			[40, 62],
		],
		ROBOT.red,
	);
	draw.both(
		[
			[58, 38],
			[70, 18],
			[70, 50],
		],
		ROBOT.horn,
	);
	draw.bar(-1, 42, 48, 14, 2, ROBOT.light);
	draw.bar(1, 42, 48, 14, 2, ROBOT.light);
}

/** Its head, with nothing in its eyes. */
export function robotHead(rect: Rect) {
	const draw = robotPaint(rect);
	draw.both(
		[
			[9, 28],
			[16, 22],
			[34, 2],
			[30, 20],
			[17, 34],
		],
		ROBOT.horn,
	);
	draw.one(
		[
			[-16, 24],
			[-8, 16],
			[8, 16],
			[16, 24],
			[15, 44],
			[7, 54],
			[-7, 54],
			[-15, 44],
		],
		ROBOT.steel,
	);
	draw.flat(
		[
			[-3, 12],
			[3, 12],
			[2, 32],
			[-2, 32],
		],
		ROBOT.red,
	);
	for (const side of [-1, 1])
		draw.flat(
			[
				[side * 14, 30],
				[side * 3, 36],
				[side * 3, 40],
				[side * 13, 38],
			],
			ROBOT.line,
		);
	draw.bar(1, -7, 44, 14, 8);
	for (let tooth = 0; tooth < 4; tooth++) draw.bar(1, -6 + tooth * 3.4, 45, 2, 6, '#8d8ac8');
}

/** Its eyes: burning, flaring, and out. */
export const ROBOT_EYES = { lit: '#ff2a2a', flare: '#ff9a6a', off: '#2b2140' } as const;

/** What its eyes are lit with, in the head's place. */
export function robotEyes(rect: Rect, colour: string) {
	const draw = robotPaint(rect);
	for (const side of [-1, 1])
		draw.flat(
			[
				[side * 13, 31.4],
				[side * 4, 36.4],
				[side * 4, 39],
				[side * 12, 37],
			],
			colour,
		);
}

/** The screen on its chest: how far along the release is, or nothing once it is off (`null`). */
export function robotChest(rect: Rect, words: string, percent: number | null) {
	const X = ROBOT_SIZE.middle;
	rect(X - 23, 59, 46, 30, ROBOT.line);
	rect(X - 21, 61, 42, 26, percent === null ? '#1a1030' : '#2a0614');
	rect(X - 18, 82, 36, 3, percent === null ? ROBOT_EYES.off : '#4a1020');
	if (percent === null) return;
	write(rect, words, X - Math.floor(widthOf(words) / 2), 63, ROBOT_EYES.flare);
	const digits = `${percent}%`;
	const double: Rect = (x, y, width, height, colour) =>
		rect(X - widthOf(digits) + x * 2, 70 + y * 2, width * 2, height * 2, colour);
	write(double, digits, 0, 0, '#ff5a4a');
	rect(X - 18, 82, Math.round((36 * percent) / 100), 3, '#ff3030');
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

export const BERLIN_PLATFORMS: Record<Lift['kind'], Mover> = {
	...PLATFORMS,
	// What was announced, for as long as it lasts.
	progress: (rect, x, y, width) => {
		if (width < 3) return;
		rect(x + 1, y + 1, width - 2, 7, '#cc3399');
		rect(x + 2, y + 2, width - 3, 2, '#ff99cc');
	},
};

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
 * The prompt engineer, who sends him in to the AI: out on the dance floor (owner: "very
 * easygoing", "take inspiration from Elvis"). A big quiff that ends in a point, sideburns, black
 * sunglasses, a grin, a white suit with the shirt open to a V, one hand pointing up, trousers
 * that flare, and black shoes under them. A little taller than the others, and wider for the
 * point of his hair. Our own disco dancer, an old type, nobody's likeness.
 */
export const PROMPTER: PixelRows = [
	'k...kkkkkkk.....k.',
	'kMk.kMMMMMMkk..kpk',
	'.kMMMMMMMMMMMk.kpk',
	'..kMMMMMMMMMMMkkwk',
	'...kMMppppppMMkkwk',
	'...kMkkkkkkkkkMkwk',
	'...kMpkkkpkkkpMkwk',
	'....kppwwwwppk.kwk',
	'...kwwkppppkwwwkwk',
	'...kwwwkppkwwwwk..',
	'...kwkwwkkwwwwk...',
	'...kpkwwwwwwwwk...',
	'.....kwwwkkwwwk...',
	'.....kwwwkkwwwk...',
	'....kwwwwkkwwwwk..',
	'...kwwwwwkkwwwwwk.',
	'...kkkkkkkkkkkkkk.',
	'....kkkkk..kkkkk..',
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

const DARK_STONE = { front: '#2b1505', lit: '#4d2a0d', shade: '#140a03' } as const;
const FIRE = { deep: '#cc3300', mid: '#ff6600', hot: '#ff9900', core: '#ffcc00' } as const;

/** Half the width of the eye, row by row: 40 wide, 18 tall. */
const EYE_ROWS = [6, 10, 13, 15, 17, 18, 19, 20, 20, 20, 20, 19, 18, 17, 15, 13, 10, 6] as const;

/**
 * Kubernetes, as a tower: black stone, two horns, and between them an eye of flame with the
 * blue wheel for its pupil. `x`, `y` is the top left of the eye (40×18 `unit`s); the tower goes
 * down from it to `foot`. `open`: shut, only a red slit shows. Our own drawing of an old kind of
 * thing, a dark lord's tower: nobody's in particular.
 */
export function eyeTower(
	rect: Rect,
	x: number,
	y: number,
	foot: number,
	unit: number,
	open: boolean,
	tick: number,
) {
	const cx = x + 20 * unit;
	const cy = y + 9 * unit;
	const at = (dx: number, dy: number, width: number, height: number, colour: string) =>
		rect(cx + dx * unit, cy + dy * unit, width * unit, height * unit, colour);
	// The shaft, from under the eye to the ground, and its foot.
	const down = Math.ceil((foot - cy) / unit);
	at(-13, 8, 26, down - 8, BLACK);
	at(-12, 8, 24, down - 8, DARK_STONE.front);
	at(-12, 8, 5, down - 8, DARK_STONE.lit);
	at(7, 8, 5, down - 8, DARK_STONE.shade);
	at(-18, down - 10, 36, 10, BLACK);
	at(-17, down - 9, 34, 9, DARK_STONE.front);
	at(-17, down - 9, 34, 1, DARK_STONE.lit);
	for (let slit = 14; slit < down - 14; slit += 12) at(-1, slit, 2, 4, FIRE.mid);
	// The horns, either side of the eye.
	for (const side of [-1, 1]) {
		at(side * 23 - 3, -30, 6, 44, BLACK);
		at(side * 23 - 2, -29, 4, 42, side < 0 ? DARK_STONE.lit : DARK_STONE.shade);
		at(side * 21 - 2, 6, 5, 6, BLACK);
		for (let tooth = 0; tooth < 3; tooth++)
			at(side * (24 + tooth) - 1, -22 + tooth * 9, 2, 2, BLACK);
	}
	if (!open) {
		// Shut: a lid of stone, and a red line where it meets.
		EYE_ROWS.forEach((half, row) => {
			at(-half - 1, row - 9, (half + 1) * 2, 1, BLACK);
		});
		EYE_ROWS.forEach((half, row) => {
			at(-half, row - 9, half * 2, 1, DARK_STONE.front);
		});
		at(-19, -1, 38, 2, FIRE.deep);
		return;
	}
	EYE_ROWS.forEach((half, row) => {
		at(-half - 1, row - 10, (half + 1) * 2, 3, BLACK);
	});
	EYE_ROWS.forEach((half, row) => {
		at(-half, row - 9, half * 2, 1, row % 2 ? FIRE.deep : FIRE.mid);
	});
	EYE_ROWS.forEach((half, row) => {
		if (half > 8) at(-half + 4, row - 9, (half - 4) * 2, 1, row % 2 ? FIRE.hot : FIRE.core);
	});
	sprite(rect, ENEMY.k8s, cx - 8 * unit, cy - 8 * unit, false, unit);
	// Flames off the top of it, flickering.
	const flick = Math.floor(tick / 6) % 2;
	for (const [dx, tall] of [
		[-12, 4],
		[-5, 7],
		[2, 6],
		[9, 4],
	] as const)
		at(dx, -10 - tall - flick, 2, tall + flick, FIRE.mid);
}

/**
 * Where Kubernetes is looking, from its eye at (`ex`, `ey`) to (`gx`, the floor at `ground`):
 * a beam that widens as it goes, and a bright patch where it lands.
 */
export function gazeBeam(rect: Rect, ex: number, ey: number, gx: number, ground: number) {
	const tall = Math.max(ground - ey, 1);
	for (let down = 0; down < tall; down += 1) {
		const part = down / tall;
		const half = Math.round(2 + part * 12);
		const x = Math.round(ex + (gx - ex) * part);
		rect(x - half, ey + down, half * 2, 1, 'rgba(255, 153, 0, 0.38)');
	}
	rect(Math.round(gx) - 14, ground - 3, 28, 3, 'rgba(255, 204, 0, 0.8)');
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
export const HELL_PLATFORMS: Record<Lift['kind'], Mover> = {
	...PLATFORMS,
	progress: (rect, x, y, width) => {
		if (width < 3) return;
		rect(x, y, width, 9, BLACK);
		rect(x + 1, y + 1, width - 2, 7, HELL.dirt[1]);
		rect(x + 1, y + 1, width - 2, 2, '#9966ff');
	},
};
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

/**
 * A thin brown rope, two pixels wide, straight down from `y0` to `y1`: what a recruiter slides
 * on. In the jungle it is `green`: a vine.
 */
export function rope(rect: Rect, x: number, y0: number, y1: number, green = false) {
	for (let y = Math.round(y0); y < y1; y++) {
		rect(x, y, 2, 1, green ? JUNGLE.leaf : '#996633');
		if (y % 3 === 0) rect(x, y, 1, 1, green ? '#1a6633' : '#663300');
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
	/** What is at the bottom of a gap in its floor, where that is not lava. */
	pool?: (rect: Rect, x: number, y: number, seed: number) => void;
	/** A run of broken blocks, where they are not its block with a crack in it. */
	pad?: (rect: Rect, x: number, y: number, width: number, sunk: boolean) => void;
	/** What a run of its blocks hangs from, if anything: painted behind them. */
	hang?: (rect: Rect, x: number, y: number, width: number) => void;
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
		block: brick,
	},
	// Level 2, the surface: the frontend is ice, white and glossy, under a pastel sky. Mountains,
	// and stuck in them at an angle, in the fog, the things a frontend is made of.
	frontend: {
		sky: (rect, width, height) => {
			const bands = ['#b9a6ff', '#d6b4ff', '#ffb8e0', '#ffcfd0', '#ffe3b0'];
			bands.forEach((colour, index) => {
				rect(0, index * 34, width, index === bands.length - 1 ? height : 34, colour);
				if (index === 0) return;
				for (let x = index % 2 ? 2 : 0; x < width; x += 4)
					rect(x, index * 34 - 1, 2, 2, bands[index - 1] ?? colour);
			});
			// The sun is a loading spinner that never finishes.
			for (let dot = 0; dot < 10; dot++) {
				const angle = (dot * Math.PI) / 5;
				rect(
					Math.round(288 + Math.cos(angle) * 12),
					Math.round(40 + Math.sin(angle) * 12),
					3,
					3,
					dot < 7 ? WHITE : '#fff2a8',
				);
			}
		},
		// Far off: clouds of chat bubbles, a pale range, and what is lodged in it, behind the fog.
		far: (rect) => {
			bubbleCloud(rect, 14, 26);
			bubbleCloud(rect, 150, 22);
			bubbleCloud(rect, 236, 52);
			peak(rect, 40, 168, 150, 96, '#e6dcff', '#d2c4fa', 3);
			peak(rect, 150, 168, 170, 118, '#e0d6ff', '#cbbcf7', 7);
			peak(rect, 268, 168, 180, 104, '#e6dcff', '#d2c4fa', 11);
			for (const [radius, colour] of [
				[18, '#ff9ec8'],
				[13, '#ffe08a'],
				[8, '#9ee8ff'],
			] as const)
				for (let angle = Math.PI; angle < Math.PI * 2; angle += 0.03)
					rect(
						Math.round(208 + Math.cos(angle) * radius),
						Math.round(112 + Math.sin(angle) * radius),
						2,
						2,
						colour,
					);
			lodged(rect, 92, 104, -17, 36, 76, DEVICES.phone('#ff9ec8'));
			lodged(rect, 188, 100, 11, 70, 44, DEVICES.browser('#c9a8ff'));
			lodged(rect, 300, 112, 22, 36, 76, DEVICES.phone('#9ee8ff'));
			lodged(rect, 34, 116, -9, 54, 32, DEVICES.dialog);
			lodged(rect, 246, 122, 19, 44, 34, DEVICES.folder);
			rect(0, 62, DIAGRAM_WIDTH, 138, 'rgba(255, 240, 248, 0.3)');
		},
		// Nearer: a range in mint, pink and lilac that covers the feet of all that, and fog at its own.
		near: (rect, ground) => {
			peak(rect, 10, ground, 120, 64, '#b8f0dc', '#98e2c8', 21);
			peak(rect, 84, ground, 110, 52, '#ffd0e4', '#ffb4d2', 25);
			peak(rect, 150, ground, 130, 70, '#cfc0ff', '#b6a4f2', 29);
			peak(rect, 228, ground, 120, 56, '#b8f0dc', '#98e2c8', 33);
			peak(rect, 306, ground, 130, 74, '#ffd0e4', '#ffb4d2', 37);
			rect(0, ground - 28, DIAGRAM_WIDTH, 28 + BELOW, 'rgba(255, 240, 248, 0.35)');
			rect(0, ground - 14, DIAGRAM_WIDTH, 14 + BELOW, 'rgba(255, 240, 248, 0.35)');
		},
		ground: iceGround,
		block: iceCube,
	},
	// Level 2, a pipeline down: the backend is a jungle, at night. A moon, palms, and fireflies.
	backend: {
		sky: (rect, width, height) => {
			rect(0, 0, width, height, JUNGLE.sky);
			for (let star = 0; star < 30; star++)
				rect((star * 61) % width, (star * 23) % 96, 1, 1, '#99ccff');
			disc(rect, 228, 44, 15, '#ffffcc');
			disc(rect, 222, 39, 3, '#cccc99');
			disc(rect, 234, 50, 4, '#cccc99');
			rect(230, 35, 2, 2, '#cccc99');
			// The leaves overhead stay overhead, however high he climbs: they start under the score.
			leafRoof(rect, width, 16);
		},
		// Palms a long way off, over a wall of leaves.
		far: (rect) => {
			const shade = { trunk: JUNGLE.far, leaf: JUNGLE.far, lit: JUNGLE.far };
			palm(rect, 52, 150, 92, 10, shade, 1.2);
			palm(rect, 176, 150, 104, -12, shade, 1.3);
			palm(rect, 262, 150, 84, 8, shade, 1.1);
			for (let x = 0; x <= DIAGRAM_WIDTH; x += 40)
				mound(rect, x, 168, 64, 52 + ((x * 7) % 22), JUNGLE.far);
		},
		// Nearer: two palms the moon catches, bushes, and who else lives here.
		near: (rect, ground) => {
			const shade = { trunk: '#003326', leaf: JUNGLE.mid, lit: '#006644' };
			palm(rect, 118, ground, 86, -8, shade);
			palm(rect, 292, ground, 104, -14, shade, 1.2);
			for (const [x, width, height] of [
				[0, 70, 30],
				[84, 54, 22],
				[190, 80, 34],
				[262, 48, 20],
				[320, 70, 30],
			] as const)
				mound(rect, x, ground, width, height, JUNGLE.mid);
			rect(280, ground - 58, 26, 2, '#003326');
			sprite(rect, CHAMELEON, 284, ground - 67);
			sprite(rect, FROG, 196, ground - 43);
		},
		live: fireflies,
		ground: mossy,
		block: clod,
		pool: water,
		pad: lilyPad,
		hang: hung,
	},
	// Level 3: Berlin at dusk, standing on production.
	berlin: {
		sky: (rect, width, height) => {
			bandedSky(rect, DUSK.sky, 28, width, height);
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
			bandedSky(rect, HELL.sky, 34, width, height);
		},
		// Far off: the mountain of fire, its lava, its smoke, and on the path up it two small
		// travellers in cloaks, going the wrong way for anyone sensible.
		far: (rect) => {
			for (const [cx, width, height] of [
				[30, 90, 40],
				[250, 120, 56],
				[316, 80, 34],
			] as const)
				spire(rect, cx, 168, width, height, '#1f0a05');
			const mountain = { cx: 128, foot: 168, width: 200, height: 116 };
			for (let row = 0; row < mountain.height + BELOW; row++) {
				const part = Math.min(row / mountain.height, 1.2);
				const half = Math.round((part * mountain.width) / 2) + 4;
				const y = mountain.foot - mountain.height + row;
				rect(mountain.cx - half, y, half, 1, '#3b1f08');
				rect(mountain.cx, y, half, 1, '#24120a');
			}
			const top = mountain.foot - mountain.height;
			rect(mountain.cx - 8, top, 16, 3, '#ff6600');
			rect(mountain.cx - 4, top - 1, 8, 2, '#ffcc00');
			for (let y = top + 3; y < mountain.foot; y++) {
				const x = mountain.cx - 3 + Math.round(Math.sin(y / 6) * 3) - Math.round((y - top) * 0.3);
				rect(x, y, 3, 1, '#ff3300');
				rect(x + 1, y, 1, 1, '#ffcc00');
			}
			for (let puff = 0; puff < 6; puff++) {
				const size = 4 + puff;
				const px = mountain.cx + 6 + puff * 9;
				const py = top - 8 - puff * 9;
				for (let dy = -size; dy <= size; dy++) {
					const half = Math.floor(Math.sqrt(size * size - dy * dy));
					rect(px - half, py + dy, half * 2 + 1, 1, '#3a3030');
				}
				rect(px - 2, py - size + 2, 4, 2, '#5a4c4c');
			}
			// The path up, and the two of them on it.
			for (let step = 0; step < 14; step++)
				rect(mountain.cx - 56 + step * 3, mountain.foot - 28 - step * 2, 3, 1, '#5c3311');
			rect(84, 125, 3, 6, '#5a4a3a');
			rect(85, 123, 2, 2, '#f2c79a');
			rect(89, 127, 3, 6, '#4a5a3a');
			rect(90, 125, 2, 2, '#f2c79a');
			rect(85, 131, 1, 1, '#ffcc00');
		},
		// Nearer: the black wall across the land, its towers with fire in their windows, and its
		// gate.
		near: (rect, ground) => {
			const top = ground - 30;
			rect(0, top, DIAGRAM_WIDTH, 30 + BELOW, '#120808');
			rect(0, top, DIAGRAM_WIDTH, 1, '#2b1505');
			for (let tooth = 0; tooth < DIAGRAM_WIDTH; tooth += 7) rect(tooth, top - 3, 4, 3, '#120808');
			for (const x of [24, 150, 272]) {
				rect(x, top - 26, 18, 56 + BELOW, '#0d0505');
				for (let tooth = 0; tooth < 18; tooth += 5) rect(x + tooth, top - 29, 3, 3, '#0d0505');
				rect(x + 7, top - 18, 4, 5, '#ff6600');
				rect(x + 8, top - 17, 2, 3, '#ffcc00');
			}
			const gate = 70;
			rect(gate, top - 8, 54, 38 + BELOW, '#0d0505');
			rect(gate + 6, top + 2, 42, 28 + BELOW, '#2b1505');
			for (let bar = 0; bar < 11; bar++)
				rect(gate + 7 + bar * 4, top + 2, 1, 28 + BELOW, '#0d0505');
			for (const band of [8, 18]) rect(gate + 6, top + band, 42, 2, '#0d0505');
			for (const side of [gate - 4, gate + 54]) {
				rect(side, top - 6, 4, 4, '#ff6600');
				rect(side + 1, top - 9, 2, 3, '#ffcc00');
			}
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

/** His skin on the title screen, lit from his left: light, middle, shade, and the deepest. */
const FACE = { light: '#f4c3a6', mid: '#e6a184', shade: '#c97f68', deep: '#a8604f' } as const;

/** Where his head is on the title screen: its middle, its top, how wide, and the eyes' height. */
export const PEEK = { cx: 140, top: 78, width: 118 } as const;

/**
 * The owner, peeking up on the title screen (his pick of sketches, drawn from his photographs):
 * bald, all of it, and shining; buzzed sideburns on the edge of his face against each ear, a little
 * darker than his skin, not quite as dark as his brows; thick brows; eyes up and to his left. Drawn
 * down to his cheeks: whatever he peeks over is drawn over the rest. `cx`, `top`, `width` as
 * `PEEK`.
 */
export function peeking(rect: Rect, cx: number, top: number, width: number) {
	const half = width / 2;
	const height = width * 1.32;
	const dome = top + half;
	const eyeY = Math.round(top + height * 0.5);
	const bottom = eyeY + 30;
	const halfAt = (y: number) => {
		if (y < dome) return half * Math.sqrt(Math.max(0, 1 - ((dome - y) / half) ** 2));
		// Down from the temples his face narrows a little towards the jaw.
		const below = (y - dome) / (height - half);
		return half * (1 - 0.18 * below * below);
	};
	const inside = (x: number, y: number) =>
		y >= top && y < bottom && Math.abs(x + 0.5 - cx) <= halfAt(y + 0.5);
	// An ear each side, at his eyes.
	const ear = (x: number, y: number) =>
		y < bottom &&
		[cx - half - 2, cx + half + 1].some(
			(ex) => ((x - ex) / 7) ** 2 + ((y - eyeY - 6) / 13) ** 2 <= 1,
		);
	const solid = (x: number, y: number) => inside(x, y) || ear(x, y);
	for (let y = top - 1; y <= bottom; y++)
		for (let x = Math.floor(cx - half - 12); x < cx + half + 12; x++) {
			if (!solid(x, y)) {
				if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))
					rect(x, y, 1, 1, BLACK);
				continue;
			}
			const across = (x + 0.5 - cx) / Math.max(halfAt(y), 1);
			const check = (x + y) % 2 === 0;
			let colour: string = FACE.mid;
			if (across < -0.45 || (across < -0.3 && check)) colour = FACE.light;
			if (across > 0.62 || (across > 0.48 && check)) colour = FACE.shade;
			if (across > 0.86) colour = FACE.deep;
			if (ear(x, y) && !inside(x, y)) colour = (x + y) % 3 ? FACE.shade : FACE.deep;
			// The sideburns: on the edge of his face where it meets each ear, from the top of the ear
			// down, speckled brown and brownish grey with some skin through them.
			const edge = halfAt(y + 0.5);
			const near = Math.min(x + 0.5 - (cx - edge), cx + edge - (x + 0.5));
			const speck = (((x * 73856093) ^ (y * 19349663)) >>> 0) % 100;
			if (inside(x, y) && y >= eyeY - 8 && near < 5)
				colour = speck < 50 ? '#5c3f30' : speck < 88 ? '#6e6058' : colour;
			rect(x, y, 1, 1, colour);
		}
	// The shine on top: a wide glow, a bright streak, and a twinkle.
	const sx = cx - half * 0.3;
	const sy = top + 16;
	for (let y = -7; y <= 7; y++)
		for (let x = -18; x <= 18; x++)
			if ((x / 18) ** 2 + (y / 7) ** 2 <= 1) rect(sx + x, sy + y, 1, 1, '#fbd9c2');
	for (let y = -4; y <= 4; y++)
		for (let x = -12; x <= 12; x++)
			if ((x / 12) ** 2 + (y / 4) ** 2 <= 1) rect(sx + x, sy + y, 1, 1, '#fff0e4');
	rect(sx - 9, sy - 2, 13, 2, WHITE);
	rect(sx + 6, sy, 3, 2, WHITE);
	rect(sx + 22, sy - 3, 4, 2, '#fff0e4');
	rect(sx - 17, sy - 8, 9, 1, WHITE);
	rect(sx - 13, sy - 12, 1, 9, WHITE);
	rect(sx - 14, sy - 9, 3, 3, WHITE);
	// Light along the top of his head, on his left.
	for (let y = top + 6; y < top + half * 0.9; y++)
		rect(Math.ceil(cx - halfAt(y + 0.5)) + 1, y, 2, 1, '#fbd9c2');
	// Brows, thick, raised in the middle.
	for (const [from, to, rising] of [
		[cx - 40, cx - 8, true],
		[cx + 8, cx + 40, false],
	] as const)
		for (let x = from; x <= to; x++) {
			const part = (x - from) / (to - from);
			const lift = Math.round(
				Math.sin(Math.PI * (rising ? part * 0.8 + 0.1 : 0.9 - part * 0.8)) * 4,
			);
			rect(x, eyeY - 13 - lift, 1, 4, '#3b2519');
		}
	// Eyes, up and to his left: the whites, a brown iris up in the corner, a glint, a fold under.
	for (const ex of [cx - 24, cx + 24]) {
		for (let y = -5; y <= 5; y++)
			for (let x = -10; x <= 10; x++)
				if ((x / 10) ** 2 + (y / 5) ** 2 <= 1) rect(ex + x, eyeY + y, 1, 1, WHITE);
		for (let x = -10; x <= 10; x++) {
			const y = Math.round(-5 * Math.sqrt(Math.max(0, 1 - (x / 10) ** 2)));
			rect(ex + x, eyeY + y - 1, 1, 2, BLACK);
		}
		rect(ex - 9, eyeY + 4, 18, 1, FACE.deep);
		rect(ex + 1, eyeY - 4, 7, 7, '#6b4426');
		rect(ex + 3, eyeY - 3, 3, 4, '#1a0f08');
		rect(ex + 4, eyeY - 4, 1, 1, WHITE);
		rect(ex - 8, eyeY + 8, 15, 1, FACE.shade);
	}
	// The top of his nose, lit on its left.
	for (let y = eyeY + 4; y < bottom; y++) {
		const wide = 3 + Math.round(((y - eyeY) / 26) * 9);
		rect(cx - wide + 2, y, 2, 1, FACE.light);
		rect(cx + wide - 2, y, 2, 1, FACE.shade);
	}
}

/**
 * The wave that goes out from him as he becomes a Principal and everything stops (the owner's
 * pick: icy, "a little bit pyrotechnical"): a flash where he stands, then three rings, broken up so
 * they sparkle, and sparks flying out past them. `part` is how far it has gone, 0 to 1.
 */
export function debugWave(rect: Rect, cx: number, cy: number, part: number) {
	const r = 12 + part * 150;
	if (part < 0.3)
		for (let y = -14; y <= 14; y++)
			for (let x = -14; x <= 14; x++) {
				const d = Math.hypot(x, y) / (14 * (1 - part * 2));
				if (d <= 1) rect(cx + x, cy + y, 1, 1, d < 0.5 ? WHITE : '#bfefff');
			}
	for (const [k, colour, thick] of [
		[1, WHITE, 3],
		[0.92, '#9fe6ff', 2],
		[0.7, '#4fa8d0', 1],
	] as const)
		for (let a = 0; a < 360; a += 1.5) {
			if ((a * 7 + Math.round(part * 40)) % 11 === 0) continue;
			const t = (a * Math.PI) / 180;
			rect(cx + Math.cos(t) * r * k, cy + Math.sin(t) * r * k * 0.75, thick, thick, colour);
		}
	for (let spark = 0; spark < 28; spark++) {
		const t = (spark / 28) * Math.PI * 2 + (spark % 3) * 0.05;
		const from = r * (0.95 + (spark % 4) * 0.04);
		const to = from + 8 + (spark % 5) * 3 * (1 - part);
		const colour = spark % 3 === 0 ? '#ffee88' : spark % 3 === 1 ? WHITE : '#bfefff';
		for (let d = from; d < to; d += 1.5)
			rect(cx + Math.cos(t) * d, cy + Math.sin(t) * d * 0.75, 2, 1, colour);
		rect(cx + Math.cos(t) * (to + 4), cy + Math.sin(t) * (to + 4) * 0.75, 1, 1, WHITE);
	}
}

/** What the sky and the enemies go while he debugs: cold, and dim. */
export const DEBUG_DIM = '#1a2a55';

/**
 * The banner across the top while he debugs, in the middle of a picture `width` wide, and under its
 * words a red bar, `part` of it left (owner: "a small bar, similar to the one that we use for
 * notifications").
 */
export function debugBanner(rect: Rect, width: number, text: string, part: number) {
	const full = widthOf(text);
	const left = Math.round(width / 2 - full / 2);
	rect(left - 7, 21, full + 14, 17, BLACK);
	rect(left - 6, 22, full + 12, 15, '#ffffcc');
	write(rect, text, left, 25, '#333333');
	rect(left - 4, 32, full + 8, 3, '#d8d8b0');
	rect(left - 4, 32, Math.round((full + 8) * part), 3, '#e02020');
}

/** The words that float up over his head, by what he has just got. */
export const CHEER_COLOUR = {
	up: '#99ccff',
	senior: '#ffcc33',
	principal: '#ffcc33',
	sudo: WHITE,
} as const;

/** A breakpoint: a red dot, outlined, with a glint. Over an enemy's name while he debugs. */
export function breakpoint(rect: Rect, cx: number, cy: number) {
	for (let y = -5; y <= 5; y++)
		for (let x = -5; x <= 5; x++) {
			const d = Math.hypot(x, y);
			if (d <= 5) rect(cx + x, cy + y, 1, 1, d > 4 ? BLACK : '#e02020');
		}
	rect(cx - 2, cy - 3, 2, 1, '#ff9999');
}

/**
 * Where one of Kubernetes's containers is about to drop from: a small portal in the air, an oval
 * in its blue, opening (`part` 0 to 1) with sparks going round it. `cx`, `cy` its middle.
 */
export function portal(rect: Rect, cx: number, cy: number, part: number, tick: number) {
	const wide = 3 + Math.round(part * 11);
	const high = 1 + Math.round(part * 4);
	for (let y = -high; y <= high; y++)
		for (let x = -wide; x <= wide; x++) {
			const d = (x / wide) ** 2 + (y / high) ** 2;
			if (d > 1) continue;
			rect(cx + x, cy + y, 1, 1, d > 0.6 ? '#326ce5' : d > 0.25 ? '#9fc3ff' : '#0b1a3a');
		}
	for (let spark = 0; spark < 4; spark++) {
		const angle = tick / 6 + (spark * Math.PI) / 2;
		rect(cx + Math.cos(angle) * (wide + 2), cy + Math.sin(angle) * (high + 2), 1, 1, WHITE);
	}
}
