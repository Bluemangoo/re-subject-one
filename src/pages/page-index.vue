<script setup lang="ts">
import { ref } from "vue";
import BankLayer from "../components/bank-layer.vue";
import { bankSize } from "../data/question-bank.ts";
import { clearData, initData, loadDefaultTree } from "../data/json-tree.ts";
import { confirm } from "../components/confirm-model.vue";
import chooser from "../data/chooser.ts";
import Scrollbar from "../components/scrollbar.vue";
import aJump from "../utils/a-jump.ts";
import IconSquareCheck from "../components/icons/icon-square-check.vue";
import IconCircleCheck from "../components/icons/icon-circle-check.vue";
import IconCircleCheckCross from "../components/icons/icon-circle-check-cross.vue";
import { autoCommit, autoNext } from "../data/state.ts";

async function confirmedClearData() {
    const result = await confirm({
        title: "清空数据",
        content: "确定要清空数据吗？此操作不可撤销。",
        danger: true,
    });

    if (!result) return;

    clearData();
}

async function confirmedRevertExampleData() {
    const result = await confirm({
        title: "恢复示例数据",
        content: "确定要恢复示例数据吗？此操作将清空其它全部数据。",
        danger: true,
    });

    if (!result) return;

    clearData();
    loadDefaultTree();
    initData();
}
const showBankLayer = ref(false);
</script>

