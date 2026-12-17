<script setup lang="ts">
import chooser from "../data/chooser.ts";
import MarkdownRender from "../components/markdown-render.vue";
import Question, { optionLetters } from "../data/question.ts";
import { nextTick, onMounted, onUnmounted, reactive, ref, watch } from "vue";
import AnswerHistory from "../data/answer-history.ts";
import {
    answerHistories,
    autoCommit,
    autoNext,
    saveState,
} from "../data/state.ts";
import aJump from "../utils/a-jump.ts";
import IconCheckCheck from "../components/icons/icon-check-check.vue";
import Tooltip from "../components/tooltip.vue";
import IconChevronDown from "../components/icons/icon-chevron-down.vue";
import IconCircleCheck from "../components/icons/icon-circle-check.vue";
import IconSquareCheck from "../components/icons/icon-square-check.vue";
import IconCircleCheckCross from "../components/icons/icon-circle-check-cross.vue";
import IconCopy from "../components/icons/icon-copy.vue";
import IconCheck from "../components/icons/icon-check.vue";
import IconLayoutArrowDown from "../components/icons/icon-layout-arrow-down.vue";

const question = ref<Question | null>(chooser.nextQuestion()!);
const selected: symbol[] = reactive([]);

function clickUnreached() {
    chooser.enableUnreach.value = !chooser.enableUnreach.value;
}
function clickRight() {
    chooser.enableRight.value = !chooser.enableRight.value;
}
function clickWrong() {
    chooser.enableWrong.value = !chooser.enableWrong.value;
}
function toggleAutoCommit() {
    autoCommit.value = !autoCommit.value;
}
function toggleAutoNext() {
    autoNext.value = !autoNext.value;
}
function clickOption(option: symbol) {
    if (!question.value) {
        return;
    }
    const isSingle = question.value.type() !== "multiple";
    if (selected.includes(option)) {
        selected.splice(selected.indexOf(option), 1);
    } else {
        if (isSingle) {
            selected.splice(0, selected.length);
        }
        selected.push(option);
        if (autoCommit.value && isSingle) {
            submitAnswer();
        }
    }
}

let diff = ref<[symbol[], symbol[]]>();
let isCorrect = ref<boolean | null>(null);
let answer = ref<symbol[]>();

function disableSubmit() {
    return question.value == null || diff.value != null;
}
function submitText() {
    if (!disableSubmit() && selected.length == 0) {
        return "看答案";
    }
    return "提交";
}
function nextText() {
    if (!disableSubmit() && selected.length == 0) {
        return "跳过";
    }
    return "下一题";
}
let timer: ReturnType<typeof setTimeout> | null = null;

function cancelTimer() {
    if (timer) {
        clearTimeout(timer);
        timer = null;
    }
}

watch(question, cancelTimer);
onUnmounted(cancelTimer);

function waitAndNext() {
    cancelTimer();
    timer = setTimeout(() => {
        nextQuestion();
    }, 500);
}
function submitAnswer() {
    const q = question.value as Question | null;
    if (!q) {
        return;
    }
    const his = new AnswerHistory(q, selected);
    answerHistories.push(his);
    q.history.push(his);
    chooser.syncUiState();
    saveState();
    //
    diff.value = his.diff();
    isCorrect.value = his.check();
    answer.value = q.rightOptions();
    answerHistoryIndex.value = 1;
    if (autoNext.value && isCorrect.value) {
        waitAndNext();
    }
}

function buildButtonClass(option: symbol) {
    const c = [];
    if (diff.value) {
        if (diff.value[0].includes(option)) {
            c.push("button-wrong");
        } else if (diff.value[1].includes(option)) {
            c.push("button-right");
        } else if (answer.value!.includes(option)) {
            c.push("button-right-selected");
        } else {
            c.push("button");
        }
    } else {
        c.push("button");
    }
    if (selected.includes(option)) {
        c.push("border-apricot-60 [&>.button-icons]:bg-apricot-60");
    } else {
        c.push("border-transparent");
    }
    return c.join(" ");
}
let answerHistoryIndex = ref<number | null>(null);

