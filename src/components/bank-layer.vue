<script setup lang="ts">
import { ref } from "vue";
import IconCross from "./icons/icon-cross.vue";
import Scrollbar from "./scrollbar.vue";
import QuestionBank, {
    bankMap,
    isBankMapEmpty,
} from "../data/question-bank.ts";
import { saveState, states } from "../data/state.ts";
import IconCircleCheck from "./icons/icon-circle-check.vue";
import IconSquareCheck from "./icons/icon-square-check.vue";
import IconCircleCheckCross from "./icons/icon-circle-check-cross.vue";
import Tooltip from "./tooltip.vue";
import DropdownSelect, { type SelectOption } from "./dropdown-select.vue";
import { refRawField } from "../utils/responsive.ts";
import { confirm } from "./confirm-model.vue";
import IconTrash from "./icons/icon-trash.vue";
import chooser from "../data/chooser.ts";
import {
    importFromJson,
    initData,
    saveTreeToLocalStorage,
} from "../data/json-tree.ts";

defineProps({
    modelValue: { type: Boolean, default: false },
});

const emit = defineEmits(["update:modelValue"]);

const fileInputRef = ref<HTMLInputElement>();
const isDragging = ref(false);
let dragCounter = 0;
const countViewType = refRawField(
    () => states.countViewType,
    (value: typeof states.countViewType) => {
        states.countViewType = value;
        saveState();
    },
);
const countViewOptions: SelectOption[] = [
    { label: "题型", value: "type" },
    { label: "做题历史", value: "history" },
    { label: "无", value: "none" },
];
const warnings = ref<string[]>([]);
function clearWarnings() {
    warnings.value = [];
}

function close() {
    dragCounter = 0;
    isDragging.value = false;
    emit("update:modelValue", false);
}

const handleFiles = async (files: File[]) => {
    warnings.value = [];
    await Promise.all(
        files.map(async (file) => {
            if (file.type !== "application/json") {
                warnings.value.push(`文件 ${file.name} 不是 JSON 文件，已忽略`);
                return;
            }
            try {
                const text = await file.text();
                const data = JSON.parse(text);
                warnings.value.push(...importFromJson(data));
            } catch (err) {
                console.error(err);
                warnings.value.push(`文件 ${file.name} 解析失败，已忽略`);
            }
        }),
    );
    saveTreeToLocalStorage();
    initData();
};

const triggerFileInput = () => {
    fileInputRef.value?.click();
};

const onFileChange = (e: Event) => {
    const target = e.target as HTMLInputElement;
    const files = target.files;
    if (files?.length) {
        handleFiles(Array.from(files));
    }
    target.value = "";
};

const onDragEnter = (e: DragEvent) => {
    if (e.dataTransfer?.types?.includes("Files")) {
        dragCounter++;
        isDragging.value = true;
    }
};

const onDragLeave = () => {
    dragCounter--;
    if (dragCounter <= 0) {
        dragCounter = 0;
        isDragging.value = false;
    }
};

const onDrop = (e: DragEvent) => {
    dragCounter = 0;
    isDragging.value = false;
    const files = e.dataTransfer?.files;
    if (files?.length) {
        handleFiles(Array.from(files));
    }
};

async function deleteBank(bank: QuestionBank) {
    const result = await confirm({
        title: "删除题库",
        content: `确定要删除“${bank.title}”吗？这将同时清除相关的数据，包括做题历史。`,
        danger: true,
    });
    if (result) {
        bank.destroy();
    }
}
</script>