<template>
    <div class="size-full flex flex-col">
        <div class="mt-[5%]">
            <h1 class="text-3xl text-apricot-60">刷一点客观题吧？</h1>
        </div>
        <div
            class="w-full flex-1 min-h-0 grid grid-cols-2 grid-rows-[minmax(0,1fr)]"
        >
            <div class="size-full p-16 pr-8 pl-0 min-h-0 flex">
                <scrollbar class="size-full pr-8">
                    <div class="size-full flex flex-col gap-4">
                        <div
                            class="rounded-lg bg-apricot-93 p-4 flex flex-col gap-4"
                        >
                            <div>
                                已导入
                                <span class="text-apricot-60">{{
                                    bankSize
                                }}</span>
                                个题库
                            </div>
                            <div>
                                <button
                                    class="px-2 py-1 rounded-lg bg-apricot-60 text-apricot-97 hover:opacity-90 transition-colors cursor-pointer"
                                    @click="showBankLayer = true"
                                >
                                    管理题库
                                </button>
                            </div>
                        </div>

                        <div
                            class="rounded-lg bg-apricot-93 p-4 flex flex-col gap-4"
                        >
                            <div>
                                <p>
                                    你已经做了
                                    <span class="text-apricot-60">{{
                                        chooser.uiState.count.right +
                                        chooser.uiState.count.wrong
                                    }}</span>
                                    道题了
                                </p>
                                <p
                                    v-if="chooser.uiState.count.wrong > 0"
                                    class="flex items-center gap-1.5"
                                >
                                    其中，还有
                                    <span
                                        class="size-2 rounded-full bg-red2-60"
                                    ></span>
                                    <span class="text-apricot-60">{{
                                        chooser.uiState.count.wrong
                                    }}</span>
                                    题没有成功做对，再接再厉哦。
                                </p>
                                <p v-else class="flex items-center gap-1.5">
                                    其中，所有
                                    <span
                                        class="size-2 rounded-full bg-green2-60"
                                    ></span>
                                    <span class="text-apricot-60">{{
                                        chooser.uiState.count.right
                                    }}</span>
                                    题都做对了，棒棒哒！
                                </p>
                                <p>
                                    还剩下
                                    <span class="text-apricot-60">{{
                                        chooser.uiState.count.unreached
                                    }}</span>
                                    道题可以做，快去挑战吧！
                                </p>
                            </div>
                        </div>
                        <div
                            class="rounded-lg bg-red2-85 p-4 flex flex-col gap-4"
                        >
                            <div>危险区</div>
                            <div class="flex flex-row gap-4">
                                <button
                                    class="px-2 py-1 rounded-lg bg-red3-60 text-apricot-97 hover:opacity-90 transition-colors cursor-pointer"
                                    @click="confirmedRevertExampleData()"
                                >
                                    恢复示例数据
                                </button>
                                <button
                                    class="px-2 py-1 rounded-lg bg-red3-60 text-apricot-97 hover:opacity-90 transition-colors cursor-pointer"
                                    @click="confirmedClearData()"
                                >
                                    清空数据
                                </button>
                            </div>
                        </div>
                    </div>
                </scrollbar>
            </div>
            <div class="size-full p-16 pr-8 pl-0 min-h-0 flex">
                <scrollbar class="size-full pr-8">
                    <div class="size-full flex flex-col gap-4">
                        <div
                            class="rounded-lg bg-apricot-93 p-4 flex flex-col gap-2"
                        >
                            <div>选择抽取的题型</div>
                            <div
                                @click="
                                    chooser.enableSingle.value =
                                        !chooser.enableSingle.value
                                "
                                class="w-full h-14 rounded-lg flex flex-row flex-nowrap items-center bg-apricot-90 hover:bg-apricot-85 px-4 gap-4"
                                :class="
                                    chooser.enableSingle.value
                                        ? 'text-apricot-60'
                                        : 'text-disabled-70'
                                "
                            >
                                <icon-circle-check class="size-4" />
                                单选题（共{{ chooser.uiState.count.single }}道）
                            </div>
                            <div
                                @click="
                                    chooser.enableMultiple.value =
                                        !chooser.enableMultiple.value
                                "
                                class="w-full h-14 rounded-lg flex flex-row flex-nowrap items-center bg-apricot-90 hover:bg-apricot-85 px-4 gap-4"
                                :class="
                                    chooser.enableMultiple.value
                                        ? 'text-apricot-60'
                                        : 'text-disabled-70'
                                "
                            >
                                <icon-square-check class="size-4" />
                                多选题（共{{
                                    chooser.uiState.count.multiple
                                }}道）
                            </div>
                            <div
                                @click="
                                    chooser.enableJudge.value =
                                        !chooser.enableJudge.value
                                "
                                class="w-full h-14 rounded-lg flex flex-row flex-nowrap items-center bg-apricot-90 hover:bg-apricot-85 px-4 gap-4"
                                :class="
                                    chooser.enableJudge.value
                                        ? 'text-apricot-60'
                                        : 'text-disabled-70'
                                "
                            >
                                <icon-circle-check-cross class="size-4" />
                                判断题（共{{ chooser.uiState.count.judge }}道）
                            </div>
                        </div>
                        <div
                            class="rounded-lg bg-apricot-93 p-4 flex flex-col gap-2"
                        >
                            <div>重复抽取规则</div>
                            <div
                                @click="
                                    chooser.enableUnreach.value =
                                        !chooser.enableUnreach.value
                                "
                                class="w-full h-14 rounded-lg flex flex-row flex-nowrap items-center bg-apricot-90 hover:bg-apricot-85 px-4 gap-4"
                                :class="
                                    chooser.enableUnreach.value
                                        ? 'text-apricot-60'
                                        : 'text-disabled-70'
                                "
                            >
                                <div
                                    class="size-3 m-0.5 rounded-full"
                                    :class="
                                        chooser.enableUnreach.value
                                            ? 'bg-blue2-60'
                                            : 'bg-disabled-70'
                                    "
                                />
                                未做过的题（共{{
                                    chooser.uiState.count.unreached
                                }}道）
                            </div>
                            <div
                                @click="
                                    chooser.enableRight.value =
                                        !chooser.enableRight.value
                                "
                                class="w-full h-14 rounded-lg flex flex-row flex-nowrap items-center bg-apricot-90 hover:bg-apricot-85 px-4 gap-4"
                                :class="
                                    chooser.enableRight.value
                                        ? 'text-apricot-60'
                                        : 'text-disabled-70'
                                "
                            >
                                <div
                                    class="size-3 m-0.5 rounded-full"
                                    :class="
                                        chooser.enableRight.value
                                            ? 'bg-green2-60'
                                            : 'bg-disabled-70'
                                    "
                                />
                                做对的题（共{{
                                    chooser.uiState.count.right
                                }}道）
                            </div>
                            <div
                                @click="
                                    chooser.enableWrong.value =
                                        !chooser.enableWrong.value
                                "
                                class="w-full h-14 rounded-lg flex flex-row flex-nowrap items-center bg-apricot-90 hover:bg-apricot-85 px-4 gap-4"
                                :class="
                                    chooser.enableWrong.value
                                        ? 'text-apricot-60'
                                        : 'text-disabled-70'
                                "
                            >
                                <div
                                    class="size-3 m-0.5 rounded-full"
                                    :class="
                                        chooser.enableWrong.value
                                            ? 'bg-red2-60'
                                            : 'bg-disabled-70'
                                    "
                                />
                                做错的题（共{{
                                    chooser.uiState.count.wrong
                                }}道）
                            </div>
                        </div>
                        <div
                            class="rounded-lg bg-apricot-93 p-4 flex flex-col gap-2"
                        >
                            <div>做题器配置</div>
                            <div
                                @click="autoCommit = !autoCommit"
                                class="w-full h-14 rounded-lg flex flex-row flex-nowrap items-center bg-apricot-90 hover:bg-apricot-85 px-4 gap-4"
                                :class="
                                    autoCommit
                                        ? 'text-apricot-60'
                                        : 'text-disabled-70'
                                "
                            >
                                <div
                                    class="size-3 m-0.5 rounded-full"
                                    :class="
                                        autoCommit
                                            ? 'bg-apricot-60'
                                            : 'bg-disabled-70'
                                    "
                                />
                                选择选项后自动提交（单选题、判断题）
                            </div>
                            <div
                                @click="autoNext = !autoNext"
                                class="w-full h-14 rounded-lg flex flex-row flex-nowrap items-center bg-apricot-90 hover:bg-apricot-85 px-4 gap-4"
                                :class="
                                    autoNext
                                        ? 'text-apricot-60'
                                        : 'text-disabled-70'
                                "
                            >
                                <div
                                    class="size-3 m-0.5 rounded-full"
                                    :class="
                                        autoNext
                                            ? 'bg-apricot-60'
                                            : 'bg-disabled-70'
                                    "
                                />
                                答案正确后自动跳转下一题
                            </div>
                        </div>
                    </div>
                </scrollbar>
            </div>
        </div>
        <div class="h-[15%] pt-4 flex flex-row">
            <button
                class="ml-auto mr-16 px-4 py-2 size-max text-lg rounded-lg bg-green2-60 text-apricot-97 hover:opacity-90 transition-colors cursor-pointer"
                @click="aJump.toUrl('/learn')"
            >
                开始学习
            </button>
        </div>
        <!--        <a href="/learn">开始学习</a>-->
        <!--        &lt;!&ndash;        <button @click="clearData()">清空数据</button>&ndash;&gt;-->
        <!--        &lt;!&ndash;        <input&ndash;&gt;-->
        <!--        &lt;!&ndash;            type="file"&ndash;&gt;-->
        <!--        &lt;!&ndash;            accept=".json,application/json"&ndash;&gt;-->
        <!--        &lt;!&ndash;            @change="handleFileChange"&ndash;&gt;-->
        <!--        &lt;!&ndash;        />&ndash;&gt;-->
        <!--        <button-->
        <!--            class="p-2 w-max border rounded-full"-->
        <!--            @click="showBankLayer = true"-->
        <!--        >-->
        <!--            bank layer-->
        <!--        </button>-->
    </div>
    <bank-layer v-model="showBankLayer" />
</template>

<style scoped></style>
