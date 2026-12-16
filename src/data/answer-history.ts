import Question, { optionLetters } from "./question.ts";
import type { SAnswerHistory } from "./static";

export default class AnswerHistory {
    readonly question: Question;
    readonly answer: symbol[];
    protected _diff: [symbol[], symbol[]] | null = null; // (more, less)
    constructor(question: Question, answer: symbol[]) {
        this.question = question;
        this.answer = [...answer];
    }
    static fromFile(
        question: Question,
        answer: (string | boolean)[],
    ): AnswerHistory {
        const answerSymbols = answer.map((value) => optionLetters.find(value));
        const options = question.options().map(([key]) => key);
        if (answerSymbols.some((key) => !options.includes(key))) {
            console.log(answerSymbols, options);
            throw new Error(
                `AnswerHistory.fromFile: answer contains invalid option for question ${question.id()}`,
            );
        }
        return new AnswerHistory(question, answerSymbols as symbol[]);
    }
    toFile(): SAnswerHistory {
        return {
            bankId: this.question.bank.id,
            questionId: this.question.id(),
            answer: this.answer.map(
                (symbol) => optionLetters.get(symbol).value,
            ),
        };
    }
    check(): boolean {
        if (this._diff == null) {
            this.diff();
        }
        return this._diff![0].length === 0 && this._diff![1].length === 0;
    }
    diff(): [symbol[], symbol[]] {
        if (this._diff == null) {
            const options = this.question.rightOptions();
            const answerSet = new Set(this.answer);
            const more: symbol[] = [];
            const less: symbol[] = [];

            for (const key of options) {
                if (answerSet.has(key)) {
                    answerSet.delete(key);
                } else {
                    less.push(key);
                }
            }

            more.push(...answerSet);

            this._diff = [more, less];
        }
        return this._diff;
    }
}
