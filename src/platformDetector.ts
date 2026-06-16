import * as fs from 'fs';
import * as path from 'path';

export type Platform = 'flutter' | 'android' | 'web-npm' | 'web-yarn' | 'unknown';

export interface PlatformConfig {
    platform: Platform;
    buildCommand: string;
    buildArgs: string[];
}

function exists(root: string, file: string): boolean {
    return fs.existsSync(path.join(root, file));
}

export function detectPlatform(workspaceRoot: string): PlatformConfig {
    if (exists(workspaceRoot, 'pubspec.yaml')) {
        return {
            platform: 'flutter',
            buildCommand: 'flutter',
            buildArgs: ['build', 'apk', '--debug']
        };
    }

    if (exists(workspaceRoot, 'build.gradle') || exists(workspaceRoot, 'build.gradle.kts')) {
        const gradlew = process.platform === 'win32' ? 'gradlew.bat' : './gradlew';
        return {
            platform: 'android',
            buildCommand: gradlew,
            buildArgs: ['assembleDebug']
        };
    }

    if (exists(workspaceRoot, 'package.json')) {
        const pkgRaw = fs.readFileSync(path.join(workspaceRoot, 'package.json'), 'utf-8');
        const pkg = JSON.parse(pkgRaw);
        const hasBuildScript = pkg.scripts && pkg.scripts.build;
        const useYarn = exists(workspaceRoot, 'yarn.lock');

        if (hasBuildScript) {
            return {
                platform: useYarn ? 'web-yarn' : 'web-npm',
                buildCommand: useYarn ? 'yarn' : 'npm',
                buildArgs: useYarn ? ['build'] : ['run', 'build']
            };
        }
    }

    return {
        platform: 'unknown',
        buildCommand: '',
        buildArgs: []
    };
}
