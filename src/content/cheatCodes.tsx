// cheat-codes.txt in each game's folder in Programs: its codes, every one a link that opens the game with it
// (docs/adr/0018, docs/adr/0009). Each link is written as its address from the site's root.
import type { MouseEvent, ReactNode } from 'react';
import { PLACES } from '../game/super/map';
import { levels } from '../game/super/rooms';
import { ADDRESS, type Cheat, CODES } from '../game/thrust/cheats';
import { byId } from '../os/fs';
import { useOs } from '../os/os';
import { copy } from './copy';

const text = copy.cheatCodes;

/** Where a game lives: its window's address. */
const home = (id: string) => byId(id)?.path ?? '/';

/**
 * A link to one of the site's own addresses: it opens there, in its window. With Ctrl, Shift or
 * the middle button it is an ordinary link, and the browser does as it is asked.
 */
function Visit({ to, children }: { to: string; children?: ReactNode }) {
	const os = useOs();
	const follow = (event: MouseEvent<HTMLAnchorElement>) => {
		if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
			return;
		event.preventDefault();
		os.visit(to);
	};
	return (
		<a href={to} onClick={follow}>
			{children ?? to}
		</a>
	);
}

/** One code: its link on a line of its own, what it does on the line under it. */
function Code({ to, children }: { to: string; children: ReactNode }) {
	return (
		<div className="cheats__code">
			<dt>
				<Visit to={to} />
			</dt>
			<dd>{children}</dd>
		</div>
	);
}

/** Super Ale: where each level can be started, by the name of the place. */
export function SuperAleCheats() {
	const game = home('super-ale');
	const { places, premium } = text.superAle;
	const names = copy.superAle.map.places;
	return (
		<>
			<p>{text.superAle.intro}</p>
			<p>{text.superAle.how}</p>
			{levels.map(({ level }) => {
				const place = PLACES.find((one) => one.level === level.id);
				// Left to right, as he would get there.
				const codes = [...level.floors].sort(([, a], [, b]) => a.x - b.x).map(([name]) => name);
				return (
					<section key={level.id}>
						<p>
							<strong>{place ? names[place.id].name : level.id}</strong>
						</p>
						<dl className="cheats">
							{codes.map((name) => {
								const to = `${game}?floor=${name}`;
								return (
									<Code key={name} to={to}>
										{places[name as keyof typeof places]} ·{' '}
										<Visit to={`${to}&premium`}>{premium}</Visit>
									</Code>
								);
							})}
						</dl>
					</section>
				);
			})}
			<p>
				<strong>{text.superAle.premiumHeading}</strong>
			</p>
			<dl className="cheats">
				<Code to={`${game}?premium`}>{text.superAle.premiumLine}</Code>
			</dl>
			<p>{text.superAle.outro.join(' ')}</p>
		</>
	);
}

/** Thrust Issues: its two cheats, each by its address and by the word to type. */
export function ThrustIssuesCheats() {
	const game = home('thrust-issues');
	const cheats = Object.keys(CODES) as Cheat[];
	return (
		<>
			<p>{text.thrustIssues.intro}</p>
			{cheats.map((cheat) => (
				<section key={cheat}>
					<p>
						<strong>{CODES[cheat]}</strong>
					</p>
					<dl className="cheats">
						<Code to={`${game}?${ADDRESS[cheat]}`}>{text.thrustIssues.cheats[cheat]}</Code>
					</dl>
				</section>
			))}
			<p>
				<strong>{text.thrustIssues.bothHeading}</strong>
			</p>
			<dl className="cheats">
				<Code to={`${game}?${cheats.map((cheat) => ADDRESS[cheat]).join('&')}`}>
					{text.thrustIssues.both}
				</Code>
			</dl>
			<p>{text.thrustIssues.outro.join(' ')}</p>
		</>
	);
}
