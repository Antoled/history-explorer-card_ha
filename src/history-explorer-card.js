
import "../deps/moment.js";
import "../deps/Chart.js";
import "../deps/timeline.js";
import "../deps/md5.js"
import "../deps/FileSaver.js"

import { vertline_plugin } from "./history-chart-vline.js";
import { minmax_plugin, reveal_plugin, startReveal } from "./history-chart-minmax.js";
import { ICONS, svgString, CARD_STYLE, chipsHtml, createMinMax } from "./history-ui.js";
import { SETTINGS_STYLE, settingsState, toggleSettings, effectiveConfig, cardSettingsKey } from "./history-panel-settings.js";
import { initCompare, updateCompare } from "./history-compare.js";
import { exportImage } from "./history-export-image.js";
import { overlay_plugin } from "./history-chart-overlay.js";
import { parseEventsConfig, updateEvents } from "./history-events.js";
import { toggleHeatmap, updateHeatmap } from "./history-heatmap.js";
import { buildPricing } from "./history-stats.js";
import { widgetToCardConfig, widgetHeaderHtml, updateWidgetHeader, widgetTap, WIDGET_STYLE, applySparkline, applyWidgetLook, startPulse, startNavigator } from "./history-widget.js";
import { HistoryCSVExporter, StatisticsCSVExporter } from "./history-csv-exporter.js";
import { stateColors, stateColorsDark, modernStateColors, modernStateColorsDark, defaultColors, parseColor, parseColorRange } from "./history-default-colors.js";
import { setLanguage, i18n } from "./languages.js";
import "./history-info-panel.js"

var Chart = window.HXLocal_Chart;
var moment = window.HXLocal_moment;

const Version = '1.0.68';

export const isMobile = ( navigator.appVersion.indexOf("Mobi") > -1 ) || ( navigator.userAgent.indexOf("HomeAssistant") > -1 );


// --------------------------------------------------------------------------------------
// Valid time ranges in hours
// --------------------------------------------------------------------------------------

const ranges = [1, 2, 6, 12, 24, 48, 72, 96, 120, 144, 168, 336, 504, 720, 2184, 4368, 8760];


// --------------------------------------------------------------------------------------
// Shared panning state
// --------------------------------------------------------------------------------------

var panstate = {};
    panstate.mx = 0;
    panstate.lx = 0;
    panstate.my = 0;
    panstate.ly = 0;
    panstate.tc = 0;
    panstate.g 	= null;
    panstate.overlay = null;
    panstate.st0 = null;
    panstate.st1 = null;


// --------------------------------------------------------------------------------------
// HA entity history info panel enabled flag
// --------------------------------------------------------------------------------------

export let infoPanelEnabled = !!JSON.parse(window.localStorage.getItem('history-explorer-info-panel'));


// --------------------------------------------------------------------------------------
// Internal card representation and instance state
// --------------------------------------------------------------------------------------

export class HistoryCardState {

    constructor() 
    {

        this.colorMap = new Map();
        this.timeCache = new Map();
        this.stateTexts = new Map();
        this.stateMap = new Map();

        this.csvExporter = new HistoryCSVExporter();
        this.statsExporter = new StatisticsCSVExporter();

        this.stateColors = stateColors;
        this.stateColorsDark = stateColorsDark;

        this.ui = {};
        this.ui.dateSelector  = [];
        this.ui.rangeSelector = [];
        this.ui.zoomButton    = [];
        this.ui.inputField    = [];
        this.ui.darkMode      = false;
        this.ui.spinOverlay   = null;
        this.ui.optionStyle   = '';
        this.ui.hideHeader    = false;
        this.ui.hideInterval  = false;
        this.ui.hideSelector  = false;
        this.ui.stickyTools   = 0;
        this.ui.wideInterval  = false;

        this.i18n = {};
        this.i18n.valid                = false;
        this.i18n.styleDateSelector    = '';
        this.i18n.styleTimeTicks       = '';
        this.i18n.styleDateTicks       = '';
        this.i18n.styleDateTimeTooltip = '';

        this.pconfig = {};
        this.pconfig.graphLabelColor      = '#333';
        this.pconfig.graphGridColor       = '#00000000';
        this.pconfig.cursorLineColor      = '#00000000';
        this.pconfig.lineGraphHeight      = 250;
        this.pconfig.barGraphHeight       = 150;
        this.pconfig.timelineBarHeight    = 24;
        this.pconfig.timelineBarSpacing   = 40;
        this.pconfig.labelAreaWidth       = 65;
        this.pconfig.labelsVisible        = true;
        this.pconfig.cursorMode           = 'auto';
        this.pconfig.cursorTypes          = ['all'];
        this.pconfig.showTooltipColors    = [true, true];
        this.pconfig.tooltipSize          = 'auto';
        this.pconfig.tooltipShowDuration  = false;
        this.pconfig.tooltipShowLabel     = true;
        this.pconfig.tooltipStateTextMode = 'raw';
        this.pconfig.closeButtonColor     = undefined;
        this.pconfig.customStateColors    = undefined;
        this.pconfig.colorSeed            = 137;
        this.pconfig.stateTextMode        = 'raw';
        this.pconfig.graphConfig          = [];
        this.pconfig.entityOptions        = undefined;
        this.pconfig.lockAllGraphs        = false;
        this.pconfig.combineSameUnits     = false;
        this.pconfig.recordedEntitiesOnly = false;
        this.pconfig.filterEntities       = undefined;
        this.pconfig.decimation           = 'fast';
        this.pconfig.roundingPrecision    = 2;
        this.pconfig.defaultLineMode      = undefined;
        this.pconfig.defaultLineWidth     = undefined;
        this.pconfig.nextDefaultColor     = 0;
        this.pconfig.showUnavailable      = true;
        this.pconfig.showCurrentValues    = false;
        this.pconfig.axisAddMarginMin     = true;
        this.pconfig.axisAddMarginMax     = true;
        this.pconfig.defaultTimeRange     = '24';
        this.pconfig.defaultTimeOffset    = undefined;
        this.pconfig.timeTickDensity      = 'high';
        this.pconfig.timeTickOverride     = undefined;
        this.pconfig.timeTickShortDate    = false;
        this.pconfig.refreshEnabled       = false;
        this.pconfig.refreshInterval      = undefined;
        this.pconfig.exportSeparator      = undefined;
        this.pconfig.exportTimeFormat     = undefined;
        this.pconfig.exportStatsPeriod    = undefined;
        this.pconfig.entities             = [];
        this.pconfig.infoPanelConfig      = null;

        this.loader = {};
        this.loader.startTime    = 0;
        this.loader.endTime      = 0;
        this.loader.startIndex   = -1;
        this.loader.endIndex     = -1;
        this.loader.loadingStats = false;

        this.state = {};
        this.state.drag          = false;
        this.state.selecting     = false;
        this.state.updateCanvas  = null;
        this.state.loading       = false;
        this.state.zoomMode      = false;
        this.state.zoomStack     = [];
        this.state.altGraph      = null;
        this.state.autoScroll    = false;

        this.activeRange = {};
        this.activeRange.timeRangeHours  = 24;
        this.activeRange.timeRangeMinutes= 0;
        this.activeRange.tickStepSize    = 1;
        this.activeRange.tickStepUnit    = 'hour';
        this.activeRange.dataClusterSize = 0;

        this.statistics = {};
        this.statistics.enabled = false;
        this.statistics.retention = undefined;
        this.statistics.mode = '';
        this.statistics.period = 'hour';

        this.id = "";

        this.graphs = [];

        this.g_id = 0;
        this.firstDynamicId = 0;

        this.startTime;
        this.endTime;

        this.limitSlot = 0;

        this.cacheSize = 365 + 1;
        this.cache = [];

        this._hass = null;
        this._this = null;
        this.version = [];
        this.contentValid = false;
        this.entitiesPopulated = false;
        this.iid = 0;
        this.tid = 0;
        this.lastWidth = 0;

        this.defocusCall = this.entitySelectorDefocus.bind(this);

        this.databaseCallback = null;

    }


    // --------------------------------------------------------------------------------------
    // Color queries
    // --------------------------------------------------------------------------------------

    getNextDefaultColor()
    {
        let i = this.pconfig.nextDefaultColor++;
        this.pconfig.nextDefaultColor = this.pconfig.nextDefaultColor % defaultColors.length;
        return defaultColors[i];
    }

    getStateColor(domain, device_class, entity_id, value)
    {
        let c;

        if( value === undefined || value === null || value === '' ) value = 'unknown';

        // entity_id.state override
        if( entity_id ) {
            const v = entity_id + '.' + value;
            c = this.pconfig.customStateColors?.[v];
            if( !c ) c = this.pconfig.customStateColors?.[entity_id];
        }

        // device_class.state override
        if( !c && device_class ) {
            const v = device_class + '.' + value;
            c = this.pconfig.customStateColors?.[v];
            if( !c ) c = this.pconfig.customStateColors?.[device_class];
        }

        // domain.state override
        if( !c && domain ) {
            const v = domain + '.' + value;
            c = this.pconfig.customStateColors?.[v];
            if( !c ) c = this.pconfig.customStateColors?.[domain];
        }

        // global state override
        if( !c ) {
            c = this.pconfig.customStateColors?.[value];
        }

        // device_class.state defaults
        if( !c && device_class ) {
            const v = device_class + '.' + value;
            c = (( this.ui.darkMode && this.stateColorsDark[v] ) ? this.stateColorsDark[v] : this.stateColors[v]);
        }

        // domain.state defaults
        if( !c && domain ) {
            const v = domain + '.' + value;
            c = (( this.ui.darkMode && this.stateColorsDark[v] ) ? this.stateColorsDark[v] : this.stateColors[v]);
        }

        // global state defaults
        if( !c ) {
            c = (( this.ui.darkMode && this.stateColorsDark[value] ) ? this.stateColorsDark[value] : this.stateColors[value]);
        }

        // general fallback if state color is not defined anywhere, generate color from the MD5 hash of the state name
        if( !c ) {
            if( !this.colorMap.has(value) ) {
                const md = md5hx(value);
                const h = ((md[0] & 0x7FFFFFFF) * this.pconfig.colorSeed) % 359;
                const s = Math.ceil(45.0 + (30.0 * (((md[1] & 0x7FFFFFFF) % 255) / 255.0))) - (this.ui.darkMode ? 13 : 0);
                const l = Math.ceil(55.0 + (10.0 * (((md[1] & 0x7FFFFFFF) % 255) / 255.0))) - (this.ui.darkMode ? 5 : 0);
                c = 'hsl(' + h +',' + s + '%,' + l + '%)';
                this.colorMap.set(value, c);
            } else
               c = this.colorMap.get(value);
        }

        return c;
    }


    // --------------------------------------------------------------------------------------
    // Device class or domain specific state localization
    // --------------------------------------------------------------------------------------

    getLocalizedState(state, domain, device_class, entity)
    {
        const s = entity + state;

        let v = this.stateTexts.get(s);
        if( !v ) {
            v = ( device_class && this._hass.localize(`component.${domain}.entity_component.${device_class}.state.${state}`) ) || 
                  this._hass.localize(`component.${domain}.entity_component._.state.${state}`) ||
                ( device_class && this._hass.localize(`component.${domain}.state.${device_class}.${state}`) ) || 
                  this._hass.localize(`component.${domain}.state._.${state}`) || 
                  state;
            this.stateTexts.set(s, v);
        }
        
        return v;
    }


    // --------------------------------------------------------------------------------------
    // UI element handlers
    // --------------------------------------------------------------------------------------

    today(resetRange = false)
    {
        if( !this.state.loading ) {

            if( resetRange ) 
                this.setTimeRangeFromString(String(this.pconfig.defaultTimeRange));

            let endTime = moment();
            if( this.pconfig.defaultTimeOffset ) {
                const s = this.pconfig.defaultTimeOffset.slice(0, -1);
                switch( this.pconfig.defaultTimeOffset.slice(-1)[0] ) {
                    case 'm': endTime = endTime.add(s, 'minute'); break;
                    case 'h': endTime = endTime.add(s, 'hour'); break;
                    case 'd': endTime = endTime.add(s, 'day'); break;
                    case 'w': endTime = endTime.add(s, 'week'); break;
                    case 'o': endTime = endTime.add(s, 'month'); break;
                    case 'y': endTime = endTime.add(s, 'year'); break;
                    case 'H': endTime = moment(endTime.format('YYYY-MM-DDTHH:00:00')).add(s, 'hour'); break;
                    case 'D': endTime = moment(endTime.format('YYYY-MM-DDT00:00:00')).add(s, 'day'); break;
                    case 'O': endTime = moment(endTime.format('YYYY-MM-01T00:00:00')).add(s, 'month'); break;
                    case 'Y': endTime = moment(endTime.format('YYYY-01-01T00:00:00')).add(s, 'year'); break;
                }
            }

            this.endTime = endTime.format('YYYY-MM-DDTHH:mm:ss');
            this.startTime = moment(this.endTime).subtract(this.activeRange.timeRangeHours, "hour").subtract(this.activeRange.timeRangeMinutes, "minute").format('YYYY-MM-DDTHH:mm:ss');

            this.updateHistory();

        }

        // Allow auto scroll if auto refresh is enabled
        this.state.autoScroll = true;
    }

    todayNoReset()
    {
        this.today(false);
    }    

    todayReset()
    {
        this.today(true);
    }

    subDay()
    {
        if( !this.state.loading ) {

            if( this.activeRange.timeRangeHours < 24 ) this.setTimeRange(24, false);

            let t0 = moment(this.startTime).subtract(1, ( this.activeRange.timeRangeHours < 720 ) ? "day" : "month");
            let t1 = moment(t0).add(this.activeRange.timeRangeHours, "hour");
            this.startTime = t0.format("YYYY-MM-DD") + "T00:00:00";
            this.endTime = t1.format("YYYY-MM-DD") + "T00:00:00";

            this.updateHistory();

        }
    }

    addDay()
    {
        if( !this.state.loading ) {

            if( this.activeRange.timeRangeHours < 24 ) this.setTimeRange(24, false);

            let t0 = moment(this.startTime).add(1, ( this.activeRange.timeRangeHours < 720 ) ? "day" : "month");
            let t1 = moment(t0).add(this.activeRange.timeRangeHours, "hour");
            this.startTime = t0.format("YYYY-MM-DD") + "T00:00:00";
            this.endTime = t1.format("YYYY-MM-DD") + "T00:00:00";

            this.updateHistory();

        }
    }

    toggleZoom()
    {
        this.state.zoomMode = !this.state.zoomMode;

        for( let i of this.ui.zoomButton ) {
            if( !i ) continue;
            if( this.pconfig.modernStyle )
                i.setAttribute('aria-pressed', String(this.state.zoomMode));
            else
                i.style.backgroundColor = this.state.zoomMode ? this.ui.darkMode ? '#ffffff3a' : '#0000003a' : '#0000';
        }

        if( panstate.overlay ) {
            panstate.overlay.remove();
            panstate.overlay = null;
        }
    }

    decZoom()
    {
        this.decZoomStep();
    }

    incZoom()
    {
        this.incZoomStep();
    }

    pushZoomState()
    {
        this.state.zoomStack.push({
            start: this.startTime,
            end: this.endTime,
            hours: this.activeRange.timeRangeHours,
            minutes: this.activeRange.timeRangeMinutes
        });
        if( this.state.zoomStack.length > 20 ) this.state.zoomStack.shift();
        this.updateZoomBackButtons();
    }

    zoomBack()
    {
        const z = this.state.zoomStack.pop();
        this.updateZoomBackButtons();
        if( !z || this.state.loading ) return;

        if( z.hours ) this.setTimeRange(z.hours, false); else this.setTimeRangeMinutes(z.minutes, false);

        this.startTime = z.start;
        this.endTime = z.end;

        for( let g of this.graphs ) {
            g.chart.options.scales.xAxes[0].time.unit = this.activeRange.tickStepUnit;
            g.chart.options.scales.xAxes[0].time.stepSize = this.activeRange.tickStepSize;
        }

        this.updateAxes();
        this.updateHistory();
        this.state.autoScroll = moment() <= moment(this.endTime);
    }

    updateZoomBackButtons()
    {
        for( let i = 0; i < 2; i++ ) {
            const b = this._this?.querySelector(`#bu_${i}`);
            if( b ) b.hidden = !this.state.zoomStack.length;
        }
    }

    exportImage()
    {
        this.menuSetVisibility(0, false);
        this.menuSetVisibility(1, false);

        exportImage(this, this._this?.config?.title ?? this._this?.config?.header);
    }

    timeRangeSelected(event)
    {
        const v = String(event.target.value);
        if( v.startsWith('p_') ) { this.applyPreset(v); return; }
        this.state.preset = null;
        this.setTimeRange(v, true);
    }

    // Quick ranges: today, yesterday, this week, this month
    applyPreset(p)
    {
        if( this.state.loading ) { this.syncRangeSelector(); return; }

        let t0 = moment().startOf('day'), unit = 'day', hours = 24;
        if( p === 'p_yesterday' ) t0.subtract(1, 'day');
        else if( p === 'p_week' ) {
            const fw = this._hass?.locale?.first_weekday;
            const lang = this._hass?.locale?.language ?? this._hass?.language ?? 'en';
            const first = ( fw === 'sunday' ) ? 0 : ( fw === 'saturday' ) ? 6 : ( fw === 'monday' ) ? 1 : ( /^en(-US)?$/i.test(lang) ? 0 : 1 );
            t0.subtract((t0.day() - first + 7) % 7, 'day');
            unit = 'week'; hours = 168;
        } else if( p === 'p_month' ) {
            t0 = moment().startOf('month');
            unit = 'month'; hours = t0.daysInMonth() * 24;
        }
        const t1 = moment(t0).add(1, unit);

        this.pushZoomState();
        this.setTimeRange(Math.min(hours, 720), false);
        this.activeRange.timeRangeHours = hours;
        this.startTime = t0.format('YYYY-MM-DDTHH:mm:ss');
        this.endTime = t1.format('YYYY-MM-DDTHH:mm:ss');
        this.state.preset = { value: p, start: this.startTime, end: this.endTime };

        for( let g of this.graphs ) {
            g.chart.options.scales.xAxes[0].time.unit = this.activeRange.tickStepUnit;
            g.chart.options.scales.xAxes[0].time.stepSize = this.activeRange.tickStepSize;
            g.chart.options.scales.xAxes[0].time.min = this.startTime;
            g.chart.options.scales.xAxes[0].time.max = this.endTime;
            g.chart.update();
        }
        this.syncRangeSelector();
        this.updateHistory();
        this.state.autoScroll = false;
    }

    syncRangeSelector()
    {
        const h = this.activeRange.timeRangeHours;
        const opts = [1,2,3,4,5,6,7,8,9,10,11,12,24,48,72,96,120,144,168,336,504,720,2184,4368,8760];
        const v = this.state.preset ? this.state.preset.value : ( h ? opts.reduce((a, b) => Math.abs(b - h) < Math.abs(a - h) ? b : a) : 0 );
        for( let i of this.ui.rangeSelector ) if( i ) i.value = String(v);
    }

    exportFile()
    {
        this.menuSetVisibility(0, false);
        this.menuSetVisibility(1, false);

        this.csvExporter.exportFile(this);
    }

    exportStatistics()
    {
        this.menuSetVisibility(0, false);
        this.menuSetVisibility(1, false);

        this.statsExporter.exportFile(this);
    }

    toggleInfoPanel()
    {
        this.menuSetVisibility(0, false);
        this.menuSetVisibility(1, false);

        if( confirm(infoPanelEnabled ? i18n('ui.popup.disable_panel') : i18n('ui.popup.enable_panel')) ) {
            infoPanelEnabled = !infoPanelEnabled;
            this.writeInfoPanelConfig(true);
            location.reload();
        }
    }


    // --------------------------------------------------------------------------------------
    // Stepped zooming
    // --------------------------------------------------------------------------------------

    decZoomStep(t_center = null, t_position = 0.5)
    {
        if( !this.activeRange.timeRangeHours ) {
            this.activeRange.timeRangeMinutes *= 2;
            if( this.activeRange.timeRangeMinutes >= 60 ) {
                this.activeRange.timeRangeMinutes = 0;
                this.activeRange.timeRangeHours = 0;
            }
        }

        if( !this.activeRange.timeRangeMinutes ) {
               
            let i = ranges.findIndex(e => e >= this.activeRange.timeRangeHours);
            if( i >= 0 ) {
                if( ranges[i] > this.activeRange.timeRangeHours ) i--;
                if( i < ranges.length-1 ) 
                    this.setTimeRange(ranges[i+1], true, t_center, t_position);
            }

        } else

            this.setTimeRangeMinutes(this.activeRange.timeRangeMinutes, true, t_center, t_position);
    }

    incZoomStep(t_center = null, t_position = 0.5)
    {
        const i = ranges.findIndex(e => e >= this.activeRange.timeRangeHours);
        if( i > 0 ) 
            this.setTimeRange(ranges[i-1], true, t_center, t_position);
        else
            this.setTimeRangeMinutes((this.activeRange.timeRangeHours * 60 + this.activeRange.timeRangeMinutes) / 2, true, t_center, t_position);
    }


