/**
 * Utility to robustly parse JSON from AI model outputs.
 * Handles common issues like markdown fences, unescaped newlines, 
 * backtick literals, and trailing commas.
 */
export class AIJsonParser {
    /**
     * Main entry point to parse JSON from AI content.
     */
    static parse<T = any>(content: string): T {
        let raw = content.trim();
        console.log(`[AIJsonParser] Starting parse. Input length: ${raw.length}`);

        // 1. Try standard parse immediately (most common case for good models)
        try {
            return JSON.parse(raw) as T;
        } catch (e) {
            console.log('[AIJsonParser] Raw parse failed, attempting extraction/repair...');
        }

        // 2. Extract JSON block (strip markdown, noise)
        raw = this.extractJsonBlock(raw);
        console.log(`[AIJsonParser] Extracted block length: ${raw.length}`);

        // 3. Try standard parse again on extracted content
        try {
            return JSON.parse(raw) as T;
        } catch (e) {
            // Continue to repairs
        }

        // 4. Repairs
        console.log('[AIJsonParser] Attempting repairs...');
        let repaired = raw;

        // Repair common issues
        repaired = this.handleBackticksSafe(repaired);
        repaired = this.closeTruncatedJson(repaired);
        repaired = this.repairJson(repaired);

        try {
            const parsed = JSON.parse(repaired);
            console.log('[AIJsonParser] Repaired JSON.parse succeeded.');
            return parsed as T;
        } catch (repairError) {
            console.warn('[AIJsonParser] Repair failed, attempting key-value extraction...');
            // 5. Last resort: Key-value extractor
            try {
                const extracted = this.extractJsonKeyValues(raw);
                if (Object.keys(extracted).length > 0) {
                    console.log(`[AIJsonParser] Extraction complete. Keys found: ${Object.keys(extracted).length}`);
                    return extracted as T;
                }
            } catch (extractError) {
                console.error('[AIJsonParser] Key-value extraction crashed:', extractError);
            }

            const err = repairError as Error;
            console.error('[AIJsonParser] Final Parse Error:', err.message);
            throw new Error(`Failed to parse AI response: ${err.message}`);
        }
    }

    private static extractJsonBlock(raw: string): string {
        // Strip markdown code fences (```json ... ```) 
        // Handles cases where there might be text before/after the fence
        const fenceRegex = /```(?:json)?\s*([\s\S]*?)```/i;
        const match = raw.match(fenceRegex);
        if (match && match[1]) {
            return match[1].trim();
        }

        // Find the outermost {...} or [...] block
        const firstBrace = raw.indexOf('{');
        const firstBracket = raw.indexOf('[');
        const startIdx = (firstBrace !== -1 && (firstBracket === -1 || firstBrace < firstBracket)) ? firstBrace : firstBracket;

        if (startIdx === -1) return raw;

        const closer = raw[startIdx] === '{' ? '}' : ']';
        const lastCloser = raw.lastIndexOf(closer);

        if (lastCloser !== -1 && lastCloser > startIdx) {
            return raw.substring(startIdx, lastCloser + 1);
        }

        return raw;
    }

    private static handleBackticksSafe(raw: string): string {
        // Only replace backticks if they are NOT clearly inside a double-quoted string
        // This is a rough heuristic to avoid corrupting valid inline code in strings.
        // If the model did: "field": `value`, we want to fix it.
        // If the model did: "field": "code `is here`", we should leave it.
        let result = '';
        let inString = false;
        let i = 0;
        const len = raw.length;

        while (i < len) {
            const ch = raw[i];
            if (ch === '\\' && inString) {
                result += ch + (raw[i + 1] || '');
                i += 2;
                continue;
            }
            if (ch === '"') {
                inString = !inString;
                result += ch;
                i++;
                continue;
            }
            if (ch === '`') {
                if (!inString) {
                    // Start of a backtick block outside a double-quoted string
                    // Find the end backtick
                    const endIdx = raw.indexOf('`', i + 1);
                    if (endIdx !== -1) {
                        const inner = raw.substring(i + 1, endIdx);
                        result += JSON.stringify(inner); // Wraps in double quotes and escapes
                        i = endIdx + 1;
                        continue;
                    }
                }
            }
            result += ch;
            i++;
        }
        return result;
    }

