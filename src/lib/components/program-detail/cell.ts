import type { WorkoutAutosave } from '../../state/workout-autosave.svelte';

// Native tab order and datalist behavior stay intact. Enter commits the current
// cell, Escape restores its value from focus, including another unsaved edit.
export function cell(save: WorkoutAutosave) {
	return (node: HTMLInputElement) => {
		let initial: string;
		let immediate = false;
		function focus() {
			initial = node.value;
		}
		function input() {
			save.editing();
		}
		function blur() {
			if (immediate) void save.flush();
			else save.change();
			immediate = false;
		}
		function keydown(event: KeyboardEvent) {
			if (event.isComposing || !['Enter', 'Escape'].includes(event.key)) return;
			event.preventDefault();
			immediate = event.key === 'Enter';
			if (!immediate) {
				node.value = initial;
				node.dispatchEvent(new Event('input', { bubbles: true }));
			}
			node.blur();
		}
		node.addEventListener('focus', focus);
		node.addEventListener('input', input);
		node.addEventListener('blur', blur);
		node.addEventListener('keydown', keydown);
		return () => {
			node.removeEventListener('focus', focus);
			node.removeEventListener('input', input);
			node.removeEventListener('blur', blur);
			node.removeEventListener('keydown', keydown);
		};
	};
}
