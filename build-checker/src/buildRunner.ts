import * as vscode from 'vscode';
import * as cp from 'child_process';
import { PlatformConfig } from './platformDetector';

export interface BuildResult {
    success: boolean;
    output: string;
    durationMs: number;
}

export class BuildRunner {
    private outputChannel: vscode.OutputChannel;

    constructor(outputChannel: vscode.OutputChannel) {
        this.outputChannel = outputChannel;
    }

    run(config: PlatformConfig, cwd: string): Promise<BuildResult> {
        return new Promise((resolve) => {
            const startTime = Date.now();
            let buffer = '';

            this.outputChannel.clear();
            this.outputChannel.show(true);
            this.outputChannel.appendLine(`> ${config.buildCommand} ${config.buildArgs.join(' ')}`);
            this.outputChannel.appendLine('');

            const useShell = config.buildCommand === './gradlew';
            const proc = cp.spawn(config.buildCommand, config.buildArgs, {
                cwd,
                shell: useShell
            });

            proc.stdout.on('data', (data: Buffer) => {
                const text = data.toString();
                buffer += text;
                this.outputChannel.append(text);
            });

            proc.stderr.on('data', (data: Buffer) => {
                const text = data.toString();
                buffer += text;
                this.outputChannel.append(text);
            });

            proc.on('close', (code) => {
                const durationMs = Date.now() - startTime;
                resolve({
                    success: code === 0,
                    output: buffer,
                    durationMs
                });
            });

            proc.on('error', (err) => {
                const durationMs = Date.now() - startTime;
                this.outputChannel.appendLine(`\nGagal menjalankan command: ${err.message}`);
                resolve({
                    success: false,
                    output: buffer + err.message,
                    durationMs
                });
            });
        });
    }
}
