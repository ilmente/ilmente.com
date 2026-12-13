// Any text, shown in Notepad as it is: line breaks kept, and code coloured by its kind of file
// (src/os/highlight.ts). docs/adr/0017
import type { ComponentType } from 'react';
import type { ContentProps } from './fs';
import { highlight, languageOf } from './highlight';

export const textFile =
	(name: string, load: () => string | Promise<string>) =>
	async (): Promise<{ default: ComponentType<ContentProps> }> => {
		const text = await load();
		const language = languageOf(name);
		const tokens = language ? highlight(text, language) : [{ text }];
		return {
			default: () => (
				<pre className="notepad__plain">
					{tokens.map((token, i) =>
						token.kind ? (
							// The runs never move or change, so their place is a fine key.
							<span key={i} className={`code--${token.kind}`}>
								{token.text}
							</span>
						) : (
							token.text
						),
					)}
				</pre>
			),
		};
	};
