import type QuestionBank from "./question-bank.ts";
import { computed, reactive, ref, shallowReactive } from "vue";
import Question from "./question.ts";
import { saveState } from "./state.ts";

class Chooser {
    protected readonly _enabledBanks: QuestionBank[] = shallowReactive([]);
    protected _enableUnreach = ref(true);
    protected _enableRight = ref(true);
    protected _enableWrong = ref(true);
    protected _enableSingle = ref(true);
    protected _enableMultiple = ref(true);
    protected _enableJudge = ref(true);
    uiState = reactive({
        count: {
            totalEnabled: 0,
            unreached: 0,
            wrong: 0,
            right: 0,
            single: 0,
            multiple: 0,
            judge: 0,
        },
    });
    enabledBanks = computed({
        get: () => this._enabledBanks,
        set: (banks: QuestionBank[]) => {
            this._enabledBanks.length = 0;
            this._enabledBanks.push(...banks);
            this.syncUiState();
            saveState();
        },
    });
    enableUnreach = computed({
        get: () => this._enableUnreach.value,
        set: (value: boolean) => {
            this._enableUnreach.value = value;
            this.syncUiState();
            saveState();
        },
    });
    enableRight = computed({
        get: () => this._enableRight.value,
        set: (value: boolean) => {
            this._enableRight.value = value;
            this.syncUiState();
            saveState();
        },
    });
    enableWrong = computed({
        get: () => this._enableWrong.value,
        set: (value: boolean) => {
            this._enableWrong.value = value;
            this.syncUiState();
            saveState();
        },
    });
    enableSingle = computed({
        get: () => this._enableSingle.value,
        set: (value: boolean) => {
            this._enableSingle.value = value;
            this.syncUiState();
            saveState();
        },
    });
    enableMultiple = computed({
        get: () => this._enableMultiple.value,
        set: (value: boolean) => {
            this._enableMultiple.value = value;
            this.syncUiState();
            saveState();
        },
    });
    enableJudge = computed({
        get: () => this._enableJudge.value,
        set: (value: boolean) => {
            this._enableJudge.value = value;
            this.syncUiState();
            saveState();
        },
    });
    init(
        enabledBanks: QuestionBank[],
        enableUnreach: boolean,
        enableRight: boolean,
        enableWrong: boolean,
        enableSingle: boolean,
        enableMultiple: boolean,
        enableJudge: boolean,
    ) {
        this._enabledBanks.length = 0;
        this._enabledBanks.push(...enabledBanks);
        this._enableUnreach.value = enableUnreach;
        this._enableRight.value = enableRight;
        this._enableWrong.value = enableWrong;
        this._enableSingle.value = enableSingle;
        this._enableMultiple.value = enableMultiple;
        this._enableJudge.value = enableJudge;
        this.syncUiState();
    }

    protected shouldSelectType(type: string): boolean {
        if (type === "single") {
            return this._enableSingle.value;
        } else if (type === "multiple") {
            return this._enableMultiple.value;
        } else if (type === "judge") {
            return this._enableJudge.value;
        }
        return false;
    }

    syncUiState() {
        let totalEnabled = 0;
        // 题型选总的，对错的筛选在题型之后
        let unreached = 0;
        let wrong = 0;
        let right = 0;
        let single = 0;
        let multiple = 0;
        let judge = 0;
        for (const bank of this._enabledBanks) {
            for (const question of bank.questions) {
                if (question.type() === "single") {
                    single++;
                } else if (question.type() === "multiple") {
                    multiple++;
                } else if (question.type() === "judge") {
                    judge++;
                }
                if (!this.shouldSelectType(question.type())) {
                    continue;
                }
                if (!question.reached()) {
                    unreached++;
                    if (this._enableUnreach.value) {
                        totalEnabled++;
                    }
                } else if (!question.corrected()) {
                    wrong++;
                    if (this._enableWrong.value) {
                        totalEnabled++;
                    }
                } else {
                    right++;
                    if (this._enableRight.value) {
                        totalEnabled++;
                    }
                }
            }
        }
        this.uiState.count = {
            totalEnabled: totalEnabled,
            unreached: unreached,
            wrong: wrong,
            right: right,
            single: single,
            multiple: multiple,
            judge: judge,
        };
    }

    toggleBank(bank: QuestionBank) {
        const idx = this._enabledBanks.indexOf(bank);
        if (idx !== -1) {
            this._enabledBanks.splice(idx, 1);
        } else {
            this._enabledBanks.push(bank);
        }
        this.syncUiState();
        saveState();
    }

    isBankEnabled(bank: QuestionBank): boolean {
        return this._enabledBanks.includes(bank);
    }

    nextQuestion(): Question | null {
        const questionPool: Question[] = [];
        let unreached = 0;
        let wrong = 0;
        let right = 0;
        let single = 0;
        let multiple = 0;
        let judge = 0;
        for (const bank of this._enabledBanks) {
            for (const question of bank.questions) {
                if (question.type() === "single") {
                    single++;
                } else if (question.type() === "multiple") {
                    multiple++;
                } else if (question.type() === "judge") {
                    judge++;
                }
                if (!this.shouldSelectType(question.type())) {
                    continue;
                }
                if (!question.reached()) {
                    unreached++;
                    if (this._enableUnreach.value) {
                        questionPool.push(question);
                    }
                } else if (!question.corrected()) {
                    wrong++;
                    if (this._enableWrong.value) {
                        questionPool.push(question);
                    }
                } else {
                    right++;
                    if (this._enableRight.value) {
                        questionPool.push(question);
                    }
                }
            }
        }
        this.uiState.count = {
            totalEnabled: questionPool.length,
            unreached: unreached,
            wrong: wrong,
            right: right,
            single: single,
            multiple: multiple,
            judge: judge,
        };
        if (questionPool.length == 0) {
            return null;
        }
        const random = Math.floor(Math.random() * questionPool.length);
        return questionPool[random];
    }
}

const chooser = new Chooser();
export default chooser;
