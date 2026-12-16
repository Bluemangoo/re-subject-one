<script setup lang="ts">
import aJump from "./utils/a-jump.ts";
import { onErrorCaptured, ref } from "vue";

const hasError = ref(false);
const errorInfo = ref<Error | null>(null);

onErrorCaptured((err) => {
    hasError.value = true;
    errorInfo.value = err as Error;

    console.error(err);
    return false;
});

aJump.update();
</script>

<template>
    <div class="size-full flex flex-col">
        <div
            class="size-full max-w-7xl mx-auto flex flex-col min-w-0 overflow-x-hidden"
        >
            <div v-if="hasError">
                <div class="w-full flex flex-col">
                    <div class="h-[40vh] w-full flex flex-col">
                        <div class="size-full" />
                        <div class="mx-auto flex flex-col gap-2">
                            <div class="text-2xl font-bold">Error</div>

                            <div v-if="errorInfo?.message">
                                {{ errorInfo?.message }}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <component v-else v-bind:is="aJump.component.value"></component>
        </div>
    </div>
</template>

<style scoped></style>
