import { useEffect, useRef } from 'react';
import { copy } from '../content/copy';
import { power } from '../os/power';

/** Any key or tap restarts the machine. */
export function BlueScreen({ code, culprit }: { code: string; culprit: string }) {
	const ref = useRef<HTMLDivElement>(null);

	useEffect(() => {
		ref.current?.focus();
		const restart = () => power.restart();
		// Ignore the key or click that caused the crash; react to the next one.
		const timer = setTimeout(() => {
			addEventListener('keydown', restart, { once: true });
			addEventListener('pointerdown', restart, { once: true });
		}, 400);
		return () => {
			clearTimeout(timer);
			removeEventListener('keydown', restart);
			removeEventListener('pointerdown', restart);
		};
	}, []);

	return (
		<div
			ref={ref}
			className="bsod"
			role="alertdialog"
			aria-labelledby="bsod-title"
			aria-describedby="bsod-body"
			tabIndex={-1}
		>
			<div className="bsod__body">
				<h2 id="bsod-title" className="bsod__title">
					{copy.bsod.title}
				</h2>
				<div id="bsod-body" className="flow">
					<p>{copy.bsod.exception(code)}</p>
					<p>{copy.bsod.cause(culprit)}</p>
					<ul>
						{copy.bsod.options.map((option) => (
							<li key={option}>* {option}</li>
						))}
					</ul>
					<p className="bsod__prompt">
						{copy.bsod.prompt}
						<span className="bsod__cursor" aria-hidden="true">
							_
						</span>
					</p>
				</div>
			</div>
		</div>
	);
}
