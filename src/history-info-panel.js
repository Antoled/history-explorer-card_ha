
import { stateColors, stateColorsDark, modernStateColors, modernStateColorsDark, parseColor } from "./history-default-colors";
import { infoPanelEnabled, isMobile, HistoryCardState } from "./history-explorer-card";
import { ICONS, SHARED_STYLE, createMinMax } from "./history-ui.js";
import { initCompare } from "./history-compare.js";
import { exportImage } from "./history-export-image.js";
import { buildPricing } from "./history-stats.js";
import { parseEventsConfig } from "./history-events.js";
import { toggleHeatmap } from "./history-heatmap.js";
import { setLanguage, i18n } from "./languages.js";
import { readLook, lookHeight, applyLook } from "./history-panel-look.js";
import { SETTINGS_STYLE, settingsState, toggleSettings, effectiveConfig } from "./history-panel-settings.js";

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

const ICON_LEFT  = ICONS.left;
const ICON_RIGHT = ICONS.right;
const ICON_ZOOM  = ICONS.zoom;
const ICON_MINUS = ICONS.minus;
const ICON_PLUS  = ICONS.plus;
const ICON_UP    = ICONS.up;
const ICON_DOWN  = ICONS.down;
const ICON_LOCK  = ICONS.lock;

const svgIcon = (d) => html`<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="${d}"></path></svg>`;

