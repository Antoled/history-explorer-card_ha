
// --------------------------------------------------------------------------------------
// Heat map view of a graph: hour of the day (rows) x day (columns), from the long term
// statistics of the recorder (hourly mean for measurements, hourly change for counters)
// --------------------------------------------------------------------------------------

import { i18n } from "./languages.js";

const FONT = 'Roboto, "Helvetica Neue", Helvetica, Arial, sans-serif';
const MIN_DAYS = 7, MAX_DAYS = 31;

function cssVar(el, name, fallback)
{
    try { return getComputedStyle(el).getPropertyValue(name).trim() || fallback; } catch( e ) { return fallback; }
}

function rgbOf(c)
{
    if( typeof c !== 'string' ) return [3, 169, 244];
    const s = c.trim();
    if( s[0] === '#' ) {
        let h = s.slice(1);
        if( h.length === 3 ) h = h.split('').map(x => x + x).join('');
        const n = parseInt(h.slice(0, 6), 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    const m = s.match(/^rgba?\(([^)]+)\)/);
    if( m ) return m[1].split(',').slice(0, 3).map(x => parseFloat(x));
    return [3, 169, 244];
}

function mix(a, b, t)
{
    return `rgb(${Math.round(a[0] + (b[0] - a[0]) * t)},${Math.round(a[1] + (b[1] - a[1]) * t)},${Math.round(a[2] + (b[2] - a[2]) * t)})`;
}

function pickDataset(g)
{
    const ds = g.chart.data.datasets;
    for( let i = 0; i < ds.length; i++ )
        if( !ds[i].isCompare && g.chart.isDatasetVisible(i) && ds[i].entity_id ) return ds[i];
    return ds.find(d => !d.isCompare && d.entity_id);
}

// Measurements: cold to warm diverging scale. Counters (consumption): light to dark warm scale.
const PALETTE_MEAN = ['#3b4cc0', '#4f8fe6', '#4cc3e0', '#7ee0a0', '#f6e05e', '#f6a33d', '#e8572f', '#b40426'];
const PALETTE_SUM  = ['#fff3b0', '#fdd36a', '#fca64c', '#f4733a', '#e0402e', '#b3132c', '#7a0a2a'];

function paletteFor(instance, mode)
{
    const c = instance.pconfig?.heatmapColors;
    if( Array.isArray(c) && c.length >= 2 ) return c;
    return ( mode === 'change' ) ? PALETTE_SUM : PALETTE_MEAN;
}

export function heatmapSupported(type)
{
    return type === 'line' || type === 'bar';
}

// Show / hide the heat map over a graph
export function toggleHeatmap(instance, g, chip)
{
    const h = g.heat ?? ( g.heat = { on: false } );
    h.on = !h.on;
    chip?.setAttribute('aria-pressed', String(h.on));

    const host = g.canvas.parentNode;
    if( h.on ) {
        const c = document.createElement('canvas');
        c.className = 'hec-heatmap';
        c.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;touch-action:pan-y;animation:hec-in 180ms ease-out;';
        c.style.background = cssVar(host, '--card-background-color', cssVar(host, '--ha-card-background', instance.ui?.darkMode ? '#1c1c1c' : '#fff'));
        h.prevHeight = host.style.height;
        h.prevMin = host.style.minHeight;
        host.style.minHeight = '220px';
        host.appendChild(c);
        h.canvas = c;
        h.hover = null;
        const move = (e) => {
            const r = c.getBoundingClientRect();
            h.hover = { x: e.clientX - r.left, y: e.clientY - r.top };
            drawHeatmap(instance, g);
        };
        c.addEventListener('pointermove', move);
        c.addEventListener('pointerdown', move);
        c.addEventListener('pointerleave', () => { h.hover = null; drawHeatmap(instance, g); });
        h.ro = new ResizeObserver(() => drawHeatmap(instance, g));
        h.ro.observe(c);
        h.key = '';
        updateHeatmap(instance, g);
    } else {
        h.ro?.disconnect();
        h.canvas?.remove();
        h.canvas = null;
        host.style.minHeight = h.prevMin ?? '';
        g.chart.resize();
    }
}

// Called after the time range changed
export function updateHeatmap(instance, g)
{
    const h = g.heat;
    if( !h?.on ) return;
    const moment = window.HXLocal_moment;
    const span = moment(instance.endTime).diff(moment(instance.startTime), 'days', true);
    const days = Math.max(MIN_DAYS, Math.min(MAX_DAYS, Math.ceil(span)));
    let end = moment(instance.endTime);
    if( end.isAfter(moment()) ) end = moment();
    end = end.startOf('day').add(1, 'day');
    const start = moment(end).subtract(days, 'day');
    const ds = pickDataset(g);
    if( !ds ) { h.data = null; drawHeatmap(instance, g); return; }

    const key = `${ds.entity_id}|${start.valueOf()}|${days}`;
    if( h.key === key ) { drawHeatmap(instance, g); return; }
    h.key = key;
    h.loading = true;
    drawHeatmap(instance, g);

    const mode = ( g.type === 'bar' ) ? 'change' : 'mean';
    const v = instance.version ?? [2023, 1];
    const req = {
        type: ( v[0] > 2022 || v[1] >= 11 ) ? 'recorder/statistics_during_period' : 'history/statistics_during_period',
        start_time: start.toISOString(),
        end_time: end.toISOString(),
        period: 'hour',
        statistic_ids: [ds.entity_id],
        types: ( mode === 'change' ) ? ['change', 'sum'] : ['mean', 'state']
    };

    const done = (result) => {
        if( h.key !== key ) return;
        const rows = result?.[ds.entity_id] ?? [];
        const grid = Array.from({ length: days }, () => new Array(24).fill(null));
        let prevSum = null;
        for( const r of rows ) {
            const t = moment(( typeof r.start === 'number' ) ? r.start : r.start);
            const d = Math.floor(t.diff(start, 'hours', true) / 24 + 1e-6);
            if( d < 0 || d >= days ) continue;
            let val;
            if( mode === 'change' ) {
                val = r.change;
                if( val === undefined && r.sum !== undefined && r.sum !== null ) { val = ( prevSum === null ) ? null : r.sum - prevSum; prevSum = r.sum; }
            } else
                val = r.mean ?? r.state;
            if( val === null || val === undefined || !isFinite(val) ) continue;
            grid[d][t.hour()] = Number(val);
        }
        h.data = { grid, start: start.valueOf(), days, unit: ds.unit, color: ds.borderColor, mode, name: ds.name };
        h.loading = false;
        drawHeatmap(instance, g);
    };

    instance._hass.callWS(req).then(done).catch(() => {
        // Older recorders don't know the 'change' type
        const r2 = { ...req }; delete r2.types;
        instance._hass.callWS(r2).then(done).catch(() => { h.loading = false; h.data = null; drawHeatmap(instance, g); });
    });
}

export function drawHeatmap(instance, g)
{
    const h = g.heat, c = h?.canvas;
    if( !c ) return;
    const moment = window.HXLocal_moment;
    const W = c.clientWidth, H = c.clientHeight;
    if( !W || !H ) return;
    const dpr = window.devicePixelRatio || 1;
    if( c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr) ) {
        c.width = Math.round(W * dpr);
        c.height = Math.round(H * dpr);
    }
    const ctx = c.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const dark = instance.ui?.darkMode;
    const text = cssVar(c, '--secondary-text-color', dark ? '#9b9b9b' : '#727272');
    const primaryText = cssVar(c, '--primary-text-color', dark ? '#e1e1e1' : '#212121');
    const track = dark ? [52, 56, 62] : [235, 238, 241];

    ctx.font = `500 11px ${FONT}`;
    ctx.textBaseline = 'middle';

    const d = h.data;
    if( !d ) {
        ctx.fillStyle = text;
        ctx.textAlign = 'center';
        ctx.fillText(h.loading ? '…' : i18n('ui.tools.no_data'), W / 2, H / 2);
        return;
    }

    const left = 30, right = 4, top = 4, bottomLabels = 16, legendH = 18;
    const gw = W - left - right, gh = H - top - bottomLabels - legendH;
    const cw = gw / d.days, ch = gh / 24;
    const gap = ( cw > 6 && ch > 5 ) ? 1.5 : 0.75;

    // Colour range from the 2nd to the 98th percentile, so a single spike doesn't flatten the map
    const vals = [];
    for( const col of d.grid ) for( const v of col ) if( v !== null ) vals.push(v);
    vals.sort((a, b) => a - b);
    const has = vals.length > 0;
    const q = (f) => vals[Math.min(vals.length - 1, Math.max(0, Math.round(f * (vals.length - 1))))];
    let lo = has ? q(0.02) : 0, hi = has ? q(0.98) : 1;
    if( has && hi - lo < 1e-9 ) { lo = vals[0]; hi = vals[vals.length - 1]; }
    if( has && hi - lo < 1e-9 ) { hi = lo + 1; }

    const stops = paletteFor(instance, d.mode).map(rgbOf);
    const colorFor = (v) => {
        const t = Math.max(0, Math.min(1, (v - lo) / (hi - lo))) * (stops.length - 1);
        const i = Math.min(stops.length - 2, Math.floor(t));
        return mix(stops[i], stops[i + 1], t - i);
    };

    // Cells
    for( let x = 0; x < d.days; x++ ) {
        for( let y = 0; y < 24; y++ ) {
            const v = d.grid[x][y];
            ctx.fillStyle = ( v === null ) ? `rgba(${track.join(',')},0.45)` : colorFor(v);
            const px = left + x * cw + gap / 2, py = top + y * ch + gap / 2;
            const w = cw - gap, hh = ch - gap;
            ctx.beginPath();
            if( ctx.roundRect && w > 4 && hh > 4 ) ctx.roundRect(px, py, w, hh, 2); else ctx.rect(px, py, w, hh);
            ctx.fill();
        }
    }

    // Hour labels
    ctx.fillStyle = text;
    ctx.textAlign = 'right';
    for( const hr of [0, 6, 12, 18] )
        ctx.fillText(`${String(hr).padStart(2, '0')}`, left - 6, top + (hr + 0.5) * ch);

    // Day labels, as many as fit
    ctx.textAlign = 'center';
    const fmt = instance.i18n?.styleDateTicks ?? 'D MMM';
    const lw = ctx.measureText(moment(d.start).format(fmt)).width + 10;
    const step = Math.max(1, Math.ceil(lw / cw));
    for( let x = d.days - 1; x >= 0; x -= step ) {
        const t = moment(d.start).add(x, 'day');
        ctx.fillText(t.format(fmt), left + (x + 0.5) * cw, top + gh + bottomLabels / 2 + 1);
    }

    // Legend
    const fv = (v) => ( g.chart.minMax ?? instance.pconfig?.minMax )?.format?.(v, d.unit) ?? `${Math.round(v * 100) / 100} ${d.unit ?? ''}`;
    const ly = H - legendH / 2;
    ctx.textAlign = 'left';
    ctx.fillStyle = text;
    const title = ( d.mode === 'change' ) ? i18n('ui.tools.heatmap_sum') : i18n('ui.tools.heatmap_mean');
    ctx.fillText(title, left, ly);
    if( has ) {
        const lb = fv(lo), hb = fv(hi);
        const bw = Math.min(90, gw * 0.25);
        const hbW = ctx.measureText(hb).width;
        const bx = W - right - hbW - 6 - bw;
        const grad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
        stops.forEach((c, i) => grad.addColorStop(i / (stops.length - 1), `rgb(${c.join(',')})`));
        ctx.fillStyle = grad;
        ctx.beginPath();
        if( ctx.roundRect ) ctx.roundRect(bx, ly - 4, bw, 8, 4); else ctx.rect(bx, ly - 4, bw, 8);
        ctx.fill();
        ctx.fillStyle = text;
        ctx.textAlign = 'right';
        ctx.fillText(lb, bx - 6, ly);
        ctx.textAlign = 'left';
        ctx.fillText(hb, bx + bw + 6, ly);
    }

    // Hover
    const hv = h.hover;
    if( hv && hv.x >= left && hv.x < left + gw && hv.y >= top && hv.y < top + gh ) {
        const x = Math.floor((hv.x - left) / cw), y = Math.floor((hv.y - top) / ch);
        const v = d.grid[x]?.[y];
        ctx.strokeStyle = primaryText;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(left + x * cw + 0.5, top + y * ch + 0.5, cw - 1, ch - 1);
        const t = moment(d.start).add(x, 'day').hour(y);
        const label = `${t.format(instance.i18n?.styleDateSelector ?? 'ddd D MMM')} · ${t.format('HH')}:00–${String((y + 1) % 24).padStart(2, '0')}:00 · ${v === null || v === undefined ? '–' : fv(v)}`;
        ctx.font = `600 11px ${FONT}`;
        const tw = ctx.measureText(label).width + 14, th = 20;
        let tx = left + (x + 0.5) * cw - tw / 2;
        tx = Math.max(2, Math.min(W - tw - 2, tx));
        let ty = top + y * ch - th - 4;
        if( ty < 2 ) ty = top + (y + 1) * ch + 4;
        ctx.fillStyle = dark ? 'rgba(40,42,46,0.96)' : 'rgba(33,33,33,0.92)';
        ctx.beginPath();
        if( ctx.roundRect ) ctx.roundRect(tx, ty, tw, th, th / 2); else ctx.rect(tx, ty, tw, th);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'left';
        ctx.fillText(label, tx + 7, ty + th / 2 + 0.5);
    }
}