    private static repairJson(raw: string): string {
        // Remove trailing commas before closing braces/brackets
        let fixed = raw.replace(/,\s*([\]}])/g, '$1');

        // Replace literal (unescaped) newlines and tabs inside JSON strings
        // Also handle unescaped quotes if they are followed by a comma or brace
        let result = '';
        let inString = false;
        let i = 0;
        while (i < fixed.length) {
            const ch = fixed[i];

            // Handle escape sequences
            if (ch === '\\') {
                result += ch + (fixed[i + 1] ?? '');
                i += 2;
                continue;
            }

            if (ch === '"') {
                // Heuristic for unescaped quote: if it's in a string and NOT followed by : , } ] or whitespace + one of those
                if (inString) {
                    const nextContent = fixed.substring(i + 1).trim();
                    const isClosingQuote = nextContent.startsWith(',') ||
                        nextContent.startsWith('}') ||
                        nextContent.startsWith(']') ||
                        nextContent.startsWith(':') ||
                        nextContent.length === 0;

                    if (!isClosingQuote) {
                        // This is likely an unescaped quote inside a string (e.g. content: "He said "Hello"")
                        result += '\\"';
                        i++;
                        continue;
                    }
                }
                inString = !inString;
                result += ch;
                i++;
                continue;
            }

            if (inString) {
                if (ch === '\n') { result += '\\n'; i++; continue; }
                if (ch === '\r') { result += '\\r'; i++; continue; }
                if (ch === '\t') { result += '\\t'; i++; continue; }
            }
            result += ch;
            i++;
        }
        return result;
    }

    private static extractJsonKeyValues(raw: string): Record<string, any> {
        const result: Record<string, any> = {};
        let i = 0;
        const len = raw.length;

        const skipWhitespace = () => { while (i < len && /\s/.test(raw[i])) i++; };

        const readString = (): string | null => {
            if (raw[i] !== '"') return null;
            i++;
            let str = '';
            while (i < len) {
                const ch = raw[i];
                if (ch === '\\') {
                    str += ch + (raw[i + 1] ?? '');
                    i += 2;
                } else if (ch === '"') {
                    i++;
                    return str;
                } else {
                    str += ch;
                    i++;
                }
            }
            return str;
        };

        skipWhitespace();
        if (raw[i] === '{') i++;

        while (i < len) {
            skipWhitespace();
            if (i >= len || raw[i] === '}') break;
            if (raw[i] === ',') { i++; continue; }

            const key = readString();
            if (key === null) { i++; continue; }

            skipWhitespace();
            if (raw[i] === ':') i++;
            skipWhitespace();

            if (raw[i] === '"') {
                const value = readString();
                if (key && value !== null) {
                    try {
                        result[key] = JSON.parse('"' + value + '"');
                    } catch {
                        result[key] = value;
                    }
                }
            } else if (raw[i] === '{' || raw[i] === '[') {
                const opener = raw[i];
                const closer = opener === '{' ? '}' : ']';
                let depth = 0;
                const start = i;
                while (i < len) {
                    if (raw[i] === '"') { readString(); continue; }
                    if (raw[i] === opener) depth++;
                    else if (raw[i] === closer) { depth--; if (depth === 0) { i++; break; } }
                    else i++;
                }
                try {
                    result[key] = JSON.parse(raw.substring(start, i));
                } catch {
                    result[key] = raw.substring(start, i);
                }
            } else {
                const start = i;
                while (i < len && !/[,}\]]/.test(raw[i])) i++;
                const prim = raw.substring(start, i).trim();
                try { result[key] = JSON.parse(prim); } catch { result[key] = prim; }
            }
        }

        return result;
    }

    /**
     * Attempts to close unclosed brackets and braces for truncated JSON responses.
     */
    private static closeTruncatedJson(raw: string): string {
        let fixed = raw.trim();
        const stack: string[] = [];
        let inString = false;
        let i = 0;

        while (i < fixed.length) {
            const ch = fixed[i];
            if (ch === '\\' && inString) {
                i += 2;
                continue;
            }
            if (ch === '"') {
                inString = !inString;
            } else if (!inString) {
                if (ch === '{' || ch === '[') stack.push(ch);
                else if (ch === '}' || ch === ']') stack.pop();
            }
            i++;
        }

        if (inString) {
            fixed += '"'; // Close trailing string
        }

        while (stack.length > 0) {
            const last = stack.pop();
            if (last === '{') fixed += '}';
            else if (last === '[') fixed += ']';
        }

        return fixed;
    }
}