function prevQuestion() {
    cancelTimer();
    const hisLen = answerHistories.length;
    if (hisLen == 0) {
        return;
    }
    if (answerHistoryIndex.value == null) {
        answerHistoryIndex.value = 1;
    } else {
        if (answerHistoryIndex.value >= hisLen) {
            return;
        }
        answerHistoryIndex.value++;
    }
    loadHistoryQuestion();
}
function nextQuestion() {
    cancelTimer();
    if (answerHistoryIndex.value == null || answerHistoryIndex.value <= 1) {
        answerHistoryIndex.value = null;
        selected.splice(0, selected.length);
        diff.value = undefined;
        isCorrect.value = null;
        answer.value = undefined;
        question.value = chooser.nextQuestion();
    } else {
        answerHistoryIndex.value--;
        loadHistoryQuestion();
    }
}
async function loadHistoryQuestion() {
    const root = document.documentElement;
    root.style.setProperty("--button-duration", "0ms");
    const his =
        answerHistories[answerHistories.length - answerHistoryIndex.value!];
    selected.splice(0, selected.length);
    selected.push(...his.answer);
    diff.value = his.diff();
    isCorrect.value = his.check();
    answer.value = his.question.rightOptions();
    question.value = his.question;

    await nextTick();
    void getComputedStyle(root).opacity;
    root.style.removeProperty("--button-duration");
}
const copyOk = ref(false);
async function copyQuestion() {
    if (!question.value) {
        return;
    }
    const text = question.value.toString(diff.value != null);
    await navigator.clipboard.writeText(text);
    copyOk.value = true;
    setTimeout(() => {
        copyOk.value = false;
    }, 1000);
}

const showTypeDropdown = ref(false);
const typeDropdownRef = ref<HTMLElement | null>(null);

const questionTypes = [
    {
        key: "single" as const,
        icon: IconCircleCheck,
        label: "单选题",
        enabled: () => chooser.enableSingle.value,
        toggle: () => {
            chooser.enableSingle.value = !chooser.enableSingle.value;
        },
        count: () => chooser.uiState.count.single,
    },
    {
        key: "multiple" as const,
        icon: IconSquareCheck,
        label: "多选题",
        enabled: () => chooser.enableMultiple.value,
        toggle: () => {
            chooser.enableMultiple.value = !chooser.enableMultiple.value;
        },
        count: () => chooser.uiState.count.multiple,
    },
    {
        key: "judge" as const,
        icon: IconCircleCheckCross,
        label: "判断题",
        enabled: () => chooser.enableJudge.value,
        toggle: () => {
            chooser.enableJudge.value = !chooser.enableJudge.value;
        },
        count: () => chooser.uiState.count.judge,
    },
];

function handleClickOutside(e: MouseEvent) {
    if (
        typeDropdownRef.value &&
        !typeDropdownRef.value.contains(e.target as Node)
    ) {
        showTypeDropdown.value = false;
    }
}

onMounted(() => {
    document.addEventListener("click", handleClickOutside);
});

onUnmounted(() => {
    document.removeEventListener("click", handleClickOutside);
});
</script>