    // --------------------------------------------------------------------------------------
    // Display interval for accumulating bar graphs
    // --------------------------------------------------------------------------------------

    selectBarInterval(event)
    {
        const id = event.target.id.substr(event.target.id.indexOf("-") + 1);

        for( let i = 0; i < this.graphs.length; i++ ) {
            if( this.graphs[i].id == id ) {

                this.graphs[i].interval = event.target.value;

                const ntype = ( event.target.value == 4 ) ? 'line' : 'bar';

                if( ntype !== this.graphs[i].type ) {
                    if( ntype == 'line' ) {
                        for( let d of this.graphs[i].chart.data.datasets ) { 
                            d.backgroundColor = 'rgba(0,0,0,0)';
                            if( d.borderColor && Array.isArray(d.borderColor) ) d.borderColor = d.borderColor[0];
                        }
                    } else {
                        for( let d of this.graphs[i].chart.data.datasets ) d.backgroundColor = d.borderColor;
                    }

                    this.graphs[i].chart.type = this.graphs[i].chart.config.type = this.graphs[i].type = ntype;
                    this.graphs[i].chart.update();

                    if( this.graphs[i].yaxisLock ) this.scaleLockClicked({currentTarget:{id:`-${i}`}});
                }

                break;
            }
        }

        this.updateHistory();
    }

    createIntervalSelectorHtml(gid, h, selected, optionStyle)
    {
        if( selected === undefined ) selected = 1;

        return `<select id='bd-${gid}' style="position:absolute;right:50px;width:${this.ui.wideInterval ? 100 : 80}px;margin-top:${-h+5}px;color:var(--primary-text-color);background-color:${this.pconfig.closeButtonColor};border:0px solid black;">
                    <option value="0" ${optionStyle} ${(selected == 0) ? 'selected' : ''}>${i18n('ui.interval._10m')}</option>
                    <option value="1" ${optionStyle} ${(selected == 1) ? 'selected' : ''}>${i18n('ui.interval.hourly')}</option>
                    <option value="2" ${optionStyle} ${(selected == 2) ? 'selected' : ''}>${i18n('ui.interval.daily')}</option>
                    <option value="3" ${optionStyle} ${(selected == 3) ? 'selected' : ''}>${i18n('ui.interval.monthly')}</option>
                    <option value="4" ${optionStyle} ${(selected == 4) ? 'selected' : ''}>${i18n('ui.interval.rawline')}</option>
                </select>`;
    }

    parseIntervalConfig(s)
    {
        const options = { '10m' : 0, 'hourly' : 1, 'daily' : 2, 'monthly' : 3 };
        return options[s];
    }


    // --------------------------------------------------------------------------------------
    // Y axis scale lock / unlock
    // --------------------------------------------------------------------------------------

    scaleLockClicked(event)
    {
        const id = event.currentTarget.id.substr(event.currentTarget.id.indexOf("-") + 1);

        for( let i = 0; i < this.graphs.length; i++ ) {
            if( this.graphs[i].id == id ) {
                let c = this.graphs[i].chart;

                if( this.graphs[i].yaxisLock ) {
                    c.options.scales.yAxes[0].ticks.min = c.options.scales.yAxes[0].ticks.forceMin;
                    c.options.scales.yAxes[0].ticks.removeEdgeTicks = false;
                    c.options.scales.yAxes[0].ticks.max = c.options.scales.yAxes[0].ticks.forceMax;
                    c.options.scales.yAxes[0].ticks.removeEdgeTicks = false;
                    this.graphs[i].yaxisLock = 0;   
                } else
                    this.graphs[i].yaxisLock = 1;

                this.updateScaleLockState(this.graphs[i], false);

                break;
            }
        }

        this.updateHistory();
    }

    createScaleLockIconHtml(gid, h)
    {
        return `<button id='ca-${gid}' style="position:absolute;left:${(this.pconfig.labelAreaWidth-18) * 0 + 10}px;margin-top:${-h+5}px;background:none;opacity:1.0;border:0px solid black;">
            <svg style='display:none' width="18" height="18" viewBox="0 0 24 24"><path fill="var(--primary-text-color)" d="M12,17C10.89,17 10,16.1 10,15C10,13.89 10.89,13 12,13A2,2 0 0,1 14,15A2,2 0 0,1 12,17M18,20V10H6V20H18M18,8A2,2 0 0,1 20,10V20A2,2 0 0,1 18,22H6C4.89,22 4,21.1 4,20V10C4,8.89 4.89,8 6,8H7V6A5,5 0 0,1 12,1A5,5 0 0,1 17,6V8H18M12,3A3,3 0 0,0 9,6V8H15V6A3,3 0 0,0 12,3Z" /></svg>
            </button>`;
    }

    updateScaleLockState(g, axisInteraction)
    {
        const fixedScale = ( g.chart.options.scales.yAxes[0].ticks.forceMin && g.chart.options.scales.yAxes[0].ticks.forceMax );

        let e = this._this.querySelector(`#ca-${g.id}`);
        if( e ) {
            e.children[0].style.display = ( fixedScale && !axisInteraction ) ? 'none' : 'inherit';
            e.style.opacity = ( axisInteraction || g.yaxisLock ) ? 1.0 : 0.3;
        }
    }


    // --------------------------------------------------------------------------------------
    // Time ticks and step size
    // --------------------------------------------------------------------------------------

    computeTickDensity(width)
    {        
        const densities = { 'low' : 4, 'medium' : 3, 'high' : 2, 'higher' : 1, 'highest' : 0 };
        let densityLimit = densities[this.pconfig.timeTickDensity];
        if( densityLimit === undefined ) densityLimit = 2;
        if( this.pconfig.timeTickOverride === undefined ) 
            return Math.max(( width < 650 ) ? 4 : ( width < 1100 ) ? 3 : ( width < 1300 ) ? 2 : ( width < 1900 ) ? 1 : 0, densityLimit);
        else
            return densities[this.pconfig.timeTickOverride] ?? 2;
    }

    setStepSize(update = false)
    {
        const width = this._this.querySelector('#maincard').clientWidth;

        const tdensity = this.computeTickDensity(width);

        if( this.activeRange.timeRangeHours ) {

            const range = this.activeRange.timeRangeHours;

            const stepSizes = [];
            stepSizes.push({ '1': '2m', '2': '5m', '3': '5m', '4': '5m', '5': '5m', '6': '10m', '7': '10m', '8': '10m', '9': '10m', '10': '15m', '11': '15m', '12': '15m', '24': '30m', '48': '1h', '72': '2h', '96': '2h', '120': '3h', '144': '3h', '168': '6h', '336': '12h', '504': '12h', '720': '1d', '2184': '1o', '4368': '1o', '8760': '1o' });
            stepSizes.push({ '1': '2m', '2': '5m', '3': '10m', '4': '10m', '5': '10m', '6': '15m', '7': '15m', '8': '20m', '9': '20m', '10': '30m', '11': '30m', '12': '30m', '24': '1h', '48': '2h', '72': '3h', '96': '3h', '120': '6h', '144': '6h', '168': '12h', '336': '1d', '504': '1d', '720': '1d', '2184': '1o', '4368': '1o', '8760': '1o' });
            stepSizes.push({ '1': '5m', '2': '10m', '3': '15m', '4': '30m', '5': '30m', '6': '30m', '7': '30m', '8': '30m', '9': '30m', '10': '1h', '11': '1h', '12': '1h', '24': '2h', '48': '4h', '72': '6h', '96': '6h', '120': '12h', '144': '12h', '168': '12h', '336': '1d', '504': '2d', '720': '2d', '2184': '1o', '4368': '1o', '8760': '1o' });
            stepSizes.push({ '1': '10m', '2': '20m', '3': '30m', '4': '1h', '5': '1h', '6': '1h', '7': '1h', '8': '1h', '9': '1h', '10': '2h', '11': '2h', '12': '2h', '24': '4h', '48': '8h', '72': '12h', '96': '1d', '120': '1d', '144': '1d', '168': '2d', '336': '3d', '504': '4d', '720': '7d', '2184': '1o', '4368': '1o', '8760': '1o' });
            stepSizes.push({ '1': '20m', '2': '30m', '3': '1h', '4': '2h', '5': '2h', '6': '2h', '7': '2h', '8': '2h', '9': '2h', '10': '4h', '11': '4h', '12': '4h', '24': '6h', '48': '12h', '72': '1d', '96': '2d', '120': '2d', '144': '2d', '168': '4d', '336': '7d', '504': '7d', '720': '14d', '2184': '1o', '4368': '1o', '8760': '1o' });

            this.activeRange.tickStepSize = stepSizes[tdensity][range].slice(0, -1);
            switch( stepSizes[tdensity][range].slice(-1)[0] ) {
                case 'm': this.activeRange.tickStepUnit = 'minute'; break;
                case 'h': this.activeRange.tickStepUnit = 'hour'; break;
                case 'd': this.activeRange.tickStepUnit = 'day';  break;
                case 'o': this.activeRange.tickStepUnit = 'month';  break;
            }

        } else if( this.activeRange.timeRangeMinutes ) {

            switch( tdensity ) {
                case 0: this.activeRange.tickStepSize = 1; break;
                case 1: this.activeRange.tickStepSize = 1; break;
                case 2: this.activeRange.tickStepSize = ( this.activeRange.timeRangeMinutes <= 20 ) ? 1 : 5; break;
                case 3: this.activeRange.tickStepSize = ( this.activeRange.timeRangeMinutes <= 10 ) ? 1 : ( this.activeRange.timeRangeMinutes < 30 ) ? 5 : 10; break;
                case 4: this.activeRange.tickStepSize = ( this.activeRange.timeRangeMinutes <= 5 ) ? 1 : ( this.activeRange.timeRangeMinutes < 25 ) ? 5 : 10; break;
            }
            this.activeRange.tickStepUnit = 'minute';

        } else {

            this.activeRange.tickStepSize = 24;
            this.activeRange.tickStepUnit = 'hour';

        }

        if( update ) {
            for( let g of this.graphs ) {
                g.chart.options.scales.xAxes[0].time.unit = this.activeRange.tickStepUnit;
                g.chart.options.scales.xAxes[0].time.stepSize = this.activeRange.tickStepSize;
                g.chart.update();
            }
        }
    }


    // --------------------------------------------------------------------------------------
    // Activate a given time range
    // --------------------------------------------------------------------------------------

    validateRange(range, hidden = false)
    {
        if( hidden && range < 12 && range > 0 ) return range;
        let i = ranges.findIndex(e => e >= range);
        if( i < ranges.length-1 && (i < 0 || ranges[i] != range) ) i++;
        return ranges[i];
    }

    setTimeRange(range, update, t_center = null, t_position = 0.5)
    {
        if( this.state.loading ) return;

        this.timeCache.clear();

        t_position = Math.min(Math.max(t_position, 0.0), 1.0);

        range = Math.max(range, 1);

        const dataClusterSizes = { '48': 2, '72': 5, '96': 10, '120': 30, '144': 30, '168': 60, '336': 60, '504': 120, '720': 240, '2184': 240, '4368': 240, '8760': 360 };
        const minute = 60000;

        this.activeRange.dataClusterSize = ( range >= 48 ) ? dataClusterSizes[range] * minute : 0;

        this.activeRange.timeRangeHours = range;
        this.activeRange.timeRangeMinutes = 0;

        this.setStepSize(!update);

        for( let i of this.ui.rangeSelector ) if( i ) i.value = range;

        if( update ) {

            if( t_center ) {

                let t1 = moment(t_center).add(this.activeRange.timeRangeHours * (1.0 - t_position), "hour");
                let t0 = moment(t1).subtract(this.activeRange.timeRangeHours, "hour");
                this.startTime = t0.format("YYYY-MM-DDTHH:mm:ss");
                this.endTime = t1.format("YYYY-MM-DDTHH:mm:ss");

            } else if( this.activeRange.timeRangeHours > 24 ) {

                let t1 = moment(this.endTime);
                let t0 = moment(t1).subtract(this.activeRange.timeRangeHours, "hour");
                this.startTime = t0.format("YYYY-MM-DDTHH:mm:ss");
                this.endTime = t1.format("YYYY-MM-DDTHH:mm:ss");

            } else {

                let tm = (moment(this.endTime) + moment(this.startTime)) / 2;
                let t1 = moment(tm).add(this.activeRange.timeRangeHours / 2, "hour");
                let t0 = moment(t1).subtract(this.activeRange.timeRangeHours, "hour");
                this.startTime = t0.format("YYYY-MM-DDTHH:mm:ss");
                this.endTime = t1.format("YYYY-MM-DDTHH:mm:ss");

            }

            for( let g of this.graphs ) {
                g.chart.options.scales.xAxes[0].time.unit = this.activeRange.tickStepUnit;
                g.chart.options.scales.xAxes[0].time.stepSize = this.activeRange.tickStepSize;
                g.chart.options.scales.xAxes[0].time.min = this.startTime;
                g.chart.options.scales.xAxes[0].time.max = this.endTime;
                g.chart.update();
            }

            this.updateHistory();

        }
    }

    setTimeRangeMinutes(range, update, t_center, t_position = 0.5)
    {
        if( this.state.loading ) return;

        t_position = Math.min(Math.max(t_position, 0.0), 1.0);

        range = Math.max(range, 1);

        this.activeRange.dataClusterSize = 0;

        this.activeRange.timeRangeHours = 0;
        this.activeRange.timeRangeMinutes = range;

        this.setStepSize(!update);

        for( let i of this.ui.rangeSelector ) if( i ) i.value = "0";

        if( update ) {

            if( !t_center ) 
                t_center = (moment(this.startTime) + moment(this.endTime)) / 2;

            let t1 = moment(t_center).add(this.activeRange.timeRangeMinutes * (1.0 - t_position), "minute");
            let t0 = moment(t1).subtract(this.activeRange.timeRangeMinutes, "minute");
            this.startTime = t0.format("YYYY-MM-DDTHH:mm:ss");
            this.endTime = t1.format("YYYY-MM-DDTHH:mm:ss");

            for( let g of this.graphs ) {
                g.chart.options.scales.xAxes[0].time.unit = this.activeRange.tickStepUnit;
                g.chart.options.scales.xAxes[0].time.stepSize = this.activeRange.tickStepSize;
                g.chart.options.scales.xAxes[0].time.min = this.startTime;
                g.chart.options.scales.xAxes[0].time.max = this.endTime;
                g.chart.update();
            }

            this.updateHistory();

        }
    }

    setTimeRangeFromString(range, update = false, t_center = null)
    {
        const s = range.slice(0, -1);

        let t = 0;
        switch( range.slice(-1)[0] ) {
            case 'm': t = s*1; break;
            case 'h': t = s*60; break;
            case 'd': t = ( s <= 7 ) ? s*24*60 : ( s <= 14 ) ? 14*24*60 : ( s <= 21 ) ? 21*24*60 : 30*24*60; break;
            case 'w': t = ( s <= 3 ) ? s*7*24*60 : 30*24*60; break;
            case 'o': t = ( s <= 1 ) ? 30*24*60 : ( s <= 3 ) ? 91*24*60 : ( s <= 6 ) ? 182*24*60 : 365*24*60; break;
            case 'y': t = 365*24*60; break;
            default: t = range*60; break;
        }

        const h = Math.floor(t / 60);

        if( h > 0 )
            this.setTimeRange(this.validateRange(h, true), update, t_center);
        else
            this.setTimeRangeMinutes(t, update, t_center);
    }


    // --------------------------------------------------------------------------------------
    // Helper functions
    // --------------------------------------------------------------------------------------

    findFirstIndex(array, range, predicate)
    {
        let l = range.start - 1;
        while( l++ < range.end ) {
            if( predicate(array[l]) ) return l;
        }
        return -1;
    }

    findLastIndex(array, range, predicate)
    {
        let l = range.end + 1;
        while( l-- > range.start ) {
            if( predicate(array[l]) ) return l;
        }
        return -1;
    }


    // --------------------------------------------------------------------------------------
    // Return entity label name with current value
    // --------------------------------------------------------------------------------------

    getFormattedLabelName(name, entity, unit)
    {
        let label = name;
        const p = 10 ** this.pconfig.roundingPrecision;
        const v = Math.round(this._hass.states[entity].state * p) / p;
        if( !isNaN(v) ) {
            label += ' (' + v + (unit ? ' ' + unit : '') + ')';
        }
        return label; 
    }


    // --------------------------------------------------------------------------------------
    // Cache control
    // --------------------------------------------------------------------------------------

    initCache()
    {
        let d = moment().format("YYYY-MM-DD") + "T00:00:00";
        d = moment(d).subtract(this.cacheSize, "day").format("YYYY-MM-DD") + "T00:00:00";

        for( let i = 0; i < this.cacheSize+1; i++ ) {
            let e = moment(d).add(1, "day").format("YYYY-MM-DD") + "T00:00:00";
            this.cache.push({ "start" : d, "end" : e, "start_m" : moment(d), "end_m": moment(e), "data" : [], "valid": false });
            d = e;
        }
    }

    growCache(growSize)
    {
        if( this.cacheSize >= 20 * 365 ) return;

        let e = this.cache[0].start;

        for( let i = 0; i < growSize; i++ ) {
            let d = moment(e).subtract(1, "day").format("YYYY-MM-DD") + "T00:00:00";
            this.cache.unshift({ "start" : d, "end" : e, "start_m" : moment(d), "end_m": moment(e), "data" : [], "valid": false });
            e = d;
        }

        this.cacheSize += growSize;

        console.log(`Cache grown from ${this.cacheSize - growSize} to ${this.cacheSize} days`);
    }

    mapStartTimeToCacheSlot(t)
    {
        let mt = moment(t);

        for( let i = 0; i < this.cacheSize+1; i++ ) {
            if( mt >= this.cache[i].start_m && mt < this.cache[i].end_m ) return i;
        }

        if( mt < this.cache[0].start_m ) return 0;

        return -1;
    }

    mapEndTimeToCacheSlot(t)
    {
        let mt = moment(t);

        for( let i = 0; i < this.cacheSize+1; i++ ) {
            if( mt > this.cache[i].start_m && mt <= this.cache[i].end_m ) return i;
        }

        if( mt > this.cache[this.cacheSize].end_m ) return this.cacheSize;

        return -1;
    }

    findCacheEntityIndex(c_id, entity)
    {
        if( !this.cache[c_id].valid ) return -1;

        for( let i = 0; i < this.cache[c_id].entities.length; i++ ) {
            if( this.cache[c_id].entities[i] == entity ) return i;
        }

        return -1;
    }

    generateGraphDataFromCache()
    {
        let c0 = this.mapStartTimeToCacheSlot(this.startTime);
        let c1 = this.mapEndTimeToCacheSlot(this.endTime);

        if( c0 >= 0 && c1 >= 0 ) {

            //console.log(`merge from ${c0} to ${c1}`);

            // Build partial data
            // The result data for the charts is expected in order of the charts entities, but the cache might not hold data 
            // for all the entities or it might be in a different order. So for every chart entity, search the cache for a match.
            // If no match found, then add en empty record into the result, so to keep the indices in sync for buildChartData().
            let result = [];
            for( let i = c0; i <= c1; i++ ) {
                let j = 0;
                for( let g of this.graphs ) {
                    for( let e of g.entities ) {
                    if( result[j] == undefined ) result[j] = [];
                        const k = this.findCacheEntityIndex(i, e.entity);
                        if( k >= 0 ) 
                            result[j] = result[j].concat(this.cache[i].data[k]);
                        j++;
                    }
                }
            }

            // Add the very last state from the cache slot just before the requested one, if possible.
            // This is to ensure that the charts have one data point just before the start of their own data
            // This avoids interpolation issues at the chart start and disappearing states at the beginning of timelines.
            if( c0 > 0 && this.cache[c0-1].valid ) {
                let j = 0;
                for( let g of this.graphs ) {
                    for( let e of g.entities ) {
                        for( let i = c0-1; i >= 0 && this.cache[i].valid; i-- ) {
                            const k = this.findCacheEntityIndex(i, e.entity);
                            if( k >= 0 ) {
                                let n = this.cache[i].data[k].length;
                                if( n > 0 ) {
                                    result[j].unshift({ "last_changed": this.cache[c0].start, "state": this.cache[i].data[k][n-1].state });
                                    break;
                                }
                            }
                        }
                        j++;
                    }
                }

            }

            this.buildChartData(result);

        } else

            this.buildChartData(null);
    }


    // --------------------------------------------------------------------------------------
    // Search the first cache slot that contains data for the required timecode (full or partial)
    // --------------------------------------------------------------------------------------

    searchFirstAffectedSlot(a, b, t)
    {
        for( let i = a; i <= b; i++ ) {
            if( this.cache[i].end_m >= t ) return i;
        }
        return undefined;
    }


    // --------------------------------------------------------------------------------------
    // On demand history retrieval
    // --------------------------------------------------------------------------------------

