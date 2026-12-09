
// --------------------------------------------------------------------------------------
// Overlays drawn on the graphs:
//   - colored bands and threshold lines (behind the data)
//   - event markers (automations, scripts, scenes) at the top of the plot area
//   - the pinned cursor with the values under the finger (touch)
// --------------------------------------------------------------------------------------

import { parseColor } from "./history-default-colors.js";
import { i18n } from "./languages.js";

const FONT = 'Roboto, "Helvetica Neue", Helvetica, Arial, sans-serif';

const toMs = (x) => ( typeof x === 'number' ) ? x : ( x && typeof x.valueOf() === 'number' ) ? x.valueOf() : window.HXLocal_moment(x).valueOf();

function accentColor(chart)
{
    const el = chart.canvas;
    try { return getComputedStyle(el).getPropertyValue('--primary-color').trim() || '#03a9f4'; } catch( e ) { return '#03a9f4'; }
}

function withAlpha(c, a)
{
    // Accepts #rgb, #rrggbb, rgb() and rgba(); falls back to globalAlpha
    if( typeof c !== 'string' ) return c;
    const s = c.trim();
    if( s[0] === '#' ) {
        let h = s.slice(1);
        if( h.length === 3 ) h = h.split('').map(x => x + x).join('');
        if( h.length >= 6 ) {
            const n = parseInt(h.slice(0, 6), 16);
            return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
        }
    }
    const m = s.match(/^rgba?\(([^)]+)\)/);
    if( m ) {
        const p = m[1].split(',').map(x => x.trim());
        return `rgba(${p[0]},${p[1]},${p[2]},${a})`;
    }
    return s;
}

function pill(ctx, x, y, text, bg, fg, align = 'center', h = 18)
{
    ctx.font = `600 11px ${FONT}`;
    const w = ctx.measureText(text).width + 12;
    let left = ( align === 'left' ) ? x : ( align === 'right' ) ? x - w : x - w / 2;
    ctx.fillStyle = bg;
    ctx.beginPath();
    if( ctx.roundRect ) ctx.roundRect(left, y, w, h, h / 2); else ctx.rect(left, y, w, h);
    ctx.fill();
    ctx.fillStyle = fg;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(text, left + 6, y + h / 2 + 0.5);
    return { left, w, h };
}

function pillWidth(ctx, text)
{
    ctx.font = `600 11px ${FONT}`;
    return ctx.measureText(text).width + 12;
}

// Value of a line / bar dataset at time t (step for stepped lines, linear otherwise)
function valueAt(ds, type, t)
{
    const data = ds.data;
    if( !Array.isArray(data) || !data.length ) return undefined;
    let lo = 0, hi = data.length - 1;
    if( t < toMs(data[0].x) ) return undefined;
    while( lo < hi ) {
        const mid = (lo + hi + 1) >> 1;
        if( toMs(data[mid].x) <= t ) lo = mid; else hi = mid - 1;
    }
    const a = data[lo], b = data[lo + 1];
    const ya = Number(a.y);
    if( !isFinite(ya) ) return undefined;
    if( type === 'bar' || ds.steppedLine || !b ) return ya;
    const yb = Number(b.y);
    if( !isFinite(yb) ) return ya;
    const ta = toMs(a.x), tb = toMs(b.x);
    return ( tb > ta ) ? ya + (yb - ya) * (t - ta) / (tb - ta) : ya;
}

function timelineAt(ds, t)
{
    for( const d of ds.data ?? [] ) {
        const a = toMs(d[0]), b = toMs(d[1]);
        if( t >= a && t < b ) return d[2];
    }
    return undefined;
}

