# Changelog

All notable changes to Kraken Mod Manager will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.8.0] - 2026-12-15

### Added
- Installs and uninstalls share one queue and run one at a time in the order you add them; the queue stays after a page reload, and jobs that have not started can be removed.

### Changed
- A mod with a queued or running job cannot be installed, updated or uninstalled again until that job finishes.
- The error bar stays at the top of the window while scrolling and can be dismissed.
- `POST /api/v1/mods/:identifier/uninstall` now answers 202 with a queued job instead of the removed list; `GET /api/v1/jobs`, `DELETE /api/v1/jobs/:jobId` and `POST /api/v1/jobs/clear-finished` manage the queue.
- CI and release builds now produce only the Linux binary; Windows and macOS binaries are no longer built on GitHub or attached to releases. Build them locally with `pnpm package:sea`.

### Security
- Web pages open in your browser can no longer use Kraken's local service. Requests must be addressed to `127.0.0.1` or `localhost`, which blocks DNS rebinding attacks that could browse folders, change settings or install and remove mods, and changes are accepted only from Kraken's own page, which blocks cross-site form posts. Both are answered with 403.

### Known limitations
- The queue lives in the running Kraken process: closing Kraken drops jobs that have not started, and an install that was running is undone at the next start as before.
- A running job cannot be cancelled; only jobs that have not started can be removed.
- Programs that send requests to Kraken's local API from a web page on another origin are refused; command-line clients such as curl still work.
- Only the Linux binary is attached to the release. Windows and macOS binaries are built locally with `pnpm package:sea` and are still not code-signed, so Gatekeeper and Windows SmartScreen may warn on first launch.

## [0.7.0] - 2026-11-06

