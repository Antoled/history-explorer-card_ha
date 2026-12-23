# Changelog

Changelog for the HA History Explorer Card.
(Using format and definitions from https://keepachangelog.com/en/1.0.0/)

## [v1.0.68] - 2026-12-23
### Changed
- **Line graphs keep the value until it changes.** Sensors only report when their value changes, so a long gap was drawn as a slope: a boiler at 0 W for an hour looked like it was slowly rising to 1250 W. Now the value is held and the line jumps at the change. `lineHold: auto` (default) does this across long gaps (more than 3 times the usual interval and at least 5 minutes) and whenever the value goes to or comes from 0. `always` holds every value, `never` keeps the old look. It can also be set per entity (`hold:`), and in the Graph tab of the settings box.

## [v1.0.67] - 2026-12-12
### Added
- **Settings on the dashboard card**: the sliders button in the toolbar opens the same settings box as the more info dialog, with Graph (title, line and bar graph heights, line style and thickness, theme, decimals, legend, timeline names…), Time (range when opening, toolbar and search position, live updates…), Tools and Cost tabs. Saved on the device for each card, over the YAML; "Copy YAML" copies the whole card configuration.

## [v1.0.66] - 2026-12-12
### Added
- **Settings in the more info dialog** (sliders button): all the options of the dialog can be set from the dialog, in five tabs: Graph, Time, Tools, Cost and Hide. Changes apply at once, are saved on the device on top of the `infoPanel` YAML and can be changed again at any time. "Reset all" goes back to the YAML, "Copy YAML" copies the resulting `infoPanel` block.
- Hide entities, domains or device classes from the dialog (they show the standard Home Assistant graph) and show them again from any other entity.
### Changed
- The appearance options of 1.0.65 moved into the Graph tab of the settings. The settings button is always shown, so the other buttons can all be switched off.

## [v1.0.65] - 2026-12-11
### Added
- More info dialog: **Appearance** button (palette icon next to the heat map button). It sets the graph height (S, M, L, XL or Auto), the line style (curved, straight, steps), the line thickness, the fill under the line and the colour of the entity. The choices are saved on the device; the colour is saved per entity. "Reset" goes back to the defaults.
### Changed
- More info dialog: the graph is bigger by default. With "Auto" (the default when `lineGraphHeight` is not set) its height follows the screen height, up to 640 px on phones and 460 px on computers.

## [v1.0.64] - 2026-12-09
### Added
- Widget **navigator** (`show: navigator: true`): a slider under the graph with an overview of the whole `range` from the long term statistics. Drag the highlighted window to move through time, drag its handles to zoom, tap the overview to jump. `window:` sets the initial window (default 24 hours). The widget keeps following live data while the window touches the right edge.
### Changed
- Widget look: bigger current value in the colour of its line with a smaller unit, change shown in a pill (▲ 20 W), coloured dots for several entities, rounded bars with a vertical gradient, dashed horizontal grid and no vertical grid.

## [v1.0.63] - 2026-12-09
### Added
- **History Explorer Widget** (`type: custom:history-explorer-widget`): a compact, fixed graph to keep on a dashboard, built on the same engine. No toolbar, no search, no panning. The header shows the current value and the change over the window (for meters, the consumption in the window). Tap opens the more info dialog, where the full explorer is. Works in sections dashboards and shows up in the card picker.
- Widget options: `range`, `graph`, `height`, `style: sparkline` (no axes), `show: header / extremas / axis / legend / pulse`, `thresholds`, `bands`, `interval`, `tap_action`.
- Pulsing dot on the latest value of line widgets (off with `show: pulse: false` or the system "reduce motion" setting).

## [v1.0.62] - 2026-12-09
### Changed
- Heat map: multi-colour scales instead of shades of the graph colour. Measurements use a blue → green → yellow → red scale, consumption a light yellow → dark red scale. The colour range goes from the 2nd to the 98th percentile, so a single spike no longer makes all other hours look the same. Own colours with `heatmap: colors: [...]`.
- Comparison: the compared period is drawn in a contrasting colour (the complementary hue of the graph colour, e.g. orange for a blue line), and the compared values in the statistics have a small mark in that colour. Choose the colour with `compare: color: '#ff9800'`.

## [v1.0.61] - 2026-12-09
### Fixed
- Event markers (`events:`) covered the whole graph with stripes when automations run often: every event drew a dashed line down the plot area. Close events are now grouped in one marker at the top of the graph, and only the marker under the pointer or finger shows its line and label (for example "20:10–20:58 · 25 × Battery charged").

## [v1.0.60] - 2026-12-08
### Added
- **Timeline statistics**: the Σ Statistics chip is now also on timelines. On/off entities show time on (with percentage), activations, average and longest activation; other entities show the three longest states.
- **Energy cost** in the statistics, with `cost:` (fixed price, price entity or prices by time of day; energy, gas and water), also for the compared period.
- **Threshold lines and coloured bands** with `thresholds:` and `bands:` in the graph options or `entityOptions`. The statistics show the time spent above each threshold.
- **Heat map**: grid button on line and bar graphs, hour × day map of the last 7–31 days from the long term statistics, with value on hover and a legend. Hide with `heatmap: enabled: false`.
- **Events**: `events:` shows automations, scripts and scenes from the logbook as markers at the top of the graphs, with name and time on hover.
- **Quick ranges** in the time range selector: Today, Yesterday, This week, This month (`quickRanges: false` to hide).
- **Touch**: pinch to zoom and tap to pin a cursor with the values of all graphs (`touch: pinchZoom / tapValues`).

## [v1.0.59] - 2026-12-08
### Fixed
- The Y axis now fits the data in the visible time range. Before, it was computed on all the loaded data (whole days), so when zooming into a few hours the scale stayed as wide as the biggest peak of the day.
- After a zoom to an area, the Y axis was left frozen at the values it had before the zoom. It now adapts again, like after dragging (unless it is locked with the 🔒 button).

### Added
- `autoFitY: false` restores the previous behaviour (scale computed on all loaded data). Fixed limits with `ymin` / `ymax`, the 🔒 lock and Shift + wheel zoom keep working as before.

## [v1.0.58] - 2026-12-08
### Added
- **Statistics** chip on line and bar graphs (card and more info dialog): mean, change, energy for power sensors (W / kW integrated over time), consumption for meters (kWh, m³, L…), total and average per bar for bar graphs. Computed on full-resolution history. Hide with `rangeStats: enabled: false`.
- **Compare** chip: overlay the previous day, week, month, year or a chosen date as a dashed line (line graphs) or lighter bars (bar graphs). The statistics show the compared values and the difference in percent. Uses the history database, or long term statistics for ranges over 8 days. Hide with `compare: enabled: false`, start with a comparison with `compare: default: day|week|month|year`.
- **Zoom to an area**: Ctrl + drag on desktop (or the magnifier button), with the selected time range shown while dragging. New **back** button and double click to return to the previous zoom.
- **Export as image (PNG)** from the card menu and from the more info dialog toolbar.
- Italian translation.
- Reveal animation when a graph first loads and fade-in of the Max / Min markers. Respects the system "reduce motion" setting; turn off with `animations: false`.

### Changed
- Material design for timelines (on/off and other state entities) in the modern style: rounded segments with small gaps on a light track, Material state colours (amber for active, neutral grey for inactive, green / red for good / bad device classes), hatched pattern for unavailable and unknown, long row labels shortened with an ellipsis.
- The bar graph interval selector moved into the chip row, so it no longer covers the graph, and it is now translated in the more info dialog.

## [v1.0.57] - 2026-12-08
### Changed
- README: screenshots of the new design, and a quick start guide for installing with HACS, setting up the dashboard card (including a full-page view) and enabling and configuring the more info dialog.
- HACS info page updated with the new screenshots.

### Fixed
- Max / Min value labels no longer cover the graph line when the extreme is close to the top or bottom of the graph: they move beside the marker instead.
- The options menu of the card now has a visible shadow and border.

## [v1.0.56] - 2026-12-08
### Added
- Dashboard card: **Max** and **Min** chips above every line and bar graph, the same as in the more info panel. They show the extreme values in the visible range (and the entity name when a graph has several lines). Click a chip to draw the reference line and label. The choice is saved per card and graph. Set `minMax: enabled: false` in the card config to hide them.

### Changed
- Dashboard card redesign to match the more info panel: pill toolbar with Material icons, rounded entity search field, styled options menu, round close button on added graphs, gradient fill under lines with default colours, no vertical grid lines on line and bar graphs.
- Set `uiLayout: style: classic` to keep the old look.
- The Min/Max state of the more info panel is now saved under a new key, so it starts off once after the update.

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