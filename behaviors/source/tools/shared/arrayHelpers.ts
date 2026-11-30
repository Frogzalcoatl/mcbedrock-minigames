export function arrRemoveSwapByIndex<T>(arr: T[], i: number): boolean {
	if (i < 0 || i >= arr.length) {
		return false;
	}
	if (i < arr.length - 1) {
		arr.copyWithin(i, arr.length - 1);
	}
	arr.pop();
	return false;
}

export function arrRemoveSwap<T>(arr: T[], val: T): boolean {
	return arrRemoveSwapByIndex(arr, arr.indexOf(val));
}

// Removes first index at which callback returns true
// Returns removed value or undefined if no value was removed
export function arrRemoveSwapByCallback<T>(
	arr: T[],
	callback: (current: T) => boolean,
): T | undefined {
	for (const [i, current] of arr.entries()) {
		if (callback(current)) {
			arrRemoveSwapByIndex(arr, i);
			return current;
		}
	}
	return undefined;
}
