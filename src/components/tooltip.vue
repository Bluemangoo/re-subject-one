<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from "vue";

export type TooltipPlacement = "top" | "bottom" | "left" | "right";

const props = withDefaults(
    defineProps<{
        placement?: TooltipPlacement;
        offset?: number;
        disabled?: boolean;
    }>(),
    {
        placement: "bottom",
        offset: 8,
        disabled: false,
    },
);

const wrapperRef = ref<HTMLElement | null>(null);
const visible = ref(false);
const coords = ref({ top: 0, left: 0 });

let targetEl: HTMLElement | null = null;

const updatePosition = () => {
    if (!targetEl) return;
    const rect = targetEl.getBoundingClientRect();

    switch (props.placement) {
        case "top":
            coords.value = {
                top: rect.top - props.offset,
                left: rect.left + rect.width / 2,
            };
            break;
        case "bottom":
            coords.value = {
                top: rect.bottom + props.offset,
                left: rect.left + rect.width / 2,
            };
            break;
        case "left":
            coords.value = {
                top: rect.top + rect.height / 2,
                left: rect.left - props.offset,
            };
            break;
        case "right":
            coords.value = {
                top: rect.top + rect.height / 2,
                left: rect.right + props.offset,
            };
            break;
    }
};

const show = () => {
    if (props.disabled) return;
    updatePosition();
    visible.value = true;
};

const hide = () => {
    visible.value = false;
};

const placementClass = computed(() => {
    switch (props.placement) {
        case "top":
            return "-translate-x-1/2 -translate-y-full";
        case "bottom":
            return "-translate-x-1/2";
        case "left":
            return "-translate-x-full -translate-y-1/2";
        case "right":
            return "-translate-y-1/2";
    }
});

const useInlineWrapper = ref(false);

onMounted(() => {
    const wrapper = wrapperRef.value;
    if (!wrapper) return;

    const meaningfulNodes = Array.from(wrapper.childNodes).filter(
        (node) =>
            node.nodeType === Node.ELEMENT_NODE ||
            (node.nodeType === Node.TEXT_NODE &&
                node.textContent?.trim() !== ""),
    );

    if (
        meaningfulNodes.length === 1 &&
        meaningfulNodes[0].nodeType === Node.ELEMENT_NODE
    ) {
        targetEl = meaningfulNodes[0] as HTMLElement;
    } else {
        useInlineWrapper.value = true;
        targetEl = wrapper;
    }

    targetEl.addEventListener("mouseenter", show);
    targetEl.addEventListener("mouseleave", hide);
    targetEl.addEventListener("focusin", show);
    targetEl.addEventListener("focusout", hide);
});

onBeforeUnmount(() => {
    if (!targetEl) return;

    targetEl.removeEventListener("mouseenter", show);
    targetEl.removeEventListener("mouseleave", hide);
    targetEl.removeEventListener("focusin", show);
    targetEl.removeEventListener("focusout", hide);
});
</script>

<template>
    <div
        ref="wrapperRef"
        :style="{ display: useInlineWrapper ? 'inline' : 'contents' }"
    >
        <slot />
    </div>

    <Teleport to="body">
        <Transition
            enter-active-class="transition-opacity duration-150 ease-out"
            enter-from-class="opacity-0"
            enter-to-class="opacity-100"
            leave-active-class="transition-opacity duration-100 ease-in"
            leave-from-class="opacity-100"
            leave-to-class="opacity-0"
        >
            <div
                v-if="visible && !disabled"
                role="tooltip"
                :style="{ top: `${coords.top}px`, left: `${coords.left}px` }"
                class="fixed z-50 pointer-events-none w-max max-w-xs whitespace-normal wrap-break-word rounded-lg bg-apricot-97 px-2.5 py-1.5 text-apricot-60 text-sm shadow-lg border border-gray-200"
                :class="placementClass"
            >
                <slot name="content" />
            </div>
        </Transition>
    </Teleport>
</template>