    loaderCallback(result)
    {
        //console.log("database retrieval OK");
        //console.log(result);

        if( this.databaseCallback ) 
            this.databaseCallback(result.length > 0);

        let reload = false;
        let m = 0;

        // Dynamically check if the data pulled from the history DB is still available, if not switch to statistics and reschedule a retrieval
        if( this.statistics.enabled && !this.loader.loadingStats ) {

            // Get the first slot affected by the returned result
            m = this.cacheSize;
            for( let j of result ) {
                let v = this.searchFirstAffectedSlot(this.loader.startIndex, this.loader.endIndex, moment(j[0].last_changed));
                //console.log(`${j[0].entity_id} -> ${j[0].last_changed} -> slot ${v}`);
                if( v && v < m ) m = v;
            }

            // The entire query was out of valid history, the first valid slot is the one after the end of the query (or later, if this was due to a large jump into the past)
            if( !result.length ) {
                //console.log(`result empty, start=${this.loader.startIndex}, end=${this.loader.endIndex}`);
                m = this.loader.endIndex+1;
            }

            // User defined retention period limits
            if( m > this.loader.startIndex && this.statistics.retention ) {
                const limit = this.cacheSize - this.statistics.retention;
                if( m > limit ) {
                    console.warn(`first partial slot ${m}, first history slot is ${limit}`);
                    m = limit;
                }
            }

            // If the first slot with data doesn't cover the full requested time period, then switch to statistics from the that slot and earlier ones
            // Don't switch to statistics on entities that have less than one day of history (newly added to recorder)
            if( m > this.loader.startIndex && m < this.cacheSize ) {
                m++;        // Replace partially filled slot with statistics data
                this.cache[m-1].valid = false;
                this.limitSlot = m-1;
                reload = true;
                //console.log(`Loader switched to statistics (slot ${this.loader.startIndex} to ${this.loader.endIndex}, first full at ${m})`);
            }

        }

        this.loader.loadingStats = false;

        if( this.loader.startIndex == this.loader.endIndex ) {

            // Retrieved data maps to a single slot directly

            if( this.loader.startIndex >= m ) {
                this.cache[this.loader.startIndex].data = result;
                this.cache[this.loader.startIndex].valid = true;
            }

        } else {

            // Retrieved multiple slots, needs to be split accordingly

            for( let i = this.loader.startIndex; i <= this.loader.endIndex; i++ ) {
                this.cache[i].data = [];
                this.cache[i].valid = i >= m;
            }

            for( let j of result ) {

                let p0 = 0;

                for( let i = this.loader.startIndex; i <= this.loader.endIndex; i++ ) {

                    // Find first index that doesn't fit into cache slot [i] anymore (one after the end of the slot data)
                    let t = moment(this.cache[i].end);
                    let p1 = this.findFirstIndex(j, { start: p0, end: j.length-1 }, function(e) { return moment(e.last_changed) >= t });

                    // If none found, this means that everything up to the end goes into the current slot
                    if( p1 < 0 ) p1 = j.length;

                    // Copy the valid part into the current cache slot
                    let r = j.slice(p0, p1);
                    this.cache[i].data.push(r);

                    // Next slot range
                    p0 = p1;

                }

            }

        }

        // Update the list of entities present in the cache slots (the data is in that order)
        for( let i = this.loader.startIndex; i <= this.loader.endIndex; i++ ) {
            this.cache[i].entities = [];
            for( let j of result ) {
                this.cache[i].entities.push(j[0].entity_id);
            }
        }

        this.generateGraphDataFromCache();

        this.state.loading = false;

        if( reload ) this.updateHistory();
    }

    loaderFailed(error) 
    {
        console.log("Database request failure");
        console.log(error);

        if( this.databaseCallback ) 
            this.databaseCallback(false);

        this.buildChartData(null);

        this.state.loading = false;
    }

    loaderCallbackStats(result)
    {
        const m = this.statistics.mode;

        let r = [];

        for( let entity in result ) {
            const a = result[entity];
            let j = [];
            j.push({'last_changed' : a[0].start, 'state' : a[0][m] ?? a[0].state, 'entity_id' : entity});
            for( let i = 1; i < a.length; i++ ) {
                j.push({'last_changed' : a[i].start, 'state' : a[i][m] ?? a[i].state});
            }
            r.push(j);
        }

        this.loader.loadingStats = true;

        this.loaderCallback(r);
    }

    loaderCallbackWS(result)
    {
        let r = [];

        for( let entity in result ) {
            const a = result[entity];
            let j = [];
            j.push({'last_changed' : a[0].lu * 1000, 'state' : a[0].s, 'entity_id' : entity});
            for( let i = 1; i < a.length; i++ ) {
                j.push({'last_changed' : a[i].lu * 1000, 'state' : a[i].s});
            }
            r.push(j);
        }

        this.loaderCallback(r);
    }


    // --------------------------------------------------------------------------------------
    // User defined state process function
    // --------------------------------------------------------------------------------------

    process(sample, process)
    {
        if( sample === '' || sample === null || sample === undefined ) {
            sample = 'unavailable';
        }

        if( process ) {
            let v = sample * 1.0;
            if( isNaN(v) ) v = sample;
            return process(v);
        } else
            return sample;
    }

    processRaw(sample, process)
    {
        if( sample === null || sample === undefined ) {
            sample = 'unavailable';
        }

        return process ? process(sample) : sample;
    }

    buildProcessFunction(p)
    {
        if( !p ) return null;

        try {
            const f = new Function('state', `"use strict";return (${p});`);
            f('undefined');
            return f;
        } catch( e ) {
            console.warn(e.message);
            return null;
        }
    }


    // --------------------------------------------------------------------------------------
    // Graph data generation
    // --------------------------------------------------------------------------------------

    momentCache(tc)
    {
        let r;
        if( tc !== undefined ) {
            if( !this.timeCache.has(tc) ) {
                r = moment(tc);
                this.timeCache.set(tc, r);
            } else 
                r = this.timeCache.get(tc);
        }
        return r;
    }

    // Convert raw history rows to numeric { x (ms), y } points
    rowsToPoints(rows, process, scale, offset)
    {
        const out = [];
        for( const r of rows ) {
            const v = this.process(r.state, process);
            if( v === 'unavailable' || v === 'unknown' ) continue;
            const y = v * scale;
            if( !isFinite(y) ) continue;
            const t = ( typeof r.last_changed === 'number' ) ? r.last_changed : moment(r.last_changed).valueOf();
            out.push({ x: t + offset, y });
        }
        return out;
    }

    // Accumulating bar graph data: consumption per interval from a cumulative counter.
    // Also used for the comparison with a previous period.
    computeBarData(rows, entity, interval, process, m_start, m_end)
    {
        const n = rows.length;
        let s = [];
        let bcol = [];
        if( !n ) return { s, bcol };

        const scale = entity.scale ?? 1.0;
        const netBars = entity.netBars ?? false;

        const colorRange = ( entity.color && entity.color.constructor == Object ) ? entity.color : null;

        let td;
        if( interval == 0 ) td = moment.duration(10, "minute"); else
        if( interval == 1 ) td = moment.duration(1, "hour"); else
        if( interval == 2 ) td = moment.duration(1, "day"); else
        if( interval == 3 ) td = moment.duration(1, "month");

        let i = 0;
        let y0 = this.process(rows[0].state, process) * 1.0;
        let y1 = y0;

        // Start time of the range, snapped to interval boundary
        const f = ( interval <= 1 ) ? 'YYYY-MM-DDTHH[:00:00]' : ( interval <= 2 ) ? 'YYYY-MM-DDT[00:00:00]' : 'YYYY-MM-[01]T[00:00:00]';
        let t = moment(moment(m_start).format(f));

        // Search for the first state in the time range
        while( i < n && moment(rows[i].last_changed) <= t ) {
            y0 = this.process(rows[i++].state, process) * 1.0;
        }

        // Calculate differentials over the time range in interval sized stacks, add a half interval at the end so that the last bar doesn't jump
        // Add them to the graph with a half interval time offset, so that the stacks align at the center of their respective intervals
        for( ; t <= m_end + td; ) {
            let te = moment(t).add(td);
            y1 = y0;
            let d = 0;
            while( i < n && this.momentCache(rows[i].last_changed) < te ) {
                const state = this.process(rows[i].state, process) * 1.0;
                if( !isNaN(state) ) {
                    if( !netBars && state < y1 ) {
                        d += y1 - y0;
                        y0 = state;
                    }
                    y1 = state;
                }
                i++;
            }
            d += y1 - y0;
            s.push({ x: t + td / 2.0, y: d * scale});
            if( colorRange ) 
                bcol.push(parseColorRange(colorRange, d));
            t = te;
            y0 = y1;
        }

        return { s, bcol };
    }

    // Insert a point just before each change that holds the previous value. 'auto' does it only across
    // long gaps (more than 3 times the usual interval, at least 5 minutes) or when one of the values is 0.
    holdValues(s, always)
    {
        if( s.length < 2 ) return s;
        const t = s.map(p => moment(p.x).valueOf());
        let median = 0;
        if( !always ) {
            const gaps = [];
            for( let i = 1; i < t.length; i++ ) if( t[i] > t[i-1] ) gaps.push(t[i] - t[i-1]);
            gaps.sort((a, b) => a - b);
            median = gaps.length ? gaps[gaps.length >> 1] : 0;
        }
        const out = [ s[0] ];
        for( let i = 1; i < s.length; i++ ) {
            const gap = t[i] - t[i-1], a = Number(s[i-1].y), b = Number(s[i].y);
            if( a !== b && gap > 2000 && ( always || ( gap > 60000 && ( a === 0 || b === 0 ) ) || ( gap > 300000 && gap > 3 * median ) ) )
                out.push({ x: moment(t[i] - 1000), y: s[i-1].y });
            out.push(s[i]);
        }
        return out;
    }

    buildChartData(result)
    {
        if( this.dead ) return;
        let m_now = moment();
        let m_start = moment(this.startTime);
        let m_end = moment(this.endTime);

        const isDataValid = state => this.pconfig.showUnavailable || !['unavailable', 'unknown'].includes(state);

        let id = 0;

        for( let g of this.graphs ) {

            let updated = false;

            for( let j = 0; j < g.entities.length; j++, id++ ) {

                if( this.state.updateCanvas && this.state.updateCanvas !== g.canvas ) continue;

                var s = [];
                var bcol = [];

                if( result && result.length > id ) {

                    var n = result[id].length;

                    const process = this.buildProcessFunction(g.entities[j].process);

                    if( g.type == 'line' ) {

                        // Fill line chart buffer

                        const scale = g.entities[j].scale ?? 1.0;

                        const clusterMode = g.entities[j].decimation ?? this.pconfig.decimation ?? 'fast';

                        if( n > 2 && clusterMode && this.activeRange.dataClusterSize > 0 ) {

                            let last_time = this.momentCache(result[id][0].last_changed);
                            let max_state = null, max_time = null;
                            let min_state = null, min_time = null;

                            for( let i = 0; i < n; i++ ) {
                                let state = this.process(result[id][i].state, process);
                                if( isDataValid(state) ) {
                                    state *= scale;
                                    let this_time = this.momentCache(result[id][i].last_changed);
                                    if( clusterMode == 'accurate' ) {
                                        if( max_state === null || state > max_state ) { max_state = state; max_time = this_time; }
                                        if( min_state === null || state < min_state ) { min_state = state; min_time = this_time; }
                                    }
                                    if( !i || this_time.diff(last_time) >= this.activeRange.dataClusterSize ) {
                                        if( clusterMode == 'accurate' ) {
                                            if( min_time < max_time ) {
                                                s.push({ x: min_time, y: min_state});
                                                s.push({ x: max_time, y: max_state});
                                            } else {
                                                s.push({ x: max_time, y: max_state});
                                                s.push({ x: min_time, y: min_state});
                                            }
                                        } else
                                            s.push({ x: this_time, y: state});
                                        last_time = this_time;
                                        max_state = min_state = null;
                                    }
                                }
                            }

                        } else {

                            for( let i = 0; i < n; i++ ) {
                                const state = this.process(result[id][i].state, process);
                                if( isDataValid(state) ) {
                                    s.push({ x: result[id][i].last_changed, y: state * scale});
                                }
                            }
                        }

                        if( m_now > m_end && s.length > 0 && moment(s[s.length-1].x) < m_end ) {
                            const state = this.process(result[id][n-1].state, process);
                            if( isDataValid(state) ) s.push({ x: m_end, y: state * scale});
                        } else if( m_now <= m_end && s.length > 0 && moment(s[s.length-1].x) < m_now ) {
                            const state = this.process(result[id][n-1].state, process);
                            if( isDataValid(state) ) s.push({ x: m_now, y: state * scale});
                        }

                        // Sensors report only when the value changes: keep the value until the next one
                        // instead of drawing a ramp across a long gap (e.g. 0 W for an hour, then 1200 W)
                        const hold = g.entities[j].hold ?? this.pconfig.lineHold ?? 'auto';
                        if( hold !== 'never' && ( g.entities[j].lineMode || this.pconfig.defaultLineMode ) !== 'stepped' ) s = this.holdValues(s, hold === 'always');

                    } else if( g.type == 'bar' && n > 0 ) {

                        const r = this.computeBarData(result[id], g.entities[j], g.interval, process, m_start, m_end);
                        s = r.s;
                        bcol = r.bcol;

                    } else if( g.type == 'timeline' || g.type == 'arrowline' ) {

                        // Fill timeline chart buffer

                        const clusterMode = g.entities[j].decimation ?? this.pconfig.decimation ?? 'fast';
                        let enableClustering = clusterMode != false;

                        if( g.type == 'arrowline' || process ) enableClustering = false;

                        let merged = 0;
                        let mt0, mt1;
                        let state;

                        const m_max = ( m_now < m_end ) ? m_now : m_end;

                        for( let i = 0; i < n; i++ ) {

                            // Start and end timecode of current state block
                            let t0 = result[id][i].last_changed;
                            let t1 = ( i < n-1 ) ? result[id][i+1].last_changed : m_max;

                            // Not currently merging small blocks ?
                            if( !merged ) {

                                // State of the current block
                                state = this.processRaw(result[id][i].state, process);

                                // Skip noop state changes (can happen at cache slot boundaries)
                                while( i < n-1 && this.processRaw(result[id][i].state, process) == this.processRaw(result[id][i+1].state, process) ) {
                                    ++i;
                                    t1 = ( i < n-1 ) ? result[id][i+1].last_changed : m_max;
                                }

                            }

                            let moment_t0 = this.momentCache(t0);
                            let moment_t1 = ( t1 === m_max ) ? moment(t1) : this.momentCache(t1);

                            if( !enableClustering || moment_t1.diff(moment_t0) >= this.activeRange.dataClusterSize || i == n-1 ) {
                                // Larger than merge limit, finish a potential current merge before proceeding with new block
                                // Also stop merging when hitting the last state block regardless of size, otherwise it wont be committed
                                if( merged > 0 ) {
                                    t0 = mt0;
                                    t1 = mt1;
                                    moment_t0 = moment(t0);
                                    moment_t1 = moment(t1);
                                    i--;
                                }
                            } else {
                                // Below merge limit, start merge (keep the first state for possible single block merges) or extend current one
                                if( !merged ) { mt0 = t0; state = this.processRaw(result[id][i].state, process); }
                                mt1 = t1;
                                merged++;
                                continue;
                            }

                            // Add the current block to the graph
                            if( moment_t1 >= m_start ) {
                                if( moment_t1 > m_end ) t1 = this.endTime;
                                if( moment_t0 > m_end ) break;
                                if( moment_t0 < m_start ) t0 = this.startTime;
                                let e = [];
                                e.push(t0);
                                e.push(t1);
                                e.push(( merged > 1 ) ? 'multiple' : String(state));
                                s.push(e);
                            }

                            // Merging always stops when a block was added
                            merged = 0;

                        }

                    }

                }

                g.chart.data.datasets[j].data = s;

                // Full resolution samples for the range statistics (the graph data may be decimated)
                if( g.type == 'line' && result && result.length > id ) {
                    const rows = result[id];
                    const process = this.buildProcessFunction(g.entities[j].process);
                    const scale = g.entities[j].scale ?? 1.0;
                    let pts = null;
                    g.chart.data.datasets[j].hecRaw = () => pts ?? ( pts = this.rowsToPoints(rows, process, scale, 0) );
                } else
                    g.chart.data.datasets[j].hecRaw = undefined;

                if( bcol.length > 0 ) {
                    g.chart.data.datasets[j].backgroundColor = bcol;
                    g.chart.data.datasets[j].borderColor = bcol;
                }

                updated = true;

            }

            if( updated ) {
                g.chart.options.scales.xAxes[0].time.unit = this.activeRange.tickStepUnit;
                g.chart.options.scales.xAxes[0].time.stepSize = this.activeRange.tickStepSize;
                g.chart.options.scales.xAxes[0].time.min = this.startTime;
                g.chart.options.scales.xAxes[0].time.max = this.endTime;
                g.chart.update();

                // Draw the graph progressively the first time it gets data
                if( !g.revealed && this.pconfig.animations !== false && g.chart.data.datasets.some(d => Array.isArray(d.data) && d.data.length) ) {
                    g.revealed = true;
                    startReveal(g.chart);
                }
            }

        }

        if( this.compare?.mode ) updateCompare(this);
        if( this.events ) updateEvents(this);
        for( const g of this.graphs ) if( g.heat?.on ) updateHeatmap(this, g);
        if( this.widget ) { updateWidgetHeader(this); for( const g of this.graphs ) { g.pulse?.redraw?.(); g.nav?.redraw?.(); } }
    }


    // --------------------------------------------------------------------------------------
    // New graph creation
    // --------------------------------------------------------------------------------------

    generateTooltipContents(label, d, mode, n = 1)
    {
        if( this.pconfig.tooltipShowDuration ) {
            let s = "";
            let duration = moment(d[1]).diff(moment(d[0]));
            if( duration >= 24*60*60*1000 ) {
                const days = Math.floor(duration / (24*60*60*1000));
                duration -= days * 24*60*60*1000;
                s = ( days > 1 ) ? `${i18n('ui.ranges.n_days', days)}, ` : `${i18n('ui.ranges.day')}, `;
            }
            s += moment.utc(duration).format('HH:mm:ss');
            label = `${label}  (for ${s})`;
        }

        if( mode == 'compact' || mode == 'slim' || ( mode == 'auto' && n < 2 ) )
            return [label, moment(d[0]).format(this.i18n.styleDateTimeTooltip) + " -- " + moment(d[1]).format(this.i18n.styleDateTimeTooltip)];
        else
            return [label, moment(d[0]).format(this.i18n.styleDateTimeTooltip), moment(d[1]).format(this.i18n.styleDateTimeTooltip)];
    }

    // Y axis limits from the samples inside the visible time range. User fixed limits
    // (ymin / ymax, locked axis, Shift + wheel zoom, panning) are kept.
    fitYToVisible(scale, graphtype)
    {
        const ticks = scale.options.ticks;
        const fixMin = ticks.min !== undefined && ticks.min !== null;
        const fixMax = ticks.max !== undefined && ticks.max !== null;
        if( fixMin && fixMax ) return;

        const t0 = moment(this.startTime).valueOf(), t1 = moment(this.endTime).valueOf();
        const toMs = (x) => ( typeof x === 'number' ) ? x : ( x && typeof x.valueOf() === 'number' ) ? x.valueOf() : moment(x).valueOf();
        const chart = scale.chart;

        let lo = Infinity, hi = -Infinity;
        chart.data.datasets.forEach((ds, i) => {
            if( !chart.isDatasetVisible(i) || !Array.isArray(ds.data) ) return;
            let before = null;
            for( const d of ds.data ) {
                const y = Number(d?.y);
                if( !isFinite(y) ) continue;
                const t = toMs(d.x);
                if( t < t0 ) { before = y; continue; }
                if( before !== null && graphtype == 'line' ) { lo = Math.min(lo, before); hi = Math.max(hi, before); before = null; }
                if( t > t1 ) {
                    // The line continues to the next sample outside the view
                    if( graphtype == 'line' ) { lo = Math.min(lo, y); hi = Math.max(hi, y); }
                    break;
                }
                lo = Math.min(lo, y); hi = Math.max(hi, y);
            }
            if( before !== null && graphtype == 'line' ) { lo = Math.min(lo, before); hi = Math.max(hi, before); }
        });

        if( !isFinite(lo) || !isFinite(hi) ) return;
        for( const t of chart.hecThresholds ?? [] ) if( t.fit === true ) { lo = Math.min(lo, Number(t.value)); hi = Math.max(hi, Number(t.value)); }
        if( graphtype == 'bar' ) { lo = Math.min(0, lo); hi = Math.max(0, hi); }
        if( lo === hi ) { const d = Math.abs(lo) * 0.05 || 1; lo -= d; hi += d; }

        if( !fixMin ) scale.min = lo;
        if( !fixMax ) scale.max = hi;
    }

    // Shorten a timeline row label with an ellipsis so it fits in the label area
    fitLabel(v)
    {
        if( typeof v !== 'string' || !v ) return v;
        if( !this.labelCtx ) {
            this.labelCtx = document.createElement('canvas').getContext('2d');
            this.labelCtx.font = '12px "Helvetica Neue", Helvetica, Arial, sans-serif';
        }
        const max = this.pconfig.labelAreaWidth - 12;
        if( max <= 0 || this.labelCtx.measureText(v).width <= max ) return v;
        let s = v;
        while( s.length > 1 && this.labelCtx.measureText(s + '…').width > max ) s = s.slice(0, -1);
        return s.trimEnd() + '…';
    }

