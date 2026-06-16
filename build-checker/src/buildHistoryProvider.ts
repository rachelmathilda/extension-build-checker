import * as vscode from 'vscode';

export interface BuildHistoryEntry {
    timestamp: Date;
    platform: string;
    success: boolean;
    durationMs: number;
    issueCount: number;
}

export class BuildHistoryProvider implements vscode.TreeDataProvider<BuildHistoryEntry> {
    private _onDidChangeTreeData = new vscode.EventEmitter<void>();
    readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

    private entries: BuildHistoryEntry[] = [];

    addEntry(entry: BuildHistoryEntry): void {
        this.entries.unshift(entry);
        if (this.entries.length > 50) {
            this.entries.pop();
        }
        this._onDidChangeTreeData.fire();
    }

    clear(): void {
        this.entries = [];
        this._onDidChangeTreeData.fire();
    }

    getTreeItem(element: BuildHistoryEntry): vscode.TreeItem {
        const timeLabel = element.timestamp.toLocaleTimeString();
        const item = new vscode.TreeItem(`${timeLabel} — ${element.platform}`);

        item.description = element.success
            ? `${element.durationMs}ms`
            : `${element.issueCount} issue(s)`;

        item.iconPath = new vscode.ThemeIcon(
            element.success ? 'pass' : 'error',
            new vscode.ThemeColor(element.success ? 'testing.iconPassed' : 'testing.iconFailed')
        );

        return item;
    }

    getChildren(element?: BuildHistoryEntry): BuildHistoryEntry[] {
        if (element) {
            return [];
        }
        return this.entries;
    }
}