<template>
    <div class="size-full flex flex-col">
        <div
            id="navbar"
            class="h-[10%] p-[2.5%] w-full flex flex-row gap-x-1 items-center text-apricot-60"
        >
            <button
                class="flex flex-row gap-x-2 items-center px-1 rounded-lg hover:bg-apricot-90 cursor-pointer"
                @click="aJump.toUrl('/')"
                role="button"
            >
                ←
            </button>
            <div class="ml-auto" />
            <div class="flex flex-row gap-x-1 items-center relative group">
                <tooltip>
                    <button
                        @click="clickUnreached()"
                        class="flex flex-row gap-x-2 items-center px-1 rounded-lg hover:bg-apricot-93"
                    >
                        <div
                            class="size-2 rounded-full"
                            :class="
                                chooser.enableUnreach.value
                                    ? 'bg-blue2-60'
                                    : 'bg-disabled-70/60'
                            "
                        />
                        <div
                            :class="
                                chooser.enableUnreach.value
                                    ? ''
                                    : 'text-disabled-70/60'
                            "
                        >
                            {{ chooser.uiState.count.unreached }}
                        </div>
                    </button>
                    <template #content>
                        未做过的题目总数
                        <br />
                        {{
                            chooser.enableUnreach.value
                                ? "(抽取中)点击排除"
                                : "(已排除)点击加入抽取"
                        }}
                    </template>
                </tooltip>
                <tooltip>
                    <button
                        @click="clickRight()"
                        class="flex flex-row gap-x-2 items-center px-1 rounded-lg hover:bg-apricot-90 cursor-pointer"
                    >
                        <div
                            class="size-2 rounded-full"
                            :class="
                                chooser.enableRight.value
                                    ? 'bg-green2-60'
                                    : 'bg-disabled-70/60'
                            "
                        />
                        <div
                            :class="
                                chooser.enableRight.value
                                    ? ''
                                    : 'text-disabled-70/60'
                            "
                        >
                            {{ chooser.uiState.count.right }}
                        </div>
                    </button>
                    <template #content>
                        做对的题目总数
                        <br />
                        {{
                            chooser.enableRight.value
                                ? "(抽取中)点击排除"
                                : "(已排除)点击加入抽取"
                        }}
                    </template>
                </tooltip>
                <tooltip>
                    <button
                        @click="clickWrong()"
                        class="flex flex-row gap-x-2 items-center px-1 rounded-lg hover:bg-apricot-90 cursor-pointer"
                    >
                        <div
                            class="size-2 rounded-full"
                            :class="
                                chooser.enableWrong.value
                                    ? 'bg-red2-60'
                                    : 'bg-disabled-70/60'
                            "
                        />
                        <div
                            :class="
                                chooser.enableWrong.value
                                    ? ''
                                    : 'text-disabled-70/60'
                            "
                        >
                            {{ chooser.uiState.count.wrong }}
                        </div>
                    </button>
                    <template #content>
                        做错的题目总数
                        <br />
                        {{
                            chooser.enableWrong.value
                                ? "(抽取中)点击排除"
                                : "(已排除)点击加入抽取"
                        }}
                    </template>
                </tooltip>
                <div class="text-apricot-60 mr-1">=</div>
                <div ref="typeDropdownRef" class="relative">
                    <button
                        @click="showTypeDropdown = !showTypeDropdown"
                        class="flex flex-row items-center px-1.5 rounded-lg hover:bg-apricot-90 cursor-pointer"
                    >
                        {{ chooser.uiState.count.totalEnabled }}
                    </button>

                    <div
                        v-if="showTypeDropdown"
                        class="absolute right-0 top-full mt-2 z-50 w-36 p-1.5 rounded-lg bg-apricot-97 text-sm flex flex-col gap-y-1"
                    >
                        <button
                            v-for="item in questionTypes"
                            :key="item.key"
                            @click="item.toggle()"
                            class="flex flex-row items-center justify-between px-2 py-1.5 rounded-md hover:bg-apricot-93 cursor-pointer transition-colors"
                            :class="
                                item.enabled()
                                    ? 'text-apricot-60'
                                    : 'text-disabled-70/60'
                            "
                        >
                            <div class="flex flex-row items-center gap-x-2">
                                <component
                                    :is="item.icon"
                                    class="rounded-full size-3 flex items-center justify-center transition-colors duration-300"
                                />
                                <span>{{ item.label }}</span>
                            </div>
                            <span class="text-xs">{{ item.count() }}</span>
                        </button>
                    </div>
                </div>
                <div class="x-4"></div>

                <tooltip>
                    <button
                        @click="toggleAutoCommit()"
                        class="flex flex-row items-center size-6 rounded-lg hover:bg-apricot-90 cursor-pointer justify-center text-center self-baseline"
                    >
                        <icon-check-check
                            class="size-4"
                            :class="
                                autoCommit
                                    ? 'text-apricot-60'
                                    : 'text-disabled-70/60'
                            "
                        />
                    </button>
                    <template #content>
                        单选自动提交
                        <br />
                        {{
                            autoCommit ? "(已开启)点击关闭" : "(已关闭)点击开启"
                        }}
                    </template>
                </tooltip>

                <tooltip>
                    <button
                        @click="toggleAutoNext()"
                        class="flex flex-row items-center size-6 rounded-lg hover:bg-apricot-90 cursor-pointer justify-center text-center self-baseline"
                    >
                        <icon-layout-arrow-down
                            class="size-4"
                            :class="
                                autoNext
                                    ? 'text-apricot-60'
                                    : 'text-disabled-70/60'
                            "
                        />
                    </button>
                    <template #content>
                        正确自动跳转下一题
                        <br />
                        {{ autoNext ? "(已开启)点击关闭" : "(已关闭)点击开启" }}
                    </template>
                </tooltip>
            </div>
        </div>
        <div class="w-full flex-1 min-h-0 px-[2.5%] flex">
            <div
                class="flex flex-col w-full max-w-[75%] aspect-100/61 overflow-hidden m-auto paper rounded-lg bg-apricot-97 p-16 pb-12"
            >
                <template v-if="question">
                    <div class="scroll-wrapper relative min-h-0 flex flex-col">
                        <button
                            type="button"
                            class="absolute -top-6 -right-6 cursor-pointer text-apricot-60 hover:text-apricot-70"
                            @click="copyQuestion()"
                        >
                            <icon-check v-if="copyOk" class="size-4" />
                            <icon-copy v-else class="size-4" />
                        </button>
                        <div class="overflow-auto no-scrollbar scroll-box">
                            <div>
                                <icon-circle-check
                                    class="inline-block size-4 align-[-0.15em] mr-1 text-disabled-70"
                                    v-if="question.type() === 'single'"
                                />
                                <icon-square-check
                                    class="inline-block size-4 align-[-0.15em] mr-1 text-disabled-70"
                                    v-if="question.type() === 'multiple'"
                                />
                                <icon-circle-check-cross
                                    class="inline-block size-4 align-[-0.15em] mr-1 text-disabled-70"
                                    v-if="question.type() === 'judge'"
                                />
                                <markdown-render
                                    class="inline [&>p:first-child]:inline"
                                    :content="question.stem()"
                                />
                                <img
                                    v-if="question.images().length > 0"
                                    v-for="image in question.images()"
                                    :key="image"
                                    :src="image"
                                    :alt="image"
                                    class="max-w-full object-contain"
                                />
                            </div>
                            <div class="flex flex-col gap-y-3 pt-6 w-full">
                                <button
                                    v-for="option in question.options()"
                                    :key="option[0]"
                                    @click="clickOption(option[0])"
                                    :disabled="diff != null"
                                    class="px-4 py-3 flex flex-row gap-2 border-2 not-disabled:cursor-pointer transition-colors button-transition"
                                    role="button"
                                    :class="buildButtonClass(option[0])"
                                >
                                    <div
                                        class="size-8 flex items-center justify-center text-center self-baseline button-icon transition-colors"
                                        :class="
                                            question.type() == 'multiple'
                                                ? 'rounded-lg'
                                                : 'rounded-full'
                                        "
                                    >
                                        {{
                                            optionLetters.get(option[0]).display
                                        }}
                                    </div>
                                    <div
                                        class="flex items-center justify-center text-center self-baseline"
                                    >
                                        <markdown-render
                                            :content="option[1]"
                                            class="flex items-center justify-center"
                                        />
                                        <img
                                            v-if="option[2]"
                                            :src="option[2]"
                                            :alt="option[2]"
                                            class="max-w-full object-contain"
                                        />
                                    </div>
                                </button>
                            </div>
                            <div
                                v-if="diff != null"
                                class="flex flex-col gap-y-3 pt-6 w-full"
                            >
                                <markdown-render
                                    :content="question.explanation() ?? ''"
                                />
                            </div>
                        </div>
                        <div
                            class="scroll-arrow pointer-events-none absolute bottom-0 inset-x-0 flex justify-center pb-1"
                        >
                            <icon-chevron-down />
                        </div>
                    </div>
                </template>
                <template v-else>
                    <div
                        class="size-full pb-8 text-3xl text-blueblack-30 flex items-center justify-center text-center self-baseline"
                    >
                        <div class="w-max">全部做完了哟！</div>
                    </div>
                </template>
                <div class="mt-auto mb-4" />
                <div class="flex flex-row flex-nowrap w-full justify-around">
                    <button
                        @click="prevQuestion"
                        :disabled="answerHistories.length == 0"
                        class="h-10 w-20 button not-disabled:cursor-pointer transition-colors duration-300"
                    >
                        上一题
                    </button>

                    <button
                        @click="submitAnswer"
                        :disabled="disableSubmit()"
                        class="h-10 w-20 button not-disabled:cursor-pointer transition-colors duration-300"
                    >
                        {{ submitText() }}
                    </button>

                    <button
                        @click="nextQuestion"
                        class="h-10 w-20 button not-disabled:cursor-pointer transition-colors duration-300"
                    >
                        {{ nextText() }}
                    </button>
                </div>
            </div>
        </div>
    </div>
