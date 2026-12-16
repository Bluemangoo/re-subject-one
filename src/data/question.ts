import type { SQuestion } from "./static";
import type AnswerHistory from "./answer-history.ts";
import type QuestionBank from "./question-bank.ts";
import { shallowReactive } from "vue";

export class OptionLetter {
    readonly display: string;
    readonly value: string | boolean;
    constructor(display: string, value: string | boolean) {
        this.display = display;
        this.value = value;
    }
}
class OptionLetters {
    protected readonly options = new Map<symbol, OptionLetter>();
    readonly TRUE = Symbol("true");
    readonly FALSE = Symbol("false");
    constructor() {
        this.options.set(this.TRUE, new OptionLetter("√", true));
        this.options.set(this.FALSE, new OptionLetter("✗", false));
    }
    get(key: symbol): OptionLetter {
        return this.options.get(key)!;
    }

    find(value: string | boolean): symbol {
        for (const [key, option] of this.options) {
            if (option.value === value) {
                return key;
            }
        }
        const display = value.toString().slice(0, 1).toUpperCase();
        const key = Symbol(display);
        this.options.set(key, new OptionLetter(display, value));
        return key;
    }
}
export const optionLetters = new OptionLetters();

export default class Question {
    protected readonly bindData: SQuestion;
    readonly bank: QuestionBank;
    readonly history: AnswerHistory[] = shallowReactive([]);

    constructor(bindData: SQuestion, bank: QuestionBank) {
        this.bindData = bindData;
        this.bank = bank;
    }
    type(): SQuestion["type"] {
        return this.bindData.type;
    }
    displayType(): string {
        if (this.bindData.type === "single") {
            return "单选题";
        } else if (this.bindData.type === "multiple") {
            return "多选题";
        } else if (this.bindData.type === "judge") {
            return "判断题";
        } else {
            return "未知题型";
        }
    }
    id(): string {
        return this.bindData.id;
    }
    stem(): string {
        return this.bindData.stem;
    }
    images(): string[] {
        return this.bindData.images || [];
    }
    protected _options: [symbol, string, string | undefined][] | null = null;
    protected _rightOptions: symbol[] | null = null;
    options(): [symbol, string, string | undefined][] {
        if (this._options) {
            return this._options;
        }
        if (this.bindData.type === "judge") {
            this._options = [
                [optionLetters.TRUE, "正确", undefined],
                [optionLetters.FALSE, "错误", undefined],
            ];
        } else {
            const sorted = this.bindData.options.sort((a, b) =>
                a.id.localeCompare(b.id),
            );
            this._options = sorted.map((option) => [
                optionLetters.find(option.id),
                option.text,
                option.image,
            ]);
        }
        return this._options;
    }
    rightOptions(): symbol[] {
        if (this._rightOptions) {
            return this._rightOptions;
        }
        if (this.bindData.type !== "multiple") {
            this._rightOptions = [optionLetters.find(this.bindData.answer)];
        } else {
            this._rightOptions = this.bindData.answer.map((id) =>
                optionLetters.find(id),
            );
        }
        return this._rightOptions;
    }
    answer(): SQuestion["answer"] {
        return this.bindData.answer;
    }
    explanation(): string | undefined {
        return this.bindData.explanation;
    }
    corrected(): boolean {
        if (this.history.length === 0) {
            return false;
        }
        return this.history[this.history.length - 1].check();
    }
    reached(): boolean {
        return this.history.length > 0;
    }
    toString(withExplain = false): string {
        let str = this.bindData.stem;
        str += "\n";
        for (const [key, text] of this.options()) {
            str += `\n${optionLetters.get(key).display}. ${text}`;
        }
        if (withExplain && this.bindData.explanation) {
            str += `\n\n解析：${this.bindData.explanation}`;
        }
        return str;
    }
}
