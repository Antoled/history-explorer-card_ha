[![hacs_badge](https://img.shields.io/badge/HACS-Custom-41BDF5.svg?style=for-the-badge)](https://hacs.xyz/docs/faq/custom_repositories)
[![release](https://img.shields.io/github/v/release/Antoled/history-explorer-card_ha?style=for-the-badge)](https://github.com/Antoled/history-explorer-card_ha/releases)

# History explorer card

This is a custom history card for Home Assistant. This card offers a highly interactive and configurable way to view the history of your entities in HA. The card uses asynchronous stream caching and adaptive data decimation to hide the high latency of HA's history database accesses and tries to make it into a smooth interactive experience.

This repository is a maintained fork of [alexarch21/history-explorer-card](https://github.com/alexarch21/history-explorer-card) (via [SpangleLabs](https://github.com/SpangleLabs/history-explorer-card)), updated for current Home Assistant releases. Tested on Home Assistant 2026.12.

### What's new in this fork

- **Works again on Home Assistant 2025.5 and later**, including the replacement of the history graph in the more info dialog.
- **Max / Min chips** on line and bar graphs. They show the highest and lowest value in the visible range and when it happened. Click a chip to mark it on the graph with a dashed line and a label.
- **Modern design** for both the dashboard card and the more info dialog: rounded toolbar with Material icons, theme colours in light and dark mode, gradient fill under lines.
- **Statistics for the visible range**: mean, change, energy (for power sensors in W / kW) and consumption (for meters in kWh, m³…), totals for bar graphs.
- **Compare with a previous period**: overlay the previous day, week, month, year or any date you pick, with the difference shown in the statistics.
- **Material timelines** for on/off entities: rounded segments on a light track, coloured active states, hatched unavailable periods.
- **Zoom to an area** by dragging across a graph, with a button to go back to the previous zoom.
- **Export as image (PNG)** from the card menu or the more info dialog.
- **Italian translation**, and a short reveal animation when a graph first loads.
- **New in 1.0.68**: line graphs **keep the value until it changes**: a sensor that stays at 0 for an hour is drawn flat at 0 with a straight jump, not as a slope to the next value (`lineHold: auto`, `always` or `never`, also in the settings box).
- **New in 1.0.67**: the **settings button** is now also on the dashboard card (sliders icon in the toolbar): title, graph heights, line style, theme, toolbar and search position, time range, tools and energy cost, without YAML.
- **New in 1.0.66**: **Settings in the more info dialog**: every option of the dialog can now be set from the dialog itself, without YAML (graph, time range, tools, energy cost, hidden entities), and changed again at any time.
- **New in 1.0.65**: bigger graph in the more info dialog (it grows with the screen height) and an **Appearance** button (palette) to choose the graph height, line style, thickness, fill and colour, saved on each device.
- **New in 1.0.64**: new widget look (big value in the line colour, change in a pill, rounded gradient bars, dashed grid) and a **navigator** under the widget graph: drag or resize the window over the overview of the whole range to zoom.
- **New in 1.0.63**: **History Explorer Widget**, a compact graph with the current value and its change, to keep on your dashboards. Tap it to open the full explorer.
- **New in 1.0.60**: on/off statistics for timelines (time on, activations, average and longest), **energy cost**, **threshold lines and coloured bands** (with time above the threshold), an **hour × day heat map**, **automations, scripts and scenes as markers** on the graphs, **quick ranges** (Today, Yesterday, This week, This month), **pinch to zoom** and **tap to read the values** on phones.

| Dashboard card (light) | Dashboard card (dark) |
|:---:|:---:|
| ![Dashboard card, light theme](https://raw.githubusercontent.com/Antoled/history-explorer-card_ha/main/images/screenshots/card-light.png) | ![Dashboard card, dark theme](https://raw.githubusercontent.com/Antoled/history-explorer-card_ha/main/images/screenshots/card-dark.png) |

| More info dialog, energy compared with yesterday | More info dialog (dark) |
|:---:|:---:|
| ![More info dialog, light theme](https://raw.githubusercontent.com/Antoled/history-explorer-card_ha/main/images/screenshots/more-info-light.png) | ![More info dialog, dark theme](https://raw.githubusercontent.com/Antoled/history-explorer-card_ha/main/images/screenshots/more-info-dark.png) |

| On/off timeline in the more info dialog | Phone |
|:---:|:---:|
| ![Timeline of a motion sensor](https://raw.githubusercontent.com/Antoled/history-explorer-card_ha/main/images/screenshots/more-info-timeline-light.png) | ![Dashboard card on a phone](https://raw.githubusercontent.com/Antoled/history-explorer-card_ha/main/images/screenshots/card-mobile-light.png) |

| Threshold, energy cost and heat map (new in 1.0.60) |
|:---:|
| ![Power with a threshold line and cost, energy heat map](https://raw.githubusercontent.com/Antoled/history-explorer-card_ha/main/images/screenshots/new-tools.png) |

- [Quick start](#quick-start)
  - [1. Install](#1-install)
  - [2. Set up the dashboard card](#2-set-up-the-dashboard-card)
  - [3. Set up the more info dialog](#3-set-up-the-more-info-dialog)
  - [4. Max / Min chips and style options](#4-max--min-chips-and-style-options)
  - [5. Statistics, comparison, zoom and export](#5-statistics-comparison-zoom-and-export)
- [All features](#all-features)
- [Controls](#controls)
- [Complete configuration](#complete-configuration)
  - [Complete configuration of the more info dialog](#complete-configuration-of-the-more-info-dialog)
- [Usage](#usage)
  - [Overriding the HA more info history](#overriding-the-ha-more-info-history)
- [Install and configuration](#install-and-configuration)
  - [HACS](#hacs)
  - [Manual install](#manual-install)
  - [Full configuration reference](#full-configuration-reference)
  - [Interactive configuration](#interactive-configuration)
  - [Default view and time ranges](#default-view-and-time-ranges)
  - [Auto refresh](#auto-refresh)
  - [Grouping multiple entities into a single graph](#grouping-multiple-entities-into-a-single-graph)
  - [Legend / entity labels](#legend--entity-labels)
  - [Line interpolation modes](#line-interpolation-modes)
  - [Y axis scaling](#y-axis-scaling)
  - [Rounding](#rounding)
  - [Line graphs and unavailable data](#line-graphs-and-unavailable-data)
  - [Showing current sensor values](#showing-current-sensor-values)
  - [Data decimation](#data-decimation)
  - [Displaying individual samples](#displaying-individual-samples)
  - [Bar graphs for total increasing entities](#bar-graphs-for-total-increasing-entities)
    - [Color ranges](#color-ranges)
    - [Net metering](#net-metering)
  - [Timeline charts](#timeline-charts)
    - [Customizing state colors](#customizing-state-colors)
  - [Compass arrow graphs](#compass-arrow-graphs)
  - [Customizing dynamically added graphs](#customizing-dynamically-added-graphs)
  - [Long term statistics](#long-term-statistics)
  - [Custom data processing functions](#custom-data-processing-functions)
  - [Exporting data as CSV](#exporting-data-as-csv)
  - [Configuring the UI](#configuring-the-ui)
    - [Header text](#header-text)
    - [Dark mode](#dark-mode)
    - [Customizing the color of UI elements](#customizing-the-color-of-ui-elements)
    - [Changing the UI layout](#changing-the-ui-layout)
    - [Configuring the tooltip popup](#configuring-the-tooltip-popup)
  - [Changing the horizontal time tick density](#changing-the-horizontal-time-tick-density)
  - [Multiple cards](#multiple-cards)
  - [YAML configuration for preconfigured graphs](#yaml-configuration-for-preconfigured-graphs)
  - [Running as a panel in the sidebar](#running-as-a-panel-in-the-sidebar)

## Quick start

### 1. Install

**With HACS (recommended)**

1. In Home Assistant, open **HACS**, then **⋮ → Custom repositories**.
2. Enter `https://github.com/Antoled/history-explorer-card_ha`, choose the type **Dashboard** and click **Add**.
3. Search for **History Explorer Card**, open it and click **Download**. HACS adds the dashboard resource for you.
4. Reload the browser with Ctrl+F5. In the companion app, use **Settings → Companion app → Debugging → Reset frontend cache**.

If you had the original card installed, remove it from HACS first and check that no old `history-explorer-card` entry is left in **Settings → Dashboards → ⋮ → Resources**.

**Manual install:** see [Manual install](#manual-install) below.

### 2. Set up the dashboard card

**From the UI:** open a dashboard, click the pencil (edit) icon, then **+ Add card**. Scroll to the bottom, choose **Manual** and paste:

```yaml
type: custom:history-explorer-card
```

Save. Then type an entity name in the search field at the bottom of the card and click **+** to add its graph. Added entities are remembered in the browser.

**As a full-page history view:** a graph is easier to read when it uses the whole width. Create a new dashboard (**Settings → Dashboards → + Add dashboard → New dashboard from scratch**), open it, click the pencil, then **⋮ → Raw configuration editor**, and replace everything with:

```yaml
views:
  - title: History
    path: history
    type: panel
    cards:
      - type: custom:history-explorer-card
        cardName: history-main
        defaultTimeRange: 24h
        graphs:
          - type: line
            entities:
              - entity: sensor.living_room_temperature
          - type: timeline
            entities:
              - entity: light.living_room
```

Replace the entities with your own, or remove the `graphs` block and add entities from the search field instead. `type: panel` makes the card fill the whole view. Do not put `type: custom:history-explorer-card` next to `views:` at the top level: it must be inside a view, under `cards`.

To show the card as a sidebar entry without a dashboard around it, see [Running as a panel in the sidebar](#running-as-a-panel-in-the-sidebar).

### 3. Set up the more info dialog

The card can replace the history graph in the more info dialog that opens when you click any entity in Home Assistant.

1. Open a dashboard that contains the card.
2. Click the **⌄** button at the right of the entity search field and choose **Enable history info panel**. Confirm.

   ![Options menu with Enable history info panel](https://raw.githubusercontent.com/Antoled/history-explorer-card_ha/main/images/screenshots/enable-info-panel.png)

3. Reload the page. Click any sensor: its more info dialog now shows the interactive graph with the toolbar and the Max / Min chips.

The setting is stored in the browser, so repeat step 2 on every browser and phone where you want it. To switch it off, use the same menu entry (**Disable history info panel**).

The dialog uses its own settings, taken from the `infoPanel` block of the card you enabled it from. The card must be opened once on that browser for changes to apply. Example:

```yaml
type: custom:history-explorer-card
infoPanel:
  defaultTimeRange: 48        # hours shown when the dialog opens
  lineGraphHeight: 250         # fixed height; leave it out to let the graph grow with the screen
  uiLayout:
    toolbar: show             # 'hide' removes the toolbar
  minMax:
    enabled: true             # false hides the Max / Min chips
  exclude:                    # keep the standard HA graph for these
    sensor.wifi_signal: true  # an entity id
    binary_sensor: true       # a whole domain
    battery: true             # a device class
```

**Settings without YAML.** The settings button (sliders icon, after the other buttons) opens the settings of the dialog. Every change applies at once and can be changed again at any time:

| Tab | What you can set |
| --- | --- |
| Graph | height (S, M, L, XL, or Auto: grows with the screen), line style, thickness, fill, colour of the entity, theme, decimals, fit the scale, time labels, animations, gaps when unavailable |
| Time | range when opening, quick ranges, live updates, toolbar, swapped zoom buttons, interval selector, pinch to zoom, tap to read values |
| Tools | Max / Min, Statistics, Compare (and its colour), Heat map, automations and scripts as events |
| Cost | currency and price of electricity, gas and water (a number or a price sensor) |
| Hide | use the standard Home Assistant graph for this entity, its domain or its device class; show hidden ones again |

The dashboard card has the same button in its toolbar (sliders icon, next to the zoom). There the Graph tab also sets the card title, the height of line and bar graphs, the legend and the names next to timelines, and the Time tab the position of the toolbar and of the entity search. Each card keeps its own settings (per `cardName`); **Copy YAML** copies the whole card configuration.

The choices are saved on the device (each phone and browser keeps its own) and are applied over the `infoPanel` YAML, which stays as the starting point. **Reset all** goes back to the YAML; **Copy YAML** copies the resulting `infoPanel` block, to put it in the card and use the same settings everywhere.

### 4. Max / Min chips and style options

On line and bar graphs, the **▲ Max** and **▼ Min** chips show the highest and lowest value in the visible time range and when it happened. When a graph has several lines, the chip also names the entity. Click a chip to draw a dashed reference line, a marker and a value label on the graph. The choice is saved per graph in the browser.

Card options:

```yaml
type: custom:history-explorer-card
minMax:
  enabled: false     # hide the Max / Min chips on this card
uiLayout:
  style: classic     # use the original look instead of the new design
```

### 5. Statistics, comparison, zoom and export

**Σ Statistics** shows a row of values for the visible range, computed on the full-resolution history (not on the thinned-out points drawn on long ranges):

| Graph | Values |
|---|---|
| Line graph | Mean (time weighted), Change (last minus first value) |
| Power sensor (W, kW) | also **Energy**: the power integrated over time, in Wh / kWh |
| Meter on a line graph (kWh, m³, L…) | also **Consumption**: the sum of the increases, meter resets are ignored |
| Bar graph (e.g. `total_increasing` energy) | **Total** of the visible bars and **Avg / bar** |

**Compare** overlays the same time window from the past: previous day, week, month, year, or a date you pick. The compared data is drawn in a contrasting colour (orange for a blue line, for example): a dashed line on line graphs, a bar next to each bar on bar graphs. In the statistics, the compared values have a small mark in the same colour. With statistics on, every value also shows the compared value and, for energy and totals, the difference in percent. The comparison applies to all graphs of the card; panning and zooming keep it in sync.

**Zoom to an area**: press the magnifier button and drag across a graph, or hold **Ctrl** and drag on desktop. The selected time range is shown while you drag. The **↶** button that appears in the toolbar, or a double click on a graph, goes back to the previous zoom.

**Export as image**: *Export as image (PNG)* in the **⌄** menu of the card, or the download button in the more info dialog, saves all visible graphs in one PNG with the title, the time range, the active comparison and the statistics.

Options (the same keys work in the card and under `infoPanel:` for the more info dialog):

```yaml
type: custom:history-explorer-card
rangeStats:
  enabled: false     # hide the Statistics chip
compare:
  enabled: false     # hide the Compare chip
  default: day       # or start with a comparison on: day, week, month or year (card only)
  color: '#ff9800'   # colour of the compared data (default: contrasting the graph colour)
animations: false    # no reveal animation when graphs load
```

On timelines, **Σ Statistics** shows for each entity the time it was on (and the percentage of the range), the number of activations, the average and the longest activation. For entities with other states (climate modes, media players…) it shows the three states that lasted longest.

On/off timelines use the new Material colours in the modern style. Your own `stateColors` still take priority, and `uiLayout: style: classic` keeps the original colours.

### 6. Thresholds, energy cost, events, heat map and touch

None of these change the graphs until you configure or switch them on.

**Threshold lines and bands** – add them to the `options` of a graph (or to `entityOptions` for graphs added from the UI and for the more info dialog). A threshold is a dashed line with a small label at the right; with statistics on, the time spent above it is shown. A band colours a range of values, for example a comfort zone.

```yaml
graphs:
  - type: line
    options:
      thresholds:
        - value: 3000
          label: 3 kW             # default: the value
          color: '#e53935'
          fit: false              # true: always keep the line inside the Y axis
      bands:
        - from: 20
          to: 22
          color: '#43a047'
          label: Comfort
    entities:
      - entity: sensor.house_power
```

**Energy cost** – with a tariff, the statistics show the cost of the energy of power sensors, of energy meters and of energy bar graphs (also for the compared period). The tariff is a fixed price, an entity holding the current price, or prices by time of day:

```yaml
cost:
  currency: €
  energy: 0.25                    # price per kWh
  # energy: sensor.electricity_price     # or an entity with the price
  # energy:                              # or prices by time of day
  #   '00:00': 0.18
  #   '08:00': 0.29
  #   '19:00': 0.24
  gas: 1.10                       # price per m³ (device class gas)
  water: 0.002                    # price per L (device class water)
```

**Events** – show when automations ran, scripts started and scenes were activated, as small triangles at the top of the graphs. Events close in time are grouped in one triangle. Hover or tap a triangle to see the name and time (or how many events it groups). If an automation runs very often, list only the entities you care about. Data comes from the logbook, for ranges up to 31 days.

```yaml
events: true                      # automation.*, script.* and scene.*
# events:
#   entities:
#     - automation.*_lights
#     - script.good_night
#   color: '#8e24aa'              # default: blue for automations, purple for scripts, orange for scenes
#   timelines: false              # also draw them on timelines
```

**Heat map** – the grid button next to the chips of a line or bar graph switches the graph to an hour × day map of the last 7 to 31 days (depending on the visible range): hourly mean for measurements (blue = low, red = high), hourly consumption for meters (light yellow to dark red). Point at a cell to see its value. Use your own scale with `heatmap: colors: ['#2c7bb6', '#ffffbf', '#d7191c']`. It uses the long term statistics, so the entity needs a `state_class`. Hide the button with `heatmap: enabled: false`.

**Quick ranges** – the time range selector has *Today*, *Yesterday*, *This week* and *This month* at the end of the list. The week starts on the first day set in your Home Assistant profile.

**Touch** – pinch a graph with two fingers to zoom in or out around the fingers. Tap a graph to pin a cursor that shows the value of every graph at that time; tap it again to remove it.

```yaml
quickRanges: false                # hide Today / Yesterday / This week / This month
touch:
  pinchZoom: false                # turn off pinch to zoom
  tapValues: false                # turn off the pinned cursor on tap
```

### 7. Dashboard widget

`custom:history-explorer-widget` is a compact graph to keep on a dashboard, next to your other cards. It has no toolbar and doesn't pan: it always shows the last hours (24 by default) and updates live. The header shows the current value in the colour of its line and how much it changed in the window; for meters (bar graphs) it shows the consumption in the window, with the meter reading below. Bars are rounded with a soft gradient.

With `show: navigator: true` a slider appears under the graph: it shows the whole `range` as a small overview line, and the graph shows only the highlighted window (24 hours by default, `window:` to change it). Drag the window to move through time, drag its handles to zoom, or tap the overview to jump there. **Tap it to open the more info dialog**, where the full explorer is (with the history info panel enabled).

![Widgets](https://raw.githubusercontent.com/Antoled/history-explorer-card_ha/main/images/screenshots/widgets-light.png)

```yaml
type: custom:history-explorer-widget
entity: sensor.house_power        # or entities: [ ... ] for several lines / timeline rows
title: House power                # default: the friendly name
range: 24h                        # 30m, 6h, 24h, 7d, 1w, 1o (month)... or hours_to_show: 24
window: 24h                       # with the navigator: the part of the range shown in the graph
graph: line                       # line, bar or timeline (default: chosen from the entity)
height: 150
style: sparkline                  # optional: no axes and no grid, 70 px high
interval: hourly                  # bar graphs: 10m, hourly, daily, monthly
show:
  header: true                    # current value and change
  extremas: false                 # Max / Min markers
  axis: true                      # time labels
  legend: false
  pulse: true                     # pulsing dot on the latest value
  navigator: false                # slider with an overview of the whole range (line and bar graphs)
thresholds:                       # same options as the card
  - value: 3000
    label: 3 kW
bands:
  - from: 20
    to: 22
    color: '#43a047'
tap_action: more-info             # or none
```

Most display options of the card (`lineMode`, `lineWidth`, `rounding`, `stateColors`, `entityOptions`, `events`, `uiColors`, `tooltip`...) work in the widget too.

## All features

**Graphs**
- **Line graphs** for numeric sensors, with curves, straight lines or steps, gradient fill, dashed styles and several entities per graph.
- **Bar graphs** for `total_increasing` meters (energy, gas, water): consumption per 10 minutes, hour, day or month, with colour ranges by value and net metering.
- **Timelines** for on/off and other state entities, with Material colours, localized state names (Open / Closed, Detected / Clear…) and state durations in the tooltip.
- **Compass arrows** for wind direction and other bearings.
- **Long term statistics**: data older than the recorder history is loaded from HA statistics automatically.
- **Wildcards** (`sensor.*_temperature`) with exclusions, to add many entities at once.
- **Custom processing**: a JavaScript expression can transform values or turn numbers into states.

**Navigation**
- Drag a graph to slide through time; all graphs stay aligned on the same time range.
- Previous / next day buttons, a time range selector from a few minutes to 1 year, zoom in / out buttons.
- **Zoom to an area** by dragging across a graph, with a **back** button to return to the previous zoom.
- Click the date to go back to now, double click to also reset the zoom.
- **Quick ranges**: Today, Yesterday, This week, This month.
- **Pinch to zoom** and **tap to read the values** on phones and tablets.

**Analysis tools (this fork)**
- **Max / Min** chips: highest and lowest value in the visible range, with the time, and markers on the graph.
- **Σ Statistics**: mean, change, **energy** from power sensors, **consumption** from meters, totals of bar graphs.
- **Compare** with the previous day, week, month, year or a chosen date, with the differences in the statistics.
- **Timeline statistics**: time on, activations, average and longest activation.
- **Energy cost** with a fixed tariff, a price entity or prices by time of day.
- **Threshold lines and coloured bands**, with the time spent above each threshold.
- **Heat map** of the hourly values over 7 to 31 days.
- **Events**: automations, scripts and scenes as markers on the graphs.

**Export**
- **CSV** of the history or of the long term statistics.
- **PNG image** of all visible graphs, with title, time range, comparison and statistics.

**Dashboard and dialog**
- **Dashboard widget**: compact graph with the current value and its change, tap to explore.
- Entities can be preconfigured in YAML or **added and removed from the card** with the search field; the card remembers them in the browser.
- **Replaces the history graph in the more info dialog** of every entity, with its own configuration.
- Modern design in light and dark mode, works on phones, sticky toolbars, full-page panel view.
- Auto refresh when entities change or at a fixed interval.
- Translated into English, Italian, French, German, Spanish, Dutch, Polish, Swedish, Danish, Slovak and Russian.

## Controls

| Action | Mouse | Touch |
|---|---|---|
| Slide through time | Drag the graph left / right | Swipe the graph |
| Zoom the time range | Ctrl + mouse wheel, or the – / + buttons | Pinch with two fingers, or the – / + buttons |
| Today, yesterday, this week, this month | Time range selector, *Quick ranges* | Same |
| Read the values at a time | Hover the graph (tooltip) | Tap the graph to pin a cursor, tap it again to remove it |
| See an event (automation, script, scene) | Hover its triangle at the top of the graph | Tap the graph near it |
| Heat map | Grid button next to the chips | Same |
| Zoom to an area | Ctrl + drag, or 🔍 then drag | 🔍 then drag |
| Back to the previous zoom | ↶ button or double click on the graph | ↶ button |
| Zoom the Y axis (it otherwise fits the visible data automatically) | Shift + mouse wheel over the graph | – |
| Move the Y axis | Shift + drag | – |
| Lock the Y axis | 🔒 button at the top left of the graph | 🔒 button |
| Show the individual samples | Hold Alt while hovering a line | – |
| Back to now | Click the date | Tap the date |
| Back to now and default zoom | Double click the date | Double tap the date |
| Hide / show a line | Click its name in the legend | Tap its name in the legend |

## Complete configuration

Every option of the card in one place. Copy what you need: all options are optional except `type`. The values shown are examples; the comments give the defaults and the possible values. The same reference is in [full-reference-config.yaml](full-reference-config.yaml).

```yaml
type: custom:history-explorer-card

# Unique name of the card. Needed when you have several history explorer cards, so each one
# remembers its own dynamically added entities and chip settings in the browser.
cardName: history-main

# Card title. Use 'hide' to show no title.
header: 'History explorer'

# ---------------------------------------------------------------------------------------
# Preconfigured graphs (always shown, in this order)
# ---------------------------------------------------------------------------------------
graphs:
  - type: line                    # line, bar, timeline or arrowline (default: chosen from the entity)
    title: 'Temperatures'         # optional title above the graph
    options:
      height: 250                 # graph height in pixels
      ymin: 15                    # fixed Y axis minimum (default: automatic)
      ymax: 30                    # fixed Y axis maximum (default: automatic)
      ystepSize: 5                # Y axis step (default: automatic)
      showSamples: false          # draw a dot on every sample
      showTimeLabels: true        # show the time labels under the graph
      thresholds:                 # dashed lines, time above them in the statistics
        - value: 25
          label: Hot              # default: the value
          color: '#e53935'
          fit: false              # true: keep the line inside the Y axis
      bands:                      # coloured value ranges
        - from: 20
          to: 23
          color: '#43a047'
          label: Comfort
          opacity: 0.1
    entities:
      - entity: sensor.living_room_temperature
        name: Living room         # label (default: friendly name)
        color: '#3e95cd'          # line colour, also a CSS variable like --primary-color
        fill: 'rgba(62,149,205,0.15)'  # fill under the line, 'rgba(0,0,0,0)' for none
        width: 2                  # line width
        dashMode: solid           # solid, points, shortlines, longlines or pointline
        lineMode: curves          # curves, lines or stepped
        scale: 1.0                # multiply the values
        unit: '°C'                # override the unit
        hidden: false             # start hidden (click the legend to show)
        decimation: fast          # false, fast or accurate
        process: 'state'          # JS expression to transform the value, see "Custom data processing"
      - entity: sensor.*_temperature   # wildcards are allowed
        exclude:
          - entity: sensor.cpu_temperature

  - type: bar                     # consumption per interval of a total_increasing meter
    options:
      interval: hourly            # 10m, hourly, daily or monthly
      stacked: false              # stack the bars of several entities
    entities:
      - entity: sensor.house_energy
        color: '#cd3e3e'          # or colour ranges by value:
        # color:
        #   '0.0': blue
        #   '1.0': green
        #   '1.5': red
        netBars: false            # true for meters that can go down (net metering)

  - type: timeline                # on/off and other state entities
    entities:
      - entity: binary_sensor.front_door
      - entity: binary_sensor.*_motion

  - type: arrowline               # wind direction as compass arrows
    entities:
      - entity: sensor.wind_bearing
        color: '#333'
        fill: '#ddd'

# ---------------------------------------------------------------------------------------
# Options for entities by entity id, device class or domain.
# Used for graphs added from the UI and by the more info dialog.
# ---------------------------------------------------------------------------------------
entityOptions:
  humidity:                       # device class
    color: '#3ecd95'
    fill: 'rgba(151,205,187,0.15)'
    width: 2
    dashMode: solid
    lineMode: lines
    scale: 1.0
    hidden: false
    showSamples: false
    height: 200
  energy:
    type: bar                     # force the graph type
    interval: daily
    netBars: false
  sensor.house_power:             # thresholds and bands also work here (more info dialog too)
    thresholds:
      - value: 3000
        label: 3 kW
  sensor.soil_moisture:           # single entity: turn numbers into states
    type: timeline
    process: '( state < 30 ) ? "dry" : ( state > 70 ) ? "wet" : "normal"'

# ---------------------------------------------------------------------------------------
# Timeline state colours: state, device_class.state, domain.state or entity_id.state
# ---------------------------------------------------------------------------------------
stateColors:
  on: '#ffb300'
  door.on: '#e53935'
  person.home: '#43a047'
  binary_sensor.front_door.on: '--primary-color'
stateColorSeed: 137               # seed for the automatic colours of unknown states
stateTextMode: auto               # auto (Open/Closed…), raw or hide

# ---------------------------------------------------------------------------------------
# New design and tools (this fork)
# ---------------------------------------------------------------------------------------
minMax:
  enabled: true                   # Max / Min chips on line and bar graphs
rangeStats:
  enabled: true                   # Statistics chip (mean, change, energy, consumption, total)
compare:
  enabled: true                   # Compare chip
  default: day                    # start with a comparison: day, week, month or year (omit for none)
  color: '#ff9800'                # colour of the compared data (default: contrasting the graph colour)
animations: true                  # reveal animation and marker fade-in
autoFitY: true                    # fit the Y axis to the visible time range (false: to all loaded data)
heatmap:
  enabled: true                   # heat map button on line and bar graphs
  colors: ['#3b4cc0', '#7ee0a0', '#f6e05e', '#b40426']   # optional colour scale, low to high
quickRanges: true                 # Today / Yesterday / This week / This month in the range selector
touch:
  pinchZoom: true                 # pinch with two fingers to zoom
  tapValues: true                 # tap to pin a cursor with the values
cost:                             # energy cost in the statistics (omit for none)
  currency: €
  energy: 0.25                    # per kWh: number, price entity or { 'HH:MM': price }
  gas: 1.10                       # per m³
  water: 0.002                    # per L
events: true                      # automations, scripts, scenes as markers (or a list of entities, see above)

# ---------------------------------------------------------------------------------------
# Time range and refresh
# ---------------------------------------------------------------------------------------
defaultTimeRange: 24h             # m, h, d, w, o (months) or y, e.g. 30m, 2d, 1w, 3o, 1y
defaultTimeOffset: 0h             # shift the end of the view: -1d, or 1D to end at the next midnight
refresh:
  automatic: true                 # redraw when a shown entity changes
  interval: 60                    # also reload every N seconds

# ---------------------------------------------------------------------------------------
# Lines, axes and labels
# ---------------------------------------------------------------------------------------
lineMode: curves                  # curves, lines or stepped
lineHold: auto                    # keep the value until the next change: auto (long gaps and 0), always or never
lineWidth: 2.0
lineGraphHeight: 250
barGraphHeight: 150
timelineBarHeight: 24
timelineBarSpacing: 40
rounding: 2                       # decimals in tooltips, labels and statistics
decimation: fast                  # false, fast or accurate
showUnavailable: false            # show gaps where the sensor was unavailable
showCurrentValues: true           # current value in the legend
axisAddMarginMin: false           # extra space under the curves
axisAddMarginMax: false           # extra space above the curves
labelAreaWidth: 65                # width of the Y axis label area
labelsVisible: true               # Y axis labels and timeline row names
legendVisible: true
timeTicks:
  density: high                   # low, medium, high, higher or highest
  densityOverride: medium         # fixed density, ignores the screen width
  dateFormat: short               # short dates on the ticks

# ---------------------------------------------------------------------------------------
# Tooltip and cursor line
# ---------------------------------------------------------------------------------------
tooltip:
  size: auto                      # auto, full, slim or compact
  showDuration: false             # how long a timeline state lasted
  showLabel: true                 # entity name in line graph tooltips
  showColorsLine: true
  showColorsTimeline: true
  stateTextMode: auto             # auto, raw or hide
cursor:
  mode: auto                      # auto, all or hide
  types: [timeline, line]         # graph types that show the vertical cursor line

# ---------------------------------------------------------------------------------------
# Entity search field (dynamically added graphs)
# ---------------------------------------------------------------------------------------
recordedEntitiesOnly: false       # list only entities found in the database
filterEntities:                   # list only these (wildcards allowed)
  - sensor.*
  - binary_sensor.*
combineSameUnits: false           # put added entities with the same unit in one graph

# ---------------------------------------------------------------------------------------
# CSV export (menu ⌄ > Export as CSV)
# ---------------------------------------------------------------------------------------
csv:
  separator: ','
  timeFormat: 'YYYY-MM-DD HH:mm:ss'
  exportAttributes: false
  statisticsPeriod: hour          # 5minute, hour, day, week or month
  numberLocale: it-IT             # format numbers for this locale

# ---------------------------------------------------------------------------------------
# Long term statistics, used for data older than the recorder history
# ---------------------------------------------------------------------------------------
statistics:
  enabled: true
  mode: mean                      # mean, min or max
  period: hour                    # 5minute, hour, day or month
  retention: 10                   # days of history kept by the recorder (default: automatic)
  force: false                    # use only long term statistics

# ---------------------------------------------------------------------------------------
# Look and layout
# ---------------------------------------------------------------------------------------
uimode: auto                      # dark or light to force a mode (default: follows the theme)
uiLayout:
  style: modern                   # modern (default) or classic
  toolbar: top                    # top, bottom, both or hide
  selector: bottom                # top, bottom, both or hide
  sticky: hide                    # top, bottom or both: keep the bars visible when scrolling
  invertZoom: false               # swap the + and - zoom buttons
  interval: show                  # hide to remove the interval selector of bar graphs
uiColors:
  buttons: '#03a9f41f'            # background of the toolbar (default: theme)
  selector: '#ffffff'             # background of the entity search field
  closeButton: '#0000001f'        # close button of added graphs (classic style)
  labels: '#333'
  gridlines: 'rgba(0,0,0,0.1)'
  cursorline: 'rgba(0,0,0,0.3)'

# ---------------------------------------------------------------------------------------
# More info dialog, see the next section
# ---------------------------------------------------------------------------------------
infoPanel: {}
```

### Complete configuration of the more info dialog

The options of the more info dialog go under `infoPanel:` in **one** history explorer card. The card copies them to the browser, so open the dashboard with that card once after changing them, then reload the page. Enable the dialog from the **⌄** menu of the card (see [3. Set up the more info dialog](#3-set-up-the-more-info-dialog)).

```yaml
type: custom:history-explorer-card
cardName: history-main
infoPanel:
  defaultTimeRange: 24h           # time range when the dialog opens
  defaultTimeOffset: 0h
  lineGraphHeight: 250
  barGraphHeight: 150
  timelineBarHeight: 24
  lineMode: lines                 # curves, lines or stepped
  lineWidth: 2
  rounding: 2
  decimation: fast
  showUnavailable: false
  axisAddMarginMin: false
  axisAddMarginMax: false
  stateTextMode: auto
  stateColorSeed: 137
  uimode: auto                    # dark or light to force a mode
  minMax:
    enabled: true                 # Max / Min chips
  rangeStats:
    enabled: true                 # Statistics chip
  compare:
    enabled: true                 # Compare chip
  animations: true
  autoFitY: true                  # fit the Y axis to the visible time range
  heatmap:
    enabled: true                 # heat map button
  quickRanges: true
  touch:
    pinchZoom: true
    tapValues: true
  cost:
    currency: €
    energy: 0.25
  events: true                    # automations, scripts, scenes as markers
  uiLayout:
    toolbar: show                 # hide to remove the toolbar
    invertZoom: false
    interval: show                # hide to remove the bar interval selector
  refresh:
    automatic: true               # redraw when the entity changes
  tooltip:
    size: auto
    showDuration: true
    showLabel: true
    showColorsLine: true
    showColorsTimeline: true
    stateTextMode: auto
  cursor:
    mode: hide
    types: [all]
  timeTicks:
    density: high
    densityOverride: medium
    dateFormat: short
  statistics:
    enabled: true
    mode: mean
    period: hour
  uiColors:
    labels: '#333'
    gridlines: 'rgba(0,0,0,0.1)'
    cursorline: 'rgba(0,0,0,0.3)'
  stateColors:
    door.on: '#e53935'
  entityOptions:                  # per entity, device class or domain
    temperature:
      color: '#e65100'
    energy:
      type: bar
      interval: daily
    sensor.wifi_signal:
      type: line
  exclude:                        # keep the standard HA graph for these
    input_boolean: true
    climate: true
    sensor.uptime: true
```

## Usage

The history explorer card can be configured interactively through the UI or manually through YAML. The card can contain one or multiple charts, every chart can display the history of one or multiple entities. Currently the card supports line charts for numerical entities and timeline charts for non-numerical ones. The order the charts are displayed in the history, as well as the colors used for charts and timeline states are all fully configurable.

https://user-images.githubusercontent.com/60828821/147440026-13a5ba52-dc43-4ff7-a944-9c2784e4a2f7.mp4

When the card is opened, it will display the history of the configured entities for the last 24 hours starting at the current date and time. On the top left you will find the date selector previous and next buttons, use them to quickly browse through the days. Your can use the right side time range selector (dropdown or plus / minus buttons) to zoom into or out of the history. You can also use the interactive zoom mode (magnifying glass icon) to select a region on a graph to zoom into. Another convenient way to zoom in and out of the graphs is by using the mouse wheel while holding the CTRL key.

Click or tap on a graph and drag left or right to slide it through time. The card will stream in the database as you move along. If you have a slow DB (like on an SD card), you may see empty parts on the chart that will progressively fill as the data comes in. The larger the shown time range, the more the effect is visible. So scrolling through entire weeks will generate more database accesses than scrolling through days or hours at a time, especially on slower CPUs, like phones.

Once you release the mouse button after dragging (or release your finger from the chart), the card will automatically readjust the y axes on all charts to better reflect the new data. The card will also synchronize all other charts in the history to the same point in time. That way you will always see the same time range on all your data and everything will be aligned.

Clicking the date selector will bring you back to the current date and time without changing your zoom level. A double click on the date selector will bring your back and also reset your zoom to the configured default range.

Like in the native HA history panel, you can hover over the chart line or state timelines to get a tooltip of the selected values or state.

### Overriding the HA more info history

The card is capable of replacing the history graph in the HA more info popup that appears when you click an entity anywhere on your dashboard. See [3. Set up the more info dialog](#3-set-up-the-more-info-dialog) for how to enable and configure it.

## Install and configuration

### HACS

Add this repository to HACS as a custom repository, as described in [1. Install](#1-install). This is the preferred way to install this card.

### Manual install

 1. Download the `history-explorer-card.js` file and copy it into your `config/www` folder
 2. Add a resource reference to it. On the HA UI, navigate to Configuration -> Dashboards -> Resources. Visit the [Registering resources](https://developers.home-assistant.io/docs/frontend/custom-ui/registering-resources) page on the Home Assistant support site for more information.
 3. Click on the `+ Add Resource` button
 4. Type `/local/history-explorer-card.js` into the URL field and make sure the resource type field says Javascript Module
 5. Hit create

You can now add the card to your dashboard as usual. You may have to refresh the page in your browser once after adding the card to properly initialize it.

### Full configuration reference

All configuration options, with comments, are listed in [Complete configuration](#complete-configuration) above and in the [full-reference-config.yaml](full-reference-config.yaml) file.

### Interactive configuration

The entities visible on the history explorer card can be defined in the card configuration or they can be added or removed on the fly through the card UI without changing the configuration. Both modes can be combined. The entities defined in the YAML will be displayed first and will always be visible when the dashboard is opened. Dynamically added entities will be displayed next. The entities you add or remove over the UI are remembered in your browsers local storage, so you don't to add them every time you reopen the HA page.

You can manage your dynamically configured entities like this:

![history-panel-otf-entities](https://github.com/alexarch21/history-explorer-card/raw/main/images/screenshots/history-panel-otf-entities.png)

If you want to manage all your entities dynamically, you will need to supply an empty YAML. You can still add global configuration settings.

```yaml
type: custom:history-explorer-card
graphs:
```
By default the UI entity dropdown will list all entities known to HA. This can be a little overwhelming if you have lots. Alternatively the card can only list entities that are actually recorded and available in the database. Doing this will require a database access which can take a few seconds on larger installs. You can use the card normally while the list is loading in the background. The add entity list will become available as soon as the data is loaded. To turn on this mode use the following config in your YAML:

```yaml
type: custom:history-explorer-card
recordedEntitiesOnly: true
```
The entity entry field accepts the `*` wildcard and can automatically add multiple entities that match the provided pattern. Some examples:
```
person.*      - Add all entities from the person domain
*door*        - Add all entities that contain the term ‘door’ in the name, regardless of domain
sensor.*door* - Add all entities that contain the term ‘door’ in the name, but only from the sensor domain
*             - Add all available entities in the list
```
The entities shown in the list can be further filtered using the `filterEntities` option. The same wildcard syntax applies here. For example:
```yaml
type: custom:history-explorer-card
filterEntities: 'binary_sensor.*'   # Show only binary sensors in the selector dropdown list
filterEntities:                     # Or use multiple filters, entities matching any of the filters will be added
  - '*power*'
  - 'sensor.*energy*'
```

Dynamically added entities can be individually removed by clicking the `x` close button next to them or all together using the option in the entity action dropdown menu:

![image](https://user-images.githubusercontent.com/60828821/186549959-cd3705b6-229a-46c5-abcf-6a9f3b675f0b.png)

### Default view and time ranges

When the dashboard is opened, the card will show the last 24 hours by default. You can select a different default time range in the YAML. Use m, h, d, and w to denote minutes, hours, days and weeks respectively. For longer time scale, o and y denote months and year. Currently the maximum range is one year. If no postfix is given, hours are assumed.

```yaml
type: custom:history-explorer-card
defaultTimeRange: 4h     # show the last 4 hours when opening the card
defaultTimeRange: 2d     # or 2 days...
defaultTimeRange: 15m    # or 15 minutes...
defaultTimeRange: 3w     # or 3 weeks
defaultTimeRange: 6o     # or 6 months
defaultTimeRange: 1y     # or 1 year
```

By default the card will open the graphs with the current date and time aligned to the right of the chart. You can define a custom time offset using the `defaultTimeOffset` setting which will be applied when you open the card or click the date button. Both relative time offsets (denoted by lower case time identifiers such as `h,d,w,o,y`) and offsets snapped to the current hour, day, month or year are supported. The latter will use upper case time identifiers `H,D,O,Y`. For example:

```yaml
type: custom:history-explorer-card
defaultTimeOffset: 1h       # Add 1 hour of empty space after the current time
defaultTimeOffset: -1d      # Show the previous days' data
defaultTimeOffset: 1D       # Show the current day from midnight to midnight
defaultTimeOffset: 1O       # Show the entire current month, starting at the 1st
```

### Auto refresh

By default the card will not refresh on its own when sensor values change. It can be manually refreshed by reloading the page. If you would like your card to automatically reflect changing values on the fly, two strategies can be enabled. Both can be combined if needed.

Automatic refresh will monitor the entities that are displayed in your graphs for changes and refresh the graphs as needed. This strategy will usually cover the most common use cases and is recommended if you have just a few entities display in your history explorer card and if these entities don't change too often.
```yaml
type: custom:history-explorer-card
refresh:
  automatic: true
```

If you have many fast changing entities displayed in your graphs, then auto refresh can strain your database bandwidth due to the constant requests. In this case it is better to use a regular update interval, independent of the sensor changes. The following example will refresh the card at a fixed rate, every 30 seconds. You will need to reload the page after changing the refresh interval.
```yaml
type: custom:history-explorer-card
refresh:
  interval: 30
```

### Grouping multiple entities into a single graph

For line graphs, each dynamically added entity will be displayed in its own graph by default. If you prefer having entities with compatible units of measure grouped into a single graph, then you can override this default behavior with the following YAML setting:

```yaml
type: custom:history-explorer-card
combineSameUnits: true
```
Timeline graphs will always automatically group if possible. Graphs defined manually in the YAML will never auto-group, their grouping can be controlled in the YAML.

![image](https://user-images.githubusercontent.com/60828821/156686448-919cbd9c-4e77-4efc-a725-e53a7049a092.png)

### Legend / entity labels

You can hide an entity in a graph by clicking its label on the top. Click it a second time to make the entity visible again. An entity can be hidden by default using the `hidden` property in your entityOptions or in the manual YAML (see the advanced YAML example at the end of this readme).

If you would like to entirely remove the labels from the UI, use the `legendVisible` flag:

```yaml
type: custom:history-explorer-card
legendVisible: false
```

### Line interpolation modes

Three modes are available for line charts: cubic splines, line segments and stepped. Cubic splines, the default, are the smoothest but can sometimes overshoot after steep gradients followed by longer constant sections. Line segments will connect your data points using straight lines. They are less smooth, but can't overshoot. Stepped mode will show the raw quantized data.

![image](https://user-images.githubusercontent.com/60828821/148483356-aea06848-13d9-4e1e-bd06-485b44505d48.png)

You can specify the line mode in the YAML global settings. Possible options are `curves`, `lines` or `stepped`. The default if the option is not present is curves.

```yaml
type: custom:history-explorer-card
lineMode: lines
```

The line mode can also be set for fixed entities defined in the YAML and for dynamic entities or device classes (see below).

A small margin will be added to the top and bottom of line charts, so to give some headroom to curves should they overshoot and make it visually nicer. You can turn off these margins if you don't want the additional space. It's recommended to use lines or stepped mode if you remove both margins to avoid curves overshooting outside of the chart area:

```yaml
type: custom:history-explorer-card
axisAddMarginMin: false
axisAddMarginMax: false
```

### Y axis scaling

By default the min/max scales for the Y axis are adjusted automatically to the data you are currently viewing.

Pressing the axis lock icon will temporarily disable autoscaling and lock the Y axis to the currently active range. Pressing it again will revert back to the defaults for the graph:

![image](https://user-images.githubusercontent.com/60828821/221268643-735e4b1a-81da-4709-aff8-913b9b8f95a8.png)

The Y axis can also be interactively modified. Pressing and holding the `SHIFT` key will unlock interactive zooming and panning of the graph in vertical direction. Pressing your mouse button while holding `SHIFT` over a graph will allow you to drag the graph into both horizontal and vertical directions. Using the mousewheel while holding `SHIFT` will change the Y axis scale. When interacting with the Y axis, the axis lock icon will automatically be enabled. Click the icon to go back to the default scale at any time.

You can override the automatic y axis range with your own values for both fixed graphs defined in the YAML, as well as for dynamically added entities or device classes. The minimum and maximum Y values, as well as the tick step size can be manually overridden. Each setting works independently. You can, for example override the step size only, but leave the range on automatic.

```yaml
graphs:
  - type: line
    options:
      ymin: 0       # Minimum Y locked to 0
      ymax: 40      # Maximum Y locked to 40
      ystepSize: 5  # Step size is fixed at 5
```

See the customizing dynamic line graphs section and the advanced YAML example below for more examples.

### Rounding

The rounding precision used for displaying data point values on the tooltip in line charts can be defined globally through the `rounding` key followed by the amount of fractional digits. The default is 2 digits.

```yaml
type: custom:history-explorer-card
rounding: 4
```

### Line graphs and unavailable data

If your history data contains an unavailable state, for example if a sensor went offline for a while, then the card will interpolate over the missing data in line charts to avoid gaps by default. If you prefer to keep the unavailable state visible, so to easily see when and how often your sensors disconnected or became unavailable, then you can disable the interpolation using the YAML below. Timeline charts will always show unavailable or unknown states, regardless of how this parameter is set.

```yaml
type: custom:history-explorer-card
showUnavailable: true
```

### Showing current sensor values

The current sensor values can be optionally shown next to their label names in line or bar graphs:
```yaml
type: custom:history-explorer-card
showCurrentValues: true
```

![image](https://user-images.githubusercontent.com/60828821/212548277-002254da-4159-435b-9ae7-913a00948dbd.png)


### Data decimation

The card will automatically reduce the data shown in the charts and remove details that would not be visible or useful at a given time range. For example, if you view a per-hour history, nothing will be removed and you will be able to explore the raw data, point by point. If you view an entire week at once, there's no need to show data that changed every few seconds, you couldn't even see it. The card will simplify the curves and make the experience a lot faster that way.

This feature can be turned off in the options if you want, either globally or by entity. Two different decimation algorithms are available. By default, a fast approximate one is used, offering highest rendering performance and a relatively good approximation of the graph shape at lower zoom levels. Optionally, an accurate decimation mode can be enabled. It offers accurate representation of local minima and maxima, at all zoom ranges. But rendering will be slower. Decimation mode can be selected globally at the card level or per entity.

```yaml
type: custom:history-explorer-card
decimation: false       # Disable decimation, the raw sensor data will be used at all scales (very slow).
decimation: fast        # Fast approximate decimation, good balance between speed and accuracy. The default.
decimation: accurate    # Accurate minmax preserving at all scales.
```

![image](https://user-images.githubusercontent.com/60828821/203882385-461d3376-58e1-4344-861f-852c150bd01a.png)

Decimation works on state timelines by merging very small state changes into 'multiple' sections when they can't be seen individually anymore. Zoom into the timeline and the details will appear. The color used for the multiple sections can be adjusted per graph.

![history-panel-timeline-multiple](https://github.com/alexarch21/history-explorer-card/raw/main/images/screenshots/history-panel-timeline-multiple.png)


### Displaying individual samples

Holding the `Alt` key (or `Option` key on Mac) while hovering over a graph will reveal all the individual samples making up the line chart:

![image](https://user-images.githubusercontent.com/60828821/221272054-abb884df-b95f-4c88-83f0-921ac8709a93.png)

If you would like to permanently show individual samples for certain graphs, this can be configured per graph using the `showSamples` option:

```yaml
type: custom:history-explorer-card
entityOptions:
  humidity:
    showSamples: true      # always show samples for humidity graphs
graphs:
  - type: line
    options:
      showSamples: true    # explicitly show samples for this manually defined graph
    entities:
      - entity: sensor.outside_temperature
```

### Bar graphs for total increasing entities

Entities that represent a total (monotonically increasing or net metering) can be visualized as adaptive bar charts. This applies to entities such as, for example, consumed energy, water or gas, rainfall, or network data usage. The data is visualized over a time interval (10 minutes, hourly, daily or monthly) that can be toggled on the fly and independently for each graph.

![image](https://user-images.githubusercontent.com/60828821/193383950-53242b11-d467-42ba-9859-3b3df0b0dcb8.png)

Bar charts use the `bar` chart type and can be used in both dynamically and statically added entities by setting the type accordingly. When dynamically adding an entity with a state class of `total_increasing`, then the bar chart type is automatically used. If the entity does not have this state class, then its type must be explicitly set to `bar`.

Use the selector on the top right of the graph to choose the time interval your data is displayed at. You can add the same entity multiple times in separate graphs with different intervals. Selecting `as line` will show the raw data of the entity as a line graph. The default interval is hourly. It can be overridden using the `interval` option. Possible values are `10m`, `hourly`, `daily` or `monthly`.

Example configuration of a bar chart display for the entity `sensor.rain_amount` when added dynamically. The default interval is 10 minutes and the type is explicitly set to `bar`. The latter is not needed if the entity has a `total_increasing` state class.

```yaml
entityOptions:
  sensor.rain_amount:
    type: bar
    color: '#3e95cd'
    interval: 10m     # Default interval for this entity can be 10m, hourly, daily or monthly
```

Bar graphs can be manually added in the YAML too. Multiple entities can be combined into a single graph. The bars for each entity will then be displayed side by side:

![image](https://user-images.githubusercontent.com/60828821/193384065-db7423ac-b3d2-4992-988a-a0d16a3ecc78.png)

```yaml
graphs:
  - type: bar
    title: Rainfall
    options:
      interval: daily
      stacked: false
    entities:
      - entity: sensor.rain_amount
        scale: 0.5
      - entity: sensor.rain_amount
```

Set the `stacked` option to `true` to display the bars on top of each other rather than side by side:

![image](https://github.com/alexarch21/history-explorer-card/assets/60828821/715f0416-6b4f-4b0d-869b-c732e7f2dd8d)

#### Color ranges

Bar graphs can be color coded depending on the value they display rather than having a single color. The color range thresholds are provided as value pairs under the color key. You can provide as many thresholds as you want. Both dynamic and YAML defined graphs are supported.

```yaml
entityOptions:
  energy:           # apply this color coding to all sensors of the energy device class (also works for domains or individual entities)
    type: bar
    color:
      '0.0': blue   # Bar is blue between below and up to 1.0 kWh
      '1.0': green  # Bar is green between 1.0 - 1.5 kWh
      '1.5': red    # Bar is red at 1.5 kWh and above
```
![image](https://user-images.githubusercontent.com/60828821/197369661-9c75c9fe-e33f-4790-8348-8ae103880bfb.png)

#### Net metering

By default bar graphs will adhere to the standards defined by HA for the `total_increasing` state class, meaning that a decrease of the data value will be interpreted as a meter reset. This prevents the use with net metering sensors, as those can have decreasing totals as part of their operation. If you would like to visualize total accumulating sensors that can decrease (net metering), use the `netBars` setting (available in both entityOptions and manual predefined YAML). You can mix net metered and non-net metered (total increasing) sensors in the same graph.

```yaml
graphs:
  - type: bar
    entities:
      - entity: sensor.net_meter
        netBars: true
        color:
          '-1000': red   # Red for negative bars
          '0.0': green   # Green for positive bars
```

NOTE: This is very similar to the way HA implements the `total` state class and you can visualize `total` net metered sensors with this option. However, the `last_reset` attribute is not implemented in this card, so the bar just following a meter reset will be wrong.

### Timeline charts

Timeline charts are typically used to visualize entities with non-numerical data. When you dynamically add an entity without a unit of measure, then the card will automatically use a timeline chart to visualize its states.

![image](https://user-images.githubusercontent.com/60828821/198171854-f643a628-25f7-4f5a-ac50-f0914a5e265e.png)

By default the state texts shown in a timeline chart represent the raw underlying state as used by Home Assistant internally. For example, binary sensors will show their state as `on`or `off`, regardless of their device class. If you prefer to see device class dependent states (like `Opened`/`Closed` for doors or `Detected`/`Clear` for motion sensors), you can change the state text display mode as shown in the YAML below:

```yaml
type: custom:history-explorer-card
stateTextMode: raw    # Show the raw untranslated state names, this is the default
stateTextMode: auto   # Show the automatically translated device class dependent state names
stateTextMode: hide   # Hide all state text labels
```

#### Customizing state colors

The default colors used for the states shown on timeline graphs can be customized in many different ways. Customizing is done by adding the statesColor key to the card YAML. Colors act on individual entities, entire device classes, domains or global states. You can, for example, have distinct colors for the on and off states of your motion sensors and your door sensors, even if they're both binary sensors.

The card accepts all normal HTML color definition strings as well as CSS variables. The latter need to be provided as-is (for example `--primary-color`, without the CSS var function).

The following example will turn the *on* state of all door sensors blue and the *on* state of all motion sensors yellow. The *on* state of other sensor device classes will not be affected. They will inherit their colors from either an entity specific, a device class or domain wide or a global color rule, in that order (see below). You specify the device class followed by a dot and the state you'd like to customize:

```yaml
type: custom:history-explorer-card
stateColors:
  door.on: blue
  motion.on: yellow
```

You can also specify state colors for an entire domain. The following example will turn the *off* state for all binary sensors that don't have a color defined for their device class purple and the *home* state of the person domain green:

```yaml
type: custom:history-explorer-card
stateColors:
  binary_sensor.off: purple
  person.home: 'rgb(0,255,0)'
```

Finally, you can color a specific state globally through all device classes and domains. This can be used as a generic fallback. The following example colors the *off* state of all sensors red, as long as they don't have a specific rule for their device class or domain:

```yaml
type: custom:history-explorer-card
stateColors:
  off: '#ff0000'
```

Customizable states aren't limited to `on` or `off` values. Any raw state value may be used, such as values assigned by template or MQTT sensors. For example:
```yaml
type: custom:history-explorer-card
stateColors:
  sensor.Dry: tan
  sensor.Wet: green
```

A general default color can be set per domain, device class or entity. If present, it will serve as a fallback to all states in that domain, device class or entity that were not explicitely defined. In the following example, the states of the input_text.air_quality entity are defined. The *bad* state will be red, the *good* state will be green. All other states of that entity, regardless of what they are, will be yellow due to the catch-all key.
```yaml
type: custom:history-explorer-card
stateColors:
  input_text.air_quality.bad: red
  input_text.air_quality.good: green
  input_text.air_quality: yellow        # Fallback, catches all states from this entity that are not 'good' or 'bad'
```

There is a special virtual state that is added to all entities, the *multiple* state. This state substitutes an aggregation of multiple states on the timeline when they were merged due to data decimation. Like normal states, you can specify the color for this special state for individual entities, device classes, domains or globally.

### Compass arrow graphs

Entities representing a directional angle value, like a bearing or direction, can be displayed using a timeline of compass arrows. This is especially useful for visualizing wind directions:

![image](https://user-images.githubusercontent.com/60828821/163562690-01002243-b6d3-4a55-8128-9d1dc89581c6.png)

Compass arrow graphs use the `arrowline` type and can be used in both dynamically and statically added entities. See the *Customizing dynamically added graphs* section for an example of the former and the advanced YAML example for the latter.

### Customizing dynamically added graphs

When you add a new line graph using the add entity dropdown, the graph will use the default settings and an automatically picked color. You can override these settings either for specific entities, for device classes or for entire domains. For example, you could set a fixed Y axis range for all your humidity sensors or a specific color or line interpolation mode for your power graphs.

```yaml
type: custom:history-explorer-card
entityOptions:
  humidity:                 # Apply these settings to all humidity sensors
    color: blue
    fill: rgba(0,0,255,0.2)
    ymin: 20
    ymax: 100
    lineMode: lines
  sensor.outside_pressure:  # Apply these settings specifically to this entity if added
    color: green
    fill: rgba(0,255,0,0.2)
    ymin: 900
    ymax: 1100
    width: 2
  sensor:                   # Apply these settings to all other entities in the sensor domain
    color: red
    fill: rgba(0,0,0,0)
```

You can also change the graph type for certain entities, device classes or domains. For example, you could display a numeric entity, which would normally be shown as a linegraph, with a timeline. Or you could default to the directional arrow graph mode for your wind direction sensors:

```yaml
type: custom:history-explorer-card
entityOptions:
  sensor.wind_bearing:      # This sensor should be shown as compass arrows instead of a line graph
    type: arrowline
    color: black            # Optional color for the arrows, remove for auto selection based on the theme
    fill: rgba(0,0,0,0.2)   # Optional background color for the arrows
```

### Long term statistics

When this setting is enabled, the card will try to pull in long term statistics for an entity once the limit of the history data is reached. The integration of both history sources is entirely seamless. You keep scrolling and zooming in or out of your data, as usual. The statistics and history data will be combined on the fly at all time ranges. This only works for entities that have long term statistics available. Graphs for all other entities will just become blank as soon as the history data limit is reached.

![image](https://user-images.githubusercontent.com/60828821/203880897-6f634e95-cb5d-484c-a9c0-d97b58321557.png)

In the screenshot above, the blue graph is the outdoor temperature, the red graph is the temperature of a barn. The outdoor temperature has statistics available, the barn temperature does not. So you see the red line stopping where the history database retention period ends (Oct 11th). The outdoor temperature continues way past this point, as the card will turn to long term statistics. Note that the card will always prefer history data over long term statistics data if available, because it’s more precise.

Long term statistics support is enabled by default and is configured to use average values and hourly intervals. You can optionally configure the feature (or turn it off) or even force the use of statistics only, effectively turning off the use of the short term history state DB, by adding the following to the card YAML:

```yaml
type: custom:history-explorer-card
statistics:
  enabled: true    # true is the default, use false to turn LTS support off.
  mode: mean
  period: hour     # reporting period. hour, day or month. Default is hour.
  force: false     # set to true if you want to use long term statistics only
```

The (optional) mode parameter controls how the statistics data is processed before being integrated into the history stream. `mean` = use the average value, `min` = minimum value, `max` = max value. The default if the option is not present is mean. This setting does not apply to total_increasing values like energy sensors, which are calculated differently.

### Custom data processing functions

The card supports user defined Javascript expressions modifying the data right before display through the `process` option. This can be used to filter or shape data, apply non-linear scaling or transform data from one graph type to another. The supplied JS expression is provided with the original input `state` value (can be a string or a number, depending on the graph and data source). The expression must evaluate to the desired new state. Complex custom processing functions can degrade rendering performance.

Custom processing functions works for dyanmically added entities, manually defined YAML graphs and graphs in the more info panel.

Example showing a humidity numerical entity as a timeline graph, where humidity below 30% appears as state `dry`, above 70% as `wet` and everything inbetween as `normal`:
```yaml
type: custom:history-explorer-card
graphs:
  - type: timeline
    entities:
      - entity: sensor.room_humidity
        process: '( state < 30 ) ? "dry" : ( state > 70 ) ? "wet" : "normal"'
```

Example of a spike rejection filter for dynamic temperature entities, removing invalid  positive or negative temperature spikes, marking them invalid and letting the graph interpolate over them:
```yaml
type: custom:history-explorer-card
entityOptions:
  temperature:
    process: '( Math.abs(state) < 100 ) ? state : "unavailable"'
```

### Exporting data as CSV

The raw data for the currently displayed entities and time range can be exported as a CSV file by opening the entity options and selecting Export as CSV. Note that CSV exporting does not work in the HA Companion app. Both history and long term statistics can be exported.

![image](https://user-images.githubusercontent.com/60828821/203881276-1332c8bd-d83c-4ff6-9a9b-9b43cb4a6c44.png)

The exported CSV can be customized. The following settings are optional. If they are not present, the defaults will be used.
```yaml
type: custom:history-explorer-card
csv:
  separator: ';'            # Use a semicolon as a separator, the default is a comma
  timeFormat: 'DD/MM/YYYY'  # Customize the date/time format used in the CSV. The default is 'YYYY-MM-DD HH:mm:ss'.
  statisticsPeriod: hour    # Period used for statistics export. Hour, day or month is supported. Default is hour.
  exportAttributes: true    # Export all entity attributes along with their state, in separate columns. Default if off (no attrbutes).
  numberLocale: 'en-US'     # Format numbers using the given locale. If this settings is not defined, the raw DB values will be written (no formatting).
```

### Configuring the UI

#### Header text

The default *History Explorer* header can be changed or removed using the header setting in the YAML:
```yaml
type: custom:history-explorer-card
header: 'My sample history'
header: ' '   # Using a single space will remove the header and leave some padding space
header: hide  # The hide option will remove the header entirely
```

#### Dark mode

The card will try to adapt its UI colors to the currently active theme. But for best results, it will have to know if you're running a dark or a light theme. By default the card asks HA for this information. If you're using the default Lovelace theme, or another modern theme that properly sets the dark mode flag, then you should be all with the default settings. If you are using an older theme that uses the legacy format and doesn't properly set the dark mode flag, the card may end up in the wrong mode. You can override the mode by adding this YAML to the global card settings (see below) to force either dark or light mode:

```yaml
type: custom:history-explorer-card
uimode: dark
```
Replace dark with light to force light mode instead.

#### Customizing the color of UI elements

The color for various elements of the UI can be customized further:

```yaml
type: custom:history-explorer-card
uiColors:
  gridlines: '#ff000040'
  labels: green
  buttons: '#80f00050'
  selector: 'rgba(255,255,255,255)'
  closeButton: '#0000001f'
```

#### Changing the UI layout

The position of the time control toolbar and the entity selector can be customized through YAML settings:

```yaml
type: custom:history-explorer-card
uiLayout:
  toolbar: top
  selector: bottom
```
Possible options are `top`, `bottom`, `both` and `hide`. When selecting `both`, the UI element will be duplicated and shown both on top and on the bottom. This is useful on large histories that require a lot of vertical scrolling. When `hide` is selected, the respective UI element is not shown. You can also hide the interval selector for total increasing entities with `interval: hide`.

Toolbars can be made sticky, always floating on top or below the graphs. This can be handy to keep the toolbar controls in reach while scrolling through a long list of graphs. Use the following YAML to make the `top`, `bottom` or `both` sticky. On mobile it is not recommended to make the lower toolbar sticky if it contains an entity selector, as the entity dropdown list may be hard to reach.

```yaml
type: custom:history-explorer-card
uiLayout:
  sticky: top   # Make the top toolbar controls sticky, so they always stay on top.
```

If you prefer the `+` and `-` zoom icons in the time range control to work the other way round, you can invert them using the following YAML:

```yaml
type: custom:history-explorer-card
uiLayout:
  invertZoom: true
```

The width of the label area to the left of the graphs can be customized and the labels optionally hidden with the following YAML:

```yaml
type: custom:history-explorer-card
labelsVisible: false   # this will hide the unit of measure labels and the entity names left of the graphs or timelines
labelAreaWidth: 10     # the width of the label area in pixels, default is 65
```

The height of graphs can be set with these options:
```yaml
type: custom:history-explorer-card
lineGraphHeight: 100     # default line graph height is 250
barGraphHeight: 100      # default bar graph height is 150
timelineBarHeight: 18    # timeline bar height (default is 24)
timelineBarSpacing: 30   # spacing from the top of one timeline bar to the next (default is 40)
```

Alternatively you can set a custom height for individual line or bar graphs, both dynamic ones and manually defined ones. Per-graph height will override global height options:
```yaml
type: custom:history-explorer-card
entityOptions:
  humidity:
    height: 150        # set the height of all humidity graphs to 150
graphs:
  - type: line
    options:
      height: 200      # explicitly set the height of this manually defined graph
    entities:
      - entity: sensor.outside_temperature
```

#### Configuring the tooltip popup

The tooltip popups used in timelines and arrowlines support three different sizes: full, compact and slim. By default, the size is selected automatically depending on the available space around the graph. The size can be overidden manually:

```yaml
type: custom:history-explorer-card
tooltip:
  size: slim       # Supported sizes are full, compact, slim. Use auto for automatic size (this is the default).
```

The state color boxes in the tooltips can optionally be hidden for line graphs or timelines (or both):

```yaml
tooltip:
  showColorsLine: false       # hide the color boxes in the tooltip popups for line graphs
  showColorsTimeline: false   # hide the color boxes in the tooltip popups for timeline graphs
```

The tooltips can optionally show the duration of the selected state next to the start and end times:
```yaml
tooltip:
  showDuration: true
```

![image](https://user-images.githubusercontent.com/60828821/186550469-bec9bad3-c76e-4f9f-a1d7-a0b76ec2f51c.png)

You can hide the entity name label on tooltips for line and bar charts to make it even more compact:
```yaml
tooltip:
  showLabel: false
```

The way state names are shown on the tooltip (raw or translated / device class dependent) will normally follow the mode set by `stateTextMode` for timeline charts on the card level. If you want the tooltips to use another mode, then it can be overridden. For example:

```yaml
tooltip:
  stateTextMode: raw      # Show raw state names in the tooltip even if timelines show translated states
```

### Changing the horizontal time tick density

By default, time tick density is automatic and adjusts to the width of your screen. That’s always a compromise between looking good (no clipping), being readable at all screensizes from mobile to wall sized 8k TV and subjective preferences over tick densities. In most cases, the default automatic selection will yield good results. But if needed, the density can be customized using the `timeTicks` setting.

```yaml
timeTicks:

  # If present, this will skip the auto-density and force the use of your selected density.
  densityOverride: 'highest'  # Options are: low, medium, high, higher, highest.

  # optional, this can be used to shorten the date representation on the time ticks, to make more space if you want high tick densities.
  dateFormat: 'short'         # Options are normal and short. Default is normal.
```

Example with no `timeTicks` and everything set to automatic defaults:

![image](https://github.com/alexarch21/history-explorer-card/assets/60828821/01b7578f-92fd-4685-bc53-d4daaa3e9b91)

Using `densityOverride` at `higher`, leaving the date format at normal:

![image](https://github.com/alexarch21/history-explorer-card/assets/60828821/5a68ec53-ed86-467f-a3b8-71b15c9d8c2b)

And same as above but settings the dateFormat to short:

![image](https://github.com/alexarch21/history-explorer-card/assets/60828821/3d85757a-c87d-46aa-9915-fa4df7ae62bd)

Overriding the density will disable automatic density calculations depending on card or screen width. So you can easily end up in situations where the labels will overlap.

### Multiple cards

You can have multiple history explorer cards on the same view or over several views and dashboards. Each card has its own configuration. For the cards to be able to manage their respective configurations, each card needs its own unique name. When adding the card over the UI, a random name is assigned by default. You can adjust the name if needed. If you add the card manually over YAML, you will have to provide your own unique name for each card.

If you only use a single history explorer card on your Lovelace, then the name is optional.

```yaml
type: custom:history-explorer-card
cardName: history-card-5
```

### YAML configuration for preconfigured graphs

YAML configuration is optional. And while the interactive configuration is preferrable, it can sometimes be useful to keep a set of predefined entities.

Here's a basic example configuration:

```yaml
type: custom:history-explorer-card
graphs:
  - type: line
    entities:
      - entity: sensor.outside_temperature
        color: '#3e95cd'
        fill: rgba(151,187,205,0.15)
      - entity: sensor.annexe_temperature
        color: '#ee3452'
        fill: rgba(0,0,0,0)
  - type: line
    entities:
      - entity: sensor.outside_pressure
        color: '#3ecd95'
        fill: rgba(151,205,187,0.15)
  - type: timeline
    title: Non-numerical sensors
    entities:
      - entity: binary_sensor.pir_yard
        name: Yard PIR
      - entity: binary_sensor.door_barn
        name: Barn door
      - entity: input_select.qubino2_3
        name: Heater
      - entity: person.alex

```

Use wildcards to automatically add multiple entities. The following snippet will add all sensors with `temperature` in their name to a line graph, except for entities with `fridge` in their name and the `cpu_temperature` sensor:

```yaml
type: custom:history-explorer-card
graphs:
  - type: line
    entities:
      - entity: sensor.*temperature*
        exclude:
          - entity: '*fridge*'
          - entity: sensor.cpu_temperature
        fill: rgba(0,0,0,0)
```

And a more advanced example:

```yaml
type: custom:history-explorer-card
cardName: advanced-history
uimode: dark
stateColors:
  person.home: blue
  person.not_home: yellow
decimation: false
header: 'My sample history'
graphs:
  - type: line
    options:
      ymin: -10
      ymax: 30
      showTimeLabels: true   # false will hide the time ticks on this graph
    entities:
      - entity: sensor.outside_temperature
        color: '#3e95cd'
        fill: rgba(151,187,205,0.15)
        width: 4
        lineMode: stepped
      - entity: sensor.annexe_temperature
        color: '#ee3452'
        fill: rgba(0,0,0,0)
        lineMode: lines
        hidden: true         # This entity is hidden by default !
  - type: line
    entities:
      - entity: sensor.outside_pressure
        color: --my-special-green
        fill: rgba(151,205,187,0.15)
  - type: timeline
    title: Non-numerical sensors
    entities:
      - entity: binary_sensor.pir_yard
        name: Yard PIR
      - entity: binary_sensor.door_barn
        name: Barn door
      - entity: input_select.qubino2_3
        name: Heater
  - type: arrowline
    title: Wind bearing
    entities:
      - entity: sensor.wind_bearing
        color: black
        fill: rgba(0,0,0,0.2)
```

Replace the entities and structure as needed.

### Running as a panel in the sidebar

The history explorer can be run as a sidebar panel. Add a new empty dashboard with the `Show in sidebar` box checked. Set the view type to `Panel (1 card)` and add the history explorer card to the view.

![image](https://user-images.githubusercontent.com/60828821/161340801-f1f97e90-73c4-44d9-8afa-ba858906a2c1.png)

---

<a href="https://www.buymeacoffee.com/alexarch" target="_blank"><img src="https://www.buymeacoffee.com/assets/img/custom_images/white_img.png" alt="Buy Me A Coffee" style="height: auto !important;width: auto !important;" ></a>
