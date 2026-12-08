
import { defaultGood, defaultInactiveLight, defaultInactiveDark, stateColors, stateColorsDark, parseColor } from "./history-default-colors";
import { infoPanelEnabled, isMobile, HistoryCardState } from "./history-explorer-card";

// --------------------------------------------------------------------------------------
// Clone of lit html(), don't want to pull in the entire framework
// --------------------------------------------------------------------------------------

const litHtml = (g) => {
    return (s, ...v) => {
        return { 
            _$litType$ : g,
            strings : s,
            values: v
        };
    }
};

const html = litHtml(1);


// --------------------------------------------------------------------------------------
// Icons and styles for the more-info panel
// --------------------------------------------------------------------------------------

const ICON_LEFT  = 'M15.41,16.58L10.83,12L15.41,7.41L14,6L8,12L14,18L15.41,16.58Z';
const ICON_RIGHT = 'M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z';
const ICON_ZOOM  = 'M15.5,14L20.5,19L19,20.5L14,15.5V14.71L13.73,14.43C12.59,15.41 11.11,16 9.5,16A6.5,6.5 0 0,1 3,9.5A6.5,6.5 0 0,1 9.5,3A6.5,6.5 0 0,1 16,9.5C16,11.11 15.41,12.59 14.43,13.73L14.71,14H15.5M9.5,14C12,14 14,12 14,9.5C14,7 12,5 9.5,5C7,5 5,7 5,9.5C5,12 7,14 9.5,14M12,10H10V12H9V10H7V9H9V7H10V9H12V10Z';
const ICON_MINUS = 'M19,13H5V11H19V13Z';
const ICON_PLUS  = 'M19,13H13V19H11V13H5V11H11V5H13V11H19V13Z';
const ICON_UP    = 'M7,15L12,10L17,15H7Z';
const ICON_DOWN  = 'M7,10L12,15L17,10H7Z';
const ICON_LOCK  = 'M12,17C10.89,17 10,16.1 10,15C10,13.89 10.89,13 12,13A2,2 0 0,1 14,15A2,2 0 0,1 12,17M18,20V10H6V20H18M18,8A2,2 0 0,1 20,10V20A2,2 0 0,1 18,22H6C4.89,22 4,21.1 4,20V10C4,8.89 4.89,8 6,8H7V6A5,5 0 0,1 12,1A5,5 0 0,1 17,6V8H18M12,3A3,3 0 0,0 9,6V8H15V6A3,3 0 0,0 12,3Z';

const svgIcon = (d) => html`<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="${d}"></path></svg>`;

