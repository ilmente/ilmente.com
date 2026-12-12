// resume.doc: the CV rendered from src/content/cv.ts (docs/adr/0008).
import { useEffect, useState } from 'react';
import type { ContentProps } from '../os/fs';
import { copy } from './copy';
import { cv, years } from './cv';

interface Contact {
	phone: string | null;
	email: string | null;
}

/** /resume?phone=…&email=… adds contact details for one shared link; they are never stored. */
const contactFrom = (search: string): Contact => {
	const params = new URLSearchParams(search);
	return { phone: params.get('phone'), email: params.get('email') };
};

const hostOf = (url: string) => url.replace(/^https?:\/\/(www\.)?/, '');

export default function Resume({ search }: ContentProps) {
	// Read in the browser only, so the pre-built page never contains anyone's phone number.
	const [contact, setContact] = useState<Contact>({ phone: null, email: null });
	useEffect(() => setContact(contactFrom(search)), [search]);

	return (
		<div className="cv">
			<header className="cv__header">
				<h1>{cv.name}</h1>
				<p className="cv__label">{cv.label}</p>
			</header>

			<div className="cv__grid">
				<aside className="cv__aside flow">
					<section className="flow">
						<h2>{copy.cv.contact}</h2>
						<ul className="cv__list">
							<li>📍 {cv.location.note}</li>
							{contact.phone && (
								<li>
									📱 <a href={`tel:${contact.phone}`}>{contact.phone}</a>
								</li>
							)}
							{contact.email && (
								<li>
									📫 <a href={`mailto:${contact.email}`}>{contact.email}</a>
								</li>
							)}
							<li>
								🌍 <a href={cv.url}>{hostOf(cv.url)}</a>
							</li>
							{cv.profiles.map((profile) => (
								<li key={profile.network}>
									🔗 <a href={profile.url}>{hostOf(profile.url)}</a>
								</li>
							))}
						</ul>
					</section>

					<section className="flow">
						<h2>{copy.cv.feelings}</h2>
						{cv.skills.map((group) => (
							<p key={group.name}>
								<strong>{group.name}</strong> {group.keywords.join(', ')}.
							</p>
						))}
					</section>

					<section className="flow">
						<h2>{copy.cv.expertise}</h2>
						<ul className="cv__list cv__list--bullets">
							{cv.expertise.map((item) => (
								<li key={item}>{item}</li>
							))}
						</ul>
					</section>

					<section className="flow">
						<h2>{copy.cv.education}</h2>
						{cv.education.map((school) => (
							<p key={school.institution}>
								<strong>
									{school.studyType} in {school.area}
								</strong>
								<br />
								<em>{school.institution}</em>, {school.end}.
							</p>
						))}
						<h3>{copy.cv.languages}</h3>
						<p>{cv.languages.map((lang) => `${lang.fluency} ${lang.language}`).join(', ')}.</p>
					</section>

					<section className="flow">
						<h2>{copy.cv.iAmA}</h2>
						<ul className="cv__list cv__list--bullets">
							{cv.iAmA.map((item) => (
								<li key={item}>{item}</li>
							))}
						</ul>
					</section>
				</aside>

				<div className="cv__main flow">
					<section className="flow">
						<h2>{copy.cv.hi}</h2>
						{cv.summary.map((paragraph) => (
							<p key={paragraph}>{paragraph}</p>
						))}
						<p className="cv__note">{cv.summaryNote}</p>
					</section>

					<section className="flow">
						<h2>{copy.cv.experience}</h2>
						{cv.work.map((job) => (
							<article key={`${job.company}-${job.start}`} className="cv__job">
								<h3>{job.position}</h3>
								<p className="cv__meta">
									<time>{years(job)}</time>,{' '}
									{'url' in job ? <a href={job.url}>{job.company}</a> : job.company} @{' '}
									{job.location}
								</p>
								<p>{job.summary}</p>
								<p className="cv__tags">{job.tags.map((tag) => `#${tag}`).join(' ')}</p>
							</article>
						))}
					</section>
				</div>
			</div>

			<footer className="cv__printed">{copy.cv.printedFrom}</footer>
		</div>
	);
}
