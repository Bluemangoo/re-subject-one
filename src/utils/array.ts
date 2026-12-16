export function filterInPlace<T extends Array<unknown>>(
    arr: T,
    predicate: Parameters<T["filter"]>[0],
) {
    let writeIndex = 0;
    for (let i = 0; i < arr.length; i++) {
        if (predicate(arr[i], i, arr)) {
            arr[writeIndex++] = arr[i];
        }
    }
    arr.length = writeIndex;
}
