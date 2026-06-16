export type Severity = 'error' | 'warning';

export interface ParsedIssue {
    file: string;
    line: number;
    column: number;
    message: string;
    severity: Severity;
}

const PATTERNS: { regex: RegExp; severity: Severity }[] = [
    { regex: /^(.+\.dart):(\d+):(\d+):\s*(?:Error|error):\s*(.+)$/m, severity: 'error' },
    { regex: /^(.+\.dart):(\d+):(\d+):\s*(?:Warning|warning):\s*(.+)$/m, severity: 'warning' },
    { regex: /^(.+\.(?:ts|tsx|js|jsx)):(\d+):(\d+)\s*-\s*error\s*(?:TS\d+)?:?\s*(.+)$/m, severity: 'error' },
    { regex: /^(.+\.(?:ts|tsx|js|jsx)):(\d+):(\d+)\s*-\s*warning\s*(?:TS\d+)?:?\s*(.+)$/m, severity: 'warning' },
    { regex: /^(.+\.(?:java|kt)):(\d+):\s*error:\s*(.+)$/m, severity: 'error' },
    { regex: /^(.+\.(?:java|kt)):(\d+):\s*warning:\s*(.+)$/m, severity: 'warning' }
];

export function parseOutput(output: string): ParsedIssue[] {
    const issues: ParsedIssue[] = [];
    const lines = output.split('\n');

    for (const line of lines) {
        for (const { regex, severity } of PATTERNS) {
            const match = line.match(regex);
            if (match) {
                const hasColumn = match.length >= 5;
                issues.push({
                    file: match[1],
                    line: parseInt(match[2], 10),
                    column: hasColumn ? parseInt(match[3], 10) : 1,
                    message: hasColumn ? match[4] : match[3],
                    severity
                });
                break;
            }
        }
    }

    return issues;
}

export function hasErrors(issues: ParsedIssue[]): boolean {
    return issues.some(i => i.severity === 'error');
}