### Added
- Modpacks can be imported from a CKAN .ckan file (for example one made with CKAN's "Export modpack"): Kraken keeps the imported metapackage, installs the mods it lists, and marks it as Imported in the mod list.
- Metapackages (CKAN modules that only bundle other mods) can be installed: Kraken installs the mods they list and records the metapackage, so it can be updated and uninstalled, and uninstalling it offers to remove the mods it brought in.

### Changed
- The registry cache format changes again so that metapackages show up; refresh the registry once after updating.

### Fixed
- Interrupted installs are now undone at startup in every KSP installation Kraken has managed, not only the active one; the notice names the installation.
- DLC entries in the registry (such as Breaking Ground) are recognised as DLC: they have no Install button, and a mod that depends on one reports that Kraken cannot install DLC instead of a missing download.

### Known limitations
- Going back to 0.6.0 after running 0.7.0: the older version cannot read the new configuration file. Close Kraken, delete config.json from the Kraken config folder, start it again and choose the installation.
- If the CKAN registry later gains a mod with the same identifier as an imported modpack, the registry mod replaces it in the mod list and is offered as its update.
- Binaries are still not code-signed, so Gatekeeper and Windows SmartScreen may warn on first launch.
- The official CKAN registry currently contains no metapackages; they come from imported modpack files.

## [0.6.0] - 2026-11-05

### Added
- Installing a mod offers its recommended and suggested mods, as CKAN does: recommendations start picked, suggestions unpicked. Picked mods are installed in the same job with their own dependencies and count as installed by hand, so uninstalling the first mod does not offer to remove them. Updates and reinstalls do not offer them again.

### Fixed
- Mods whose metadata lists several download URLs (CKAN spec v1.34 mirrors, for example GitHub and SpaceDock) can be installed again; they had no Install button. Kraken tries the URLs in order, moves on when a download fails or the file does not match its hash, and reports every attempt if none works. Download URLs other than http and https are ignored. The registry cache format changes, so refresh the registry once after updating.
- An install that was interrupted (for example by closing Kraken or a crash mid-install) is undone at the next start: files it had written are removed, the previous version is moved back from `.kraken-backup` and the install record is restored, including for every dependency installed in the same job. The app shows what was undone; anything that could not be undone stays in place and is reported.
- "Refresh registry" repairs a registry cache that cannot be read (damaged, or written by a newer Kraken). Before, one failed read was remembered until Kraken restarted, and refreshing needed a readable cache first, so the only way out was to delete the file by hand.
- An error while loading the installation (such as an unreadable registry cache) no longer marks the local service as unavailable; it is shown in the error bar while the status light stays green.

### Security
- The standalone binaries now embed Node.js 24.22.2 instead of 24.18.0, which picks up two Node security releases.
- Updated dependencies, including express 5.3 (fixes in `body-parser`, `qs` and `proxy-addr`), express-rate-limit 8.7 (`ip-address`), zod 4.6 and Vue 3.5.44, plus the build and test tooling (Vite 8.3, Vitest 5, jsdom 30). Dependency installs now skip releases younger than seven days.

### Known limitations
- Binaries are still not code-signed, so Gatekeeper and Windows SmartScreen may warn on first launch.
- Backups without a usable journal (from Kraken 0.5.0 or earlier, or from a rollback that failed) are reported but not restored automatically.
- Interrupted installs are undone only for the installation that is active when Kraken starts.
- Metapackages (CKAN modules without a download of their own) cannot be installed yet. Recommendations that name a virtual package with several providers, or an `any_of` group, are not offered.
- Going back to 0.5.0 after running 0.6.0: the older version cannot read the new registry cache and cannot rebuild it either. Close Kraken, delete `registry.json` from the Kraken cache folder, start it again and refresh the registry.

## [0.5.0] - 2026-11-05

### Changed
- **New interface:** one visual system styled as a spacecraft cockpit, with a dark instrument-panel ground, readouts in a monospace face and one accent colour. Self-hosted Host Grotesk and JetBrains Mono fonts replace the system fallback.
- Navigation moves to a sidebar with Overview, Installed and Browse mods. Installed mods get their own filterable table with Update and Uninstall in each row, so Browse mods now opens on the search.
- The overview shows the KSP version, installed mods, available updates and the registry as readouts, with relative "updated" times and grouped numbers.
- New vector brand mark, favicon, PWA and Apple touch icons, and README artwork.

### Fixed
- The mod details panel no longer shows a doubled prefix such as "vv112.0.1" for versions that already start with "v".
- The dependency and provider-choice dialog works from the keyboard: focus moves into it, Tab stays inside (also past a group of provider options), Escape cancels without closing the details panel underneath, and focus returns to the Install button that opened it.
- The service status light now shows only whether the local service answers. A failed operation (a blocked install plan, a rejected uninstall, a failed registry download) is reported in the error bar and no longer turns the light red. The light goes red when a request gets no response and green again once the service answers.
- A failed save on the setup screen is shown as an alert and no longer hides the detected installations.

### Known limitations
- Binaries are still not code-signed, so Gatekeeper and Windows SmartScreen may warn on first launch.
- Files backed up by an install that was interrupted (for example by closing Kraken mid-install) are not restored automatically; the log names the `.kraken-backup` folder to restore them from.

## [0.4.0] - 2026-11-05

### Added
- **Mod updates:** an Update button per mod and an Update all button on the dashboard, and an Update button in the mod details panel. Update all queues every update that can run unattended and lists the ones that need a provider choice or are blocked.

### Fixed
- Updates are offered only for versions compatible with the installed KSP.
- A plan that changes an installed mod's version is blocked when an installed mod needs the old version.
- A two-part `ksp_version_max` such as `1.12` now covers every `1.12.x`, so such mods are no longer hidden by the compatible-only filter.
- Large mods such as Parallax-StockTextures and ParallaxContinued install. Archives are downloaded to disk and extracted with streaming (yauzl), so memory use no longer grows with the archive or with any single file in it. The per-file limit is gone and the uncompressed archive limit rises from 2 GiB to 8 GiB.
- Reinstalling or updating a large mod no longer reads the previous version into memory. Its files move to a backup folder (`.kraken-backup` in the KSP folder) and come back if the install fails.
- Downloaded archives are deleted as soon as their mod is installed or has failed, and leftover downloads from earlier runs are removed at startup. Backups from an interrupted install are kept and reported in the log, since they can hold the only copy of the previous version.
- The service keeps at most 50 finished install jobs in memory.

### Known limitations
- Binaries are still not code-signed, so Gatekeeper and Windows SmartScreen may warn on first launch.
- Files backed up by an install that was interrupted (for example by closing Kraken mid-install) are not restored automatically; the log names the `.kraken-backup` folder to restore them from.

## [0.3.0] - 2026-11-01

### Added
- **Virtual packages and `any_of` dependencies:** the resolver satisfies dependencies through CKAN `provides` and `any_of` groups. A sole candidate is picked automatically; when several mods qualify, the install dialog asks which one to use.
- **Dependency-aware uninstall:** every uninstall is previewed first. Managed mods that depend on the target are removed with it, automatically installed dependencies that nothing needs any more are offered for removal, and manually installed mods that would break are listed as a warning.
- **Standalone executables:** `pnpm package:sea` builds a Node 24 SEA binary, and CI builds and smoke-tests Windows x64, Linux x64, and macOS arm64/x64 binaries. The Linux binary is also checked in a container without Node.js.
- **Release workflow:** pushing a `vX.Y.Z` tag builds all binaries and creates a draft GitHub Release with `SHA256SUMS` and notes from this changelog.
- Issue forms for bug reports and feature requests, and a pull request template.

### Changed
- `DELETE /api/v1/mods/:identifier` is replaced by `POST /api/v1/mods/:identifier/uninstall-plan` and `POST /api/v1/mods/:identifier/uninstall`. A selection that no longer matches the server's plan returns `409 UNINSTALL_PLAN_MISMATCH`, and uninstalls are refused with `409 INSTALL_IN_PROGRESS` while an install runs.
- The install manifest moves to schema v2 and records whether each mod was installed as a dependency. v1 manifests are migrated without losing records.
- The registry cache moves to schema v2; an older cache is rebuilt on the next refresh.

### Fixed
- A mod that conflicts with a virtual package it provides itself (for example Scatterer) no longer blocks its own install.
- Conflicts with dependencies planned later in the same install are detected.
- The resolver no longer swaps an already planned or target version for another one to satisfy a dependency.

### Known limitations
- Binaries are not code-signed. macOS builds carry an ad-hoc signature only, so Gatekeeper and Windows SmartScreen may warn on first launch.

## [0.2.0] - 2026-09-14

### Added
- **Mod Details Panel (ROADMAP 6.3):**
  - Dedicated side drawer panel showing full metadata for any selected mod.
  - Detailed description and license badges parsed from CKAN metadata.
  - Verified project links (homepage, repository, bugtracker, SpaceDock, CurseForge, manual) with safe URL filtering (`https`/`http` only, `rel="noopener noreferrer"`).
  - Version history dropdown allowing inspection and installation of historical versions.
  - Comprehensive dependency and relationship visualization (`depends`, `conflicts`, `recommends`, `suggests`) with version constraints.
  - Direct Install, Reinstall, and Uninstall actions within the details panel.
  - Keyboard accessibility (close on Escape) and click-outside dismissal.
- **Backend API:**
  - `GET /api/v1/mods/:identifier`: Fetches latest details for a specific mod by identifier (case-insensitive).
  - `GET /api/v1/mods/:identifier/versions`: Returns all available versions sorted in descending order by CKAN version comparison logic.
- **Core Domain & Parser:**
  - Extended `.ckan` parser to extract `description`, `license`, and `resources` fields with defensive validation.
  - Enhanced `CkanIndex` with `listVersions()` and `getLatest()` methods.
  - Improved mod search to match queries within `description`.
- **Contracts:**
  - Added `ckanResourcesSchema`, `modDetailsResponseSchema`, and `modVersionsResponseSchema`.

## [0.1.0] - 2026-07-17

### Added
- Project monorepo initialization using pnpm workspaces.
- Node.js v24 Express loopback server with TypeScript 7.
- Vue.js 3 frontend with Vite and Tailwind CSS.
- KSP auto-discovery module and web-based fallback directory browser.
- Configuration persistence in OS-specific app data paths.
- CKAN-meta archive fetching, parsing, and in-memory indexing.
- Mod inventory scanner, ZIP downloader with SSE progress tracking, unzipper, and uninstaller.
- SAT-like dependency and conflict resolution engine.
- Dashboard view displaying active KSP installation details and update notifications.
- Mod browser with search, tag filters, compatibility flags, and pagination.
