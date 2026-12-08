# Changelog

Changelog for the HA History Explorer Card.
(Using format and definitions from https://keepachangelog.com/en/1.0.0/)

## [v1.0.55] - 2026-12-08
### Added
- More info panel: **Max** and **Min** chips show the highest and lowest value in the visible range, with the time it happened. Click a chip to draw a dashed reference line, a marker and a value label on the graph. The choice is saved in the browser. Set `infoPanel: minMax: enabled: false` to hide the chips.

### Changed
- More info panel redesign: rounded pill toolbar with Material icons, theme-aware colours (light and dark), a soft gradient fill under line graphs, a thicker line, and no vertical grid lines.

### Fixed
- More-info dialog integration (history panel replacement) crashed on Home Assistant 2025.5 and later with `Cannot read properties of undefined (reading 'states')`. The panel now reads the public `hass` and `entityId` properties instead of Lit's internal `__hass` / `__entityId` backing fields, which no longer exist.
- Added Home Assistant's inline padding to the injected history panel, so the toolbar and chart are no longer clipped against the edges of the redesigned more-info dialog.

## [v1.0.54] - 2024-05-10
### Changed
- Switch from concatenating files, to using normal JS imports and exports. Hopefully making the build process more reliable and repeatable

## [v1.0.53] - 2024-05-07
### Added
- Adding full reference config, at full-reference-config.yaml, which explains all possible configuration options

## [v1.0.52] - 2024-05-02
### Changed
- First release from SpangleLabs fork
- Re-implement build system, switching to using yarn and webpack

## [v1.0.51] - 2023-11-24
Final release from original alexarch21 repository