const PANEL_STYLE = `
    .hec-panel {
        margin-bottom: 16px;
        padding-inline: var(--ha-space-6, 0px);
        font-family: var(--ha-font-family-body, Roboto, sans-serif);
        color: var(--primary-text-color);
    }
    .hec-toolbar {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
        margin-bottom: 12px;
    }
    .hec-group {
        display: inline-flex;
        align-items: center;
        gap: 2px;
        padding: 2px;
        border-radius: 999px;
        background: var(--secondary-background-color, rgba(127,127,127,0.12));
    }
    .hec-group button, .hec-group select, .hec-chip, .hec-interval, .hec-lock {
        font: inherit;
        color: inherit;
        border: none;
        background: transparent;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
    }
    .hec-icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 32px;
        height: 32px;
        padding: 0;
        border-radius: 50%;
        transition: background-color 120ms ease;
    }
    .hec-date {
        height: 32px;
        padding: 0 10px;
        border-radius: 16px;
        font-size: 14px;
        font-weight: 500;
        white-space: nowrap;
    }
    .hec-select {
        height: 32px;
        padding: 0 6px;
        border-radius: 16px;
        font-size: 14px;
        font-weight: 500;
        max-width: 96px;
        outline: none;
    }
    .hec-select option {
        color: var(--primary-text-color);
        background-color: var(--card-background-color, var(--ha-card-background, #fff));
    }
    .hec-icon:hover, .hec-date:hover, .hec-select:hover {
        background-color: rgba(127,127,127,0.16);
    }
    .hec-group button:focus-visible, .hec-group select:focus-visible, .hec-chip:focus-visible {
        outline: 2px solid var(--primary-color);
        outline-offset: 1px;
    }
    .hec-chips {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
        margin-bottom: 8px;
    }
    .hec-chip {
        --hec-chip-color: var(--primary-color);
        display: inline-flex;
        align-items: center;
        gap: 4px;
        height: 32px;
        padding: 0 12px 0 6px;
        border-radius: 8px;
        border: 1px solid var(--divider-color, rgba(127,127,127,0.3));
        font-size: 13px;
        transition: background-color 120ms ease, border-color 120ms ease;
    }
    .hec-chip.hec-max { --hec-chip-color: #f4511e; }
    .hec-chip.hec-min { --hec-chip-color: #1e88e5; }
    .hec-chip-icon { display: inline-flex; color: var(--hec-chip-color); }
    .hec-chip-label { font-weight: 500; }
    .hec-chip-value { color: var(--secondary-text-color); font-variant-numeric: tabular-nums; }
    .hec-chip:hover { background-color: rgba(127,127,127,0.10); }
    .hec-chip[aria-pressed="true"] {
        border-color: transparent;
        background-color: color-mix(in srgb, var(--hec-chip-color) 16%, transparent);
    }
    .hec-chip[aria-pressed="true"] .hec-chip-value { color: var(--primary-text-color); }
    .hec-graphlist { position: relative; margin-left: -4px; margin-right: -4px; }
    .hec-graph { position: relative; }
    .hec-interval {
        position: absolute;
        right: 4px;
        top: -4px;
        z-index: 1;
        height: 26px;
        padding: 0 6px;
        border-radius: 13px;
        font-size: 12px;
        background: var(--secondary-background-color, rgba(127,127,127,0.12));
    }
    .hec-lock {
        position: absolute;
        left: 0;
        top: -4px;
        padding: 4px;
        border-radius: 50%;
    }
`;

let hec_sheet = null;

function ensurePanelStyles(root)
{
    if( !root || root.hec_styled ) return;
    root.hec_styled = true;
    try {
        if( !hec_sheet ) {
            hec_sheet = new CSSStyleSheet();
            hec_sheet.replaceSync(PANEL_STYLE);
        }
        root.adoptedStyleSheets = [ ...root.adoptedStyleSheets, hec_sheet ];
    } catch( e ) {
        const style = document.createElement('style');
        style.textContent = PANEL_STYLE;
        root.appendChild(style);
    }
}

function readMinMaxState()
{
    try {
        const d = JSON.parse(window.localStorage.getItem('history-explorer-panel-minmax'));
        return { min: !!d?.min, max: !!d?.max };
    } catch( e ) {
        return { min: false, max: false };
    }
}

function writeMinMaxState(s)
{
    try { window.localStorage.setItem('history-explorer-panel-minmax', JSON.stringify(s)); } catch( e ) {}
}


// --------------------------------------------------------------------------------------
// HA history more info panel override
// --------------------------------------------------------------------------------------

let hec_panel = {};
    hec_panel.config = null;
    hec_panel.show = undefined;
    hec_panel.entity = null;
    hec_panel.iid = null;
    hec_panel.lc = null;

