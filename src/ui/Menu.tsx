import {
	type KeyboardEvent,
	type ReactNode,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from 'react';
import { Glyph, Icon, type IconName } from './Icon';

export type MenuEntry =
	| 'separator'
	| {
			label: string;
			icon?: IconName;
			disabled?: boolean;
			onSelect?: () => void;
			items?: MenuEntry[];
	  };

interface Props {
	items: MenuEntry[];
	label: string;
	/** Called after an item runs, or on Escape: whoever owns the menu closes it. */
	onDone: () => void;
	/** Focus the first item on mount (opened from the keyboard or by a click). */
	autoFocus?: boolean;
	/** Arrow Left inside a submenu: back to the parent item. */
	onBack?: () => void;
}

/** A submenu panel; flips left or up when it would leave the screen, like the old ones did. */
function Submenu({ children }: { children: ReactNode }) {
	const ref = useRef<HTMLDivElement>(null);
	const [flip, setFlip] = useState({ left: false, up: false });
	useLayoutEffect(() => {
		const rect = ref.current?.getBoundingClientRect();
		if (!rect) return;
		setFlip({ left: rect.right > innerWidth, up: rect.bottom > innerHeight });
	}, []);
	const classes = [
		'menu__sub',
		'panel',
		flip.left && 'menu__sub--left',
		flip.up && 'menu__sub--up',
	];
	return (
		<div ref={ref} className={classes.filter(Boolean).join(' ')}>
			{children}
		</div>
	);
}

/**
 * Every menu on the desktop: the Start menu, right-click menus, their submenus (docs/adr/0013).
 * Mouse: hover opens submenus, click runs. Keyboard: arrows move, Right/Left in and out, Enter runs.
 */
export function Menu({ items, label, onDone, autoFocus = false, onBack }: Props) {
	const [open, setOpen] = useState<{ index: number; focus: boolean } | null>(null);
	const list = useRef<HTMLDivElement>(null);
	const buttons = () =>
		Array.from(
			list.current?.querySelectorAll<HTMLButtonElement>(':scope > div > button:not(:disabled)') ??
				[],
		);

	useEffect(() => {
		if (autoFocus) buttons()[0]?.focus();
	}, [autoFocus]);

	const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
		const all = buttons();
		const current = all.indexOf(document.activeElement as HTMLButtonElement);
		if (current === -1) return; // focus is in a submenu: it handles its own keys
		const move = (index: number) => all[(index + all.length) % all.length]?.focus();
		const index = Number(all[current]?.dataset.index);
		const entry = items[index];
		switch (event.key) {
			case 'ArrowDown':
				move(current + 1);
				break;
			case 'ArrowUp':
				move(current - 1);
				break;
			case 'Home':
				move(0);
				break;
			case 'End':
				move(-1);
				break;
			case 'ArrowRight':
				if (entry !== 'separator' && entry?.items) setOpen({ index, focus: true });
				break;
			case 'ArrowLeft':
				if (!onBack) return;
				onBack();
				break;
			case 'Escape':
				onDone();
				break;
			default:
				return;
		}
		event.preventDefault();
		event.stopPropagation();
	};

	return (
		<div ref={list} className="menu" role="menu" aria-label={label} onKeyDown={onKeyDown}>
			{items.map((entry, index) => {
				if (entry === 'separator') {
					return <hr key={`separator-${index}`} className="menu__separator" />;
				}
				const isOpen = open?.index === index;
				const hasItems = Boolean(entry.items);
				return (
					<div
						key={entry.label}
						className="menu__entry"
						role="none"
						onPointerEnter={() =>
							setOpen(hasItems && !entry.disabled ? { index, focus: false } : null)
						}
					>
						<button
							type="button"
							role="menuitem"
							className="menu__item"
							data-index={index}
							disabled={entry.disabled}
							aria-haspopup={hasItems ? 'menu' : undefined}
							aria-expanded={hasItems ? isOpen : undefined}
							onClick={(event) => {
								if (hasItems) return setOpen({ index, focus: event.detail === 0 || !isOpen });
								entry.onSelect?.();
								onDone();
							}}
						>
							<span className="menu__icon">{entry.icon && <Icon id={entry.icon} size={24} />}</span>
							<span className="menu__label">{entry.label}</span>
							{hasItems && <Glyph id="submenu" />}
						</button>
						{isOpen && entry.items && (
							<Submenu>
								<Menu
									items={entry.items}
									label={entry.label}
									onDone={onDone}
									autoFocus={open.focus}
									onBack={() => {
										setOpen(null);
										list.current
											?.querySelector<HTMLButtonElement>(`[data-index="${index}"]`)
											?.focus();
									}}
								/>
							</Submenu>
						)}
					</div>
				);
			})}
		</div>
	);
}
