// The CV, as data: the one source for resume.doc, print, resume.json, resume.md, llms.txt and
// the JSON-LD (docs/adr/0008-cv-single-source-ai-and-print.md).
// Facts stay plain; the jokes live in `aside` and `tags` only (docs/adr/0012-humour.md).
// Phone and email are never stored here: /resume?phone=…&email=… adds them for one link.

export interface Job {
	position: string;
	company: string;
	url?: string;
	location: string;
	/** Years, as written on the CV. `end` missing means "today". */
	start: number;
	end?: number;
	summary: string;
	tags: readonly string[];
}

export const cv = {
	name: 'Alessandro Bellini',
	label: 'Software Architect',
	location: { city: 'Berlin', countryCode: 'DE', note: 'Berlin, or remotely' },
	url: 'https://ilmente.com',
	profiles: [
		{ network: 'LinkedIn', username: 'ilmente', url: 'https://www.linkedin.com/in/ilmente' },
		{ network: 'GitHub', username: 'ilmente', url: 'https://github.com/ilmente' },
	],
	summary: [
		"I'm a frontend enthusiast, a proper geek. I do enjoy coding.",
		'In recent years I have focused on architecture: first for e-commerce platforms, now for a fintech trading platform. I love data flow and state management, when thoroughly thought through; functional and smooth UIs; solid testing, especially when it is easy to maintain.',
		'Slowly, I moved away from an exclusively hands-on approach and got more and more involved with product development. That was made possible by investing time in building cohesive teams where everyone, me included, had the time and opportunity to grow as a professional*, which built trust and delegation.',
	],
	summaryNote:
		'* Sourceability even supported me in creating a programme where the team read and presented one book a month, during working hours. Getting paid to learn: how cool is that?',
	work: [
		{
			position: 'Software Architect',
			company: 'Smartbroker AG',
			url: 'https://www.smartbroker.de',
			location: 'Berlin, DE',
			start: 2024,
			summary:
				'Software architecture for Smartbroker+, an online broker. I keep a regulated trading platform fast, reliable and maintainable. Financial advice not included.',
			tags: ['fintech', 'architecture', 'nofinancialadvice'],
		},
		{
			position: 'Co-Founder, Chief Clock Architect',
			company: 'hTime.io',
			url: 'https://hTime.io',
			location: 'remotely, mostly Berlin, DE',
			start: 2022,
			end: 2025,
			summary:
				'As Chief Clock Architect (read "developer") I designed, built and maintained the code behind hTime.io.',
			tags: ['sidehustle', 'everybodyisacofoundertoday', 'typescript', 'react', 'nextjs'],
		},
		{
			position: 'Lead Frontend Architect',
			company: 'Sourceability',
			url: 'https://sourcengine.com',
			location: 'remotely, mostly Berlin, DE',
			start: 2019,
			end: 2023,
			summary:
				'I (re)designed the frontend architecture and maintained sourcengine.com, a B2B e-commerce platform, and other internal projects. A highlight was co-designing a BDD-inspired end-to-end testing suite with Cypress and Cucumber, with a small, amazing team of engineers and designers.',
			tags: ['dreamteam', 'typescript', 'vue', 'pinia', 'cypress', 'cucumber', 'bdd'],
		},
		{
			position: 'Frontend Architect',
			company: 'Spryker',
			location: 'Berlin, DE',
			start: 2015,
			end: 2019,
			summary:
				"I started as a developer in the core team and grew into the architect role in 2018, responsible for Spryker OS's vast and highly modular frontend architecture and for tailored solutions for customers.",
			tags: [
				'typescript',
				'webcomponents',
				'reactdeepdive',
				'webpack',
				'cleancode',
				'backtobasics',
			],
		},
		{
			position: 'Frontend Developer',
			company: 'Lutech Mobile',
			location: 'Milano, IT',
			start: 2013,
			end: 2015,
			summary:
				'In this mobile-focused agency I was the lead developer of a small team, building cross-platform and hybrid applications.',
			tags: [
				'jquerydays',
				'angularone',
				'cordova',
				'worklight',
				'ios',
				'android',
				'evenwindowsmobile',
			],
		},
		{
			position: 'Fullstack Developer',
			company: 'Extra.it',
			location: 'Milano, IT',
			start: 2011,
			end: 2012,
			summary:
				"I started as a backend developer and soon switched to the frontend, building the interfaces of customers' .NET web applications.",
			tags: ['jquerydays', 'backbone', 'dotnet', 'frontendloveatfirstcode'],
		},
		{
			position: 'Freelancer, and more',
			company: 'Various',
			location: 'Pistoia, IT',
			start: 2006,
			end: 2010,
			summary:
				'Freelance web developer, graphic designer in a printing company, computer teacher in a private primary school, and tutor in adult education (web development fundamentals, WordPress theming).',
			tags: ['jquerydays', 'adobesuite', 'iloveteaching', 'jackofalltrades'],
		},
	] satisfies Job[],
	skills: [
		{
			name: 'In a strong and romantic relationship with',
			keywords: [
				'HTML',
				'CSS (BEM, Sass, Less)',
				'JavaScript',
				'TypeScript',
				'React',
				'Vue',
				'Webpack',
				'Vite',
				'Cypress',
				'Jest',
				'Git',
			],
		},
		{
			name: 'Having an affair with',
			keywords: ['PWA', 'Svelte', 'Next.js', 'Functional Programming'],
		},
		{ name: 'Had a couple of dates with', keywords: ['RxJS', 'GraphQL', 'PHP'] },
	],
	expertise: [
		'All things frontend',
		'Software architecture design',
		'Product development',
		'Team leading and coaching',
		'Italian food and wine',
	],
	/** The "I am a…" list: the aside that keeps the CV human. */
	iAmA: [
		'frontend geek',
		'good mediator',
		'watch enthusiast',
		'backpack lover #weirdo',
		'photography amateur',
		'big-time traveller',
		'challenge accepter',
		'mediocre bass player',
		'out-of-tune singer',
		'uncoordinated dancer',
		'coffee maker',
		'hard worker #cliché',
		'team worker #cliché',
		'service worker',
	],
	education: [
		{
			studyType: 'Bachelor',
			area: 'Sociology',
			institution: 'Università degli Studi di Firenze',
			end: 2010,
		},
	],
	languages: [
		{ language: 'Italian', fluency: 'Native' },
		{ language: 'English', fluency: 'Fluent' },
	],
} as const;

export const years = (job: Job) => `${job.start}–${job.end ?? 'today'}`;
