// A small code colourer for Notepad, in the spirit of old editors: comments, strings, keywords and
// numbers, nothing more. A few patterns per language, no library (docs/adr/0017).

export type TokenKind = 'comment' | 'string' | 'keyword' | 'number';
export interface Token {
	text: string;
	kind?: TokenKind;
}
export type Language = 'code' | 'css' | 'json' | 'markdown' | 'xml';

const KEYWORDS =
	'as|async|await|break|case|catch|class|const|continue|default|else|export|extends|false|for|from|function|if|import|in|interface|keyof|let|new|null|of|readonly|return|satisfies|switch|this|throw|true|try|type|typeof|undefined|var|void|while';

/** For each language, patterns tried left to right at every position; the first match wins. */
const RULES: Record<Language, readonly [TokenKind, RegExp][]> = {
	code: [
		['comment', /\/\/[^\n]*|\/\*[\s\S]*?\*\//y],
		['string', /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/y],
		['keyword', new RegExp(`\\b(?:${KEYWORDS})\\b`, 'y')],
		['number', /\b(?:0x[\da-f]+|\d[\d_]*(?:\.\d+)?)\b/iy],
	],
	css: [
		['comment', /\/\*[\s\S]*?\*\//y],
		['string', /'[^'\n]*'|"[^"\n]*"/y],
		['keyword', /@[\w-]+|--[\w-]+|(?<=^|[{;]\s*)[a-z-]+(?=\s*:)/my],
		['number', /#[\da-f]{3,8}\b|-?\b\d*\.?\d+(?:px|rem|em|%|s|ms|vw|vh|deg)?\b/iy],
	],
	json: [
		['string', /"(?:\\.|[^"\\])*"/y],
		['keyword', /\b(?:true|false|null)\b/y],
		['number', /-?\b\d+(?:\.\d+)?(?:e[+-]?\d+)?\b/iy],
	],
	markdown: [
		['keyword', /^#{1,6} [^\n]*/my],
		['string', /`[^`\n]+`/y],
		['comment', /\[[^\]\n]+\]\([^)\n]+\)/y],
		['number', /^\s*(?:[-*]|\d+\.) /my],
	],
	xml: [
		['comment', /<!--[\s\S]*?-->/y],
		['keyword', /<\/?[\w:-]+|\/?>/y],
		['string', /"[^"]*"/y],
	],
};

/** Which colours a file gets, from its name; `undefined` for plain text. */
export function languageOf(name: string): Language | undefined {
	const ext = name.slice(name.lastIndexOf('.') + 1).toLowerCase();
	if (ext === 'ts' || ext === 'tsx') return 'code';
	if (ext === 'css') return 'css';
	if (ext === 'json') return 'json';
	if (ext === 'md') return 'markdown';
	if (ext === 'xml') return 'xml';
	return undefined;
}

/** Splits text into coloured and plain runs. Joined back together, the runs are the text exactly. */
export function highlight(text: string, language: Language): Token[] {
	const rules = RULES[language];
	const tokens: Token[] = [];
	let plain = '';
	let at = 0;
	while (at < text.length) {
		let matched: Token | undefined;
		for (const [kind, pattern] of rules) {
			pattern.lastIndex = at;
			const match = pattern.exec(text);
			if (match && match[0].length > 0) {
				matched = { text: match[0], kind };
				break;
			}
		}
		if (matched) {
			if (plain) tokens.push({ text: plain });
			plain = '';
			tokens.push(matched);
			at += matched.text.length;
		} else {
			plain += text[at];
			at++;
		}
	}
	if (plain) tokens.push({ text: plain });
	return tokens;
}
