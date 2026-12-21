export type DragKind = 'block' | 'week' | 'workout' | `exercise:${number}`;
export type Order = {
	kind: DragKind;
	parent: number;
	index: number;
	length: number;
	disabled?: boolean;
	move: (from: number, to: number) => void;
};

export function startDrag(event: DragEvent, { kind, index, parent }: Order) {
	if (!event.dataTransfer) return;
	event.dataTransfer.effectAllowed = 'move';
	event.dataTransfer.setData('progit/' + kind, JSON.stringify({ parent, index }));
}

// Only the matching level accepts the drag. Verify the parent again on drop.
export function dropTarget(order: Order) {
	return (node: HTMLElement) => {
		function accepts(event: DragEvent) {
			return !order.disabled && event.dataTransfer?.types.includes('progit/' + order.kind);
		}
		function over(event: DragEvent) {
			if (!accepts(event)) return;
			event.preventDefault();
			event.stopPropagation();
			node.classList.add('over');
		}
		function clear() {
			node.classList.remove('over');
		}
		function drop(event: DragEvent) {
			clear();
			if (!accepts(event)) return;
			event.preventDefault();
			event.stopPropagation();
			const data = event.dataTransfer!.getData('progit/' + order.kind);
			let source;
			try {
				source = JSON.parse(data);
			} catch {
				return;
			}
			const from = source?.index;
			if (
				source?.parent === order.parent &&
				Number.isInteger(from) &&
				from >= 0 &&
				from < order.length &&
				from !== order.index
			)
				order.move(from, order.index);
		}
		node.addEventListener('dragover', over);
		node.addEventListener('dragleave', clear);
		node.addEventListener('drop', drop);
		return () => {
			node.removeEventListener('dragover', over);
			node.removeEventListener('dragleave', clear);
			node.removeEventListener('drop', drop);
		};
	};
}
