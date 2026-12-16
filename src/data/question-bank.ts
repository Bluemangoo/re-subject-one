import type { SBank } from "./static";
import Question from "./question.ts";
import { computed, shallowReactive } from "vue";
import { answerHistories, loadState, saveState } from "./state.ts";
import { saveTreeToLocalStorage, treeRoot } from "./json-tree.ts";
import { filterInPlace } from "../utils/array.ts";

export default class QuestionBank {
    readonly id: string;
    readonly title: string;
    readonly description: string;
    readonly questions: Question[];
    constructor(bindData: SBank) {
        this.id = bindData.id;
        this.title = bindData.title;
        this.description = bindData.description;
        this.questions = shallowReactive([]);
        bindData.questions.map((question) =>
            this.questions.push(new Question(question, this)),
        );
    }
    readonly uiState = computed(() => {
        let unreached = 0;
        let wrong = 0;
        let right = 0;
        let single = 0;
        let multiple = 0;
        let judge = 0;

        for (const question of this.questions) {
            if (question.history.length === 0) {
                unreached++;
            } else if (question.history[question.history.length - 1].check()) {
                right++;
            } else {
                wrong++;
            }

            if (question.type() === "single") {
                single++;
            } else if (question.type() === "multiple") {
                multiple++;
            } else if (question.type() === "judge") {
                judge++;
            }
        }
        return {
            unreached,
            wrong,
            right,
            single,
            multiple,
            judge,
        };
    });
    destroy() {
        filterInPlace(answerHistories, (his) => his.question.bank !== this);
        delete bankMap[this.id];
        const idx = treeRoot.banks.findIndex((b) => b.id === this.id);
        if (idx !== -1) {
            treeRoot.banks.splice(idx, 1);
        }
        saveTreeToLocalStorage();
        saveState(); // save answerHistories
        loadState();
    }
}

export const bankMap = shallowReactive<Record<string, QuestionBank>>({});

export const isBankMapEmpty = computed(() => {
    for (const key in bankMap) {
        if (Object.hasOwn(bankMap, key)) {
            return false;
        }
    }
    return true;
});
export const bankSize = computed(() => {
    return Object.keys(bankMap).length;
});
