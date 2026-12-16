<script setup lang="ts">
import { ref, onMounted, onUnmounted } from "vue";

const props = withDefaults(
    defineProps<{
        contentClass?: string;
        trackPadding?: number;
    }>(),
    {
        trackPadding: 64,
    },
);

const containerRef = ref<HTMLElement | null>(null);
const contentRef = ref<HTMLElement | null>(null);
const thumbHeight = ref(0);
const thumbTop = ref(0);
const isVisible = ref(false);

let isDragging = false;
let startY = 0;
let startScrollTop = 0;

const getPadding = (clientHeight: number) =>
    Math.min(props.trackPadding, Math.floor(clientHeight * 0.15));

const updateThumb = () => {
    const el = containerRef.value;
    if (!el) return;
    const { scrollHeight, clientHeight, scrollTop, offsetTop } = el;
    if (scrollHeight <= clientHeight + 1) {
        isVisible.value = false;
        return;
    }
    isVisible.value = true;
    const padding = getPadding(clientHeight);
    const trackHeight = Math.max(clientHeight - padding * 2, 24);
    thumbHeight.value = Math.min(
        Math.max((clientHeight / scrollHeight) * trackHeight, 24),
        trackHeight,
    );
    const maxScrollTop = scrollHeight - clientHeight;
    const maxThumbTop = trackHeight - thumbHeight.value;
    thumbTop.value =
        offsetTop +
        padding +
        (maxThumbTop > 0 ? (scrollTop / maxScrollTop) * maxThumbTop : 0);
};

const onMouseDown = (e: MouseEvent) => {
    if (!containerRef.value) return;
    isDragging = true;
    startY = e.clientY;
    startScrollTop = containerRef.value.scrollTop;
    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("mouseup", onMouseUp);
};

const onMouseMove = (e: MouseEvent) => {
    if (!isDragging || !containerRef.value) return;
    const el = containerRef.value;
    const deltaY = e.clientY - startY;
    const padding = getPadding(el.clientHeight);
    const trackHeight = Math.max(el.clientHeight - padding * 2, 24);
    const maxThumbTop = trackHeight - thumbHeight.value;
    if (maxThumbTop <= 0) return;
    const maxScrollTop = el.scrollHeight - el.clientHeight;
    el.scrollTop = startScrollTop + (deltaY / maxThumbTop) * maxScrollTop;
};

const onMouseUp = () => {
    isDragging = false;
    document.removeEventListener("mousemove", onMouseMove);
    document.removeEventListener("mouseup", onMouseUp);
};

let resizeObserver: ResizeObserver | null = null;
onMounted(() => {
    updateThumb();
    resizeObserver = new ResizeObserver(updateThumb);
    if (containerRef.value) resizeObserver.observe(containerRef.value);
    if (contentRef.value) resizeObserver.observe(contentRef.value);
});
onUnmounted(() => {
    resizeObserver?.disconnect();
    document.removeEventListener("mousemove", onMouseMove);
    document.removeEventListener("mouseup", onMouseUp);
});
</script>

<template>
    <div class="relative flex flex-col overflow-hidden group">
        <div
            ref="containerRef"
            class="min-h-0 flex-1 w-full overflow-y-auto no-scrollbar"
            :class="contentClass"
            @scroll="updateThumb"
        >
            <div ref="contentRef">
                <slot />
            </div>
        </div>

        <div
            v-show="isVisible"
            class="absolute right-2.5 top-0 w-1.5 rounded-full bg-apricot-70/60 hover:bg-apricot-70/80 active:bg-apricot-70/80 transition-opacity duration-200 cursor-pointer select-none"
            :style="{
                height: `${thumbHeight}px`,
                transform: `translateY(${thumbTop}px)`,
            }"
            @mousedown.prevent="onMouseDown"
        />
    </div>
</template>