const PANEL_STYLE = SHARED_STYLE + SETTINGS_STYLE + `
    .hec-panel {
        position: relative;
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
    .hec-graphlist { position: relative; margin-left: -4px; margin-right: -4px; }
    .hec-graph { position: relative; }
    .hec-graph .hec-interval { position: absolute; right: 4px; top: -4px; z-index: 1; }
    .hec-chips .hec-interval { margin-left: auto; height: 32px; align-self: center; }
    .hec-lock {
        position: absolute;
        left: 0;
        top: -4px;
        padding: 4px;
        border: none;
        background: transparent;
        border-radius: 50%;
        cursor: pointer;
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
            entities[0].hold = entityOptions?.hold;
            entities[0].scale = entityOptions?.scale;

            if( type == 'bar' ) {
                entities[0].fill = entities[0].color;
                entities[0].lineMode = entityOptions?.lineMode ?? 'lines';
            }

            applyLook(readLook(), entities[0], type);

        }

        // Graph height: chosen in the appearance menu, from the config, or filling the free space
        const gh = lookHeight(readLook(), hec_panel.config, isMobile);
        instance.pconfig.lineGraphHeight = gh;
        instance.pconfig.barGraphHeight = gh - 24;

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
                instance._this.querySelector(`#bu_${i}`)?.addEventListener('click', instance.zoomBack.bind(instance), false);
                instance._this.querySelector(`#bj_${i}`)?.addEventListener('click', () => exportImage(instance, this.hass.states[this.entityId]?.attributes?.friendly_name ?? this.entityId), false);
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

            // Material palette: colored active states, neutral inactive states on a light track
            instance.stateColors = { ...stateColors, ...modernStateColors };
            instance.stateColorsDark = { ...stateColorsDark, ...modernStateColorsDark };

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
            instance.pconfig.lineHold =               config.lineHold ?? 'auto';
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

            instance.pconfig.modernStyle = true;
            instance.pconfig.animations = config.animations !== false;
            instance.pconfig.autoFitY = config.autoFitY !== false;
            instance.pconfig.quickRanges = config.quickRanges !== false;
            instance.pconfig.heatmapColors = config.heatmap?.colors;
            instance.pconfig.pinchZoom = config.touch?.pinchZoom !== false;
            instance.pconfig.touchValues = config.touch?.tapValues !== false;
            instance.pricing = buildPricing(config.cost, instance._hass);
            instance.events = parseEventsConfig(config.events);

            initCompare(instance);
            instance.compare.color = config.compare?.color;

            this._setupMinMax(instance);

            this._setEntityOptions(instance);

            instance.contentValid = true;

            instance.databaseCallback = this._databaseCallback.bind(this);

            instance.setTimeRangeFromString(String(instance.pconfig.defaultTimeRange));

            instance.today(false);

            const setBtn = this.shadowRoot.querySelector('#hec-set');
            setBtn?.addEventListener('click', () => toggleSettings(this._settingsCtx(instance)));
            if( Date.now() - settingsState.reopen < 4000 && settingsState.reopenKey === 'history-explorer-panel-settings' && setBtn ) toggleSettings(this._settingsCtx(instance), true);
            settingsState.reopen = 0;

            let ro = new ResizeObserver(entries => { 
                for( let g of instance.graphs ) g.chart.resize(undefined, g.graphHeight);
                instance.setStepSize(true);
            });
            ro.observe(this);
            instance.hecRo = ro;
    };

    // Everything the settings box needs: where to go, current entity, and how to apply changes
    __fn.prototype._settingsCtx = function(instance)
    {
        const root = this.shadowRoot;
        return {
            host: root.querySelector('#maincard'),
            before: root.querySelector('#graphlist'),
            button: root.querySelector('#hec-set'),
            yaml: hec_panel.yaml,
            hass: this.hass,
            entityId: this.entityId,
            type: instance.graphs?.[0]?.type,
            onLook: () => this._applyLook(instance),
            onConfig: () => this._hecRebuild()
        };
    }

    // Rebuild the whole panel with the new settings: render an empty template once so
    // that lit creates fresh elements, then the panel is created again from scratch
    __fn.prototype._hecRebuild = function()
    {
        const inst = this.hec_instance;
        if( inst ) {
            const g0 = inst.graphs?.[0];
            if( g0?.heat?.on ) toggleHeatmap(inst, g0, this.shadowRoot.querySelector('#hec-heat'));
            inst.hecRo?.disconnect();
            clearTimeout(inst.tid);
            if( inst.events ) clearTimeout(inst.events.tid);
            inst.databaseCallback = null;
            for( const g of inst.graphs ?? [] ) { try { g.chart.destroy(); } catch( e ) {} }
            inst.graphs = [];
        }
        this.hec_instance = null;
        this._hecBlank = true;
        this.requestUpdate();
    }

    // Rebuild the graph with the new appearance settings
    __fn.prototype._applyLook = function(instance)
    {
        const g0 = instance.graphs?.[0];
        if( g0?.heat?.on ) toggleHeatmap(instance, g0, this.shadowRoot.querySelector('#hec-heat'));
        this._setupMinMax(instance);
        this._setEntityOptions(instance);
        for( let g of instance.graphs ) g.chart.resize(undefined, g.graphHeight);
        instance.updateHistoryWithClearCache();
    }

    __fn.prototype._setupMinMax = function(instance)
    {
        const root = instance._this;
        const chipMin = root.querySelector('#hec-min');
        const chipMax = root.querySelector('#hec-max');
        const chipStats = root.querySelector('#hec-stats');
        const chipCompare = root.querySelector('#hec-compare');
        const chipHeat = root.querySelector('#hec-heat');
        const strip = root.querySelector('#hec-strip');

        if( chipHeat && !chipHeat.hecWired ) {
            chipHeat.hecWired = true;
            chipHeat.addEventListener('click', () => { if( instance.graphs[0] ) toggleHeatmap(instance, instance.graphs[0], chipHeat); });
        }

        instance.pconfig.minMax = ( chipMin || chipStats || chipCompare ) ?
            createMinMax(instance, chipMin, chipMax, 'more-info-panel', () => { for( let g of instance.graphs ) g.chart?.draw(); }, { chipStats, strip, chipCompare }) :
            undefined;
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
        if( this._hecBlank ) {
            this._hecBlank = false;
            this.requestUpdate();
            return;
        }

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
                const g0 = this.hec_instance.graphs?.[0];
                if( g0?.heat?.on ) toggleHeatmap(this.hec_instance, g0, this.shadowRoot.querySelector('#hec-heat'));
                this._setupMinMax(this.hec_instance);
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
        const h = lookHeight(readLook(), hec_panel?.config, isMobile);
        switch( type ) {
            case 'line': return h;
            case 'bar': return h;
            default: return 90;
        }
    }

    __fn.prototype._hec_render = function() 
    {
        if( this._hecBlank ) return html`<div class="hec-panel hec-rebuild"></div>`;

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
        const numeric = ( type == 'line' || type == 'bar' );
        const minmax = hec_panel?.config?.minMax?.enabled !== false && numeric;
        const stats = hec_panel?.config?.rangeStats?.enabled !== false && ( numeric || type == 'timeline' );
        const heat = hec_panel?.config?.heatmap?.enabled !== false && numeric;
        const compare = hec_panel?.config?.compare?.enabled !== false && numeric;

        if( !this.hec_instance ) setLanguage(this.hass.language ? this.hass.language : 'en-GB');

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
                    <button id="bj_${i}" class="hec-icon" aria-label="${i18n('ui.tools.export_png')}" title="${i18n('ui.tools.export_png')}">${svgIcon(ICONS.download)}</button>
                    <button id="bu_${i}" class="hec-icon" aria-label="${i18n('ui.tools.zoom_back')}" title="${i18n('ui.tools.zoom_back')}" hidden>${svgIcon(ICONS.back)}</button>
                    <button id="bz_${i}" class="hec-icon" aria-label="Zoom" aria-pressed="false" title="${i18n('ui.tools.zoom_area')}">${svgIcon(ICON_ZOOM)}</button>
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

        const chipMinMax = minmax ? html`
                <button id="hec-max" class="hec-chip hec-max" aria-pressed="false" title="Max">
                    <span class="hec-chip-icon">${svgIcon(ICON_UP)}</span><span class="hec-chip-label">Max</span><span class="hec-chip-value">–</span>
                </button>
                <button id="hec-min" class="hec-chip hec-min" aria-pressed="false" title="Min">
                    <span class="hec-chip-icon">${svgIcon(ICON_DOWN)}</span><span class="hec-chip-label">Min</span><span class="hec-chip-value">–</span>
                </button>` : '';

        const chipStats = stats ? html`
                <button id="hec-stats" class="hec-chip hec-stats" aria-pressed="false">
                    <span class="hec-chip-icon">${svgIcon(ICONS.sigma)}</span><span class="hec-chip-label">${i18n('ui.tools.stats')}</span>
                </button>` : '';

        const chipCompare = compare ? html`
                <span class="hec-chip-wrap"><button id="hec-compare" class="hec-chip hec-compare" aria-pressed="false" aria-haspopup="menu">
                    <span class="hec-chip-icon">${svgIcon(ICONS.compare)}</span><span class="hec-chip-label">${i18n('ui.tools.compare')}</span><span class="hec-chip-value" style="display:none"></span>
                </button></span>` : '';

        const chipHeat = heat ? html`
                <button id="hec-heat" class="hec-chip hec-heat" aria-pressed="false" aria-label="${i18n('ui.tools.heatmap')}" title="${i18n('ui.tools.heatmap')}">
                    <span class="hec-chip-icon">${svgIcon(ICONS.heat)}</span>
                </button>` : '';

        const intervalSel = html`
                        <select id="bd-0" class="hec-interval" style="display:${(type == 'bar' && interval) ? 'block' : 'none'}">
                            <option value="0">${i18n('ui.interval._10m')}</option>
                            <option value="1" selected>${i18n('ui.interval.hourly')}</option>
                            <option value="2">${i18n('ui.interval.daily')}</option>
                            <option value="3">${i18n('ui.interval.monthly')}</option>
                            <option value="4">${i18n('ui.interval.rawline')}</option>
                        </select>`;

        const setLabel = ( i18n('ui.tools.look') === 'Aspetto' ) ? 'Impostazioni' : 'Settings';
        const chipSet = html`
                <button id="hec-set" class="hec-chip hec-set-chip" aria-expanded="false" aria-label="${setLabel}" title="${setLabel}">
                    <span class="hec-chip-icon">${svgIcon(ICONS.tune)}</span>
                </button>`;

        // The settings button is always there, so all the other buttons can be switched off
        const hasChips = true;

        const chips = html`
            <div class="hec-chips">${chipMinMax}${chipStats}${chipCompare}${chipHeat}${chipSet}${intervalSel}</div>
            ${stats ? html`<div id="hec-strip" class="hec-stats-strip" hidden></div>` : ''}`;

        return html`
            <div id="maincard" class="hec-panel" style="display:${(hec_panel.show === false) ? 'none' : 'block'}">
                ${toolbar}
                ${chips}
                <div id="graphlist" class="hec-graphlist">
                    <div class="hec-graph">
                        ${hasChips ? '' : intervalSel}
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
        hec_panel.yaml = data?.config ?? {};
        hec_panel.config = effectiveConfig(hec_panel.yaml);
    }

    if( infoPanelEnabled ) {
        __fn.prototype._oldUpdated = __fn.prototype.updated;
        __fn.prototype._oldRender = __fn.prototype.render;
        __fn.prototype.updated = __fn.prototype._hec_updated;
        __fn.prototype.render = __fn.prototype._hec_render;
    }

}

hec_panel.iid = setInterval(hecHookInfoPanel, 100);

