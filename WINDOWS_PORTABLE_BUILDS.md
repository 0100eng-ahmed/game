# Windows Portable Builds

The GitHub Actions workflow `.github/workflows/build-windows-portable.yml` builds two separate Windows portable releases:

1. **Original** — checked out from `main`.
2. **Enhanced** — checked out from `visual-overhaul/lantern-keeper-cinematic`.

Each job runs the TypeScript check and production Vite build, packages the game with Electron's Windows `portable` target, and uploads both the standalone `.exe` and a ZIP containing that EXE as a GitHub Actions artifact.

To build on demand, open **Actions → Lantern Keeper - Windows Portable Builds → Run workflow**. Select either or both versions. Download the artifact from the completed workflow run.

The portable EXE does not require a separate Node.js installation or an installer. It is unsigned unless a Windows code-signing certificate is configured, so Windows SmartScreen may show an unknown-publisher warning.

The original game source remains on `main`; visual changes remain on `visual-overhaul/lantern-keeper-cinematic`.
