// Placeholder until the CV is rewritten as data (docs/adr/0008-cv-single-source-ai-and-print.md).
import { copy, SITE } from './copy';

export default function Resume() {
	return (
		<>
			<h1>{SITE.author}</h1>
			<p>{copy.resumePending}</p>
			<p>
				Meanwhile: <a href="https://www.linkedin.com/in/ilmente/">linkedin.com/in/ilmente</a>
			</p>
		</>
	);
}