    newGraph(canvas, graphtype, datasets, config)
    {
        const ctx = canvas.getContext('2d');

        var datastructure;

        let scaleUnit;

        if( graphtype == 'line' || graphtype == 'bar' ) {

            datastructure = {
                datasets: []
            };

            for( let d of datasets ) {
                datastructure.datasets.push({
                    borderColor: d.bColor,
                    backgroundColor: d.fillColor,
                    borderWidth: d.width,
                    borderDash: ( d.dashMode === 'points' ) ? [1, 5] : ( d.dashMode === 'shortlines' ) ? [5, 5] : ( d.dashMode === 'longlines' ) ? [10, 8] : ( d.dashMode === 'pointline' ) ? [15, 3, 3, 3] : undefined,
                    pointRadius: config?.showSamples ? 4 : 0,
                    hitRadius: 5,
                    label: this.pconfig.showCurrentValues ? this.getFormattedLabelName(d.name, d.entity_id, d.unit) : d.name,
                    name: d.name,
                    steppedLine: d.mode === 'stepped',
                    cubicInterpolationMode: ( d.mode !== 'stepped' && d.mode !== 'lines' ) ? 'monotone' : 'default',
                    lineTension: ( d.mode === 'lines' ) ? 0 : undefined,
                    domain: d.domain,
                    entity_id: d.entity_id,
                    unit: d.unit,
                    hidden: d.hidden,
                    gradientFill: d.gradientFill,
                    data: { }
                });
                scaleUnit = scaleUnit ?? d.unit;
            }

        } else if( graphtype == 'timeline' || graphtype == 'arrowline' ) {

            datastructure = {
                labels: [ ],
                datasets: [ ]
            };

            for( let d of datasets ) {
                datastructure.labels.push(this.pconfig.labelsVisible ? d.name : '');
                datastructure.datasets.push({ 
                    domain: d.domain,
                    device_class: d.device_class,
                    entity_id: d.entity_id,
                    unit: d.unit,
                    arrowColor: d.bColor,
                    arrowBackground: d.fillColor,
                    data: [ ] 
                });
            }

        }

        const tooltipSize = this.pconfig.tooltipSize;

        var chart = new Chart(ctx, { 

            type: graphtype, 

            data: datastructure,

            options: {
                scales: {
                    xAxes: [{ 
                        type: ( graphtype == 'line' || graphtype == 'bar' ) ? 'time' : ( graphtype == 'arrowline' ) ? 'arrowline' : 'timeline',
                        time: {
                            unit: this.activeRange.tickStepUnit,
                            stepSize: this.activeRange.tickStepSize,
                            displayFormats: { 'minute': this.i18n.styleTimeTicks, 'hour': this.i18n.styleTimeTicks, 'day': this.i18n.styleDateTicks, 'month': 'MMM' },
                            tooltipFormat: this.i18n.styleDateTimeTooltip,
                        },
                        ticks: {
                            fontColor: ( config?.showTimeLabels === false ) ? 'rgba(0,0,0,0)' : this.pconfig.graphLabelColor,
                            major: {
                                enabled: true,
                                unit: 'day',
                                fontStyle: 'bold',
                                unitStepSize: 1,
                                displayFormats: { 'day': this.i18n.styleDateTicks },
                            },
                            maxRotation: 0
                        },
                        gridLines: {
                            color: this.pconfig.graphGridColor,
                            display: !( this.pconfig.modernStyle && ( graphtype == 'line' || graphtype == 'bar' ) ),
                            drawBorder: !this.pconfig.modernStyle
                        },
                        stacked: config?.stacked
                    }],
                    yAxes: [{
                        afterFit: (scaleInstance) => {
                            scaleInstance.width = this.pconfig.labelAreaWidth;
                        },
                        afterDataLimits: (me) => {
                            // Fit the Y axis to the data in the visible time range only (the loaded data covers whole days)
                            if( this.pconfig.autoFitY !== false && ( graphtype == 'line' || graphtype == 'bar' ) && !config?.stacked ) this.fitYToVisible(me, graphtype);
                            const epsilon = 0.0001;
                            if( config?.ymin == null && this.pconfig.axisAddMarginMin && graphtype == 'line' ) me.min -= epsilon;
                            if( config?.ymax == null && this.pconfig.axisAddMarginMax && graphtype == 'line' ) me.max += epsilon;
                        },
                        ticks: {
                            fontColor: this.pconfig.graphLabelColor,
                            ...( ( this.pconfig.modernStyle && ( graphtype == 'timeline' || graphtype == 'arrowline' ) ) ? { callback: (v) => this.fitLabel(v) } : {} ),
                            min: config?.ymin ?? undefined,
                            max: config?.ymax ?? undefined,
                            forceMin: config?.ymin ?? undefined,
                            forceMax: config?.ymax ?? undefined,
                            stepSize: config?.ystepSize ?? undefined
                        },
                        gridLines: {
                            color: ( graphtype == 'line' || graphtype == 'bar' || datasets.length > 1 ) ? this.pconfig.graphGridColor : 'rgba(0,0,0,0)',
                            drawBorder: !this.pconfig.modernStyle,
                            ...( this.pconfig.modernStyle ? { zeroLineColor: this.pconfig.graphGridColor } : {} )
                        },
                        scaleLabel: {
                            display: scaleUnit !== undefined && scaleUnit !== '' && this.pconfig.labelsVisible,
                            labelString: scaleUnit,
                            fontColor: this.pconfig.graphLabelColor
                        },
                        barThickness: this.pconfig.timelineBarHeight - 4,
                        stacked: config?.stacked
                    }],
                },
                topClipMargin : ( config?.ymax == null ) ? 4 : 1,
                bottomClipMargin: ( config?.ymin == null ) ? 4 : 1,
                animation: {
                    duration: 0
                },
                tooltips: {
                    callbacks: {
                        label: (item, data) => {
                            if( graphtype == 'line' || graphtype == 'bar' ) {
                                let label = '';
                                const ds = data.datasets[item.datasetIndex];
                                if( ds.isCompare ) label = ds.label || '';
                                else if( this.pconfig.tooltipShowLabel ) label = ds.name || '';
                                if( label ) label += ': ';
                                const p = 10 ** this.pconfig.roundingPrecision;
                                label += Math.round(item.yLabel * p) / p;
                                label += ' ' + (data.datasets[item.datasetIndex].unit || '');
                                return label;
                            } else if( graphtype == 'timeline' ) {
                                const dataset = data.datasets[item.datasetIndex];
                                const d = dataset.data[item.index];
                                let label = d[2];
                                if( this.pconfig.tooltipStateTextMode == 'auto' )
                                    label = this.getLocalizedState(label, dataset.domain, dataset.device_class, dataset.entity_id);
                                return this.generateTooltipContents(label, d, tooltipSize, datasets.length);
                            } else if( graphtype == 'arrowline' ) {
                                const d = data.datasets[item.datasetIndex].data[item.index];
                                const p = 10 ** this.pconfig.roundingPrecision;
                                let label = Math.round(d[2] * p) / p;
                                label += ' ' + (data.datasets[item.datasetIndex].unit || '');
                                return this.generateTooltipContents(label, d, 'slim');
                            }
                        },
                        title: function(tooltipItems, data) {
                            let title = '';
                            if( tooltipItems.length > 0 ) {
                                if( graphtype == 'line' || graphtype == 'bar' ) {
                                    title = tooltipItems[0].xLabel;
                                } else {
                                    let d = data.labels[tooltipItems[0].datasetIndex];
                                    title = ( tooltipSize !== 'slim' ) ? d : '';
                                }
                            }
                            return title;
                        }
                    },
                    yAlign: ( graphtype == 'line' || graphtype == 'bar' ) ? undefined : 'nocenter',
                    caretPadding: 8,
                    displayColors: ( graphtype == 'line' ) ? this.pconfig.showTooltipColors[0] : ( graphtype == 'timeline' ) ? this.pconfig.showTooltipColors[1] : false
                },
                hover: {
                    mode: 'nearest',
                    intersect: graphtype != 'line'
                },
                legend: {
                    display: ( graphtype == 'line' || graphtype == 'bar' ) && this.pconfig.hideLegend != true,
                    labels: {
                        fontColor: this.pconfig.graphLabelColor,
                        usePointStyle: ( graphtype == 'line' || (graphtype == 'bar' && datasets.length > 1) ),
                        boxWidth: 0
                    }
                },
                elements: {
                    textFunction: (text, datasets, index) => {
                        switch( this.pconfig.stateTextMode ) {
                          case 'auto' : return this.getLocalizedState(text, datasets[index].domain, datasets[index].device_class, datasets[index].entity_id);
                          case 'hide' : return '';
                          default: return text;
                        }
                    },
                    colorFunction: (text, data, datasets, index) => {
                        // * check device_class.state first (if it exists)
                        // * if not found, then check domain.state
                        // * if not found, check global state
                        return this.getStateColor(datasets[index].domain, datasets[index].device_class, datasets[index].entity_id, data[2]);
                    },
                    showText: true,
                    modern: !!this.pconfig.modernStyle,
                    trackColor: this.ui.darkMode ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.045)',
                    hatchColor: this.ui.darkMode ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.18)',
                    mutedTextColor: this.ui.darkMode ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.55)',
                    font: 'normal 13px "Helvetica Neue", Helvetica, Arial, sans-serif',
                    textPadding: 4,
                    arrowColor: getComputedStyle(document.body).getPropertyValue('--primary-text-color')
                },
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    vertline: {
                        color: this.pconfig.cursorLineColor
                    },
                    minmax: {
                        markerOutline: this.ui.darkMode ? '#1c1c1c' : '#ffffff'
                    }
                }
            },

            plugins: [overlay_plugin, vertline_plugin, minmax_plugin, reveal_plugin]

        });

        chart.callerInstance = this;

        // Threshold lines and colored bands (line and bar graphs)
        const asList = (v) => ( v === undefined || v === null ) ? [] : Array.isArray(v) ? v : [v];
        chart.hecThresholds = asList(config?.thresholds).map(t => ( typeof t === 'object' ) ? t : { value: t }).filter(t => isFinite(Number(t.value)));
        chart.hecBands = asList(config?.bands).filter(b => b && typeof b === 'object');

        return chart;
    }


    // --------------------------------------------------------------------------------------
    // Rebuild the charts for the current start and end time, load cache as needed
    // --------------------------------------------------------------------------------------

    updateHistory()
    {
        if( this.dead ) return;
        if( this.tid ) {
            clearTimeout(this.tid);
            this.tid = 0;
        }

        for( let i of this.ui.dateSelector )
            if( i ) i.innerHTML = moment(this.startTime).format(this.i18n.styleDateSelector);

        // Leaving a quick range (pan, zoom, next / previous) shows the plain range again
        if( this.state.preset && ( this.state.preset.start !== this.startTime || this.state.preset.end !== this.endTime ) ) {
            this.state.preset = null;
            this.syncRangeSelector();
        }

        // Prime the cache on first call
        if( !this.cache.length ) this.initCache();

        // Check if we need to grow the cache due to an overflow
        if( moment(this.startTime) < this.cache[0].start_m ) this.growCache(365);

        // Get cache slot indices for beginning and end of requested time range
        let c0 = this.mapStartTimeToCacheSlot(this.startTime);
        let c1 = this.mapEndTimeToCacheSlot(this.endTime);

        //console.log(`Slots ${c0} to ${c1}`);

        // Get the cache slot (sub)range that needs to be retrieved from the db
        let l0 = ( c0 >= 0 ) ? this.findFirstIndex(this.cache, { 'start': c0, 'end': c1 }, function(e) { return !e.valid; }) : -1;
        let l1 = ( c1 >= 0 ) ? this.findLastIndex(this.cache, { 'start': c0, 'end': c1 }, function(e) { return !e.valid; }) : -1;

        if( l0 >= 0 ) {

            // Requested data range is not yet loaded. Get it from database first and update the chart data aysnc when fetched.

            // TODO: handle this with a scheduled reload
            if( this.state.loading ) {
                if( l0 >= this.loader.startIndex && l1 <= this.loader.endIndex ) return;
                console.log(`Slots ${l0} to ${l1} need loading`);
                console.log(`Double loading blocked, slots ${this.loader.startIndex} to ${this.loader.endIndex} are currently loading`);
                return;
            }

            //console.log(`Slots ${l0} to ${l1} need loading`);

            this.loader.startTime = this.cache[l0].start;
            this.loader.endTime = this.cache[l1].end;
            this.loader.startIndex = l0;
            this.loader.endIndex = l1;

            // Prepare db retrieval request for all visible entities
            let n = 0;
            let t0 = this.loader.startTime.replace('+', '%2b');
            let t1 = this.loader.endTime.replace('+', '%2b');
            let l = [];
            for( let g of this.graphs ) {
                for( let e of g.entities ) {
                    l.push(e.entity);
                    n++;
                }
            }

            if( n > 0 ) {

                this.state.loading = true;

                if( this.statistics.force ) 
                    this.limitSlot = this.cacheSize + 1;

                if( !this.statistics.enabled || l0 > this.limitSlot ) {

                    // Issue history retrieval call, initiate async cache loading
                    const d = { 
                        type: "history/history_during_period",
                        start_time: moment(t0).format('YYYY-MM-DDTHH:mm:ssZ'),
                        end_time: moment(t1).format('YYYY-MM-DDTHH:mm:ssZ'),
                        minimal_response: true,
                        no_attributes: true,
                        entity_ids: l
                    };
                    this._hass.callWS(d).then(this.loaderCallbackWS.bind(this), this.loaderFailed.bind(this));

                } else {

                    // Issue statistics retrieval call
                    const d = { 
                        type: ( this.version[0] > 2022 || this.version[1] >= 11 ) ? "recorder/statistics_during_period" : "history/statistics_during_period",
                        start_time: moment(t0).format('YYYY-MM-DDTHH:mm:ssZ'),
                        end_time: moment(t1).format('YYYY-MM-DDTHH:mm:ssZ'),
                        period: this.statistics.period,
                        statistic_ids: l
                    };
                    this._hass.callWS(d).then(this.loaderCallbackStats.bind(this), this.loaderFailed.bind(this));

                }

            }

        } else

            // All needed slots already in the cache, generate the chart data
            this.generateGraphDataFromCache();
    }

    updateHistoryAutoRefresh()
    {
        const now = moment();
        const last = moment(this.endTime);

        // If auto scroll is allowed (scrolled at or past the previous last event) then adjust the x position
        // if the new event is past the visible graph area.
        if( this.state.autoScroll && last < now ) {
            this.today();
        } else {
            this.updateHistory();
        }
    }

    updateHistoryWithClearCache()
    {
        if( !this.state.loading ) {
            this.cache.length = 0;
            this.updateHistory();
        }
    }

    updateAxes()
    {
        for( let g of this.graphs ) {
            if( !this.state.updateCanvas || this.state.updateCanvas === g.canvas ) {
                g.chart.options.scales.xAxes[0].time.min = this.startTime;
                g.chart.options.scales.xAxes[0].time.max = this.endTime;
                g.chart.update();
            }
        }
    }


    // --------------------------------------------------------------------------------------
    // Panning
    // --------------------------------------------------------------------------------------


    pixelPositionToTimecode(x)
    {
        const f = (x - panstate.g.chart.chartArea.left) / (panstate.g.chart.chartArea.right - panstate.g.chart.chartArea.left);

        return this.factorToTimecode(f);
    }

    factorToTimecode(f)
    {
        return moment(this.startTime) + moment(this.endTime).diff(this.startTime) * f;
    }

    pointerDown(event)
    {
        // Widgets don't pan or zoom: a tap opens the more info dialog
        if( this.widget ) return;

        if( event.pointerType === 'touch' && this.state.pinch ) { this.touchDown(event); return; }

        panstate.g = null;

        for( let g of this.graphs ) {
            if( g.canvas === event.target ) {
                panstate.g = g;
                g.chart.options.tooltips.enabled = false;
                g.chart.options.scales.yAxes[0].ticks.min = panstate.y0 = g.chart.scales["y-axis-0"].min;
                g.chart.options.scales.yAxes[0].ticks.max = panstate.y1 = g.chart.scales["y-axis-0"].max;
                g.chart.options.topClipMargin = 0;
                g.chart.options.bottomClipMargin = 0;
                break;
            }
        }

        if( event.pointerType === 'touch' && panstate.g && this.touchDown(event) ) return;

        if( panstate.g ) {

            this.state.autoScroll = false;

            panstate.mx = event.clientX;
            panstate.lx = event.clientX;
            panstate.my = event.clientY;
            panstate.ly = event.clientY;

            event.target?.setPointerCapture(event.pointerId);

            // Ctrl + drag selects an area to zoom into, without switching the zoom mode on
            panstate.ctrlSelect = !this.state.zoomMode && event.ctrlKey && event.pointerType === 'mouse';

            if( !this.state.zoomMode && !panstate.ctrlSelect ) {            

                this.state.drag = true;

                panstate.tc = this.startTime;

                this.state.updateCanvas = this.pconfig.lockAllGraphs ? null : event.target;

            } else {

                const x0 = panstate.mx - panstate.g.canvas.getBoundingClientRect().left;

                if( x0 > panstate.g.chart.chartArea.left && x0 < panstate.g.chart.chartArea.right ) {

                    if( !panstate.overlay ) {

                        const c = panstate.g.canvas;
                        const dpr = c.width / c.clientWidth;
                        let e = document.createElement('canvas');
                        e.style = `position:absolute;pointer-events:none;left:${c.offsetLeft}px;top:${c.offsetTop}px;width:${c.clientWidth}px;height:${c.clientHeight}px;`;
                        e.width = c.width;
                        e.height = c.height;
                        e.getContext('2d').scale(dpr, dpr);

                        c.parentNode.insertBefore(e, c);

                        panstate.overlay = e;

                    }

                    panstate.st0 = this.pixelPositionToTimecode(x0);
                    panstate.st1 = panstate.st0;

                    this.state.selecting = true;

                }

            }

        }
    }

    pointerMove(event)
    {
        if( event.pointerType === 'touch' && this.touchMove(event) ) return;

        if( this.state.drag ) {

            if( Math.abs(event.clientX - panstate.lx) > 0 ) {

                panstate.lx = event.clientX;

                const w = panstate.g.chart.chartArea.right - panstate.g.chart.chartArea.left;

                const x = Math.floor((event.clientX - panstate.mx) * ((3600.0 * this.activeRange.timeRangeHours + 60.0 * this.activeRange.timeRangeMinutes) / w));

                if( x < 0 ) {
                    let t0 = moment(panstate.tc).add(-x, "second");
                    let t1 = moment(t0).add(this.activeRange.timeRangeHours, "hour").add(this.activeRange.timeRangeMinutes, "minute");
                    this.startTime = t0.format("YYYY-MM-DDTHH:mm:ss");
                    this.endTime = t1.format("YYYY-MM-DDTHH:mm:ss");			
                } else if( x > 0 ) {
                    let t0 = moment(panstate.tc).subtract(x, "second");
                    let t1 = moment(t0).add(this.activeRange.timeRangeHours, "hour").add(this.activeRange.timeRangeMinutes, "minute");;
                    this.startTime = t0.format("YYYY-MM-DDTHH:mm:ss");
                    this.endTime = t1.format("YYYY-MM-DDTHH:mm:ss");
                }

                if( !this.state.loading )
                    this.updateHistory();
                else
                    this.updateAxes();

            }

            if( event.shiftKey && Math.abs(event.clientY - panstate.ly) > 0 ) {

                // Drag with shift pressed, unlock the Y axis

                panstate.ly = event.clientY;

                const h = panstate.g.chart.chartArea.bottom - panstate.g.chart.chartArea.top;
                const y = (event.clientY - panstate.my) * (panstate.y1 - panstate.y0) / h;

                panstate.g.chart.options.scales.yAxes[0].ticks.min = panstate.y0 + y;
                panstate.g.chart.options.scales.yAxes[0].ticks.max = panstate.y1 + y;
                panstate.g.chart.options.scales.yAxes[0].ticks.removeEdgeTicks = true;
                panstate.g.chart.update();

            }

            if( !event.shiftKey ) {
                panstate.ly = panstate.my = event.clientY;
                panstate.y0 = panstate.g.chart.options.scales.yAxes[0].ticks.min;
                panstate.y1 = panstate.g.chart.options.scales.yAxes[0].ticks.max;
            } else {
                if( panstate.g.yaxisLock !== 2 ) this.updateScaleLockState(panstate.g, true);
                panstate.g.yaxisLock = 2;
            }

        } else if( this.state.selecting && panstate.overlay ) {

            // Selection rectangle dragging

            let ctx = panstate.overlay.getContext('2d');
            ctx.clearRect(0, 0, panstate.overlay.width, panstate.overlay.height);

            const rect = panstate.overlay.getBoundingClientRect();
            const area = panstate.g.chart.chartArea;
            const x0 = panstate.mx - rect.left;
            const x1 = Math.max(Math.min(event.clientX - rect.left, area.right), area.left);

            panstate.st1 = this.pixelPositionToTimecode(x1);

            if( this.pconfig.modernStyle ) {

                const accent = getComputedStyle(this._this.querySelector('#maincard') ?? document.body).getPropertyValue('--primary-color').trim() || '#03a9f4';
                const l = Math.min(x0, x1), w = Math.abs(x1 - x0);

                ctx.save();
                ctx.globalAlpha = 0.16;
                ctx.fillStyle = accent;
                ctx.fillRect(l, area.top, w, area.bottom - area.top);
                ctx.globalAlpha = 1;
                ctx.strokeStyle = accent;
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(l + 0.75, area.top); ctx.lineTo(l + 0.75, area.bottom);
                ctx.moveTo(l + w - 0.75, area.top); ctx.lineTo(l + w - 0.75, area.bottom);
                ctx.stroke();

                // Time range label
                const a = moment(Math.min(panstate.st0, panstate.st1)), b = moment(Math.max(panstate.st0, panstate.st1));
                const f = ( moment(this.endTime).diff(moment(this.startTime), 'hours') > 24 ) ? 'D MMM HH:mm' : 'HH:mm';
                const text = `${a.format(f)} – ${b.format(f)}`;
                ctx.font = '600 11px Roboto, "Helvetica Neue", Helvetica, Arial, sans-serif';
                const tw = ctx.measureText(text).width + 14, th = 20;
                const tx = Math.max(area.left, Math.min(area.right - tw, l + w / 2 - tw / 2));
                const ty = area.top + 4;
                ctx.fillStyle = accent;
                ctx.beginPath();
                if( ctx.roundRect ) ctx.roundRect(tx, ty, tw, th, th / 2); else ctx.rect(tx, ty, tw, th);
                ctx.fill();
                ctx.fillStyle = '#ffffff';
                ctx.textBaseline = 'middle';
                ctx.fillText(text, tx + 7, ty + th / 2 + 0.5);
                ctx.restore();

            } else {

                ctx.fillStyle = this.ui.darkMode ? '#ffffff20' : '#00000020';
                ctx.fillRect(x0, area.top, x1-x0, area.bottom - area.top);

            }

        } else if( !this.state.altGraph && event.altKey ) {

            // Alt key pressed, show individual samples

            for( let g of this.graphs ) {
                if( g.canvas === event.target ) {
                    this.state.altGraph = g;
                    g.chart.options.hover.mode = 'dataset';
                    break;
                }
            }

        } else if( this.state.altGraph && !event.altKey ) {

            // Alt not pressed, hide samples

            this.state.altGraph.chart.options.hover.mode = 'nearest';
            this.state.altGraph = null;

        }
    }

    pointerUp(event)
    {
        if( event.pointerType === 'touch' && this.touchUp(event) ) { if( !this.touchPts?.size ) panstate.g = null; return; }

        if( this.state.drag ) {

            this.state.drag = false;
            this.state.updateCanvas = null;

            panstate.g.chart.options.tooltips.enabled = ( this.state.pin == null );

            if( panstate.g.chart.options.scales.yAxes[0].ticks.forceMin === undefined && !panstate.g.yaxisLock ) {
                panstate.g.chart.options.scales.yAxes[0].ticks.min = undefined;
                panstate.g.chart.options.bottomClipMargin = 4;
            } else
                panstate.g.chart.options.bottomClipMargin = 1;

            if( panstate.g.chart.options.scales.yAxes[0].ticks.forceMax === undefined && !panstate.g.yaxisLock ) {
                panstate.g.chart.options.scales.yAxes[0].ticks.max = undefined;
                panstate.g.chart.options.topClipMargin = 4;
            } else 
                panstate.g.chart.options.topClipMargin = 1;

            this.updateHistory();

        }

        if( this.state.selecting ) {

            this.state.selecting = false;

            panstate.g.chart.options.tooltips.enabled = ( this.state.pin == null );

            panstate.overlay.remove();
            panstate.overlay = null;

            this.releaseYAxis(panstate.g);

            if( panstate.st1 < panstate.st0 ) [panstate.st1, panstate.st0] = [panstate.st0, panstate.st1];

            // Ignore clicks and tiny selections
            const pxPerMs = (panstate.g.chart.chartArea.right - panstate.g.chart.chartArea.left) / moment(this.endTime).diff(moment(this.startTime));
            if( (panstate.st1 - panstate.st0) * pxPerMs < 6 ) {
                if( !panstate.ctrlSelect ) this.toggleZoom();
                panstate.g = null;
                return;
            }

            this.pushZoomState();

            this.zoomToSpan(panstate.st0, panstate.st1);

            if( !panstate.ctrlSelect ) this.toggleZoom();

        }

        panstate.g = null;

        // Allow auto scroll on refresh if the user dragged at or past the current time
        this.state.autoScroll = moment() <= moment(this.endTime);
    }

    // Zoom to the time span [st0, st1], snapped to the nearest predefined range
    zoomToSpan(st0, st1)
    {
        const tm = (moment(st1) + moment(st0)) / 2;

        // Time delta in minutes
        const dt = moment.duration(st1 - st0).asMinutes();

        // Time delta in hours, ceiled
        let d = ( dt >= 60.0 ) ? Math.ceil(dt / 60.0) : 0;
        
        if( d < 12 ) {

            if( d < 1 )
                this.setTimeRangeMinutes(Math.ceil(dt), true, tm);
            else
                this.setTimeRange(d, true, tm);

        } else {

            d = Math.ceil(d / 24.0);

            if( d < 1 ) this.setTimeRange(12, true, tm); else       // 12 hours
            if( d < 2 ) this.setTimeRange(24, true, tm); else       // 1 day
            if( d < 3 ) this.setTimeRange(48, true, tm); else       // 2 days
            if( d < 4 ) this.setTimeRange(72, true, tm); else       // 3 days
            if( d < 5 ) this.setTimeRange(96, true, tm); else       // 4 days
            if( d < 6 ) this.setTimeRange(120, true, tm); else      // 5 days
            if( d < 7 ) this.setTimeRange(144, true, tm); else      // 6 days
            if( d < 13 ) this.setTimeRange(168, true, tm); else     // 1 week
            if( d < 20 ) this.setTimeRange(336, true, tm); else     // 2 weeks
            if( d < 28 ) this.setTimeRange(504, true, tm); else     // 3 weeks
            if( d < 45 ) this.setTimeRange(720, true, tm); else     // 1 month
            if( d < 105 ) this.setTimeRange(2184, true, tm); else   // 3 months
                          this.setTimeRange(4368, true, tm);        // 6 months

        }
    }

    // --------------------------------------------------------------------------------------
    // Touch: pinch to zoom, tap to pin the values under the finger
    // --------------------------------------------------------------------------------------

    touchDown(event)
    {
        this.touchPts = this.touchPts ?? new Map();
        this.touchPts.set(event.pointerId, { x: event.clientX, y: event.clientY });

        if( this.touchPts.size === 2 && this.pconfig.pinchZoom !== false && !this.state.loading && panstate.g ) {
            // Cancel the pan started by the first finger
            if( this.state.drag ) {
                this.state.drag = false;
                this.state.updateCanvas = null;
                if( panstate.tc ) {
                    this.startTime = panstate.tc;
                    this.endTime = moment(panstate.tc).add(this.activeRange.timeRangeHours, 'hour').add(this.activeRange.timeRangeMinutes, 'minute').format('YYYY-MM-DDTHH:mm:ss');
                }
            }
            for( const g of this.graphs ) this.releaseYAxis(g);
            this.state.tap = null;
            const [a, b] = [...this.touchPts.values()];
            const g = panstate.g;
            const r = g.canvas.getBoundingClientRect();
            const area = g.chart.chartArea;
            const s0 = moment(this.startTime).valueOf(), e0 = moment(this.endTime).valueOf();
            const mid = (a.x + b.x) / 2 - r.left;
            const f = (mid - area.left) / (area.right - area.left);
            this.state.pinch = { g, s0, e0, d0: Math.max(20, Math.abs(a.x - b.x)), c0: s0 + (e0 - s0) * f, s: s0, e: e0 };
            event.target?.setPointerCapture?.(event.pointerId);
            return true;
        }

        if( this.touchPts.size === 1 )
            this.state.tap = { id: event.pointerId, x: event.clientX, y: event.clientY, t: Date.now() };
        else
            this.state.tap = null;

        return this.touchPts.size > 1;
    }

    touchMove(event)
    {
        if( !this.touchPts?.has(event.pointerId) ) return false;
        this.touchPts.set(event.pointerId, { x: event.clientX, y: event.clientY });
        const p = this.state.pinch;
        if( !p || this.touchPts.size < 2 ) return !!p;

        const [a, b] = [...this.touchPts.values()];
        const r = p.g.canvas.getBoundingClientRect();
        const area = p.g.chart.chartArea;
        const d = Math.max(20, Math.abs(a.x - b.x));
        const span = Math.min(Math.max((p.e0 - p.s0) * p.d0 / d, 5 * 60000), 366 * 86400000);
        const f = Math.min(Math.max(((a.x + b.x) / 2 - r.left - area.left) / (area.right - area.left), 0), 1);
        p.s = p.c0 - span * f;
        p.e = p.s + span;
        for( const g of this.graphs ) {
            g.chart.options.scales.xAxes[0].time.min = p.s;
            g.chart.options.scales.xAxes[0].time.max = p.e;
            g.chart.update(0);
        }
        return true;
    }

    touchUp(event)
    {
        if( !this.touchPts?.has(event.pointerId) ) return false;
        this.touchPts.delete(event.pointerId);

        const p = this.state.pinch;
        if( p ) {
            if( this.touchPts.size < 2 ) {
                this.state.pinch = null;
                this.state.pinchDone = true;
                for( const g of this.graphs ) g.chart.options.tooltips.enabled = ( this.state.pin == null );
                const changed = Math.abs((p.e - p.s) - (p.e0 - p.s0)) > (p.e0 - p.s0) * 0.05 || Math.abs(p.s - p.s0) > (p.e0 - p.s0) * 0.02;
                if( changed ) {
                    this.pushZoomState();
                    this.zoomToSpan(p.s, p.e);
                } else
                    this.updateAxes();
            }
            if( !this.touchPts.size ) this.state.pinchDone = false;
            return true;
        }

        if( this.state.pinchDone ) {
            if( !this.touchPts.size ) this.state.pinchDone = false;
            return true;
        }

        // Tap: pin the cursor and show the values of all graphs at that time
        const t = this.state.tap;
        this.state.tap = null;
        if( t && t.id === event.pointerId && !this.state.zoomMode && this.pconfig.touchValues !== false &&
            Math.hypot(event.clientX - t.x, event.clientY - t.y) < 10 && Date.now() - t.t < 400 ) {
            const g = this.graphs.find(g => g.canvas === event.target);
            if( g ) {
                const r = g.canvas.getBoundingClientRect();
                const area = g.chart.chartArea;
                const x = event.clientX - r.left;
                if( x >= area.left && x <= area.right ) {
                    const s0 = moment(this.startTime).valueOf(), e0 = moment(this.endTime).valueOf();
                    const tc = s0 + (e0 - s0) * (x - area.left) / (area.right - area.left);
                    const pinX = ( this.state.pin != null ) ? area.left + (this.state.pin - s0) / (e0 - s0) * (area.right - area.left) : -1000;
                    this.setPin(( Math.abs(pinX - x) < 14 ) ? null : tc);
                }
            }
        }
        return false;
    }

    setPin(t)
    {
        this.state.pin = t;
        for( const g of this.graphs ) {
            g.chart.options.tooltips.enabled = ( t == null );
            if( t != null ) { g.chart.tooltip._active = []; g.chart.tooltip.update(true); }
            g.chart.draw();
        }
    }

    // Give the Y axis back to the automatic scaling, unless the user locked it
    releaseYAxis(g)
    {
        const t = g.chart.options.scales.yAxes[0].ticks;
        if( t.forceMin === undefined && !g.yaxisLock ) {
            t.min = undefined;
            g.chart.options.bottomClipMargin = 4;
        } else
            g.chart.options.bottomClipMargin = 1;
        if( t.forceMax === undefined && !g.yaxisLock ) {
            t.max = undefined;
            g.chart.options.topClipMargin = 4;
        } else
            g.chart.options.topClipMargin = 1;
        g.chart.update();
    }

    pointerCancel(event)
    {
        if( event.pointerType === 'touch' ) {
            this.touchPts?.delete(event.pointerId);
            this.state.tap = null;
            if( this.state.pinch && ( this.touchPts?.size ?? 0 ) < 2 ) { this.state.pinch = null; this.updateAxes(); }
        }

        if( this.state.drag ) {

            this.state.drag = false;
            this.state.updateCanvas = null;

            panstate.g.chart.options.tooltips.enabled = ( this.state.pin == null );
            panstate.g.chart.options.scales.yAxes[0].ticks.min = undefined;
            panstate.g.chart.options.scales.yAxes[0].ticks.max = undefined;
            panstate.g.chart.options.topClipMargin = 4;
            panstate.g.chart.options.bottomClipMargin = 4;

        }

        if( this.state.selecting ) {

            this.state.selecting = false;

            panstate.g.chart.options.tooltips.enabled = ( this.state.pin == null );

            panstate.overlay.remove();
            panstate.overlay = null;

            this.releaseYAxis(panstate.g);

        }

        panstate.g = null;

        // Allow auto scroll on refresh if the user dragged at or past the current time
        this.state.autoScroll = moment() <= moment(this.endTime);
    }

    wheelScrolled(event)
    {
        if( this.widget ) return;
        // Zoom x time scale
        if( event.ctrlKey ) {
            event.preventDefault();
            if( !this.graphs.length || this.state.loading ) return;
            const rect = this.graphs[0].canvas.getBoundingClientRect();
            const chartArea = this.graphs[0].chart.chartArea;
            const x0 = event.clientX - rect.left - chartArea.left;
            const f = x0 / (chartArea.right - chartArea.left);
            const tc = this.factorToTimecode(f);
            if( event.deltaY < 0 ) this.incZoomStep(tc, f); else
            if( event.deltaY > 0 ) this.decZoomStep(tc, f);
        }

        // Zoom Y axis
        if( event.shiftKey ) {
            let wd = ( Math.abs(event.deltaX) > Math.abs(event.deltaY) ) ? event.deltaX : event.deltaY;
            for( let g of this.graphs ) {
                const rect = g.canvas.getBoundingClientRect();
                if( event.clientY >= rect.top && event.clientY <= rect.bottom ) {

                    let f = ( wd < 0 ) ? 0.9 : 1.0/0.9;

                    let t = g.chart.options.scales.yAxes[0].ticks;
                    if( t.min === undefined ) 
                        t.min = g.chart.scales["y-axis-0"].min;
                    if( t.max === undefined ) 
                        t.max = g.chart.scales["y-axis-0"].max;

                    let d = t.max - t.min;
                    d = d - (d * f);
                    t.max -= d * 0.5;
                    t.min += d * 0.5;

                    if( !g.yaxisLock ) {
                        g.yaxisLock = 2;
                        this.updateScaleLockState(g, true);
                    }

                    g.chart.options.scales.yAxes[0].ticks.removeEdgeTicks = true;

                    g.chart.update();
                    break;
                }
            }
        }
    }


    // --------------------------------------------------------------------------------------
    // Dynamic entity adding
    // --------------------------------------------------------------------------------------

    matchWildcardPattern(s)
    {
        s = s.replace(new RegExp('[.\\\\+*?\\[\\^\\]$(){}=!<>|:\\-]', 'g'), '\\$&');
        s = s.replace(/\\\*/g, '.*')
        return new RegExp('^'+s+'$', 'i');
    }

    addEntitySelected(event)
    {
        if( this.state.loading ) return;

        let ii = event.target ? ( event.target.id == 'b8_0' ) ? 0 : 1 : -1;
        if( ii < 0 ) return;

        const entity_id = this.ui.inputField[ii]?.value;

        for( let i of this.ui.inputField ) if( i ) i.value = "";

        // Single entity or wildcard ?
        if( entity_id.indexOf('*') >= 0 ) {

            const datalist = this._this.querySelector(isMobile ? `#es_${ii}` : `#b6_${this.cid}`);
            if( !datalist ) return;

            // Convert wildcard to regex
            const regex = this.matchWildcardPattern(entity_id);

            for( let e of Array.from(datalist.children) ) {
                const entity_id = e.innerText;
                if( regex.test(entity_id) ) {
                    if( this._hass.states[entity_id] == undefined ) continue;
                    this.addDynamicGraph(entity_id);
                    this.pconfig.entities.push(entity_id);
                }
            }

        } else {

            if( this._hass.states[entity_id] == undefined ) return;

            this.addDynamicGraph(entity_id);

            this.pconfig.entities.push(entity_id);

        }

        this.updateHistoryWithClearCache();

        this.writeLocalState();
    }

    removeAllEntities()
    {
        this.menuSetVisibility(0, false);
        this.menuSetVisibility(1, false);

        if( !confirm(i18n('ui.popup.remove_all')) ) return;

        let a = 0;
        for( a = 0; a < this.graphs.length; a++ ) 
            if( this.graphs[a].id >= this.firstDynamicId ) break;

        for( let i = a; i < this.graphs.length; i++ )
            this.graphs[i].canvas.parentNode.remove();

        this.graphs.splice(a);
        this.pconfig.entities = [];

        this.writeLocalState();
    }


    // --------------------------------------------------------------------------------------
    // Adding and removing graphs from the view
    // --------------------------------------------------------------------------------------

    getDomainForEntity(entity)
    {
        return entity.substr(0, entity.indexOf("."));
    }

    getDeviceClass(entity)
    {
        return this._hass.states[entity]?.attributes?.device_class;
    }

    getUnitOfMeasure(entity, manualUnit)
    {
        return ( manualUnit === undefined ) ? this._hass.states[entity]?.attributes?.unit_of_measurement : manualUnit;
    }

    getStateClass(entity)
    {
        return this._hass.states[entity]?.attributes?.state_class;
    }

    getEntityOptions(entity)
    {
        let c = this.pconfig.entityOptions?.[entity];
        if( !c ) {
            const dc = this.getDeviceClass(entity);
            c = dc ? this.pconfig.entityOptions?.[dc] : undefined;
            if( !c ) {
                const dm = this.getDomainForEntity(entity);
                c = dm ? this.pconfig.entityOptions?.[dm] : undefined;
            }
        }

        return c ?? undefined;
    }

    calcGraphHeight(type, n, h)
    {
        switch( type ) {
            case 'line': return ( h ? h : this.pconfig.lineGraphHeight );
            case 'bar':  return ( h ? h : this.pconfig.barGraphHeight ) + 24;
            default:
                const m = ( this.pconfig.tooltipSize == 'full' ) ? 130 : ( this.pconfig.tooltipSize == 'slim' ) ? 90 : 115;
                return Math.max(34 + n * this.pconfig.timelineBarSpacing, m);
        }
    }

    removeGraph(event)
    {
        const id = event.target.id.substr(event.target.id.indexOf("-") + 1);

        for( let i = 0; i < this.graphs.length; i++ ) {
            if( this.graphs[i].id == id ) {
                this.graphs[i].canvas.parentNode.remove();
                for( let e of this.graphs[i].entities ) {
                    const j = this.pconfig.entities.indexOf(e.entity);
                    if( j >= 0 ) this.pconfig.entities.splice(j, 1);
                }
                this.graphs.splice(i, 1);
                break;
            }
        }

        this.updateHistoryWithClearCache();

        this.writeLocalState();
    }

    addFixedGraph(g)
    {
        // Add fixed graphs from YAML
        if( g.graph.type == 'line' || g.graph.type == 'bar' ) {

            let entities = [];
            for( let d of g.graph.entities ) {
                const dc = this.getNextDefaultColor();
                const color = d.color ?? dc.color;
                let fill = d.fill ?? (d.color ? 'rgba(0,0,0,0)' : dc.fill);
                if( g.graph.type == 'bar' ) fill = color;
                entities.push({ ...d, 'color' : color, 'fill' : fill }); 
            }

            this.addGraphToCanvas(g.id, g.graph.type, entities, g.graph.options);

        } else {

            this.addGraphToCanvas(g.id, g.graph.type, g.graph.entities, g.graph.options);

        }

        // For bar graphs, connect the interval selector dropdown listener
        if( g.graph.type == 'bar' ) {
            this._this.querySelector(`#bd-${g.id}`)?.addEventListener('change', this.selectBarInterval.bind(this));
        }

        // For line and bar graphs connect the scale lock button listener
        if( g.graph.type == 'line' || g.graph.type == 'bar' ) {
            this._this.querySelector(`#ca-${g.id}`)?.addEventListener('click', this.scaleLockClicked.bind(this));
        }
    }

    addDynamicGraph(entity_id)
    {
        // Add dynamic entity

        if( this._hass.states[entity_id] == undefined ) return;

        var entityOptions = this.getEntityOptions(entity_id);

        const uom = this.getUnitOfMeasure(entity_id);
        const sc = this.getStateClass(entity_id);
        const type = entityOptions?.type ? entityOptions.type : ( sc === 'total_increasing' ) ? 'bar' : ( uom == undefined && sc !== 'measurement' ) ? 'timeline' : 'line';

        let entities = [{ "entity": entity_id, "color": "#000000", "fill": "#00000000", "process": entityOptions?.process }];

        // Get the options for line and arrow graphs (use per device_class options if available, otherwise use defaults)
        if( type == 'line' || type == 'arrowline' || type == 'bar' ) {

            if( entityOptions?.color ) {
                entities[0].color = entityOptions?.color;
                entities[0].fill = entityOptions?.fill ?? 'rgba(0,0,0,0)';
            } else {
                const c = this.getNextDefaultColor();
                entities[0].color = c.color;
                entities[0].fill = entityOptions?.fill ?? c.fill;
            }

            entities[0].dashMode = entityOptions?.dashMode;
            entities[0].width = entityOptions?.width;
            entities[0].lineMode = entityOptions?.lineMode;
            entities[0].scale = entityOptions?.scale;
            entities[0].hidden = entityOptions?.hidden;
            entities[0].netBars = entityOptions?.netBars;

            if( type == 'bar' ) {
                entities[0].fill = entities[0].color;
                entities[0].lineMode = entityOptions?.lineMode ?? 'lines';
            }

        }

        const last = this.graphs.length - 1;

        // Add to an existing timeline graph and compatible line graph if possible
        let combine = last >= 0 && 
                      type != 'bar' &&
                      this.graphs[last].type === type &&
                      ( type == 'timeline' || this.pconfig.combineSameUnits && this.getUnitOfMeasure(entity_id) == this.getUnitOfMeasure(this.graphs[last].entities[0].entity) );

        if( combine ) {

            // Add the new entity to the previous ones
            entities = this.graphs[this.graphs.length-1].entities.concat(entities);

            // Delete the old graph, will be regenerated below including the new entity
            this.graphs[this.graphs.length-1].canvas.parentNode.remove();
            this.graphs.length--;

        }

        const h = this.calcGraphHeight(type, entities.length, entityOptions?.height);

        let html = this.graphHtml(this.g_id, type, h, ( type == 'bar' && !this.ui.hideInterval ) ? (this.parseIntervalConfig(entityOptions?.interval) ?? 1) : null, true);
        if( html === null ) {
        html = '';
        html += `<div style='height:${h}px'>`;
        html += `<canvas id="graph${this.g_id}" height="${h}px" style='touch-action:pan-y'></canvas>`;
        html += `<button id='bc-${this.g_id}' style="position:absolute;right:20px;margin-top:${-h+5}px;color:var(--primary-text-color);background-color:${this.pconfig.closeButtonColor};border:0px solid black;">×</button>`;
        if( type == 'bar' && !this.ui.hideInterval ) 
            html += this.createIntervalSelectorHtml(this.g_id, h, this.parseIntervalConfig(entityOptions?.interval), this.ui.optionStyle);
        if( type == 'line' || type == 'bar' )
            html += this.createScaleLockIconHtml(this.g_id, h);
        html += `</div>`;
        }

        let e = document.createElement('div');
        if( this.pconfig.modernStyle ) e.style.marginTop = '12px';
        e.innerHTML = html;

        let gl = this._this.querySelector('#graphlist');
        gl.appendChild(e);

        // For bar graphs, connect the interval selector dropdown listener
        if( type == 'bar' && !this.ui.hideInterval )
            this._this.querySelector(`#bd-${this.g_id}`).addEventListener('change', this.selectBarInterval.bind(this));

        // For line and bar graphs connect the scale lock button listener
        if( type == 'line' || type == 'bar' )
            this._this.querySelector(`#ca-${this.g_id}`)?.addEventListener('click', this.scaleLockClicked.bind(this));

        // Connect the close button event listener
        this._this.querySelector(`#bc-${this.g_id}`).addEventListener('click', this.removeGraph.bind(this));

        // Create the graph
        this.addGraphToCanvas(this.g_id++, type, entities, entityOptions);
    }

    addGraphToCanvas(gid, type, entities, config)
    {
        const canvas = this._this.querySelector(`#graph${gid}`);

        let datasets = [];
        for( let d of entities ) {
            datasets.push({
                "name": ( d.name === undefined ) ? this._hass.states[d.entity]?.attributes?.friendly_name : d.name,
                "bColor": parseColor(d.color),
                "fillColor": parseColor(d.fill), 
                "dashMode": d.dashMode,
                "mode": d.lineMode || this.pconfig.defaultLineMode, 
                "width": d.width || this.pconfig.defaultLineWidth,
                "unit": this.getUnitOfMeasure(d.entity, d.unit),
                "domain": this.getDomainForEntity(d.entity),
                "device_class": this.getDeviceClass(d.entity),
                "hidden": d.hidden,
                "gradientFill": type == 'line' && ( d.gradient ?? defaultColors.some(c => c.fill === d.fill) ),
                "entity_id" : d.entity
            });
        }

        const chart = this.newGraph(canvas, type, datasets, config);

        const h = this.calcGraphHeight(type, entities.length, config?.height);

        const interval = this.parseIntervalConfig(config?.interval) ?? 1;

        const g = { "id": gid, "type": type, "canvas": canvas, "graphHeight": h, "chart": chart , "entities": entities, "interval": interval };

        this.graphs.push(g);

        const chipMin = this._this.querySelector(`#hmn-${gid}`);
        const chipMax = this._this.querySelector(`#hmx-${gid}`);
        const chipStats = this._this.querySelector(`#hst-${gid}`);
        const chipCompare = this._this.querySelector(`#hcp-${gid}`);
        const strip = this._this.querySelector(`#hss-${gid}`);
        if( ( chipMin || chipStats || chipCompare ) && ( type == 'line' || type == 'bar' || type == 'timeline' ) ) {
            const key = `${this.id}:${entities.map(e => e.entity).join(',')}`;
            chart.minMax = createMinMax(this, chipMin, chipMax, key, () => chart.draw(), { chipStats, strip, chipCompare });
        }
        if( this.widget ) {
            if( this.widget.show.extremas && ( type == 'line' || type == 'bar' ) ) {
                chart.minMax = createMinMax(this, null, null, `widget:${gid}`, () => chart.draw());
                chart.minMax.showMin = chart.minMax.showMax = true;
            }
            canvas.addEventListener('click', () => widgetTap(this));
            if( this.widget.spark ) applySparkline(chart); else applyWidgetLook(chart, type);
            if( this.widget.nav ) setTimeout(() => startNavigator(this, g), 0);
            if( this.widget.show.pulse !== false ) setTimeout(() => startPulse(this, g), 0);
        }
        const chipHeat = this._this.querySelector(`#hhm-${gid}`);
        chipHeat?.addEventListener('click', () => toggleHeatmap(this, g, chipHeat));

        canvas.addEventListener('dblclick', (e) => { if( this.state.zoomStack.length ) { e.preventDefault(); this.zoomBack(); } });

        canvas.addEventListener('pointerdown', this.pointerDown.bind(this));
        canvas.addEventListener('pointermove', this.pointerMove.bind(this));
        canvas.addEventListener('pointerup', this.pointerUp.bind(this));
        canvas.addEventListener('pointercancel', this.pointerCancel.bind(this));

        if( type == 'line' || type == 'bar' )
            this.updateScaleLockState(g, false);
    }


    // --------------------------------------------------------------------------------------
    // HTML generation
    // --------------------------------------------------------------------------------------

    addUIHtml(timeline, selector, bgcol, optionStyle, inputStyle, invertZoom, i)
    {
        if( this.pconfig.modernStyle ) return this.addUIHtmlModern(timeline, selector, bgcol, inputStyle, invertZoom, i);

        let html = '';

        if( (timeline || selector) && (this.ui.stickyTools & (1<<i)) ) {
            const threshold = i ? 'bottom:0px' : 'top:var(--header-height)';
            html = `<div style="position:sticky;${threshold};padding-top:${this.ui.hideHeader ? 0 : 15}px;padding-bottom:10px;margin-top:-${this.ui.hideHeader ? 0 : 15}px;z-index:1;background-color:var(--card-background-color);line-height:0px;">`;
        }

        if( timeline || selector ) html += `<div style="margin-left:0px;width:100%;min-height:30px;text-align:center;display:block;line-height:normal;">`;

        const eh = `<a id="eh_${i}" href="#" style="display:block;padding:5px 5px;text-decoration:none;color:inherit"></a>`;

        if( timeline ) html += `
            <div id="dl_${i}" style="background-color:${bgcol};float:left;margin-left:10px;display:inline-block;padding-left:10px;padding-right:10px;">
                <button id="b1_${i}" style="margin:0px;border:0px solid black;color:inherit;background-color:#00000000;height:30px"><</button>
                <button id="bx_${i}" style="margin:0px;border:0px solid black;color:inherit;background-color:#00000000;height:30px">-</button>
                <button id="b2_${i}" style="margin:0px;border:0px solid black;color:inherit;background-color:#00000000;height:30px">></button>
            </div>`;

        if( selector && isMobile ) html += `
            <div id='sl_${i}' style="background-color:${bgcol};display:none;padding-left:10px;padding-right:10px;">
                <input id="b7_${i}" ${inputStyle} autoComplete="on"/>
                <div id="es_${i}" style="display:none;position:absolute;text-align:left;min-width:260px;max-height:150px;overflow:auto;border:1px solid #444;z-index:1;color:var(--primary-text-color);background-color:var(--card-background-color)"></div>
                <button id="b8_${i}" style="border:0px solid black;color:inherit;background-color:#00000000;height:34px;margin-left:5px;">+</button>
                <button id="bo_${i}" style="border:0px solid black;color:inherit;background-color:#00000000;height:30px;margin-left:1px;margin-right:0px;"><svg width="18" height="18" viewBox="0 0 24 24" style="vertical-align:middle;"><path fill="var(--primary-text-color)" d="M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z" /></svg></button>
                <div id="eo_${i}" style="display:none;position:absolute;text-align:left;min-width:150px;overflow:auto;border:1px solid #ddd;box-shadow:0px 8px 16px 0px rgba(0,0,0,0.2);z-index:1;color:var(--primary-text-color);background-color:var(--card-background-color)">
                    <a id="ef_${i}" href="#" style="display:block;padding:5px 5px;text-decoration:none;color:inherit"></a>
                    ${this.statistics.enabled ? eh : ''}
                    <a id="eg_${i}" href="#" style="display:block;padding:5px 5px;text-decoration:none;color:inherit"></a>
                    <a id="ei_${i}" href="#" style="display:block;padding:5px 5px;text-decoration:none;color:inherit"></a>
                </div>
            </div>`;

        if( selector && !isMobile ) html += `
            <div id='sl_${i}' style="background-color:${bgcol};display:none;padding-left:10px;padding-right:10px;">
                <input id="b7_${i}" ${inputStyle} autoComplete="on" list="b6_${this.cid}" placeholder="Type to search for an entity to add"/>
                <button id="b8_${i}" style="border:0px solid black;color:inherit;background-color:#00000000;height:34px;margin-left:5px;">+</button>
                <button id="bo_${i}" style="border:0px solid black;color:inherit;background-color:#00000000;height:30px;margin-left:1px;margin-right:0px;"><svg width="18" height="18" viewBox="0 0 24 24" style="vertical-align:middle;"><path fill="var(--primary-text-color)" d="M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z" /></svg></button>
                <div id="eo_${i}" style="display:none;position:absolute;text-align:left;min-width:150px;overflow:auto;border:1px solid #ddd;box-shadow:0px 8px 16px 0px rgba(0,0,0,0.2);z-index:1;color:var(--primary-text-color);background-color:var(--card-background-color)">
                    <a id="ef_${i}" href="#" style="display:block;padding:5px 5px;text-decoration:none;color:inherit"></a>
                    ${this.statistics.enabled ? eh : ''}
                    <a id="eg_${i}" href="#" style="display:block;padding:5px 5px;text-decoration:none;color:inherit"></a>
                    <a id="ei_${i}" href="#" style="display:block;padding:5px 5px;text-decoration:none;color:inherit"></a>
                </div>
            </div>`;

        if( timeline ) html += `
            <div id="dr_${i}" style="background-color:${bgcol};float:right;margin-right:10px;display:inline-block;padding-left:10px;padding-right:10px;">
                <button id="bz_${i}" style="margin:0px;border:0px solid black;color:inherit;background-color:#00000000"><svg width="24" height="24" viewBox="0 0 24 24" style="vertical-align:middle;"><path fill="var(--primary-text-color)" d="M15.5,14L20.5,19L19,20.5L14,15.5V14.71L13.73,14.43C12.59,15.41 11.11,16 9.5,16A6.5,6.5 0 0,1 3,9.5A6.5,6.5 0 0,1 9.5,3A6.5,6.5 0 0,1 16,9.5C16,11.11 15.41,12.59 14.43,13.73L14.71,14H15.5M9.5,14C12,14 14,12 14,9.5C14,7 12,5 9.5,5C7,5 5,7 5,9.5C5,12 7,14 9.5,14M12,10H10V12H9V10H7V9H9V7H10V9H12V10Z" /></svg></button>
                <button id="b${invertZoom ? 5 : 4}_${i}" style="margin:0px;border:0px solid black;color:inherit;background-color:#00000000;height:30px">-</button>
                <select id="by_${i}" style="margin:0px;border:0px solid black;color:inherit;background-color:#00000000;height:30px;max-width:83px">
                    <option value="0" ${optionStyle} hidden></option>
                    <option value="1" ${optionStyle}></option>
                    <option value="2" ${optionStyle}></option>
                    <option value="3" ${optionStyle} hidden></option>
                    <option value="4" ${optionStyle} hidden></option>
                    <option value="5" ${optionStyle} hidden></option>
                    <option value="6" ${optionStyle}></option>
                    <option value="7" ${optionStyle} hidden></option>
                    <option value="8" ${optionStyle} hidden></option>
                    <option value="9" ${optionStyle} hidden></option>
                    <option value="10" ${optionStyle} hidden></option>
                    <option value="11" ${optionStyle} hidden></option>
                    <option value="12" ${optionStyle}></option>
                    <option value="24" ${optionStyle}></option>
                    <option value="48" ${optionStyle}></option>
                    <option value="72" ${optionStyle}></option>
                    <option value="96" ${optionStyle} hidden></option>
                    <option value="120" ${optionStyle} hidden></option>
                    <option value="144" ${optionStyle} hidden></option>
                    <option value="168" ${optionStyle}></option>
                    <option value="336" ${optionStyle}></option>
                    <option value="504" ${optionStyle}></option>
                    <option value="720" ${optionStyle}></option>
                    <option value="2184" ${optionStyle}></option>
                    <option value="4368" ${optionStyle}></option>
                    <option value="8760" ${optionStyle}></option>
                </select>
                <button id="b${invertZoom ? 4 : 5}_${i}" style="margin:0px;border:0px solid black;color:inherit;background-color:#00000000;height:30px">+</button>
            </div>`;

        if( timeline || selector ) html += `</div>`;

        html += `<div id='rf_${i}' style="margin-left:0px;margin-top:10px;margin-bottom:0px;width:100%;text-align:center;display:none;line-height:normal;"></div>`;

        if( (timeline || selector) && (this.ui.stickyTools & (1<<i)) ) html += `</div>`;

        return html;
    }

    addUIHtmlModern(timeline, selector, bgcol, inputStyle, invertZoom, i)
    {
        if( !timeline && !selector ) return `<div id='rf_${i}' style="display:none"></div>`;

        const sticky = this.ui.stickyTools & (1<<i);
        const groupStyle = this.ui.customButtonColor ? `style="background:${bgcol}"` : '';

        let html = '';

        if( sticky ) {
            const threshold = i ? 'bottom:0px' : 'top:var(--header-height)';
            html += `<div style="position:sticky;${threshold};padding-top:${this.ui.hideHeader ? 8 : 15}px;padding-bottom:10px;margin-top:-${this.ui.hideHeader ? 0 : 15}px;z-index:2;background-color:var(--card-background-color, var(--ha-card-background));">`;
        }

        html += `<div class="hec-bar" style="${i ? 'margin-top:4px' : 'margin-top:4px;margin-bottom:4px'}">`;

        if( timeline ) html += `
            <div id="dl_${i}" class="hec-group" ${groupStyle}>
                <button id="b1_${i}" class="hec-icon" aria-label="Previous">${svgString(ICONS.left)}</button>
                <button id="bx_${i}" class="hec-date">-</button>
                <button id="b2_${i}" class="hec-icon" aria-label="Next">${svgString(ICONS.right)}</button>
            </div>`;

        if( selector ) {
            const eh = `<a id="eh_${i}" href="#"></a>`;
            const input = isMobile ?
                `<input id="b7_${i}" class="hec-input" ${inputStyle} autoComplete="on" placeholder="${i18n('ui.label.type_to_search')}"/>
                 <div id="es_${i}" style="display:none;position:absolute;top:100%;text-align:left;min-width:260px;max-height:150px;overflow:auto;border-radius:12px;box-shadow:0 4px 16px rgba(0,0,0,0.2);z-index:3;color:var(--primary-text-color);background-color:var(--card-background-color)"></div>` :
                `<input id="b7_${i}" class="hec-input" ${inputStyle} autoComplete="on" list="b6_${this.cid}" placeholder="${i18n('ui.label.type_to_search')}"/>`;
            html += `
            <div id="sl_${i}" class="hec-selector" ${groupStyle}>
                ${input}
                <button id="b8_${i}" class="hec-icon" aria-label="Add">${svgString(ICONS.plus)}</button>
                <button id="bo_${i}" class="hec-icon" aria-label="Menu">${svgString(ICONS.menu)}</button>
                <div id="eo_${i}" class="hec-menu" style="display:none">
                    <a id="ef_${i}" href="#"></a>
                    ${this.statistics.enabled ? eh : ''}
                    <a id="ej_${i}" href="#"></a>
                    <a id="eg_${i}" href="#"></a>
                    <a id="ei_${i}" href="#"></a>
                </div>
            </div>`;
        }

        if( timeline ) html += `
            <div id="dr_${i}" class="hec-group" ${groupStyle}>
                ${this.widget ? '' : `<button id="bs_${i}" class="hec-icon" aria-expanded="false" aria-label="${this.settingsLabel()}" title="${this.settingsLabel()}">${svgString(ICONS.tune)}</button>`}
                <button id="bu_${i}" class="hec-icon" aria-label="${i18n('ui.tools.zoom_back')}" title="${i18n('ui.tools.zoom_back')}" hidden>${svgString(ICONS.back)}</button>
                <button id="bz_${i}" class="hec-icon" aria-label="Zoom" aria-pressed="false" title="${i18n('ui.tools.zoom_area')}">${svgString(ICONS.zoom)}</button>
                <button id="b${invertZoom ? 5 : 4}_${i}" class="hec-icon" aria-label="Zoom out">${svgString(ICONS.minus)}</button>
                <select id="by_${i}" class="hec-select">
                    ${[0,1,2,3,4,5,6,7,8,9,10,11,12,24,48,72,96,120,144,168,336,504,720,2184,4368,8760].map(v => `<option value="${v}" ${[0,3,4,5,7,8,9,10,11,96,120,144].includes(v) ? 'hidden' : ''}></option>`).join('')}
                </select>
                <button id="b${invertZoom ? 4 : 5}_${i}" class="hec-icon" aria-label="Zoom in">${svgString(ICONS.plus)}</button>
            </div>`;

        html += `</div>`;
        html += `<div id='rf_${i}' style="display:none"></div>`;

        if( sticky ) html += `</div>`;

        return html;
    }

    settingsLabel()
    {
        return ( i18n('ui.tools.look') === 'Aspetto' ) ? 'Impostazioni' : 'Settings';
    }

    graphHtml(gid, type, h, intervalSel, closable)
    {
        if( !this.pconfig.modernStyle ) return null;

        let html = '';
        const numeric = ( type == 'line' || type == 'bar' );
        const tstats = ( type == 'timeline' ) && this.pconfig.rangeStatsEnabled;
        const chips = ( numeric && ( this.pconfig.minMaxEnabled || this.pconfig.rangeStatsEnabled || this.pconfig.compareEnabled || this.pconfig.heatmapEnabled ) ) || tstats;
        const intervalHtml = ( intervalSel === null ) ? '' : `<select id='bd-${gid}' class="hec-interval" style="${chips ? '' : `position:absolute;right:${closable ? 36 : 4}px;top:0px;`}width:${this.ui.wideInterval ? 100 : 84}px">
                    <option value="0" ${(intervalSel == 0) ? 'selected' : ''}>${i18n('ui.interval._10m')}</option>
                    <option value="1" ${(intervalSel == 1) ? 'selected' : ''}>${i18n('ui.interval.hourly')}</option>
                    <option value="2" ${(intervalSel == 2) ? 'selected' : ''}>${i18n('ui.interval.daily')}</option>
                    <option value="3" ${(intervalSel == 3) ? 'selected' : ''}>${i18n('ui.interval.monthly')}</option>
                    <option value="4" ${(intervalSel == 4) ? 'selected' : ''}>${i18n('ui.interval.rawline')}</option>
                </select>`;
        if( chips )
            html += tstats ? chipsHtml(gid, { minmax: false, stats: true, compare: false }) :
                    chipsHtml(gid, { minmax: this.pconfig.minMaxEnabled, stats: this.pconfig.rangeStatsEnabled, compare: this.pconfig.compareEnabled, heat: this.pconfig.heatmapEnabled, extra: intervalHtml });
        html += `<div style="height:${h}px;position:relative">`;
        html += `<canvas id="graph${gid}" height="${h}px" style="touch-action:pan-y"></canvas>`;
        if( numeric ) html += `<button id='ca-${gid}' style="position:absolute;left:10px;top:0px;background:none;opacity:1.0;border:0px solid black;padding:4px;cursor:pointer"><svg style='display:none' width="16" height="16" viewBox="0 0 24 24"><path fill="var(--secondary-text-color)" d="${ICONS.lock}" /></svg></button>`;
        let right = 4;
        if( closable ) {
            html += `<button id='bc-${gid}' class="hec-close" style="position:absolute;right:${right}px;top:0px" aria-label="Remove">${svgString(ICONS.close, 18)}</button>`;
            right += 32;
        }
        if( !chips ) html += intervalHtml;
        html += `</div>`;
        return html;
    }

    insertUIHtmlText(i)
    {
        let ef = this._this.querySelector(`#ef_${i}`); if( ef ) ef.innerHTML = i18n('ui.menu.export_csv');
        let eh = this._this.querySelector(`#eh_${i}`); if( eh ) eh.innerHTML = i18n('ui.menu.export_stats');
        let ej = this._this.querySelector(`#ej_${i}`); if( ej ) ej.innerHTML = i18n('ui.tools.export_png');
        let eg = this._this.querySelector(`#eg_${i}`); if( eg ) eg.innerHTML = i18n('ui.menu.remove_all');
        let ei = this._this.querySelector(`#ei_${i}`); if( ei ) ei.innerHTML = infoPanelEnabled ? i18n('ui.menu.disable_panel') : i18n('ui.menu.enable_panel');
        let by = this._this.querySelector(`#by_${i}`); 
        if( by ) {
            by.children[0].innerHTML = i18n('ui.ranges.l_hour');
            by.children[1].innerHTML = i18n('ui.ranges.hour');
            by.children[2].innerHTML = i18n('ui.ranges.n_hours', 2);
            by.children[3].innerHTML = i18n('ui.ranges.n_hours', 3);
            by.children[4].innerHTML = i18n('ui.ranges.n_hours', 4);
            by.children[5].innerHTML = i18n('ui.ranges.n_hours', 5);
            by.children[6].innerHTML = i18n('ui.ranges.n_hours', 6);
            by.children[7].innerHTML = i18n('ui.ranges.n_hours', 7);
            by.children[8].innerHTML = i18n('ui.ranges.n_hours', 8);
            by.children[9].innerHTML = i18n('ui.ranges.n_hours', 9);
            by.children[10].innerHTML = i18n('ui.ranges.n_hours', 10);
            by.children[11].innerHTML = i18n('ui.ranges.n_hours', 11);
            by.children[12].innerHTML = i18n('ui.ranges.n_hours', 12);
            by.children[13].innerHTML = i18n('ui.ranges.day');
            by.children[14].innerHTML = i18n('ui.ranges.n_days', 2);
            by.children[15].innerHTML = i18n('ui.ranges.n_days', 3);
            by.children[16].innerHTML = i18n('ui.ranges.n_days', 4);
            by.children[17].innerHTML = i18n('ui.ranges.n_days', 5);
            by.children[18].innerHTML = i18n('ui.ranges.n_days', 6);
            by.children[19].innerHTML = i18n('ui.ranges.week');
            by.children[20].innerHTML = i18n('ui.ranges.n_weeks', 2);
            by.children[21].innerHTML = i18n('ui.ranges.n_weeks', 3);
            by.children[22].innerHTML = i18n('ui.ranges.month');
            by.children[23].innerHTML = i18n('ui.ranges.n_months', 3);
            by.children[24].innerHTML = i18n('ui.ranges.n_months', 6);
            by.children[25].innerHTML = i18n('ui.ranges.year');
            if( this.pconfig.quickRanges !== false && !by.querySelector('optgroup') ) {
                const og = document.createElement('optgroup');
                og.label = i18n('ui.tools.quick');
                for( const k of ['today', 'yesterday', 'this_week', 'this_month'] ) {
                    const o = document.createElement('option');
                    o.value = { today: 'p_today', yesterday: 'p_yesterday', this_week: 'p_week', this_month: 'p_month' }[k];
                    o.textContent = i18n(`ui.tools.${k}`);
                    og.appendChild(o);
                }
                by.appendChild(og);
            }
        }
    }

    resize()
    {
        if( this.dead ) return;
        const w = this._this.querySelector('#maincard').clientWidth;

        if( Math.abs(this.lastWidth - w) > 2 ) {
            const tickChanged = this.computeTickDensity(w) != this.computeTickDensity(this.lastWidth);
            this.lastWidth = w;
            for( let g of this.graphs ) g.chart.resize(undefined, g.graphHeight);
            if( tickChanged ) this.setStepSize(true);
        }        

        this.resizeSelector();
    }

    adjustSelectorPosition(reflow, i)
    {
        const rfdiv = this._this.querySelector(`#rf_${i}`);
        const selector = this._this.querySelector(`#sl_${i}`);

        selector.style.display = 'inline-block';

        const isReflown = rfdiv.style.display !== 'none';

        if( !reflow && isReflown ) {
            rfdiv.style.display = 'none';     
            const anchor = this._this.querySelector(`#dl_${i}`);
            anchor.after(selector);
        } else if( reflow && !isReflown ) {
            rfdiv.style.display = 'block';
            rfdiv.appendChild(selector);
        }
    }

    resizeSelector()
    {
        if( this.pconfig.modernStyle ) return;

        const button_size = 120;
        const min_selector_size = 220;
        const max_selector_size = 500;

        const w = this._this.querySelector('#maincard').clientWidth;

        for( let i = 0; i < 2; ++i ) {
            const input = this._this.querySelector(`#b7_${i}`);
            if( input ) {
                let xw = w - button_size - (this._this.querySelector(`#dl_${i}`)?.clientWidth ?? 0) - (this._this.querySelector(`#dr_${i}`)?.clientWidth ?? 0);
                const reflow = ( xw < min_selector_size && this._this.querySelector(`#dl_${i}`) != null );
                this.adjustSelectorPosition(reflow, i);
                if( !reflow ) {
                    xw = Math.min(xw, max_selector_size);
                    input.style.width = xw + "px";
                } else
                    input.style.width = (w - 108) + "px";
            }
        }
    }

    createContent()
    {
        // Initialize the content if it's not there yet.
        if( !this.contentValid ) {

            this.contentValid = true;

            for( let i = 0; i < 2; i++ )
                this.insertUIHtmlText(i);

            let bgcol = getComputedStyle(this._this.querySelector('#maincard')).backgroundColor.match(/^rgb\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/i);

            this.ui.darkMode = (this._hass.selectedTheme && this._hass.selectedTheme.dark) || (this._hass.themes && this._hass.themes.darkMode);
            this.ui.darkMode |= bgcol && bgcol.length == 4 && (((+bgcol[1]) + (+bgcol[2]) + (+bgcol[3])) / 3 <= 100);
            if( (this._this.cfg ?? this._this.config).uimode ) {
                if( (this._this.cfg ?? this._this.config).uimode === 'dark' ) this.ui.darkMode = true; else
                if( (this._this.cfg ?? this._this.config).uimode === 'light' ) this.ui.darkMode = false;
            }

            if( this.pconfig.modernStyle ) {
                this.stateColors = { ...stateColors, ...modernStateColors };
                this.stateColorsDark = { ...stateColorsDark, ...modernStateColorsDark };
            }

            this.pconfig.graphLabelColor = parseColor((this._this.cfg ?? this._this.config).uiColors?.labels ?? (this.ui.darkMode ? '#9b9b9b' : '#333'));
            this.pconfig.graphGridColor  = parseColor((this._this.cfg ?? this._this.config).uiColors?.gridlines ?? (this.ui.darkMode ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.1)"));
            this.pconfig.cursorLineColor = parseColor((this._this.cfg ?? this._this.config).uiColors?.cursorline ?? this.pconfig.graphGridColor);

            this.pconfig.nextDefaultColor = 0;

            this.graphs = [];

            // Add fixed YAML defined graphs
            for( let g of this.pconfig.graphConfig ) this.addFixedGraph(g);

            this.resizeSelector();

            /// 
            for( let i = 0; i < 2; i++ ) {

                this._this.querySelector(`#b1_${i}`)?.addEventListener('click', this.subDay.bind(this), false);
                this._this.querySelector(`#b2_${i}`)?.addEventListener('click', this.addDay.bind(this), false);
                this._this.querySelector(`#b4_${i}`)?.addEventListener('click', this.decZoom.bind(this), false);
                this._this.querySelector(`#b5_${i}`)?.addEventListener('click', this.incZoom.bind(this), false);
                this._this.querySelector(`#b8_${i}`)?.addEventListener('click', this.addEntitySelected.bind(this));
                this._this.querySelector(`#bx_${i}`)?.addEventListener('click', this.todayNoReset.bind(this), false);
                this._this.querySelector(`#bx_${i}`)?.addEventListener('dblclick', this.todayReset.bind(this), false);
                this._this.querySelector(`#by_${i}`)?.addEventListener('change', this.timeRangeSelected.bind(this));
                this._this.querySelector(`#bz_${i}`)?.addEventListener('click', this.toggleZoom.bind(this), false);
                this._this.querySelector(`#bu_${i}`)?.addEventListener('click', this.zoomBack.bind(this), false);
                this._this.querySelector(`#ef_${i}`)?.addEventListener('click', this.exportFile.bind(this), false);
                this._this.querySelector(`#ej_${i}`)?.addEventListener('click', (e) => { e.preventDefault(); this.exportImage(); }, false);
                this._this.querySelector(`#eh_${i}`)?.addEventListener('click', this.exportStatistics.bind(this), false);
                this._this.querySelector(`#eg_${i}`)?.addEventListener('click', this.removeAllEntities.bind(this), false);
                this._this.querySelector(`#ei_${i}`)?.addEventListener('click', this.toggleInfoPanel.bind(this), false);
                this._this.querySelector(`#bo_${i}`)?.addEventListener('click', this.menuClicked.bind(this), false);

                if( isMobile ) {
                    this._this.querySelector(`#b7_${i}`)?.addEventListener('focusin', this.entitySelectorFocus.bind(this), true);
                    this._this.querySelector(`#b7_${i}`)?.addEventListener('keyup', this.entitySelectorEntered.bind(this), true);
                }

                this.ui.dateSelector[i] = this._this.querySelector(`#bx_${i}`);
                this.ui.rangeSelector[i] = this._this.querySelector(`#by_${i}`);
                this.ui.zoomButton[i] = this._this.querySelector(`#bz_${i}`);

            }

            if( !isMobile ) 
                this._this.querySelector('#maincard').addEventListener('wheel', this.wheelScrolled.bind(this), { passive: false }); 

            this.readLocalState();

            this.pconfig.nextDefaultColor = 0;
            
            // Add dynamically added graphs
            if( this.pconfig.entities ) {
                for( let e of this.pconfig.entities ) this.addDynamicGraph(e);
            } else
                this.pconfig.entities = [];

            this.setTimeRangeFromString(String(this.pconfig.defaultTimeRange));

            this.today(false);

            // Register observer to resize the graphs whenever the maincard dimensions change
            let ro = new ResizeObserver(entries => { this.resize(); });
            ro.observe(this._this.querySelector('#maincard'));
            this.hecRo = ro;

            // Update the info panel config in the browser local storage to sync with the YAML
            this.writeInfoPanelConfig();

            // Set auto refresh interval, if any
            if( this.pconfig.refreshInterval )
                this.refreshTimer = setInterval(this.refresh.bind(this), this.pconfig.refreshInterval * 1000);

            // Settings button of the card
            this._this.hecWireSettings?.(this);

        }
    }

    refresh()
    {
        this.cache[this.cacheSize].valid = false;
        this.updateHistory();
    }

    updateContent()
    {
        if( !this.contentValid ) {
            let width = this._this.querySelector('#maincard').clientWidth;
            if( width > 0 ) {
                clearInterval(this.iid);
                this.createContent();
                this.iid = null;
            }
        }
    }


    // --------------------------------------------------------------------------------------
    // Entity option dropdown menu
    // --------------------------------------------------------------------------------------

    menuSetVisibility(idx, show)
    {
        const dropdown = this._this.querySelector(`#eo_${idx}`);
        if( !dropdown ) return;

        this._this.querySelector(`#bo_${idx}`).style.transform = show ? 'scale(1,-1)' : 'scale(1,1)';

        if( this.pconfig.modernStyle ) {
            dropdown.style.display = show ? 'block' : 'none';
            return;
        }

        if( show ) {
            dropdown.style.display = 'block';
            const w = this._this.querySelector('#maincard').clientWidth - 4;
            let p = this._this.querySelector(`#bo_${idx}`).offsetLeft - 30;
            if( p + dropdown.clientWidth >= w ) {
                p = w - dropdown.clientWidth;
            }
            dropdown.style.left = p + "px";
        } else
            dropdown.style.display = 'none';
    }

    menuClicked(event)
    {
        if( !event.currentTarget ) return;
        const idx = event.currentTarget.id.substr(3) * 1;
        this.menuSetVisibility(idx, this._this.querySelector(`#eo_${idx}`)?.style.display == 'none');
    }


    // --------------------------------------------------------------------------------------
    // Alternative compact dropdown list implementation for mobile browsers and apps
    // --------------------------------------------------------------------------------------

    setDropdownVisibility(input_idx, show)
    {
        let input = this._this.querySelector(`#b7_${input_idx}`);
        let dropdown = this._this.querySelector(`#es_${input_idx}`);
        if( !input || !dropdown ) return;
        if( show ) {
            dropdown.style['min-width'] = input.clientWidth + 'px';
            dropdown.style.display = 'block';
            for( let i of dropdown.getElementsByTagName('a') ) i.style.display = 'block';
        } else
            dropdown.style.display = 'none';
    }

    entitySelectorFocus(event)
    {
        if( !event.target ) return;

        const idx = event.target.id.substr(3) * 1;

        this.setDropdownVisibility(idx ^ 1, false);
        this.setDropdownVisibility(idx, true);

        this.focusClick = true;

        if( !this.focusListener ) {
            this.focusListener = true;
            window.addEventListener('click', this.defocusCall);
        }
    }

    entitySelectorDefocus(event)
    {
        if( !this.focusClick ) {
            window.removeEventListener('click', this.defocusCall);
            this.focusListener = undefined;
            this.setDropdownVisibility(0, false);
            this.setDropdownVisibility(1, false);
        } else 
            this.focusClick = undefined;
    }

    entitySelectorEntered(event)
    {
        if( !event.target ) return;

        const idx = event.target.id.substr(3) * 1;

        let dropdown = this._this.querySelector(`#es_${idx}`);
        let input = this._this.querySelector(`#b7_${idx}`);
        let filter = input.value.toLowerCase();
        let tags = dropdown.getElementsByTagName('a');
        for( let i of tags ) {
            let txt = i.textContent;
            if( txt.toLowerCase().indexOf(filter) >= 0 )
                i.style.display = 'block';
            else
                i.style.display = 'none';
        }
    }

    entitySelectorEntryClicked(event)
    {
        window.removeEventListener('click', this.defocusCall);
        this.focusListener = undefined;
        const idx = event.target.href.slice(-1);
        let input = this._this.querySelector(`#b7_${idx}`);
        let dropdown = this._this.querySelector(`#es_${idx}`);
        input.value = event.target.id;
        dropdown.style.display = 'none';
    }


    // --------------------------------------------------------------------------------------
    // Entity listbox populators
    // --------------------------------------------------------------------------------------

    buildFilterRegexList()
    {
        let regex = [];
        if( this.pconfig.filterEntities ) {
            if( Array.isArray(this.pconfig.filterEntities) ) {
                for( let j of this.pconfig.filterEntities ) if( j ) regex.push(this.matchWildcardPattern(j));
            } else
                regex.push(this.matchWildcardPattern(this.pconfig.filterEntities));
        }
        return regex;
    }

    matchRegexList(regex, v)
    {
        if( !regex.length ) return true;
        for( let j of regex ) if( j.test(v) ) return true;
        return false;
    }

    entityCollectorCallback(result)
    { 
        for( let i = 0; i < (isMobile ? 2 : 1); ++i ) {

            const datalist = this._this.querySelector(isMobile ? `#es_${i}` : `#b6_${this.cid}`);
            if( !datalist ) continue;

            while( datalist.firstChild ) datalist.removeChild(datalist.firstChild);

            const regex = this.buildFilterRegexList();

            let entities = [];
            for( let entity in result ) {
                if( this.matchRegexList(regex, entity) ) entities.push(entity);
            }

            entities.sort();

            for( let entity of entities ) {
                let o;
                if( isMobile ) {
                    o = document.createElement('a');
                    o.href = `#s_${i}`;
                    o.id = entity;
                    o.style = "display:block;padding:2px 5px;text-decoration:none;color:inherit";
                    o.addEventListener('click', this.entitySelectorEntryClicked.bind(this), true);
                } else 
                    o = document.createElement('option');
                o.innerHTML = entity;
                datalist.appendChild(o);
            }

        }

        for( let i of this.ui.inputField )
            if( i ) i.placeholder = i18n("ui.label.type_to_search");
    }

    entityCollectorFailed(error) 
    {
        console.log(error);

        this.entityCollectAll();

        for( let i of this.ui.inputField )
            if( i ) i.placeholder = i18n("ui.label.error_retreiving");
    }

    entityCollectAll()
    {
        for( let i = 0; i < (isMobile ? 2 : 1); ++i ) {

            const datalist = this._this.querySelector(isMobile ? `#es_${i}` : `#b6_${this.cid}`);
            if( !datalist ) continue;

            while( datalist.firstChild ) datalist.removeChild(datalist.firstChild);

            const regex = this.buildFilterRegexList();

            let entities = [];
            for( let e in this._hass.states ) {
                if( !this.matchRegexList(regex, e) ) continue;
                const d = this.getDomainForEntity(e);
                if( !['automation', 'script', 'zone', 'camera', 'persistent_notification', 'timer'].includes(d) ) {
                    entities.push(e);
                }
            }

            entities.sort();

            for( let entity of entities ) {
                let o;
                if( isMobile ) {
                    o = document.createElement('a');
                    o.href = `#s_${i}`;
                    o.id = entity;
                    o.style = "display:block;padding:2px 5px;text-decoration:none;color:inherit";
                    o.addEventListener('click', this.entitySelectorEntryClicked.bind(this), true);
                } else 
                    o = document.createElement('option');
                o.innerHTML = entity;
                datalist.appendChild(o);
            }

        }

        for( let i of this.ui.inputField )
            if( i ) i.placeholder = i18n("ui.label.type_to_search");
    }

    requestEntityCollection()
    {
        if( this.entitiesPopulated ) return;

        this.entitiesPopulated = true;

        // No point populating the datalist if the selector is not visible
        if( this.ui.hideSelector ) return;

        this.ui.inputField[0] = this._this.querySelector(`#b7_0`);
        this.ui.inputField[1] = this._this.querySelector(`#b7_1`);

        if( this.pconfig.recordedEntitiesOnly ) {

            for( let i of this.ui.inputField )
                if( i ) i.placeholder = i18n("ui.label.loading");

            const t0 = moment().subtract(1, "hour").format('YYYY-MM-DDTHH:mm:ss');

            const regex = this.buildFilterRegexList();

            let l = [];
            for( let e in this._hass.states ) {
                if( !this.matchRegexList(regex, e) ) continue;
                const d = this.getDomainForEntity(e);
                if( !['automation', 'script', 'zone', 'camera', 'persistent_notification', 'timer'].includes(d) ) l.push(e);
            }

            const d = { 
                type: "history/history_during_period",
                start_time: t0,
                minimal_response: true,
                no_attributes: true,
                entity_ids: l

            };
            this._hass.callWS(d).then(this.entityCollectorCallback.bind(this), this.entityCollectorFailed.bind(this));

        } else

            this.entityCollectAll();

    }


    // --------------------------------------------------------------------------------------
    // Localization
    // --------------------------------------------------------------------------------------

    initLocalization()
    {
        if( this.i18n.valid ) return;

        let locale = this._hass.language ? this._hass.language : 'en-GB';

        setLanguage(locale);

        this.ui.wideInterval = ['da', 'nl', 'sv', 'sk', 'ru'].includes(locale);

        const ds = getLocalizedDateString(locale, { dateStyle: 'medium' });
        const dt = ( ds[0] == 'D' ) ? 'D MMM' : 'MMM D';
        this.i18n.styleDateTicks = this.pconfig.timeTickShortDate ? 'D' : dt;
        this.i18n.styleDateSelector = isMobile ? dt : ds;

        if( this._hass.locale?.time_format === '24' ) locale = 'en-GB';
        if( this._hass.locale?.time_format === '12' ) locale = 'en-US';

        this.i18n.styleTimeTicks = getLocalizedDateString(locale, { timeStyle: 'short' });
        this.i18n.styleDateTimeTooltip = this.i18n.styleDateTicks + ', ' + getLocalizedDateString(locale, { timeStyle: 'medium' });

        this.i18n.valid = true;
    }


    // --------------------------------------------------------------------------------------
    // Dynamic data storage
    // --------------------------------------------------------------------------------------

    writeLocalState()
    {
        const data = { "version" : 1, "entities" : this.pconfig.entities };

        window.localStorage.removeItem('history-explorer-card');
        window.localStorage.removeItem('history-explorer_card_' + this.id);
        window.localStorage.setItem('history-explorer_card_' + this.id, JSON.stringify(data));
    }

    readLocalState()
    {
        let data = JSON.parse(window.localStorage.getItem('history-explorer_card_' + this.id));

        if( data && data.version === 1 ) {
            this.pconfig.entities = data.entities;
        } else {
            data = JSON.parse(window.localStorage.getItem('history-explorer-card'));
            if( data ) 
                this.pconfig.entities = data;
            else
                this.pconfig.entities = [];
        }
    }

    writeInfoPanelConfig(forceUpdate = false)
    {
        if( !infoPanelEnabled ) {
            window.localStorage.removeItem('history-explorer-info-panel');
        } else if( infoPanelEnabled && (this.pconfig.infoPanelConfig || forceUpdate) ) {
            let data = {};
            data.enabled = true;
            data.config = this.pconfig.infoPanelConfig;
            window.localStorage.removeItem('history-explorer-info-panel');
            window.localStorage.setItem('history-explorer-info-panel', JSON.stringify(data));
        }
    }


    // --------------------------------------------------------------------------------------
    // On demand refresh handling
    // --------------------------------------------------------------------------------------

    handleChangedEntities()
    {
        if( !this.pconfig.showCurrentValues && !this.pconfig.refreshEnabled ) return false;

        let changed = false;

        for( let g of this.graphs ) {
            let i = 0;
            for( let e of g.entities ) {
                const lc = this._hass.states[e.entity].last_changed;
                if( this.stateMap.has(e.entity) && lc != this.stateMap.get(e.entity) ) {
                    if( this.pconfig.showCurrentValues ) {
                        let d = g.chart.data.datasets[i];
                        d.label = this.getFormattedLabelName(d.name, e.entity, d.unit);
                    }
                    changed = true;
                }
                this.stateMap.set(e.entity, lc);
                i++;
            }
        }

        return changed;
    }


    // --------------------------------------------------------------------------------------
    // Build initial graph list from YAML
    // --------------------------------------------------------------------------------------

    buildEntityExclusionList(exclude)
    {
        let exregex = [];

        if( exclude )
            for( let i of exclude ) {
                const regex = this.matchWildcardPattern(i.entity);
                if( regex ) exregex.push(regex);
            }

        return exregex;
    }

    buildGraphListFromConfig(graphs)
    {
        const testEntityExclusionList = function(entity, excludes) { for( let i of excludes ) if( i.test(entity) ) return true; return false; };

        for( let graph of graphs ) {
            if( !graph.entities ) continue;
            let l = { ...graph, 'entities' : [] };
            for( let e of graph.entities ) {
                if( e.entity.indexOf('*') >= 0 ) {
                    const regexExcludes = this.buildEntityExclusionList(e.exclude);
                    const regex = this.matchWildcardPattern(e.entity);
                    for( let s in this._hass.states ) {
                        if( regex && regex.test(s) && !testEntityExclusionList(s, regexExcludes) ) {
                            l.entities.push({...e, 'entity' : s});
                        }
                    }
                } else
                    l.entities.push(e);
            }
            this.pconfig.graphConfig.push({ graph: l, id:this.g_id++ });
        }
    }
}


