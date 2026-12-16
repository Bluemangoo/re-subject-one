import MarkdownIt from "markdown-it";
import LRUCache from "./lru-cache.ts";
import { katex } from "@mdit/plugin-katex";

const md = new MarkdownIt({
    html: true,
    linkify: true,
    typographer: true,
    breaks: true,
}).use(katex, {
    delimiters: "dollars",
    throwOnError: false,
});

function fixDollarMath(content: string): string {
    return content.replace(
        /(```[\s\S]*?```|`[^`\n]+`)|([^\n]*?)\$\$([\s\S]*?)\$\$([ \t]*[^\n]*)/g,
        (_, code, leading, body, trailing) => {
            if (code) return code;
            const prefix = leading.trim()
                ? `${leading.trimEnd()}\n\n`
                : leading;
            const suffix = trailing.trim()
                ? `\n\n${trailing.trimStart()}`
                : trailing;
            return `${prefix}$$${body}$$${suffix}`;
        },
    );
}

const cache = new LRUCache<string, string>(100);

export function renderMarkdown(content: string, key?: string): string {
    if (content.length == 0) {
        return "";
    }
    const cacheKey = key === undefined ? "c" + content : "k" + key;

    const cached = cache.get(cacheKey);
    if (cached !== undefined) {
        return cached;
    }

    const rendered = md.render(fixDollarMath(content));
    cache.put(cacheKey, rendered);
    return rendered;
}