<template>
    <teleport to="body">
        <div
            v-if="modelValue"
            class="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
            @click.self="close"
        >
            <scrollbar
                class="relative min-w-160 w-[60%] max-h-[80vh] h-full bg-apricot-97 rounded-lg"
                @dragenter.prevent="onDragEnter"
                @dragover.prevent
                @dragleave.prevent="onDragLeave"
                @drop.prevent="onDrop"
            >
                <div class="size-full p-12">
                    <button
                        type="button"
                        class="absolute top-6 right-6 cursor-pointer"
                        @click="close"
                    >
                        <icon-cross class="size-4" />
                    </button>

                    <div>
                        <div class="text-lg mb-6">管理题库</div>

                        <div class="my-2 text-sm">
                            <a
                                class="text-apricot-60 underline cursor-pointer"
                                @click="triggerFileInput"
                                >点击</a
                            >选择题库文件导入，或将文件拖拽到此。
                            <br />
                            <tooltip>
                                在这里下载<a
                                    class="text-apricot-60 underline cursor-pointer"
                                    href="/define/bank-example.json"
                                    download="bank-example.json"
                                    target="_blank"
                                    >示例题库</a
                                >和<a
                                    class="text-apricot-60 underline cursor-pointer"
                                    href="/define/bank-define.d.ts"
                                    download="bank-define.d.ts"
                                    target="_blank"
                                    >题库文件类型定义</a
                                >。
                                <template #content>
                                    一般的 AI
                                    足够使用这两个文件理解题库格式，并帮你把题目从多种来源转化为本工具支持的格式。
                                </template>
                            </tooltip>
                            <input
                                ref="fileInputRef"
                                type="file"
                                class="hidden"
                                @change="onFileChange"
                            />
                        </div>
                        <scrollbar
                            v-if="warnings.length > 0"
                            class="relative bg-red2-85 rounded-lg p-4 my-4 max-h-40 text-sm"
                        >
                            <button
                                type="button"
                                class="absolute top-2 right-2 cursor-pointer text-apricot-60"
                                @click="clearWarnings()"
                            >
                                <icon-cross class="size-4" />
                            </button>
                            <p class="text-base">导入产生的警告：</p>
                            <p
                                v-for="(warning, index) in warnings"
                                :key="index"
                            >
                                {{ warning }}
                            </p>
                        </scrollbar>
                        <div class="my-2">
                            题数统计方式：
                            <div class="w-40 inline-block">
                                <dropdown-select
                                    :options="countViewOptions"
                                    v-model="countViewType"
                                />
                            </div>
                        </div>

                        <div v-if="isBankMapEmpty">暂无题库</div>
                        <div v-else class="flex flex-col gap-2">
                            <div
                                v-for="(bank, bankId) in bankMap"
                                :key="bankId"
                                @click="chooser.toggleBank(bank)"
                                class="w-full h-16 rounded-lg flex flex-row flex-nowrap items-center hover:bg-apricot-85 justify-between px-4 gap-4"
                                :class="
                                    chooser.isBankEnabled(bank)
                                        ? 'bg-apricot-90'
                                        : 'bg-apricot-95'
                                "
                            >
                                <div
                                    class="size-3 rounded-full"
                                    :class="
                                        chooser.isBankEnabled(bank)
                                            ? 'bg-apricot-60'
                                            : 'bg-disabled-70'
                                    "
                                />
                                <div
                                    class="min-w-0 flex-1 truncate"
                                    :class="
                                        chooser.isBankEnabled(bank)
                                            ? ''
                                            : 'text-disabled-70'
                                    "
                                >
                                    {{ bank.title }}
                                </div>
                                <div class="shrink-0">
                                    <div
                                        class="flex flex-row gap-x-3 text-sm items-center relative group"
                                    >
                                        <template
                                            v-if="countViewType == 'type'"
                                        >
                                            <tooltip>
                                                <div
                                                    class="flex items-center gap-1"
                                                >
                                                    <icon-circle-check
                                                        class="size-3"
                                                    />
                                                    {{
                                                        bank.uiState.value
                                                            .single
                                                    }}
                                                </div>
                                                <template #content>
                                                    单选题数量
                                                </template>
                                            </tooltip>
                                            <tooltip>
                                                <div
                                                    class="flex items-center gap-1"
                                                >
                                                    <icon-square-check
                                                        class="size-3"
                                                    />
                                                    {{
                                                        bank.uiState.value
                                                            .multiple
                                                    }}
                                                </div>
                                                <template #content>
                                                    多选题数量
                                                </template>
                                            </tooltip>
                                            <tooltip>
                                                <div
                                                    class="flex items-center gap-1"
                                                >
                                                    <icon-circle-check-cross
                                                        class="size-3"
                                                    />
                                                    {{
                                                        bank.uiState.value.judge
                                                    }}
                                                </div>
                                                <template #content>
                                                    判断题数量
                                                </template>
                                            </tooltip>
                                        </template>
                                        <template
                                            v-else-if="
                                                countViewType == 'history'
                                            "
                                        >
                                            <tooltip>
                                                <div
                                                    class="flex items-center gap-1.5"
                                                >
                                                    <div
                                                        class="size-2 rounded-full bg-blue2-60"
                                                    />
                                                    {{
                                                        bank.uiState.value
                                                            .unreached
                                                    }}
                                                </div>
                                                <template #content>
                                                    未做过的题目数量
                                                </template>
                                            </tooltip>
                                            <tooltip>
                                                <div
                                                    class="flex items-center gap-1.5"
                                                >
                                                    <div
                                                        class="size-2 rounded-full bg-green2-60"
                                                    />
                                                    {{
                                                        bank.uiState.value.right
                                                    }}
                                                </div>
                                                <template #content>
                                                    正确的题目数量
                                                </template>
                                            </tooltip>
                                            <tooltip>
                                                <div
                                                    class="flex items-center gap-1.5"
                                                >
                                                    <div
                                                        class="size-2 rounded-full bg-red2-60"
                                                    />
                                                    {{
                                                        bank.uiState.value.wrong
                                                    }}
                                                </div>
                                                <template #content>
                                                    错误的题目数量
                                                </template>
                                            </tooltip>
                                        </template>
                                        <tooltip>
                                            <div class="min-w-6 text-end">
                                                {{ bank.questions.length }}
                                            </div>

                                            <template #content>
                                                题目总数
                                            </template>
                                        </tooltip>
                                        <tooltip>
                                            <icon-trash
                                                class="cursor-pointer size-4 text-red2-50"
                                                @click.stop="deleteBank(bank)"
                                            />

                                            <template #content>
                                                删除题库
                                            </template>
                                        </tooltip>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div
                        v-if="isDragging"
                        class="pointer-events-none absolute inset-0 z-10 flex items-center text-3xl justify-center bg-apricot-90/90"
                    >
                        拖拽到此处导入
                    </div>
                </div>
            </scrollbar>
        </div>
    </teleport>
</template>

<style scoped></style>
