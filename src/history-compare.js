// --------------------------------------------------------------------------------------
// Comparison with a previous period
//
// Loads the history of the line and bar graph entities for the same time window shifted
// back by a day, a week, a month, a year or to a chosen date, and overlays it on the
// graphs as dashed lines (line graphs) or translucent bars (bar graphs).
// --------------------------------------------------------------------------------------

import { i18n } from "./languages.js";
import { hexToRgba } from "./history-chart-minmax.js";

const DAY = 86400000;

function moment() { return window.HXLocal_moment(...arguments); }

// A colour clearly different from the graph colour: the complementary hue, saturated
export function compareColor(color, configured)
{
    if( configured ) return configured;
    const rgba = hexToRgba(typeof color === 'string' ? color : '', 1);
    const m = rgba?.match(/rgba\(([\d.]+),([\d.]+),([\d.]+)/);
    if( !m ) return '#ff9800';
    const r = m[1] / 255, g = m[2] / 255, b = m[3] / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let h = 0;
    if( d < 0.08 ) return '#ff9800';           // grey lines: orange
    if( mx === r ) h = ((g - b) / d) % 6; else if( mx === g ) h = (b - r) / d + 2; else h = (r - g) / d + 4;
    h = (h * 60 + 360 + 180) % 360;
    // HSL to RGB, s = 0.85, l = 0.55
    const S = 0.85, L = 0.55;
    const C = (1 - Math.abs(2 * L - 1)) * S, X = C * (1 - Math.abs((h / 60) % 2 - 1)), M = L - C / 2;
    const [a, bb, c] = h < 60 ? [C, X, 0] : h < 120 ? [X, C, 0] : h < 180 ? [0, C, X] : h < 240 ? [0, X, C] : h < 300 ? [X, 0, C] : [C, 0, X];
    const hx = (v) => Math.round((v + M) * 255).toString(16).padStart(2, '0');
    return `#${hx(a)}${hx(bb)}${hx(c)}`;
}

export function initCompare(instance)
{
    if( !instance.compare ) {
        instance.compare = {
            mode: null,         // null | 'day' | 'week' | 'month' | 'year' | 'date'
            date: null,         // 'YYYY-MM-DD' for mode 'date'
            rows: null,         // Map entity_id -> [{ last_changed (ms), state }]
            key: '',
            off: 0,
            t0: 0,
            t1: 0,
            req: 0,
            timer: null,
            chips: new Set()
        };
    }
    return instance.compare;
}

export function compareOffset(instance)
{
    const c = instance.compare;
    if( !c?.mode ) return 0;
    const s = moment(instance.startTime);
    switch( c.mode ) {
        case 'day':   return s.valueOf() - moment(s).subtract(1, 'day').valueOf();
        case 'week':  return s.valueOf() - moment(s).subtract(1, 'week').valueOf();
        case 'month': return s.valueOf() - moment(s).subtract(1, 'month').valueOf();
        case 'year':  return s.valueOf() - moment(s).subtract(1, 'year').valueOf();
        case 'date':  return c.date ? moment(s).startOf('day').valueOf() - moment(c.date).startOf('day').valueOf() : 0;
    }
    return 0;
}

export function compareLabel(instance)
{
    const c = instance.compare;
    if( !c?.mode ) return '';
    if( c.mode === 'date' ) {
        const d = moment(c.date);
        return d.format(d.year() === moment().year() ? 'D MMM' : 'D MMM YYYY');
    }
    return i18n(`ui.tools.vs_${c.mode}`);
}

export function setCompare(instance, mode, date = null)
{
    const c = initCompare(instance);
    c.mode = mode || null;
    c.date = date;
    syncCompareChips(instance);
    updateCompare(instance);
}

export function syncCompareChips(instance)
{
    const c = instance.compare;
    if( !c ) return;
    const label = compareLabel(instance);
    for( const chip of c.chips ) {
        if( !chip.isConnected ) { c.chips.delete(chip); continue; }
        chip.setAttribute('aria-pressed', String(!!c.mode));
        const v = chip.querySelector('.hec-chip-value');
        if( v ) {
            v.textContent = label;
            v.style.display = label ? '' : 'none';
        }
    }
}

function compareGraphs(instance)
{
    return instance.graphs.filter(g => g.type === 'line' || g.type === 'bar');
}

function removeCompareDatasets(g)
{
    const ds = g.chart.data.datasets;
    if( !ds.some(d => d.isCompare) ) return false;
    g.chart.data.datasets = ds.filter(d => !d.isCompare);
    return true;
}

// Called after every rebuild of the graph data
export function updateCompare(instance)
{
    const c = instance.compare;
    if( !c ) return;

    if( !c.mode ) {
        for( const g of compareGraphs(instance) )
            if( removeCompareDatasets(g) ) g.chart.update();
        return;
    }

    const off = compareOffset(instance);
    if( !off ) return;

    const S = moment(instance.startTime).valueOf();
    const E = moment(instance.endTime).valueOf();
    const need0 = S - off, need1 = E - off;

    const entities = [];
    for( const g of compareGraphs(instance) ) for( const e of g.entities ) if( !entities.includes(e.entity) ) entities.push(e.entity);
    const key = entities.join(',');

    if( !entities.length ) return;

    if( c.rows && c.key === key && c.off === off && c.t0 <= need0 && c.t1 >= Math.min(need1, Date.now()) ) {
        applyCompare(instance);
        return;
    }

    // Keep showing the previous overlay while panning with the same offset, drop it otherwise
    if( c.off !== off || c.key !== key ) {
        c.rows = null;
        applyCompare(instance);
    } else if( c.rows )
        applyCompare(instance);

    clearTimeout(c.timer);
    c.timer = setTimeout(() => fetchCompare(instance, entities, key, off, S, E), 250);
}

function fetchCompare(instance, entities, key, off, S, E)
{
    const c = instance.compare;
    const span = E - S;
    const pad = Math.min(span, 7 * DAY);
    const f0 = S - off - pad;
    const f1 = Math.min(E - off + pad, Date.now());
    const req = ++c.req;

    const done = (rows) => {
        if( req !== c.req ) return;
        c.rows = rows;
        c.key = key;
        c.off = off;
        c.t0 = f0;
        c.t1 = f1;
        applyCompare(instance);
    };

    const fail = (e) => { if( req === c.req ) console.warn('history-explorer-card: comparison data not available', e?.message ?? e); };

    const fmt = (t) => moment(t).format('YYYY-MM-DDTHH:mm:ssZ');

    const loadStats = () => {
        const v = instance.version ?? [2023, 1];
        instance._hass.callWS({
            type: ( v[0] > 2022 || v[1] >= 11 ) ? 'recorder/statistics_during_period' : 'history/statistics_during_period',
            start_time: fmt(f0),
            end_time: fmt(f1),
            period: ( span > 90 * DAY ) ? 'day' : 'hour',
            statistic_ids: entities
        }).then((result) => {
            const rows = new Map();
            const m = instance.statistics?.mode ?? 'mean';
            for( const id in result ) {
                rows.set(id, result[id].map(a => ({
                    last_changed: typeof a.start === 'number' ? a.start : Date.parse(a.start),
                    state: a[m] ?? a.state ?? a.mean
                })));
            }
            done(rows);
        }, fail);
    };

    if( span > 8 * DAY ) { loadStats(); return; }

    instance._hass.callWS({
        type: 'history/history_during_period',
        start_time: fmt(f0),
        end_time: fmt(f1),
        minimal_response: true,
        no_attributes: true,
        entity_ids: entities
    }).then((result) => {
        const rows = new Map();
        let any = false;
        for( const id in result ) {
            const a = result[id];
            rows.set(id, a.map(r => ({ last_changed: r.lu * 1000, state: r.s })));
            if( a.length > 1 ) any = true;
        }
        if( !any && instance.statistics?.enabled !== false ) loadStats(); else done(rows);
    }, fail);
}

function applyCompare(instance)
{
    const c = instance.compare;
    const off = c.off;
    const label = compareLabel(instance);

    const S = moment(instance.startTime).valueOf();
    const E = moment(instance.endTime).valueOf();
    const span = E - S;

    for( const g of compareGraphs(instance) ) {

        removeCompareDatasets(g);

        if( c.rows && c.mode ) {

            const datasets = g.chart.data.datasets;

            g.entities.forEach((e, j) => {

                const rows = c.rows.get(e.entity);
                const base = datasets[j];
                if( !rows?.length || !base ) return;

                const process = instance.buildProcessFunction(e.process);
                let data = [];

                let raw = null;

                if( g.type === 'line' ) {
                    const scale = e.scale ?? 1.0;
                    const lo = S - span, hi = E + span;
                    const pts = instance.rowsToPoints(rows, process, scale, off);
                    raw = pts;

                    // Same decimation as the main graph, so both curves look alike on long ranges
                    const cluster = ( (e.decimation ?? instance.pconfig.decimation ?? 'fast') && !e.process ) ? instance.activeRange.dataClusterSize : 0;
                    const accurate = ( e.decimation ?? instance.pconfig.decimation ) === 'accurate';

                    let before = null, lastT = -Infinity, cmin = null, cmax = null;
                    for( const p of pts ) {
                        if( p.x < lo ) { before = p; continue; }
                        if( p.x > hi ) break;
                        if( before ) { data.push(before); before = null; lastT = data[data.length - 1].x; }
                        if( cluster > 0 ) {
                            if( accurate ) {
                                if( !cmin || p.y < cmin.y ) cmin = p;
                                if( !cmax || p.y > cmax.y ) cmax = p;
                            }
                            if( p.x - lastT < cluster ) continue;
                            if( accurate && cmin && cmax ) {
                                if( cmin.x < cmax.x ) data.push(cmin, cmax); else if( cmin !== cmax ) data.push(cmax, cmin); else data.push(cmin);
                                cmin = cmax = null;
                            } else
                                data.push(p);
                            lastT = p.x;
                        } else
                            data.push(p);
                    }
                    if( before ) data.push(before);
                    // Hold the last known value up to the end of the loaded window
                    if( data.length ) {
                        const tEnd = Math.min(c.t1 + off, E);
                        if( data[data.length - 1].x < tEnd ) data.push({ x: tEnd, y: data[data.length - 1].y });
                    }
                } else {
                    const r = instance.computeBarData(rows, e, g.interval, process, moment(S - off), moment(E - off));
                    data = r.s.map(p => ({ x: p.x + off, y: p.y }));
                }

                const color = compareColor(base.borderColor, instance.compare.color);

                datasets.push({
                    hecRaw: raw ? () => raw : undefined,
                    isCompare: true,
                    compareOf: j,
                    label: `${base.name ?? ''} (${label})`,
                    name: base.name,
                    unit: base.unit,
                    domain: base.domain,
                    entity_id: base.entity_id,
                    hecColor: color,
                    borderColor: ( g.type === 'bar' ) ? (hexToRgba(color, 0.9) ?? color) : (hexToRgba(color, 0.9) ?? color),
                    backgroundColor: ( g.type === 'bar' ) ? (hexToRgba(color, 0.55) ?? color) : 'rgba(0,0,0,0)',
                    borderWidth: ( g.type === 'bar' ) ? base.borderWidth : Math.max(1.5, (base.borderWidth ?? 2) - 0.5),
                    borderDash: ( g.type === 'bar' ) ? undefined : [6, 4],
                    fill: false,
                    pointRadius: 0,
                    hitRadius: 5,
                    steppedLine: base.steppedLine,
                    cubicInterpolationMode: base.cubicInterpolationMode,
                    lineTension: base.lineTension,
                    data
                });
            });
        }

        g.chart.update();
    }
}
