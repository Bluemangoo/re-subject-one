import { reactive } from "vue";
import AnswerHistory from "./answer-history.ts";
import { bankMap } from "./question-bank.ts";
import chooser from "./chooser.ts";
import type { SAnswerHistory } from "./static";
import { refRawField } from "../utils/responsive.ts";

function defaultState() {
    return {
        history: [] as SAnswerHistory[],
        disabledBanks: [] as string[],
        enableUnreach: true,
        enableRight: true,
        enableWrong: true,
        enableSingle: true,
        enableMultiple: true,
        enableJudge: true,
        autoCommit: false,
        autoNext: false,
        countViewType: "type" as "type" | "history" | "none",
    };
}

export const states = defaultState();

const localStorageKey = "app-state";

export function saveState() {
    states.enableUnreach = chooser.enableUnreach.value;
    states.enableRight = chooser.enableRight.value;
    states.enableWrong = chooser.enableWrong.value;
    states.disabledBanks = Object.keys(bankMap).filter(
        (bankId) => !chooser.enabledBanks.value.includes(bankMap[bankId]),
    );
    states.enableSingle = chooser.enableSingle.value;
    states.enableMultiple = chooser.enableMultiple.value;
    states.enableJudge = chooser.enableJudge.value;
    states.history = answerHistories.map((history) => history.toFile());

    localStorage.setItem(localStorageKey, JSON.stringify(states));
}

export function loadState() {
    const stateStr = localStorage.getItem(localStorageKey);
    if (stateStr) {
        try {
            const loadedState = JSON.parse(stateStr);
            states.history = loadedState.history || [];
            states.disabledBanks = loadedState.disabledBanks || [];
            states.enableUnreach = loadedState.enableUnreach ?? true;
            states.enableRight = loadedState.enableRight ?? true;
            states.enableWrong = loadedState.enableWrong ?? true;
            states.enableSingle = loadedState.enableSingle ?? true;
            states.enableMultiple = loadedState.enableMultiple ?? true;
            states.enableJudge = loadedState.enableJudge ?? true;
            states.autoCommit = loadedState.autoCommit ?? false;
            states.autoNext = loadedState.autoNext ?? false;
            states.countViewType = loadedState.countViewType || "type";
        } catch (e) {
            console.error("Failed to load app-state from localStorage:", e);
        }
    }
    const enabledBanks = [];
    for (const bankId in bankMap) {
        if (!states.disabledBanks.includes(bankId)) {
            enabledBanks.push(bankMap[bankId]);
        }
    }
    answerHistories.length = 0;
    for (const bank of Object.values(bankMap)) {
        for (const question of bank.questions) {
            question.history.length = 0;
        }
    }
    for (const history of states.history) {
        const bank = bankMap[history.bankId];
        if (!bank) continue;
        const question = bank.questions.find(
            (q) => q.id() === history.questionId,
        );
        if (!question) continue;
        try {
            const answerHistory = AnswerHistory.fromFile(
                question,
                history.answer,
            );
            question.history.push(answerHistory);
            answerHistories.push(answerHistory);
        } catch (e) {
            console.error("Failed to create AnswerHistory from file:", e);
        }
    }
    // chooser.init>syncUiState 依赖历史记录顺序不能换
    chooser.init(
        enabledBanks,
        states.enableUnreach,
        states.enableRight,
        states.enableWrong,
        states.enableSingle,
        states.enableMultiple,
        states.enableJudge,
    );
}

export function resetState() {
    Object.assign(states, defaultState());
}

export const autoCommit = refRawField(
    () => states.autoCommit,
    (value) => {
        states.autoCommit = value;
        saveState();
    },
);
export const autoNext = refRawField(
    () => states.autoNext,
    (value) => {
        states.autoNext = value;
        saveState();
    },
);
export const answerHistories: AnswerHistory[] = reactive([]);
