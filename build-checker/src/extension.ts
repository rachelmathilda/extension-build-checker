import * as vscode from 'vscode';
import { detectPlatform } from './platformDetector';
import { parseOutput, hasErrors } from './outputParser';
import { BuildRunner } from './buildRunner';
import { BuildHistoryProvider } from './buildHistoryProvider';
import { WatchManager } from './watchManager';

let statusBarItem: vscode.StatusBarItem;
let watchStatusBarItem: vscode.StatusBarItem;
let diagnosticCollection: vscode.DiagnosticCollection;
let historyProvider: BuildHistoryProvider;
let watchManager: WatchManager;

export function activate(context: vscode.ExtensionContext) {
    const outputChannel = vscode.window.createOutputChannel('Build Checker');
    const buildRunner = new BuildRunner(outputChannel);

    diagnosticCollection = vscode.languages.createDiagnosticCollection('buildChecker');
    context.subscriptions.push(diagnosticCollection);

    historyProvider = new BuildHistoryProvider();
    vscode.window.registerTreeDataProvider('buildChecker.history', historyProvider);

    watchManager = new WatchManager();
    context.subscriptions.push(watchManager);

    statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
    statusBarItem.command = 'buildChecker.runBuild';
    statusBarItem.text = '$(play) Build Checker';
    statusBarItem.tooltip = 'Klik untuk menjalankan build';
    statusBarItem.show();
    context.subscriptions.push(statusBarItem);

    watchStatusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 99);
    watchStatusBarItem.command = 'buildChecker.toggleWatch';
    watchStatusBarItem.text = '$(eye-closed) Watch: off';
    watchStatusBarItem.tooltip = 'Klik untuk toggle watch mode';
    watchStatusBarItem.show();
    context.subscriptions.push(watchStatusBarItem);

    const runBuildCommand = vscode.commands.registerCommand('buildChecker.runBuild', async () => {
        await runBuild(buildRunner);
    });

    const toggleWatchCommand = vscode.commands.registerCommand('buildChecker.toggleWatch', () => {
        if (watchManager.isActive()) {
            watchManager.stop();
            watchStatusBarItem.text = '$(eye-closed) Watch: off';
            vscode.window.showInformationMessage('Watch mode dimatikan.');
        } else {
            watchManager.start(() => {
                runBuild(buildRunner);
            });
            watchStatusBarItem.text = '$(eye) Watch: on';
            vscode.window.showInformationMessage('Watch mode aktif. Build otomatis saat file disimpan.');
        }
    });

    const clearHistoryCommand = vscode.commands.registerCommand('buildChecker.clearHistory', () => {
        historyProvider.clear();
    });

    context.subscriptions.push(runBuildCommand, toggleWatchCommand, clearHistoryCommand);
}

async function runBuild(buildRunner: BuildRunner): Promise<void> {
    const workspaceFolders = vscode.workspace.workspaceFolders;
    if (!workspaceFolders || workspaceFolders.length === 0) {
        vscode.window.showErrorMessage('Tidak ada folder workspace yang terbuka.');
        return;
    }

    const workspaceRoot = workspaceFolders[0].uri.fsPath;
    const config = detectPlatform(workspaceRoot);

    const customCommand = vscode.workspace.getConfiguration('buildChecker').get<string>('customCommand', '');

    if (customCommand.trim()) {
        const parts = customCommand.trim().split(' ');
        config.platform = config.platform === 'unknown' ? 'unknown' : config.platform;
        config.buildCommand = parts[0];
        config.buildArgs = parts.slice(1);
    } else if (config.platform === 'unknown') {
        vscode.window.showWarningMessage('Build Checker tidak dapat mendeteksi jenis project ini. Set buildChecker.customCommand di settings.');
        return;
    }

    statusBarItem.text = '$(sync~spin) Building...';

    const result = await buildRunner.run(config, workspaceRoot);
    const issues = parseOutput(result.output);
    const failed = hasErrors(issues) || !result.success;

    updateDiagnostics(issues, workspaceRoot);

    historyProvider.addEntry({
        timestamp: new Date(),
        platform: config.platform,
        success: !failed,
        durationMs: result.durationMs,
        issueCount: issues.length
    });

    statusBarItem.text = failed ? '$(error) Build failed' : '$(check) Build success';

    if (failed) {
        vscode.window.showErrorMessage(`Build gagal (${issues.length} issue ditemukan).`);
    } else {
        vscode.window.showInformationMessage(`Build berhasil dalam ${result.durationMs}ms.`);
    }
}

function updateDiagnostics(issues: ReturnType<typeof parseOutput>, workspaceRoot: string): void {
    diagnosticCollection.clear();

    const byFile = new Map<string, vscode.Diagnostic[]>();

    for (const issue of issues) {
        const filePath = issue.file.startsWith('/') ? issue.file : `${workspaceRoot}/${issue.file}`;
        const range = new vscode.Range(
            Math.max(0, issue.line - 1),
            Math.max(0, issue.column - 1),
            Math.max(0, issue.line - 1),
            Math.max(0, issue.column - 1) + 1
        );

        const severity = issue.severity === 'error'
            ? vscode.DiagnosticSeverity.Error
            : vscode.DiagnosticSeverity.Warning;

        const diagnostic = new vscode.Diagnostic(range, issue.message, severity);
        diagnostic.source = 'Build Checker';

        const existing = byFile.get(filePath) || [];
        existing.push(diagnostic);
        byFile.set(filePath, existing);
    }

    for (const [filePath, diagnostics] of byFile) {
        diagnosticCollection.set(vscode.Uri.file(filePath), diagnostics);
    }
}

export function deactivate() {
    diagnosticCollection?.clear();
}
