<script setup lang="ts">
import { watch, onBeforeUnmount } from "vue";

const props = withDefaults(
    defineProps<{
        title?: string;
        content?: string;
        confirmText?: string;
        cancelText?: string;
        danger?: boolean;
        loading?: boolean;
        autoClose?: boolean;
        closeOnMask?: boolean;
    }>(),
    {
        title: "确认操作",
        content: "",
        confirmText: "确定",
        cancelText: "取消",
        danger: false,
        loading: false,
        autoClose: true,
        closeOnMask: true,
    },
);

const open = defineModel<boolean>({ default: false });

const emit = defineEmits<{
    confirm: [];
    cancel: [];
}>();

const handleCancel = () => {
    if (props.loading) return;
    open.value = false;
    emit("cancel");
};

const handleConfirm = () => {
    if (props.loading) return;
    emit("confirm");
    if (props.autoClose) {
        open.value = false;
    }
};

const onMaskMouseDown = () => {
    if (props.closeOnMask) handleCancel();
};

const onKeydown = (e: KeyboardEvent) => {
    if (e.key === "Escape" && open.value) {
        handleCancel();
    }
};

watch(
    open,
    (val) => {
        if (val) {
            document.addEventListener("keydown", onKeydown);
        } else {
            document.removeEventListener("keydown", onKeydown);
        }
    },
    { immediate: true },
);

onBeforeUnmount(() => {
    document.removeEventListener("keydown", onKeydown);
});
</script>

<template>
    <Teleport to="body">
        <Transition
            appear
            enter-active-class="transition duration-150 ease-out"
            enter-from-class="opacity-0"
            enter-to-class="opacity-100"
            leave-active-class="transition duration-100 ease-in"
            leave-from-class="opacity-100"
            leave-to-class="opacity-0"
        >
            <div
                v-if="open"
                class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
                @mousedown.self="onMaskMouseDown"
            >
                <div
                    role="dialog"
                    aria-modal="true"
                    class="w-full max-w-sm bg-apricot-97 text-blueblack-30 shadow-lg border border-gray-200 rounded-lg p-5"
                >
                    <h3
                        v-if="title || $slots.title"
                        class="text-base font-semibold text-apricot-60"
                    >
                        <slot name="title">{{ title }}</slot>
                    </h3>

                    <div
                        v-if="content || $slots.default"
                        class="mt-2 text-sm opacity-85 leading-relaxed"
                    >
                        <slot>{{ content }}</slot>
                    </div>

                    <div class="mt-5 flex justify-end gap-2.5 text-sm">
                        <button
                            type="button"
                            :disabled="loading"
                            @click="handleCancel"
                            class="rounded-md border border-gray-200 px-3.5 py-1.5 transition-colors hover:bg-black/5 disabled:opacity-50"
                        >
                            {{ cancelText }}
                        </button>
                        <button
                            type="button"
                            :disabled="loading"
                            @click="handleConfirm"
                            :class="[
                                'rounded-md px-3.5 py-1.5 font-medium transition-opacity hover:opacity-90 disabled:opacity-50',
                                danger
                                    ? 'bg-red3-60 text-apricot-97'
                                    : 'bg-apricot-60 text-apricot-97',
                            ]"
                        >
                            {{ loading ? "处理中..." : confirmText }}
                        </button>
                    </div>
                </div>
            </div>
        </Transition>
    </Teleport>
</template>

<script lang="ts">
import { createVNode, render, ref, defineComponent, h } from "vue";
import ConfirmModel from "./confirm-model.vue";

export interface ConfirmOptions {
    title?: string;
    content?: string;
    confirmText?: string;
    cancelText?: string;
    danger?: boolean;
    closeOnMask?: boolean;
}

export function confirm(options: ConfirmOptions | string): Promise<boolean> {
    const opts: ConfirmOptions =
        typeof options === "string" ? { content: options } : options;

    return new Promise((resolve) => {
        const container = document.createElement("div");
        const open = ref(true);
        let settled = false;

        const cleanup = () => {
            setTimeout(() => {
                render(null, container);
            }, 150);
        };

        const done = (result: boolean) => {
            if (settled) return;
            settled = true;
            open.value = false;
            resolve(result);
            cleanup();
        };

        const Wrapper = defineComponent({
            setup() {
                return () =>
                    h(ConfirmModel, {
                        ...opts,
                        modelValue: open.value,
                        "onUpdate:modelValue": (val: boolean) => {
                            if (!val) done(false);
                        },
                        onConfirm: () => done(true),
                        onCancel: () => done(false),
                    });
            },
        });

        const vnode = createVNode(Wrapper);
        render(vnode, container);
    });
}
</script>