// --------------------------------------------------------------------------------------
// Get time and date formating strings for a given locale
// --------------------------------------------------------------------------------------

function isSingleSymbol(s)
{
    return s.length == 1 && s[0].toLowerCase() == s[0].toUpperCase();
}

function getLocalizedDateString(locale, style)
{
    let s = new Intl.DateTimeFormat(locale, style).formatToParts(new Date());

    return s.map(part => {
        switch( part.type ) {
            case 'year': return 'YYYY';
            case 'month': return 'MMM';
            case 'day': return 'D';
            case 'hour': return ( s.findIndex((e) => e.type == 'dayPeriod') >= 0 ) ? 'h' : 'HH';
            case 'minute': return 'mm';
            case 'second': return 'ss';
            case 'dayPeriod': return 'a';
            default: return ( ['.', ',', '/', '-'].includes(part.value) || !isSingleSymbol(part.value) ) ? ' ' : part.value;
        }
    }).join("");
}


// --------------------------------------------------------------------------------------
// Main card custom HTML element
// --------------------------------------------------------------------------------------

var gcid = 0;

class HistoryExplorerCard extends HTMLElement 
{
    instance = null;
    configSet = false;

    // Whenever the state changes, a new `hass` object is set. Use this to update your content.
    set hass(hass) 
    {
        if( this.configSet ) {
            this.configSet = false;
            this.InitWithConfig(hass);
        }

        if( !this.instance ) return;

        this.instance._this = this;
        this.instance._hass = hass;

        if( this.instance.widget ) updateWidgetHeader(this.instance);

        this.instance.version = hass.config.version.split('.').map(Number);

        if( !this.instance.i18n.valid )
            this.instance.initLocalization();

        if( !this.instance.entitiesPopulated )
            this.instance.requestEntityCollection();

        if( !this.instance.contentValid && !this.instance.iid )
            this.instance.iid = setInterval(this.instance.updateContent.bind(this.instance), 100);

        if( this.instance.contentValid && this.instance.handleChangedEntities() ) {
            if( this.instance.pconfig.showCurrentValues ) 
                this.instance.updateHistory();
            if( this.instance.pconfig.refreshEnabled ) {
                this.instance.cache[this.instance.cacheSize].valid = false;
                if( this.instance.tid ) clearTimeout(this.instance.tid);
                this.instance.tid = setTimeout(this.instance.updateHistoryAutoRefresh.bind(this.instance), 2000);
            }
        }

    }

