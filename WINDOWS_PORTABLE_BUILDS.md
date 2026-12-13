# Lantern Keeper — Windows Portable Builds

The GitHub Actions workflow `.github/workflows/build-windows-portable.yml` creates two independent Windows x64 portable versions:

1. **Original** — checked out from `main`.
2. **Enhanced** — checked out from `visual-overhaul/lantern-keeper-cinematic`.

Each version is type-checked, built with Vite, packaged with Electron's Windows `portable` target, and verified. The workflow then publishes the EXE and a ZIP containing that EXE to the single GitHub Release tagged `windows-portable-latest`.

## Download

Open **Releases** in this private repository and download either:
- `Lantern-Keeper-Original.exe` or `Lantern-Keeper-Original-Windows-Portable.zip`
- `Lantern-Keeper-Enhanced.exe` or `Lantern-Keeper-Enhanced-Windows-Portable.zip`

Extract the ZIP and double-click the EXE. A separate Node.js installation or installer is not required.

## Build or rebuild

Open **Actions → Lantern Keeper - Windows Portable Builds → Run workflow**. Select Original, Enhanced, or both. A push to `main` builds both automatically. Changes made only on the enhanced branch can be packaged by manually running the workflow.

## Delivery and validation

The workflow uploads release assets to GitHub Releases rather than GitHub Actions Artifacts. This avoids the Actions artifact-storage quota that blocked the previous upload method. It verifies that each EXE exists and that each ZIP contains the matching EXE with the expected file size.

The EXEs are unsigned unless a Windows code-signing certificate is configured. Windows SmartScreen may therefore show an unknown-publisher warning.

The original gameplay source remains on `main`; visual changes remain on `visual-overhaul/lantern-keeper-cinematic`.
