// The right-click menu of a file: the same wherever the file is shown, on the desktop or in a
// folder window. Places add their own entries (Empty Bin, Restore) after Open.
import { copy, type DialogCopy } from '../content/copy';
import { type FsNode, fileName, folderItems, kindOf } from '../os/fs';
import type { useOs } from '../os/os';
import type { MenuEntry } from './Menu';

type Os = ReturnType<typeof useOs>;

/** What trying to delete a file says: its own "Cannot delete", or the next "Access denied". */
const deleteDialog = (node: FsNode): DialogCopy =>
	(copy.cannotDelete as Record<string, DialogCopy>)[node.id] ?? copy.accessDenied();

/** Delete that only says no. The desktop has more drastic answers for some files (docs/adr/0014). */
export const refuseDelete = (os: Os) => (node: FsNode) =>
	os.alert(`delete-${node.id}`, () => deleteDialog(node));

interface Options {
	/** What Delete does; by default, it says no. */
	remove?: (node: FsNode) => void;
	/** Entries that belong to this place, shown after Open. */
	extra?: MenuEntry[];
}

export function fileMenu(node: FsNode, os: Os, options: Options = {}): MenuEntry[] {
	const { remove = refuseDelete(os), extra = [] } = options;
	return [
		{ label: copy.menu.open, icon: node.icon, onSelect: () => os.open(node) },
		...extra,
		'separator',
		{ label: copy.menu.delete, icon: 'bin', onSelect: () => remove(node) },
		{ label: copy.menu.rename, icon: 'pencil', disabled: true },
		'separator',
		{
			label: copy.menu.properties,
			icon: 'properties',
			onSelect: () =>
				os.alert(
					`properties-${node.id}`,
					() => copy.fileProperties(fileName(node), kindOf(node)),
					node.icon,
				),
		},
	];
}

/** On the Bin: empty it. Nothing is ever really deleted (docs/adr/0017). */
export const emptyBinEntry = (bin: FsNode, os: Os): MenuEntry => ({
	label: copy.menu.emptyBin,
	icon: 'bin',
	onSelect: () => os.alert('empty-bin', () => copy.emptyBinDialog(folderItems(bin).length), 'bin'),
});

/** On a file in the Bin: put it back. It would rather stay. */
export const restoreEntry = (node: FsNode, os: Os): MenuEntry => ({
	label: copy.menu.restore,
	icon: 'restart',
	onSelect: () => os.alert(`restore-${node.id}`, copy.cannotRestore(node.name)),
});
