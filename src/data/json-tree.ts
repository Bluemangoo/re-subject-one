import type { SBank, SFile, SOption, SQuestion } from "./static";
import placeHolderData from "./bank-example.json";
import QuestionBank, { bankMap } from "./question-bank.ts";
import {
    answerHistories,
    loadState,
    resetState,
    saveState,
    states,
} from "./state.ts";
import chooser from "./chooser.ts";

export const treeRoot: SFile = {
    banks: [],
};

const KEY_JSON_TREE = "subject-one:bank";

const TRUE_VALS = new Set(["t", "true", "yes", "y", "√", "对", "正确"]);
const FALSE_VALS = new Set(["f", "false", "no", "n", "×", "x", "错", "错误"]);

const isObj = (v: unknown): v is Record<string, unknown> =>
    typeof v === "object" && v !== null && !Array.isArray(v);
const isNonEmptyStr = (v: unknown): v is string =>
    typeof v === "string" && v.trim().length > 0;
const isStrArr = (v: unknown): v is string[] =>
    Array.isArray(v) && v.every((x) => typeof x === "string");
const normOptId = (id: string) => (/^[a-z]$/.test(id) ? id.toUpperCase() : id);

function parseJudge(v: unknown): boolean | null {
    if (typeof v === "boolean") return v;
    if (typeof v !== "string") return null;
    const s = v.trim().toLowerCase();
    if (TRUE_VALS.has(s)) return true;
    if (FALSE_VALS.has(s)) return false;
    return null;
}