</template>

<style scoped>
@reference "../style.css";
@layer components {
    :root {
        --button-duration: 300ms;
    }
    .button-transition {
        transition-duration: var(--button-duration);
    }
    .button {
        @apply rounded-lg bg-apricot-93 hover:bg-apricot-85;
    }
    .button:disabled {
        @apply bg-apricot-95 text-disabled-50;
    }
    .button-icon {
        @apply bg-apricot-80;
    }
    .button:disabled > .button-icon {
        @apply bg-apricot-90;
    }
    .button:not(:disabled):hover > .button-icon {
        @apply bg-apricot-75;
    }

    .button-right {
        @apply rounded-lg bg-green2-75;
    }

    .button-right > .button-icon {
        @apply bg-apricot-90;
    }

    .button-right-selected {
        @apply rounded-lg bg-green2-85;
    }

    .button-right-selected > .button-icon {
        @apply bg-apricot-60;
    }

    .button-wrong {
        @apply rounded-lg bg-red2-75;
    }
    .button-wrong > .button-icon {
        @apply bg-apricot-60;
    }

    .scroll-wrapper {
        timeline-scope: --box-scroll;
    }

    .scroll-box {
        scroll-timeline-name: --box-scroll;
        scroll-timeline-axis: y;

        mask-image: linear-gradient(
            to bottom,
            black calc(100% - 32px),
            rgba(0, 0, 0, var(--bottom-mask-alpha, 1)) 100%
        );
        animation: fade-bottom-out linear both;
        animation-timeline: --box-scroll;
        animation-range: calc(100% - 8px) 100%;
    }

    .scroll-arrow {
        opacity: 0;
        animation: arrow-fade-out linear both;
        animation-timeline: --box-scroll;
        animation-range: calc(100% - 8px) 100%;
    }

    @property --bottom-mask-alpha {
        syntax: "<number>";
        inherits: false;
        initial-value: 1;
    }

    @keyframes fade-bottom-out {
        from {
            --bottom-mask-alpha: 0;
        }
        to {
            --bottom-mask-alpha: 1;
        }
    }

    @keyframes arrow-fade-out {
        from {
            opacity: 1;
        }
        to {
            opacity: 0;
        }
    }
}
</style>
