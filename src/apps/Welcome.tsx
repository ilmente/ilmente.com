// The Welcome window on a first visit: who this is, where to start, and a tip (docs/adr/0015).
import { useState } from 'react';
import { copy } from '../content/copy';
import { byId } from '../os/fs';
import { useOs } from '../os/os';
import { KEYS, save } from '../os/storage';
import type { Win } from '../os/wm';
import { Button } from '../ui/Button';
import { Checkbox } from '../ui/Checkbox';
import { Icon } from '../ui/Icon';

const { tips } = copy.welcome;

export function Welcome({ win }: { win: Win }) {
	const os = useOs();
	// Each visit starts on a different tip.
	const [tip, setTip] = useState(() => Math.floor(Math.random() * tips.length));
	const [again, setAgain] = useState(true);
	const about = byId('about');

	// Saved as soon as it changes: untick, reload, and the window is gone for good.
	const remember = (show: boolean) => {
		setAgain(show);
		save(KEYS.welcome, show ? undefined : 'off');
	};

	return (
		<div className="welcome stack">
			<div className="welcome__main">
				<div className="welcome__text flow">
					<h3 className="welcome__heading">
						{copy.welcome.heading} <b>{copy.welcome.name}</b>
						{copy.welcome.domain}
					</h3>
					<div className="welcome__tip field">
						<Icon id="logo" size="large" />
						<div className="flow">
							<p>
								<strong>{copy.welcome.didYouKnow}</strong>
							</p>
							<p aria-live="polite">{tips[tip]}</p>
						</div>
					</div>
					<p>{copy.welcome.intro}</p>
				</div>
				<div className="welcome__buttons">
					{about && (
						<Button variant="text" onClick={() => os.open(about)}>
							{copy.welcome.about}
						</Button>
					)}
					<Button variant="text" onClick={() => setTip((tip + 1) % tips.length)}>
						{copy.welcome.nextTip}
					</Button>
					<Button
						variant="text"
						className="welcome__close"
						onClick={() => os.close(win.id)}
						autoFocus
					>
						{copy.welcome.close}
					</Button>
				</div>
			</div>
			<Checkbox checked={again} onChange={remember}>
				{copy.welcome.again}
			</Checkbox>
		</div>
	);
}