function hecHookInfoPanel()
{
    let __fn = customElements.get("ha-more-info-history");
    if( !__fn ) return;

    clearInterval(hec_panel.iid);
    hec_panel.iid = null;

    __fn.prototype._databaseCallback = function(valid)
    {
        if( hec_panel.show === undefined ) {

            hec_panel.show = valid;

            if( !valid ) {
                let selector = this.shadowRoot.querySelector('#maincard');
                if( selector ) 
                    selector.style.display = 'none';
            }

        }
    }

    __fn.prototype._setEntityOptions = function(instance)
    {
        const entity_id = this.entityId;

        const entityOptions = instance.getEntityOptions(entity_id);

        const uom = instance.getUnitOfMeasure(entity_id);
        const sc = instance.getStateClass(entity_id);
        const type = entityOptions?.type ? entityOptions.type : ( sc === 'total_increasing' ) ? 'bar' : ( uom == undefined && sc !== 'measurement' ) ? 'timeline' : 'line';

        // Make sure the panel always starts with the same default graph color
        instance.pconfig.nextDefaultColor = 0;

        // No label area for timelines
        instance.pconfig.labelAreaWidth = ( type == 'timeline' || type == 'arrowline' ) ? 0 : 55;

        // Init entity object
        let entities = [ { 'entity' : entity_id, "process": entityOptions?.process } ];

        // Get the options for line and arrow graphs (use per device_class options if available, otherwise use defaults)
        if( type == 'line' || type == 'arrowline' || type == 'bar' ) {

            if( entityOptions?.color ) {
                entities[0].color = entityOptions?.color;
                entities[0].fill = entityOptions?.fill ?? 'rgba(0,0,0,0)';
            } else {
                const c = instance.getNextDefaultColor();
                entities[0].color = c.color;
                entities[0].fill = entityOptions?.fill ?? c.fill;
            }

            entities[0].width = entityOptions?.width ?? 2;
            entities[0].lineMode = entityOptions?.lineMode;
            entities[0].scale = entityOptions?.scale;

            if( type == 'bar' ) {
                entities[0].fill = entities[0].color;
                entities[0].lineMode = entityOptions?.lineMode ?? 'lines';
            }

        }

        const graphs = { 'type': type, 'entities': entities, 'options':entityOptions };

        instance.pconfig.graphConfig = [];
        instance.pconfig.graphConfig.push({ graph: graphs, id:instance.g_id });

        instance.graphs = [];
        for( let g of instance.pconfig.graphConfig ) instance.addFixedGraph(g);
    }

    __fn.prototype._injectHistoryExplorer = function(instance)
    {
            instance.initLocalization();

            instance.insertUIHtmlText(0);

            for( let i = 0; i < 1; i++ ) {

                instance._this.querySelector(`#b1_${i}`)?.addEventListener('click', instance.subDay.bind(instance), false);
                instance._this.querySelector(`#b2_${i}`)?.addEventListener('click', instance.addDay.bind(instance), false);
                instance._this.querySelector(`#b4_${i}`)?.addEventListener('click', instance.decZoom.bind(instance), false);
                instance._this.querySelector(`#b5_${i}`)?.addEventListener('click', instance.incZoom.bind(instance), false);
                instance._this.querySelector(`#bx_${i}`)?.addEventListener('click', instance.todayNoReset.bind(instance), false);
                instance._this.querySelector(`#bx_${i}`)?.addEventListener('dblclick', instance.todayReset.bind(instance), false);
                instance._this.querySelector(`#by_${i}`)?.addEventListener('change', instance.timeRangeSelected.bind(instance));
                instance._this.querySelector(`#bz_${i}`)?.addEventListener('click', instance.toggleZoom.bind(instance), false);
                instance._this.querySelector(`#bo_${i}`)?.addEventListener('click', instance.menuClicked.bind(instance), false);

                instance.ui.dateSelector[i] = instance._this.querySelector(`#bx_${i}`);
                instance.ui.rangeSelector[i] = instance._this.querySelector(`#by_${i}`);
                instance.ui.zoomButton[i] = instance._this.querySelector(`#bz_${i}`);

            }

            if( !isMobile ) 
                instance._this.querySelector('#maincard').addEventListener('wheel', instance.wheelScrolled.bind(instance), { passive: false }); 

            const config = hec_panel.config ?? {};

            instance.g_id = 0;

            instance.pconfig.customStateColors = {};

            instance.stateColors = { ...stateColors };
            instance.stateColorsDark = { ...stateColorsDark };

            instance.stateColors['off']                      = defaultGood;
            instance.stateColors['binary_sensor.multiple']   = '#e5ad23';
            instance.stateColors['battery_charging.off']     = defaultInactiveLight;
            instance.stateColors['plug.off']                 = defaultInactiveLight;
            instance.stateColors['running.off']              = defaultInactiveLight;
            instance.stateColors['update.on']                = defaultInactiveLight;
            instance.stateColorsDark['battery_charging.off'] = defaultInactiveDark;
            instance.stateColorsDark['plug.off']             = defaultInactiveDark;
            instance.stateColorsDark['running.off']          = defaultInactiveDark;
            instance.stateColorsDark['update.on']            = defaultInactiveDark;

            if( config.stateColors ) {
                for( let i in config.stateColors ) {
                    instance.pconfig.customStateColors[i] = parseColor(config.stateColors[i]);
                }
            }

            instance.pconfig.entityOptions = config.entityOptions;

            instance.pconfig.labelsVisible =          false;
            instance.pconfig.cursorMode =             config.cursor?.mode ?? 'hide';
            instance.pconfig.cursorTypes =            config.cursor?.types ?? ['all'];
            instance.pconfig.showTooltipColors[0] =   config.tooltip?.showColorsLine ?? config.showTooltipColorsLine ?? true;
            instance.pconfig.showTooltipColors[1] =   config.tooltip?.showColorsTimeline ?? config.showTooltipColorsTimeline ?? true;
            instance.pconfig.tooltipSize =            config.tooltip?.size ?? config.tooltipSize ?? 'auto';
            instance.pconfig.tooltipShowDuration =    config.tooltip?.showDuration ?? config.tooltipShowDuration ?? true;
            instance.pconfig.tooltipShowLabel =       config.tooltip?.showLabel ?? true;
            instance.pconfig.tooltipStateTextMode =   config.tooltip?.stateTextMode ?? config.stateTextMode ?? 'auto';
            instance.pconfig.colorSeed =              config.stateColorSeed ?? 137;
            instance.pconfig.stateTextMode =          config.stateTextMode ?? 'auto';
            instance.pconfig.decimation =             config.decimation;
            instance.pconfig.roundingPrecision =      config.rounding || 2;
            instance.pconfig.defaultLineMode =        config.lineMode ?? 'lines';
            instance.pconfig.defaultLineWidth =       config.lineWidth ?? 2.0;
            instance.pconfig.showUnavailable =        config.showUnavailable ?? false;
            instance.pconfig.showCurrentValues =      false;
            instance.pconfig.axisAddMarginMin =     ( config.axisAddMarginMin !== undefined ) ? config.axisAddMarginMin : false;
            instance.pconfig.axisAddMarginMax =     ( config.axisAddMarginMax !== undefined ) ? config.axisAddMarginMax : false;
            instance.pconfig.recordedEntitiesOnly =   false;
            instance.pconfig.filterEntities  =        null;
            instance.pconfig.combineSameUnits =       false;
            instance.pconfig.defaultTimeRange =       config.defaultTimeRange ?? '24';
            instance.pconfig.defaultTimeOffset =      config.defaultTimeOffset ?? undefined;
            instance.pconfig.timeTickDensity =        config.timeTicks?.density ?? config.timeTickDensity ?? 'high';
            instance.pconfig.timeTickOverride =       config.timeTicks?.densityOverride ?? undefined;
            instance.pconfig.timeTickShortDate =      config.timeTicks?.dateFormat === 'short';
            instance.pconfig.lineGraphHeight =      ( config.lineGraphHeight ?? 250 ) * 1;
            instance.pconfig.barGraphHeight =       ( config.barGraphHeight ?? 150 ) * 1;
            instance.pconfig.timelineBarHeight =    ( config.timelineBarHeight ?? 24 ) * 1;
            instance.pconfig.timelineBarSpacing =     40;
            instance.pconfig.hideLegend =             true;
            instance.pconfig.refreshEnabled =       ( config.refresh?.automatic !== undefined ) ? config.refresh.automatic : true;
            instance.pconfig.refreshInterval =        undefined;
            instance.statistics.enabled =             config.statistics?.enabled ?? true;
            instance.statistics.mode =                config.statistics?.mode ?? 'mean';
            instance.statistics.retention =           config.statistics?.retention ?? undefined;
            instance.statistics.period =              config.statistics?.period ?? 'hour';
            instance.statistics.force =               undefined;

            instance.ui.darkMode = (instance._hass.selectedTheme && instance._hass.selectedTheme.dark) || (instance._hass.themes && instance._hass.themes.darkMode);
            if( config.uimode ) {
                if( config.uimode === 'dark' ) instance.ui.darkMode = true; else
                if( config.uimode === 'light' ) instance.ui.darkMode = false;
            }

            instance.pconfig.graphLabelColor = parseColor(config.uiColors?.labels ?? (instance.ui.darkMode ? '#9b9b9b' : '#333'));
            instance.pconfig.graphGridColor  = parseColor(config.uiColors?.gridlines ?? (instance.ui.darkMode ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.1)"));
            instance.pconfig.cursorLineColor = parseColor(config.uiColors?.cursorline ?? instance.pconfig.graphGridColor);

            instance.pconfig.panelStyle = true;

            this._setupMinMax(instance);

            this._setEntityOptions(instance);

            instance.contentValid = true;

            instance.databaseCallback = this._databaseCallback.bind(this);

            instance.setTimeRangeFromString(String(instance.pconfig.defaultTimeRange));

            instance.today(false);

            let ro = new ResizeObserver(entries => { 
                for( let g of instance.graphs ) g.chart.resize(undefined, g.graphHeight);
                instance.setStepSize(true);
            });
            ro.observe(this);
    };

    __fn.prototype._setupMinMax = function(instance)
    {
        const root = instance._this;
        const chipMin = root.querySelector('#hec-min');
        const chipMax = root.querySelector('#hec-max');

        if( !chipMin || !chipMax ) {
            instance.pconfig.minMax = undefined;
            return;
        }

        const moment = window.HXLocal_moment;
        const state = readMinMaxState();
        const lang = instance._hass?.locale?.language ?? instance._hass?.language;
        const digits = instance.pconfig.roundingPrecision;

        const formatValue = (v, unit) => {
            let s;
            try { s = v.toLocaleString(lang, { maximumFractionDigits: digits }); } catch( e ) { s = String(Math.round(v * 10 ** digits) / 10 ** digits); }
            return unit ? `${s} ${unit}` : s;
        };

        const formatTime = (t) => {
            const m = moment(t);
            if( !m.isValid() ) return '';
            const days = moment(instance.endTime).diff(moment(instance.startTime), 'hours') > 24;
            return m.format(days ? 'D MMM HH:mm' : 'HH:mm');
        };

        const sync = () => {
            chipMin.setAttribute('aria-pressed', String(state.min));
            chipMax.setAttribute('aria-pressed', String(state.max));
            instance.pconfig.minMax.showMin = state.min;
            instance.pconfig.minMax.showMax = state.max;
        };

        let last = '';

        instance.pconfig.minMax = {
            showMin: state.min,
            showMax: state.max,
            format: formatValue,
            onUpdate: (e) => {
                const txt = (p) => p ? `${formatValue(p.value, p.unit)} · ${formatTime(p.time)}` : '–';
                const tMin = txt(e.min), tMax = txt(e.max);
                const key = tMin + '|' + tMax;
                if( key === last ) return;
                last = key;
                chipMin.querySelector('.hec-chip-value').textContent = tMin;
                chipMax.querySelector('.hec-chip-value').textContent = tMax;
            }
        };

        const toggle = (which) => {
            state[which] = !state[which];
            writeMinMaxState(state);
            sync();
            for( let g of instance.graphs ) g.chart?.draw();
        };

        chipMin.addEventListener('click', () => toggle('min'));
        chipMax.addEventListener('click', () => toggle('max'));

        sync();
    };

    function getDomainForEntity(entity)
    {
        return entity.substr(0, entity.indexOf("."));
    }

    function getDeviceClass(hass, entity)
    {
        return hass.states[entity]?.attributes?.device_class;
    }

    function getEntityOptions(hass, entityOptions, entity)
    {
        let c = entityOptions?.[entity];
        if( !c ) {
            const dc = getDeviceClass(hass, entity);
            c = dc ? entityOptions?.[dc] : undefined;
            if( !c ) {
                const dm = getDomainForEntity(entity);
                c = dm ? entityOptions?.[dm] : undefined;
            }
        }

        return c ?? undefined;
    }

    function isExcluded(hass, entity_id)
    {
        if( hec_panel?.config?.exclude ) {
            return hec_panel.config.exclude[entity_id] || 
                   hec_panel.config.exclude[getDomainForEntity(entity_id)] || 
                   hec_panel.config.exclude[getDeviceClass(hass, entity_id)];
        }
        return false;
    }

    __fn.prototype._hec_updated = function(changedProps) 
    {

        if( !this.hec_instance ) {

            hec_panel.show = undefined;

            readLocalConfig();

            this.hec_instance = new HistoryCardState();

            this.hec_instance._this = this.shadowRoot;
            this.hec_instance._hass = this.hass;

            this.hec_instance.version = this.hass.config.version.split('.').map(Number);

            if( isExcluded(this.hass, this.entityId) ) {
                return this._oldUpdated(changedProps);
            }

            this._injectHistoryExplorer(this.hec_instance);

            hec_panel.lc = this.hass.states[this.entityId]?.last_changed;

        } else {

            // If the entity changed without reopening the popup, then create a new graph with new settings
            if( this._recreate ) {
                this._recreate = false;
                this._setEntityOptions(this.hec_instance);
                this.hec_instance.updateHistoryWithClearCache();
            }

            const lc = this.hass.states[this.entityId]?.last_changed;

            // Update history when the shown entity state changes
            if( hec_panel.lc != lc ) {
                hec_panel.lc = lc;
                if( this.hec_instance.pconfig.refreshEnabled ) {
                    this.hec_instance.cache[this.hec_instance.cacheSize].valid = false;
                    if( this.hec_instance.tid ) clearTimeout(this.hec_instance.tid);
                    this.hec_instance.tid = setTimeout(this.hec_instance.updateHistoryAutoRefresh.bind(this.hec_instance), 2000);
                }
            }

        }
    };

    function calcGraphHeight(type)
    {
        switch( type ) {
            case 'line': return hec_panel?.config?.lineGraphHeight ?? 250;
            case 'bar': return (hec_panel?.config?.barGraphHeight ?? 150) + 24;
            default: return 90;
        }
    }

    __fn.prototype._hec_render = function() 
    {
        if( !this.hec_instance ) 
            readLocalConfig();

        const entity_id = this.entityId;

        if( isExcluded(this.hass, entity_id) ) {
            return this._oldRender();
        }

        const entityOptions = getEntityOptions(this.hass, hec_panel?.config?.entityOptions, entity_id);

        const uom = this.hass.states[entity_id]?.attributes?.unit_of_measurement;
        const sc = this.hass.states[entity_id]?.attributes?.state_class;
        const type = entityOptions?.type ? entityOptions.type : ( sc === 'total_increasing' ) ? 'bar' : ( uom == undefined && sc !== 'measurement' ) ? 'timeline' : 'line';

        const h = calcGraphHeight(type);

        const tools = hec_panel?.config?.uiLayout?.toolbar != 'hide';
        const invertZoom = hec_panel?.config?.uiLayout?.invertZoom === true;
        const interval = hec_panel?.config?.uiLayout?.interval != 'hide';
        const minmax = hec_panel?.config?.minMax?.enabled !== false && ( type == 'line' || type == 'bar' );

        if( hec_panel.entity !== this.entityId ) {
            hec_panel.entity = this.entityId;
            hec_panel.show = undefined;
            if( this.hec_instance ) this._recreate = true;
        }

        ensurePanelStyles(this.renderRoot);

        const i = 0;

        const toolbar = tools ? html`
            <div class="hec-toolbar">
                <div class="hec-group" id="dl_${i}">
                    <button id="b1_${i}" class="hec-icon" aria-label="Previous">${svgIcon(ICON_LEFT)}</button>
                    <button id="bx_${i}" class="hec-date">-</button>
                    <button id="b2_${i}" class="hec-icon" aria-label="Next">${svgIcon(ICON_RIGHT)}</button>
                </div>
                <div class="hec-group" id="dr_${i}">
                    <button id="bz_${i}" class="hec-icon" aria-label="Zoom">${svgIcon(ICON_ZOOM)}</button>
                    <button id="b${invertZoom ? 5 : 4}_${i}" class="hec-icon" aria-label="Zoom out">${svgIcon(ICON_MINUS)}</button>
                    <select id="by_${i}" class="hec-select">
                        <option value="0" hidden></option>
                        <option value="1"></option>
                        <option value="2"></option>
                        <option value="3" hidden></option>
                        <option value="4" hidden></option>
                        <option value="5" hidden></option>
                        <option value="6"></option>
                        <option value="7" hidden></option>
                        <option value="8" hidden></option>
                        <option value="9" hidden></option>
                        <option value="10" hidden></option>
                        <option value="11" hidden></option>
                        <option value="12"></option>
                        <option value="24"></option>
                        <option value="48"></option>
                        <option value="72"></option>
                        <option value="96" hidden></option>
                        <option value="120" hidden></option>
                        <option value="144" hidden></option>
                        <option value="168"></option>
                        <option value="336"></option>
                        <option value="504"></option>
                        <option value="720"></option>
                        <option value="2184"></option>
                        <option value="4368"></option>
                        <option value="8760"></option>
                    </select>
                    <button id="b${invertZoom ? 4 : 5}_${i}" class="hec-icon" aria-label="Zoom in">${svgIcon(ICON_PLUS)}</button>
                </div>
            </div>` : '';

        const chips = minmax ? html`
            <div class="hec-chips">
                <button id="hec-max" class="hec-chip hec-max" aria-pressed="false" title="Max">
                    <span class="hec-chip-icon">${svgIcon(ICON_UP)}</span><span class="hec-chip-label">Max</span><span class="hec-chip-value">–</span>
                </button>
                <button id="hec-min" class="hec-chip hec-min" aria-pressed="false" title="Min">
                    <span class="hec-chip-icon">${svgIcon(ICON_DOWN)}</span><span class="hec-chip-label">Min</span><span class="hec-chip-value">–</span>
                </button>
            </div>` : '';

        return html`
            <div id="maincard" class="hec-panel" style="display:${(hec_panel.show === false) ? 'none' : 'block'}">
                ${toolbar}
                ${chips}
                <div id="graphlist" class="hec-graphlist">
                    <div class="hec-graph">
                        <select id="bd-0" class="hec-interval" style="display:${(type == 'bar' && interval) ? 'block' : 'none'}">
                            <option value="0">10m</option>
                            <option value="1" selected>Hourly</option>
                            <option value="2">Daily</option>
                            <option value="3">Monthly</option>
                            <option value="4">As line</option>
                        </select>
                        <button id="ca-0" class="hec-lock" style="display:${(type == 'line' || type == 'bar') ? 'block' : 'none'}">
                            <svg style="display:none" width="16" height="16" viewBox="0 0 24 24"><path fill="var(--secondary-text-color)" d="${ICON_LOCK}" /></svg>
                        </button>
                        <canvas id="graph0" height="${h}px" style="touch-action:pan-y"></canvas>
                    </div>
                </div>
            </div>
            `;
    };

    function readLocalConfig()
    {
        let data = JSON.parse(window.localStorage.getItem('history-explorer-info-panel'));
        if( data )
            hec_panel.config = data.config;
    }

    if( infoPanelEnabled ) {
        __fn.prototype._oldUpdated = __fn.prototype.updated;
        __fn.prototype._oldRender = __fn.prototype.render;
        __fn.prototype.updated = __fn.prototype._hec_updated;
        __fn.prototype.render = __fn.prototype._hec_render;
    }

}

hec_panel.iid = setInterval(hecHookInfoPanel, 100);

