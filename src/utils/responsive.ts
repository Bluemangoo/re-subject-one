import { customRef } from "vue";

export function refRawField<T>(getter: () => T, setter: (value: T) => void) {
    return customRef((track, trigger) => ({
        get() {
            track();
            return getter();
        },
        set(newValue: T) {
            setter(newValue);
            trigger();
        },
    }));
}