export const overlay_plugin = {

    id: 'hecoverlay',

    beforeDatasetsDraw: (chart) => {
        const type = chart.config.type;
        if( type !== 'line' && type !== 'bar' ) return;
        const ys = chart.scales['y-axis-0'];
        if( !ys ) return;
        const { ctx, chartArea: { top, bottom, left, right } } = chart;
        const clampY = (y) => Math.max(top, Math.min(bottom, y));

        ctx.save();
        ctx.beginPath();
        ctx.rect(left, top, right - left, bottom - top);
        ctx.clip();

        for( const b of chart.hecBands ?? [] ) {
            const from = ( b.from === undefined || b.from === null ) ? ys.min : Number(b.from);
            const to = ( b.to === undefined || b.to === null ) ? ys.max : Number(b.to);
            if( !isFinite(from) || !isFinite(to) ) continue;
            const y0 = clampY(ys.getPixelForValue(Math.max(from, to)));
            const y1 = clampY(ys.getPixelForValue(Math.min(from, to)));
            if( y1 - y0 < 0.5 ) continue;
            const c = parseColor(b.color ?? '#4caf50');
            ctx.fillStyle = withAlpha(c, b.opacity ?? 0.10);
            ctx.fillRect(left, y0, right - left, y1 - y0);
            if( b.label ) {
                ctx.font = `500 10px ${FONT}`;
                ctx.fillStyle = withAlpha(c, 0.9);
                ctx.textBaseline = 'top';
                ctx.textAlign = 'left';
                ctx.fillText(b.label, left + 6, y0 + 3);
            }
        }

        for( const th of chart.hecThresholds ?? [] ) {
            const v = Number(th.value);
            if( !isFinite(v) || v < ys.min || v > ys.max ) continue;
            const y = Math.round(ys.getPixelForValue(v)) + 0.5;
            const c = parseColor(th.color ?? '#e53935');
            ctx.strokeStyle = withAlpha(c, 0.85);
            ctx.lineWidth = th.width ?? 1.25;
            ctx.setLineDash(th.dash === false ? [] : [6, 4]);
            ctx.beginPath();
            ctx.moveTo(left, y);
            ctx.lineTo(right, y);
            ctx.stroke();
            ctx.setLineDash([]);
            const text = th.label ?? chart.minMax?.format?.(v, chart.data.datasets[0]?.unit) ?? String(v);
            ctx.font = `600 10px ${FONT}`;
            const w = ctx.measureText(text).width + 10;
            const ty = ( y - 16 < top ) ? y + 2 : y - 16;
            ctx.fillStyle = withAlpha(c, 0.14);
            ctx.beginPath();
            if( ctx.roundRect ) ctx.roundRect(right - w - 4, ty, w, 14, 7); else ctx.rect(right - w - 4, ty, w, 14);
            ctx.fill();
            ctx.fillStyle = c;
            ctx.textBaseline = 'middle';
            ctx.textAlign = 'left';
            ctx.fillText(text, right - w + 1, ty + 7.5);
        }

        ctx.restore();
    },

    afterEvent: (chart, evt) => {
        const ev = chart.callerInstance?.events;
        if( !ev?.list?.length ) return;
        const { chartArea: { top, left, right } } = chart;
        let hover = null;
        if( evt.type !== 'mouseout' && evt.y >= top - 4 && evt.y <= top + 18 && evt.x >= left - 4 && evt.x <= right + 4 ) {
            let best = 10;
            for( const m of chart.hecEventMarks ?? [] ) {
                const d = Math.abs(m.x - evt.x);
                if( d < best ) { best = d; hover = m; }
            }
        }
        const key = hover ? hover.key : null;
        if( key !== chart.hecEventHover ) {
            chart.hecEventHover = key;
            chart.canvas.style.cursor = hover ? 'pointer' : '';
            chart.draw();
        }
    },

    afterDatasetsDraw: (chart) => {
        const inst = chart.callerInstance;
        if( !inst ) return;
        const { ctx, chartArea: { top, bottom, left, right } } = chart;
        const xs = chart.scales['x-axis-0'];
        if( !xs ) return;
        const accent = accentColor(chart);
        const dark = inst.ui?.darkMode;

        // Events: close events are grouped in one marker, so busy automations don't cover
        // the graph. Only the marker under the pointer gets a line down the plot area.
        chart.hecEventMarks = [];
        const ev = inst.events;
        if( ev?.list?.length && ( chart.config.type !== 'timeline' || ev.onTimelines ) ) {
            const t0 = xs.min, t1 = xs.max;
            const groups = [];
            for( const e of ev.list ) {
                if( e.t < t0 || e.t > t1 ) continue;
                const x = xs.getPixelForValue(e.t);
                const g = groups[groups.length - 1];
                if( g && x - g.x0 < 16 ) { g.items.push(e); g.x1 = x; }
                else groups.push({ x0: x, x1: x, items: [e] });
            }
            ctx.save();
            let hovered = null;
            for( const g of groups ) {
                const x = Math.round((g.x0 + g.x1) / 2) + 0.5;
                const key = `${g.items[0].t}|${g.items.length}`;
                const m = { x, key, g };
                chart.hecEventMarks.push(m);
                if( key === chart.hecEventHover ) hovered = m;
                const n = g.items.length;
                const color = g.items[0].color ?? accent;
                const r = ( n > 1 ) ? 5.5 : 4.5;
                ctx.fillStyle = color;
                ctx.strokeStyle = dark ? '#1c1c1c' : '#ffffff';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(x, top + 2 + r * 1.5);
                ctx.lineTo(x - r, top + 2);
                ctx.lineTo(x + r, top + 2);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
            }
            if( hovered ) {
                const g = hovered.g, n = g.items.length;
                const color = g.items[0].color ?? accent;
                ctx.strokeStyle = withAlpha(color, 0.6);
                ctx.lineWidth = 1;
                ctx.setLineDash([3, 3]);
                ctx.beginPath();
                ctx.moveTo(hovered.x, top + 12);
                ctx.lineTo(hovered.x, bottom);
                ctx.stroke();
                ctx.setLineDash([]);
                const fmt = ( t1 - t0 > 86400000 ) ? 'D MMM HH:mm' : 'HH:mm';
                const mo = window.HXLocal_moment;
                let text;
                if( n === 1 ) text = `${mo(g.items[0].t).format(fmt)} · ${g.items[0].name}`;
                else {
                    const names = new Set(g.items.map(e => e.name));
                    const span = `${mo(g.items[0].t).format(fmt)}–${mo(g.items[n - 1].t).format('HH:mm')}`;
                    text = ( names.size === 1 ) ? `${span} · ${n} × ${g.items[0].name}` : `${span} · ${n} ${i18n('ui.tools.events')}`;
                }
                const w = pillWidth(ctx, text);
                const lx = Math.max(left, Math.min(right - w, hovered.x - w / 2));
                pill(ctx, lx, top + 14, text, color, '#ffffff', 'left');
            }
            ctx.restore();
        }

        // Pinned cursor (touch)
        const pin = inst.state?.pin;
        if( pin === undefined || pin === null ) return;
        const x = xs.getPixelForValue(pin);
        if( !( x >= left && x <= right ) ) return;

        ctx.save();
        ctx.strokeStyle = withAlpha(accent, 0.9);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(Math.round(x) + 0.5, top);
        ctx.lineTo(Math.round(x) + 0.5, bottom);
        ctx.stroke();

        const type = chart.config.type;
        const bg = dark ? 'rgba(40,42,46,0.94)' : 'rgba(255,255,255,0.96)';
        const fg = dark ? '#e8eaed' : '#1f1f1f';
        const right_side = x < (left + right) / 2;

        if( type === 'line' || type === 'bar' ) {
            const ys = chart.scales['y-axis-0'];
            const labels = [];
            chart.data.datasets.forEach((ds, i) => {
                if( !chart.isDatasetVisible(i) ) return;
                const v = valueAt(ds, type, pin);
                if( v === undefined ) return;
                const y = Math.max(top, Math.min(bottom, ys.getPixelForValue(v)));
                const color = ds.borderColor ?? accent;
                if( type === 'line' ) {
                    ctx.fillStyle = color;
                    ctx.strokeStyle = dark ? '#1c1c1c' : '#ffffff';
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.arc(x, y, 4.5, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.stroke();
                }
                const fmt = chart.minMax?.format ?? ((a, u) => `${Math.round(a * 100) / 100}${u ? ' ' + u : ''}`);
                labels.push({ y, text: fmt(v, ds.unit), color, compare: ds.isCompare });
            });
            // Stack the pills so they don't overlap
            labels.sort((a, b) => a.y - b.y);
            let lastY = -100;
            for( const l of labels ) {
                let y = Math.max(l.y - 9, lastY + 20);
                y = Math.min(y, bottom - 18);
                lastY = y;
                const p = pill(ctx, right_side ? x + 8 : x - 8, y, l.text, bg, fg, right_side ? 'left' : 'right');
                ctx.fillStyle = l.color;
                ctx.fillRect(right_side ? p.left : p.left + p.w - 3, y + 4, 3, 10);
            }
        } else if( type === 'timeline' ) {
            const ys = chart.scales['y-axis-0'];
            chart.data.datasets.forEach((ds, i) => {
                const s = timelineAt(ds, pin);
                if( s === undefined ) return;
                let text = s;
                try { text = chart.options.elements.textFunction(s, chart.data.datasets, i) || s; } catch( e ) {}
                const y = ys.getPixelForValue(null, i, i);
                pill(ctx, right_side ? x + 8 : x - 8, y - 9, String(text), bg, fg, right_side ? 'left' : 'right');
            });
        }

        // Time at the top
        const t1 = xs.max, t0 = xs.min;
        const time = window.HXLocal_moment(pin).format(( t1 - t0 > 86400000 ) ? 'D MMM HH:mm' : 'HH:mm');
        if( chart === inst.graphs?.[0]?.chart ) {
            const w = pillWidth(ctx, time);
            pill(ctx, Math.max(left, Math.min(right - w, x - w / 2)), Math.max(0, top - 2), time, accent, '#ffffff', 'left', 16);
        }

        ctx.restore();
    }
};
