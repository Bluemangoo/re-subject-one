<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from "vue";
import IconCheck from "./icons/icon-check.vue";
import IconChevronDown from "./icons/icon-chevron-down.vue";

export interface SelectOption<T = string | number> {
    label: string;
    value: T;
    disabled?: boolean;
}

const props = withDefaults(
    defineProps<{
        options: SelectOption[];
        placeholder?: string;
        disabled?: boolean;
    }>(),
    {
        placeholder: "请选择",
        disabled: false,
    },
);

const model = defineModel<string | number | null>({ default: null });

const isOpen = ref(false);
const rootRef = ref<HTMLElement | null>(null);

const selectedOption = computed(() =>
    props.options.find((opt) => opt.value === model.value),
);

const toggle = () => {
    if (props.disabled) return;
    isOpen.value = !isOpen.value;
};

const select = (option: SelectOption) => {
    if (option.disabled) return;
    model.value = option.value;
    isOpen.value = false;
};

const onClickOutside = (e: MouseEvent) => {
    if (rootRef.value && !rootRef.value.contains(e.target as Node)) {
        isOpen.value = false;
    }
};

const onKeydown = (e: KeyboardEvent) => {
    if (e.key === "Escape") isOpen.value = false;
};

onMounted(() => {
    document.addEventListener("mousedown", onClickOutside);
    document.addEventListener("keydown", onKeydown);
});

onBeforeUnmount(() => {
    document.removeEventListener("mousedown", onClickOutside);
    document.removeEventListener("keydown", onKeydown);
});
</script>

<template>
    <div ref="rootRef" class="relative inline-block w-full min-w-36 text-sm">
        <!-- 触发按钮 -->
        <button
            type="button"
            :disabled="disabled"
            :aria-expanded="isOpen"
            @click="toggle"
            class="flex w-full items-center justify-between gap-2 rounded-lg border border-neutral-200 bg-apricot-97 text-apricot-60 px-3 py-2 text-left transition-colors hover:border-neutral-300 focus:border-neutral-400 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
        >
            <span
                :class="
                    selectedOption
                        ? 'truncate text-neutral-900 dark:text-neutral-100'
                        : 'truncate text-neutral-400 dark:text-neutral-500'
                "
            >
                {{ selectedOption ? selectedOption.label : placeholder }}
            </span>
            <icon-chevron-down
                class="size-4 shrink-0 text-neutral-400 transition-transform duration-150"
                :class="{ 'rotate-180': isOpen }"
            />
        </button>

        <!-- 下拉面板 -->
        <Transition
            enter-active-class="transition duration-120 ease-out"
            enter-from-class="opacity-0 -translate-y-1"
            enter-to-class="opacity-100 translate-y-0"
            leave-active-class="transition duration-100 ease-in"
            leave-from-class="opacity-100 translate-y-0"
            leave-to-class="opacity-0 -translate-y-1"
        >
            <ul
                v-if="isOpen"
                role="listbox"
                class="absolute left-0 z-50 mt-1.5 max-h-60 w-full overflow-auto rounded-lg border border-neutral-200 bg-apricot-97 p-1 shadow-lg dark:border-neutral-700 dark:bg-neutral-900"
            >
                <li
                    v-for="option in options"
                    :key="option.value"
                    role="option"
                    :aria-selected="option.value === model"
                    @click="select(option)"
                    :class="[
                        'flex cursor-pointer items-center justify-between gap-2 rounded-md px-2.5 py-1.5 transition-colors',
                        option.disabled
                            ? 'cursor-not-allowed opacity-40'
                            : 'hover:bg-neutral-100 dark:hover:bg-neutral-800',
                        option.value === model
                            ? 'font-medium text-neutral-900 dark:text-white'
                            : 'text-neutral-700 dark:text-neutral-300',
                    ]"
                >
                    <span class="truncate">{{ option.label }}</span>
                    <icon-check
                        v-if="option.value === model"
                        class="size-4 shrink-0 text-neutral-900 dark:text-white"
                    />
                </li>
            </ul>
        </Transition>
    </div>
</template>