    set panel(panel)
    {
        this.setConfig(panel.config);
    }

    // The user supplied configuration. Throw an exception and Lovelace will render an error card.
    setConfig(config) 
    {
        this.config = config;
        this.configSet = true;
    }

    InitWithConfig(hass)
    {
        // Settings chosen in the card (saved on the device) go over the YAML
        const config = this.config.hecWidget ? this.config : effectiveConfig(this.config, cardSettingsKey(this.config.cardName));
        this.cfg = config;

        if( !this.instance )
            this.instance = new HistoryCardState();

        this.instance._hass = hass;
        this.instance.widget = config.hecWidget ?? null;

        // Language is needed early, the chips and the toolbar are generated with the card html
        setLanguage(hass.language ? hass.language : 'en-GB');

        initCompare(this.instance);
        if( config.compare?.default ) this.instance.compare.mode = config.compare.default;
        this.instance.compare.color = config.compare?.color;

        this.instance.g_id = 0;

        this.instance.pconfig.graphConfig = [];

        if( config.graphs ) 
            this.instance.buildGraphListFromConfig(config.graphs)

        this.instance.firstDynamicId = this.instance.g_id;

        this.instance.pconfig.customStateColors = {};

        if( config.stateColors ) {
            for( let i in config.stateColors ) {
                this.instance.pconfig.customStateColors[i] = parseColor(config.stateColors[i]);
            }
        }

        this.instance.pconfig.entityOptions = config.entityOptions;

        this.instance.pconfig.labelAreaWidth =         config.labelAreaWidth ?? 65;
        this.instance.pconfig.labelsVisible =          config.labelsVisible ?? true;
        this.instance.pconfig.hideLegend =           ( config.legendVisible == false ) ? true : undefined;
        this.instance.pconfig.cursorMode =             config.cursor?.mode ?? 'auto';
        this.instance.pconfig.cursorTypes =            config.cursor?.types ?? ['timeline'];
        this.instance.pconfig.showTooltipColors[0] =   config.tooltip?.showColorsLine ?? config.showTooltipColorsLine ?? true;
        this.instance.pconfig.showTooltipColors[1] =   config.tooltip?.showColorsTimeline ?? config.showTooltipColorsTimeline ?? true;
        this.instance.pconfig.tooltipSize =            config.tooltip?.size ?? config.tooltipSize ?? 'auto';
        this.instance.pconfig.tooltipShowDuration =    config.tooltip?.showDuration ?? config.tooltipShowDuration ?? false;
        this.instance.pconfig.tooltipShowLabel =       config.tooltip?.showLabel ?? true;
        this.instance.pconfig.tooltipStateTextMode =   config.tooltip?.stateTextMode ?? config.stateTextMode ?? 'auto';
        this.instance.pconfig.colorSeed =              config.stateColorSeed ?? 137;
        this.instance.pconfig.stateTextMode =          config.stateTextMode ?? 'auto';
        this.instance.pconfig.decimation =             config.decimation;
        this.instance.pconfig.roundingPrecision =      config.rounding || 2;
        this.instance.pconfig.defaultLineMode =        config.lineMode;
        this.instance.pconfig.lineHold =               config.lineHold ?? 'auto';
        this.instance.pconfig.defaultLineWidth =       config.lineWidth ?? 2.0;
        this.instance.pconfig.modernStyle =            config.uiLayout?.style !== 'classic';
        this.instance.pconfig.minMaxEnabled =          config.minMax?.enabled !== false;
        this.instance.pconfig.rangeStatsEnabled =      config.rangeStats?.enabled !== false;
        this.instance.pconfig.compareEnabled =         config.compare?.enabled !== false;
        this.instance.pconfig.animations =             config.animations !== false;
        this.instance.pconfig.autoFitY =               config.autoFitY !== false;
        this.instance.pconfig.heatmapEnabled =         config.heatmap?.enabled !== false;
        this.instance.pconfig.heatmapColors =          config.heatmap?.colors;
        this.instance.pconfig.quickRanges =            config.quickRanges !== false;
        this.instance.pconfig.pinchZoom =              config.touch?.pinchZoom !== false;
        this.instance.pconfig.touchValues =            config.touch?.tapValues !== false;
        this.instance.pricing =                        buildPricing(config.cost, hass);
        this.instance.events =                         parseEventsConfig(config.events);
        this.instance.pconfig.showUnavailable =        config.showUnavailable ?? false;
        this.instance.pconfig.showCurrentValues =      config.showCurrentValues ?? true;
        this.instance.pconfig.axisAddMarginMin =     ( config.axisAddMarginMin !== undefined ) ? config.axisAddMarginMin : false;
        this.instance.pconfig.axisAddMarginMax =     ( config.axisAddMarginMax !== undefined ) ? config.axisAddMarginMax : false;
        this.instance.pconfig.recordedEntitiesOnly =   config.recordedEntitiesOnly ?? false;
        this.instance.pconfig.filterEntities  =        config.filterEntities;
        this.instance.pconfig.combineSameUnits =       config.combineSameUnits === true;
        this.instance.pconfig.defaultTimeRange =       config.defaultTimeRange ?? '24';
        this.instance.pconfig.defaultTimeOffset =      config.defaultTimeOffset ?? undefined;
        this.instance.pconfig.timeTickDensity =        config.timeTicks?.density ?? config.timeTickDensity ?? 'high';
        this.instance.pconfig.timeTickOverride =       config.timeTicks?.densityOverride ?? undefined;
        this.instance.pconfig.timeTickShortDate =      config.timeTicks?.dateFormat === 'short';
        this.instance.pconfig.lineGraphHeight =      ( config.lineGraphHeight ?? 250 ) * 1;
        this.instance.pconfig.barGraphHeight =       ( config.barGraphHeight ?? 150 ) * 1;
        this.instance.pconfig.timelineBarHeight =    ( config.timelineBarHeight ?? 24 ) * 1;
        this.instance.pconfig.timelineBarSpacing =   ( config.timelineBarSpacing ?? 40 ) * 1;
        this.instance.pconfig.refreshEnabled =         config.refresh?.automatic ?? false;
        this.instance.pconfig.refreshInterval =        config.refresh?.interval ?? undefined;
        this.instance.pconfig.exportSeparator =        config.csv?.separator;
        this.instance.pconfig.exportTimeFormat =       config.csv?.timeFormat;
        this.instance.pconfig.exportAttributes =       config.csv?.exportAttributes;
        this.instance.pconfig.exportStatsPeriod =      config.csv?.statisticsPeriod ?? 'hour';
        this.instance.pconfig.exportNumberLocale =     config.csv?.numberLocale;
        this.instance.statistics.enabled =             config.statistics?.enabled ?? true;
        this.instance.statistics.mode =                config.statistics?.mode ?? 'mean';
        this.instance.statistics.retention =           config.statistics?.retention ?? undefined;
        this.instance.statistics.period =              config.statistics?.period ?? 'hour';
        this.instance.statistics.force =               config.statistics?.force ?? undefined;

        this.instance.pconfig.closeButtonColor = parseColor(config.uiColors?.closeButton ?? '#0000001f');

        this.instance.pconfig.infoPanelConfig = config.infoPanel;

        this.instance.id = config.cardName ?? "default";
        this.instance.cid = gcid++;

        this.instance.contentValid = false;
        this.instance.entitiesPopulated = false;

        const header = config.header || "History explorer";
        const bgcol = parseColor(config.uiColors?.buttons ?? getComputedStyle(document.body).getPropertyValue('--primary-color') + '1f');

        const bitmask = { 'hide': 0, 'top': 1, 'bottom': 2, 'both': 3 };
        const tools = bitmask[config.uiLayout?.toolbar] ?? 1;
        const selector = bitmask[config.uiLayout?.selector] ?? 2;
        this.instance.ui.stickyTools = bitmask[config.uiLayout?.sticky] ?? 0;
        this.instance.ui.hideSelector = selector === 0;

        const invertZoom = config.uiLayout?.invertZoom === true;

        const optionStyle = `style="color:var(--primary-text-color);background-color:var(--card-background-color)"`;
        const inputStyle = config.uiColors?.selector ? `style="color:var(--primary-text-color);background-color:${config.uiColors.selector};border:1px solid black;"` : '';

        this.instance.ui.optionStyle = optionStyle;
        this.instance.ui.customButtonColor = !!config.uiColors?.buttons;
        this.instance.ui.hideHeader = header === 'hide';
        this.instance.ui.hideInterval = config.uiLayout?.interval === 'hide';

        // Generate card html

        // Header
        let html = `
            ${this.instance.pconfig.modernStyle ? `<style>${CARD_STYLE}${this.instance.widget ? WIDGET_STYLE : SETTINGS_STYLE}</style>` : ''}
            <ha-card id="maincard" header="${this.instance.ui.hideHeader ? '' : header}"${this.instance.widget ? ` class="hec-widget${this.instance.widget.spark ? ' spark' : ''}"` : ''}>
            ${this.instance.widget ? widgetHeaderHtml(this.instance) : ''}
            ${this.instance.addUIHtml(tools & 1, selector & 1, bgcol, optionStyle, inputStyle, invertZoom, 0)}
            <div id='graphlist' class='card-content' style='margin-top:${(this.instance.ui.stickyTools & 1) ? '0px' : '8px'};'>
        `;

        // Graph area
        let spacing = true;
        for( let g of this.instance.pconfig.graphConfig ) {
            if( g.id > 0 && spacing ) html += '<br>';
            if( g.graph.title !== undefined ) html += `<div style='text-align:center;'>${g.graph.title}</div>`;
            const h = this.instance.calcGraphHeight(g.graph.type, g.graph.entities.length, g.graph.options?.height);
            const modern = this.instance.graphHtml(g.id, g.graph.type, h, ( g.graph.type == 'bar' && !this.instance.ui.hideInterval ) ? (this.instance.parseIntervalConfig(g.graph.options?.interval) ?? 1) : null, false);
            if( modern !== null ) { html += modern; spacing = !( g.graph.options?.showTimeLabels === false ); continue; }
            html += `<div style='height:${h}px'>`;
            html += `<canvas id="graph${g.id}" height="${h}px" style='touch-action:pan-y'></canvas>`;
            if( g.graph.type == 'bar' && !this.instance.ui.hideInterval ) 
                html += this.instance.createIntervalSelectorHtml(g.id, h, this.instance.parseIntervalConfig(g.graph.options?.interval), optionStyle);
            if( g.graph.type == 'line' || g.graph.type == 'bar' )
                html += this.instance.createScaleLockIconHtml(g.id, h);
            html += `</div>`;
            spacing = !( g.graph.options?.showTimeLabels === false );
        }

        // Footer
        html += `
            </div>
            ${this.instance.addUIHtml(tools & 2, selector & 2, bgcol, optionStyle, inputStyle, invertZoom, 1)}
            ${(((tools | selector) & 2) && !(this.instance.ui.stickyTools & 2)) ? '<br>' : ''}
            <datalist id="b6_${this.instance.cid}"></datalist>
            </ha-card>
        `;

        this.innerHTML = html;

        this.querySelector('#hec-wg-head')?.addEventListener('click', () => widgetTap(this.instance));

        // Processing spinner (not added to DOM by default)
        this.instance.ui.spinOverlay = document.createElement('div');
        this.instance.ui.spinOverlay.style = 'position:fixed;display:block;width:100%;height:100%;top:0;left:0;right:0;bottom:0;background-color:rgba(0,0,0,0.5);z-index:2;backdrop-filter:blur(5px)';
        this.instance.ui.spinOverlay.innerHTML = `<svg width="38" height="38" viewBox="0 0 38 38" stroke="#fff" style="position:fixed;left:calc(50% - 20px);top:calc(50% - 20px);"><g fill="none" fill-rule="evenodd"><g transform="translate(1 1)" stroke-width="2"><circle stroke-opacity="0.5" cx="18" cy="18" r="18"/><path d="M36 18c0-9.94-8.06-18-18-18"><animateTransform attributeName="transform" type="rotate" from="0 18 18" to="360 18 18" dur="1s" repeatCount="indefinite"/></path></g></g></svg>`;

    }

