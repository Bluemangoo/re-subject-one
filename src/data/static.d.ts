export interface SOption {
    id: string; // eg "A", "B"
    text: string;
    image?: string;
}
export type SAnswer = string | string[] | boolean;
export interface SQuestionBase {
    id: string;
    type: "single" | "multiple" | "judge";
    stem: string;
    images?: string[];
    tags?: string[];
    answer: SAnswer;
    explanation?: string;
}
export interface SQuestionSingle extends SQuestionBase {
    type: "single";
    options: SOption[];
    answer: string;
}

export interface SQuestionMultiple extends SQuestionBase {
    type: "multiple";
    options: SOption[];
    answer: string[];
}

export interface SQuestionJudge extends SQuestionBase {
    type: "judge";
    answer: boolean;
}
export type SQuestion = SQuestionSingle | SQuestionMultiple | SQuestionJudge;
export interface SBank {
    id: string;
    title: string;
    description: string;
    questions: SQuestion[];
}
export interface SFile {
    banks: SBank[];
}
export interface SAnswerHistory {
    bankId: string;
    questionId: string;
    answer: (string | boolean)[];
}
