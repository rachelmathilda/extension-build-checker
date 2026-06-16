import * as vscode from 'vscode';

export class WatchManager {
    private watcher: vscode.FileSystemWatcher | undefined;
    private debounceTimer: NodeJS.Timeout | undefined;
    private active = false;

    isActive(): boolean {
        return this.active;
    }

    start(onTrigger: () => void): void {
        if (this.active) {
            return;
        }

        const config = vscode.workspace.getConfiguration('buildChecker');
        const debounceMs = config.get<number>('debounceMs', 500);

        this.watcher = vscode.workspace.createFileSystemWatcher(
            '**/*.{dart,ts,tsx,js,jsx,java,kt,gradle}'
        );

        const trigger = () => {
            if (this.debounceTimer) {
                clearTimeout(this.debounceTimer);
            }
            this.debounceTimer = setTimeout(onTrigger, debounceMs);
        };

        this.watcher.onDidChange(trigger);
        this.watcher.onDidCreate(trigger);
        this.watcher.onDidDelete(trigger);

        this.active = true;
    }

    stop(): void {
        if (this.debounceTimer) {
            clearTimeout(this.debounceTimer);
            this.debounceTimer = undefined;
        }
        this.watcher?.dispose();
        this.watcher = undefined;
        this.active = false;
    }

    dispose(): void {
        this.stop();
    }
}