    // Settings button: opens the settings box over the graphs
    hecWireSettings(inst)
    {
        if( inst.widget ) return;
        const key = cardSettingsKey(this.config.cardName);
        const ctx = () => ({
            mode: 'card', key,
            host: this.querySelector('#maincard'),
            before: this.querySelector('#graphlist'),
            button: this.querySelector('#bs_0') ?? this.querySelector('#bs_1'),
            yaml: this.config,
            hass: inst._hass,
            onLook: () => {},
            onConfig: () => this.hecRebuild()
        });
        for( const i of [0, 1] ) this.querySelector(`#bs_${i}`)?.addEventListener('click', () => toggleSettings(ctx()));
        if( Date.now() - settingsState.reopen < 4000 && settingsState.reopenKey === key ) {
            settingsState.reopen = 0;
            toggleSettings(ctx(), true);
        }
    }

    // Build the card again with the new settings
    hecRebuild()
    {
        const inst = this.instance;
        if( !inst ) return;
        const hass = inst._hass;
        inst.dead = true;
        clearInterval(inst.iid);
        clearInterval(inst.refreshTimer);
        clearTimeout(inst.tid);
        if( inst.events ) clearTimeout(inst.events.tid);
        inst.hecRo?.disconnect();
        for( const g of inst.graphs ?? [] ) { g.heat?.ro?.disconnect?.(); try { g.chart.destroy(); } catch( e ) {} }
        inst.graphs = [];
        this.instance = null;
        this.configSet = true;
        this.hass = hass;
    }

