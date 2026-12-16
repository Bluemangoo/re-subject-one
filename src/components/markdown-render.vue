<script setup lang="ts">
import { computed } from "vue";
import { renderMarkdown } from "../utils/markdown.ts";

const props = defineProps<{ content: string }>();
const renderedHtml = computed(() => renderMarkdown(props.content));
</script>

<template>
    <div class="markdown-body" v-html="renderedHtml"></div>
</template>

<style module>
.markdown-body .katex-display {
    content-visibility: auto;
    contain-intrinsic-size: auto 3.5em;
    overflow-x: auto;
    overflow-y: hidden;
}
</style>