function genId(used: Set<string>): string {
    let id = "";
    do {
        id =
            typeof crypto !== "undefined" && crypto.randomUUID
                ? crypto.randomUUID()
                : `q_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    } while (used.has(id));
    return id;
}

function parseOptions(
    raw: unknown,
    prefix: string,
    warnings: string[],
): SOption[] | null {
    if (!Array.isArray(raw) || raw.length === 0) {
        warnings.push(`${prefix} 缺少有效 options，已跳过。`);
        return null;
    }
    const opts: SOption[] = [];
    const seen = new Set<string>();
    for (const item of raw) {
        if (
            !isObj(item) ||
            !isNonEmptyStr(item.id) ||
            typeof item.text !== "string" ||
            (item.image !== undefined && typeof item.image !== "string")
        ) {
            warnings.push(`${prefix} 存在格式错误的选项，已跳过。`);
            return null;
        }
        const id = normOptId(item.id);
        if (seen.has(id)) {
            warnings.push(`${prefix} 存在重复选项 id "${id}"，已跳过。`);
            return null;
        }
        seen.add(id);
        opts.push({
            id,
            text: item.text,
            ...(item.image !== undefined ? { image: item.image } : {}),
        });
    }
    return opts;
}

function validateQuestion(
    raw: unknown,
    bankId: string,
    index: number,
    usedIds: Set<string>,
    warnings: string[],
): SQuestion | null {
    if (!isObj(raw)) {
        warnings.push(
            `题库 ${bankId} 第 ${index + 1} 题不是有效对象，已跳过。`,
        );
        return null;
    }

    let id: string;
    if (isNonEmptyStr(raw.id)) {
        id = raw.id;
    } else {
        id = genId(usedIds);
        warnings.push(
            `题库 ${bankId} 第 ${index + 1} 题缺少 id，已自动生成 "${id}"。`,
        );
    }
    const prefix = `题库 ${bankId} 问题 ${id}`;

    if (
        typeof raw.stem !== "string" ||
        (raw.images !== undefined && !isStrArr(raw.images)) ||
        (raw.tags !== undefined && !isStrArr(raw.tags)) ||
        (raw.explanation !== undefined && typeof raw.explanation !== "string")
    ) {
        warnings.push(`${prefix} 基础字段格式错误，已跳过。`);
        return null;
    }

    let type = raw.type;
    if (type === undefined || type === null || type === "") {
        if (Array.isArray(raw.options) && raw.options.length > 0) {
            type = Array.isArray(raw.answer)
                ? "multiple"
                : typeof raw.answer === "string"
                  ? "single"
                  : undefined;
        } else if (parseJudge(raw.answer) !== null) {
            type = "judge";
        }
        if (type) {
            warnings.push(`${prefix} 缺少 type，已推断为 "${type}"。`);
        }
    }

    const base = {
        id,
        stem: raw.stem,
        ...(raw.images !== undefined ? { images: raw.images } : {}),
        ...(raw.tags !== undefined ? { tags: raw.tags } : {}),
        ...(raw.explanation !== undefined
            ? { explanation: raw.explanation }
            : {}),
    };

    if (type === "single") {
        const options = parseOptions(raw.options, prefix, warnings);
        if (!options || !isNonEmptyStr(raw.answer)) {
            if (options)
                warnings.push(`${prefix} 单选题 answer 无效，已跳过。`);
            return null;
        }
        const answer = normOptId(raw.answer);
        if (!options.some((o) => o.id === answer)) {
            warnings.push(
                `${prefix} 单选题答案 "${answer}" 不在选项中，已跳过。`,
            );
            return null;
        }
        return { ...base, type: "single", options, answer };
    }

    if (type === "multiple") {
        const options = parseOptions(raw.options, prefix, warnings);
        if (!options || !isStrArr(raw.answer) || raw.answer.length === 0) {
            if (options)
                warnings.push(`${prefix} 多选题 answer 无效，已跳过。`);
            return null;
        }
        const optIds = new Set(options.map((o) => o.id));
        const answer = raw.answer.map(normOptId);
        if (
            new Set(answer).size !== answer.length ||
            answer.some((a) => !optIds.has(a))
        ) {
            warnings.push(`${prefix} 多选题答案重复或不在选项中，已跳过。`);
            return null;
        }
        return { ...base, type: "multiple", options, answer };
    }

    if (type === "judge") {
        const answer = parseJudge(raw.answer);
        if (answer === null) {
            warnings.push(
                `${prefix} 判断题 answer "${String(raw.answer)}" 无法解析为布尔值，已跳过。`,
            );
            return null;
        }
        return { ...base, type: "judge", answer };
    }

    warnings.push(
        `${prefix} 的 type "${String(raw.type)}" 无效且无法推断，已跳过。`,
    );
    return null;
}

type Maybe<T> = Partial<T> & Record<string, any>;

export function importFromJson(json: unknown): string[] {
    const warnings: string[] = [];
    if (!isObj(json) || !Array.isArray(json.banks)) {
        warnings.push("导入数据格式错误：根节点必须是包含 banks 数组的对象。");
        return warnings;
    }

    for (let i = 0; i < json.banks.length; i++) {
        const rawBank: Maybe<SBank> = json.banks[i];
        if (
            !isObj(rawBank) ||
            !isNonEmptyStr(rawBank.id) ||
            typeof rawBank.title !== "string" ||
            typeof rawBank.description !== "string" ||
            !Array.isArray(rawBank.questions)
        ) {
            warnings.push(`第 ${i + 1} 个题库格式错误，已跳过。`);
            continue;
        }

        let bank: SBank | undefined = treeRoot.banks.find(
            (b) => b.id === rawBank.id,
        );
        if (!bank) {
            bank = {
                id: rawBank.id,
                title: rawBank.title,
                description: rawBank.description,
                questions: [],
            };
            treeRoot.banks.push(bank);
        } else {
            if (bank.title !== rawBank.title) {
                warnings.push(
                    `题库 ${rawBank.id} 标题不匹配: 旧 ${bank.title} - 新 ${rawBank.title}`,
                );
            }
            if (bank.description !== rawBank.description) {
                warnings.push(
                    `题库 ${rawBank.id} 描述不匹配: 旧 ${bank.description} - 新 ${rawBank.description}`,
                );
            }
        }

        const usedIds = new Set(bank.questions.map((q) => q.id));
        for (let j = 0; j < rawBank.questions.length; j++) {
            const q = validateQuestion(
                rawBank.questions[j],
                rawBank.id,
                j,
                usedIds,
                warnings,
            );
            if (!q) continue;
            usedIds.add(q.id);

            const idx = bank.questions.findIndex((item) => item.id === q.id);
            if (idx === -1) {
                bank.questions.push(q);
            } else {
                warnings.push(
                    `题库 ${rawBank.id} 中已经存在问题 ${q.id}，已覆盖旧问题。`,
                );
                bank.questions[idx] = q;
            }
        }
    }

    return warnings;
}

export function clearTree() {
    treeRoot.banks = [];
}

export function saveTreeToLocalStorage() {
    localStorage.setItem(KEY_JSON_TREE, JSON.stringify(treeRoot));
}
export function loadDefaultTree() {
    clearTree();
    importFromJson(placeHolderData as any);
    saveTreeToLocalStorage();
}

export function loadTreeFromLocalStorage() {
    const json = localStorage.getItem(KEY_JSON_TREE);
    if (json) {
        try {
            const parsed = JSON.parse(json);
            importFromJson(parsed);
        } catch (e) {
            console.error("Failed to load json-tree from localStorage:", e);
        }
    } else {
        importFromJson(placeHolderData as any);
    }
}

export function initData() {
    loadTreeFromLocalStorage();
    for (const bank of treeRoot.banks) {
        bankMap[bank.id] = new QuestionBank(bank);
    }
    loadState();
}
export function clearData() {
    clearTree();
    for (const bankId in bankMap) {
        delete bankMap[bankId];
    }
    answerHistories.length = 0;
    chooser.init(
        [],
        states.enableUnreach,
        states.enableRight,
        states.enableWrong,
        states.enableSingle,
        states.enableMultiple,
        states.enableJudge,
    );
    resetState();
    saveTreeToLocalStorage();
    saveState();
}