    // The height of your card. Home Assistant uses this to automatically distribute all cards over the available columns.
    getCardSize() 
    {
        return 3;
    }

    static getStubConfig() 
    {
        return { "cardName": "historycard-" + Math.floor(Math.random() * 99999999 + 1) };
    }

}

// Compact graph for dashboards, built on the same engine
class HistoryExplorerWidget extends HistoryExplorerCard
{
    setConfig(config)
    {
        if( !config?.entity && !config?.entities ) throw new Error('history-explorer-widget: add at least one entity (entity: or entities:)');
        this.widgetConfig = config;
        this.config = config;
        this.configSet = true;
    }

    InitWithConfig(hass)
    {
        this.config = widgetToCardConfig(this.widgetConfig, hass);
        super.InitWithConfig(hass);
    }

    getCardSize()
    {
        return 3;
    }

    getGridOptions()
    {
        return { columns: 12, min_columns: 3 };
    }

    static getStubConfig(hass)
    {
        const id = Object.keys(hass?.states ?? {}).find(e => hass.states[e].attributes?.state_class === 'measurement') ?? 'sensor.example';
        return { entity: id, range: '24h' };
    }
}

console.info(`%c HISTORY-EXPLORER-CARD %c Version ${Version}`, "color:white;background:blue;font-weight:bold", "color:black;background:white;font-weight:bold");

customElements.define('history-explorer-card', HistoryExplorerCard);
customElements.define('history-explorer-widget', HistoryExplorerWidget);

window.customCards = window.customCards || [];
window.customCards.push({ type: 'history-explorer-card', name: 'History Explorer Card', preview: false, description: 'An interactive history viewer card'});
window.customCards.push({ type: 'history-explorer-widget', name: 'History Explorer Widget', preview: true, description: 'A compact history graph with the current value and its change, tap to explore'});
