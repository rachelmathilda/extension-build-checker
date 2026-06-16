# Build Checker

Build checker for Flutter, Android, and web (npm/yarn) projects directly from VSCode.

## Features

- Auto-detects project type (Flutter, Android Gradle, npm, yarn)
- Run builds with a single click from the status bar
- Errors and warnings appear directly in the Problems panel with underlines in the editor
- Build history in the sidebar (Build History)
- Real-time output in the Output Channel

## Usage

1. Open a Flutter/Android/web project folder
2. Click the `Build Checker` button in the status bar, or run the `Build Checker: Run Build` command
3. View results in the Problems panel and the Build History sidebar

## Requirements

- Flutter projects require the Flutter SDK in PATH
- Android projects require `gradlew` at the project root
- Web projects require a `build` script in `package.json`

## Settings

| Setting | Default | Description |
|---|---|---|
| `buildChecker.customCommand` | `""` | Override the build command manually |
| `buildChecker.debounceMs` | `500` | Debounce delay for watch mode |

## Release Notes

### 0.0.1

Initial release: platform detection, build runner, diagnostics, build history.