
// --------------------------------------------------------------------------------------
// Chartjs min / max plugin (used by the more-info panel)
//
// Finds the lowest and highest value currently visible on line and bar graphs, reports
// them through pconfig.minMax.onUpdate() and, when enabled, draws a dashed reference
// line, a marker and a value label for each of them. Also paints a soft vertical
// gradient under line graphs when pconfig.modernStyle is set.
// --------------------------------------------------------------------------------------

export const MIN_COLOR = '#1e88e5';
export const MAX_COLOR = '#f4511e';

export function hexToRgba(hex, alpha)
{
    if( typeof hex !== 'string' ) return null;
    let h = hex.trim();
    const m = h.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
    if( m ) return `rgba(${m[1]},${m[2]},${m[3]},${alpha})`;
    if( h[0] !== '#' ) return null;
    h = h.slice(1);
    if( h.length === 3 ) h = h.split('').map(c => c + c).join('');
    if( h.length < 6 ) return null;
    const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    if( isNaN(r) || isNaN(g) || isNaN(b) ) return null;
    return `rgba(${r},${g},${b},${alpha})`;
}

function findExtremes(chart)
{
    const { chartArea: { left, right } } = chart;

    let min = null, max = null, count = 0;

    chart.data.datasets.forEach((dataset, di) => {
        if( dataset.isCompare ) return;
        if( !chart.isDatasetVisible(di) ) return;
        count++;
        const meta = chart.getDatasetMeta(di);
        const data = dataset.data;
        if( !Array.isArray(data) ) return;
        for( let i = 0; i < meta.data.length; i++ ) {
            const el = meta.data[i];
            const d = data[i];
            if( !el || !el._view || !d ) continue;
            const v = Number(d.y);
            if( !isFinite(v) ) continue;
            const x = el._view.x;
            if( x < left - 0.5 || x > right + 0.5 ) continue;
            if( !min || v < min.value ) min = { value: v, time: d.x, x: x, y: el._view.y, unit: dataset.unit, name: dataset.name };
            if( !max || v > max.value ) max = { value: v, time: d.x, x: x, y: el._view.y, unit: dataset.unit, name: dataset.name };
        }
    });

    return { min, max, multi: count > 1 };
}

function roundRect(ctx, x, y, w, h, r)
{
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
}

function drawMarker(chart, p, color, text, above, alpha = 1)
{
    const { ctx, chartArea: { top, bottom, left, right } } = chart;

    ctx.save();
    ctx.globalAlpha = alpha;

    // Dashed reference line across the whole graph
    ctx.lineWidth = 1;
    ctx.strokeStyle = hexToRgba(color, 0.7) ?? color;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(left, p.y);
    ctx.lineTo(right, p.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Marker on the sample
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = chart.options.plugins?.minmax?.markerOutline ?? '#ffffff';
    ctx.stroke();

    // Value label, kept inside the chart area
    ctx.font = '600 11px Roboto, "Helvetica Neue", Helvetica, Arial, sans-serif';
    const tw = ctx.measureText(text).width;
    const w = tw + 12, h = 18;
    // The curve lies entirely below the max line and above the min line, so the free
    // space is above the max and below the min. Use it when there is room, otherwise
    // put the label beside the marker, centered on the reference line.
    let lx, ly;
    const outY = above ? p.y - h - 8 : p.y + 8;
    if( outY >= top + 1 && outY + h <= bottom - 1 ) {
        lx = Math.max(left + 2, Math.min(right - w - 2, p.x - w / 2));
        ly = outY;
    } else {
        lx = ( p.x + 10 + w <= right - 2 ) ? p.x + 10 : p.x - 10 - w;
        lx = Math.max(left + 2, lx);
        ly = Math.max(top + 1, Math.min(bottom - h - 1, p.y - h / 2));
    }

    roundRect(ctx, lx, ly, w, h, h / 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(text, lx + 6, ly + h / 2 + 0.5);

    ctx.restore();
}

export const minmax_plugin = {

    id: 'minmax',

    beforeDatasetsDraw: (chart) => {
        const pconfig = chart.callerInstance?.pconfig;
        if( !pconfig?.modernStyle || chart.config.type !== 'line' ) return;
        const { ctx, chartArea: { top, bottom } } = chart;
        if( !(bottom > top) ) return;
        chart.data.datasets.forEach((dataset, di) => {
            const meta = chart.getDatasetMeta(di);
            const view = meta?.dataset?._view;
            if( !view ) return;
            if( !dataset.gradientFill ) return;
            const c0 = hexToRgba(dataset.borderColor, 0.28);
            const c1 = hexToRgba(dataset.borderColor, 0.0);
            if( !c0 ) return;
            const gradient = ctx.createLinearGradient(0, top, 0, bottom);
            gradient.addColorStop(0, c0);
            gradient.addColorStop(1, c1);
            view.backgroundColor = gradient;
        });
    },

    afterDatasetsDraw: (chart) => {
        const pconfig = chart.callerInstance?.pconfig;
        const mm = chart.minMax ?? pconfig?.minMax;
        if( !mm ) return;
        if( chart.config.type === 'timeline' ) { if( mm.onDraw ) mm.onDraw(chart); return; }
        if( chart.config.type !== 'line' && chart.config.type !== 'bar' ) return;

        const e = findExtremes(chart);

        if( mm.onUpdate ) mm.onUpdate(e);

        if( mm.onDraw ) mm.onDraw(chart);

        const fmt = mm.format ?? (v => String(v));

        // Fade the markers in when they are switched on
        const alphaOf = (which) => {
            const t = mm.fadeStart?.[which];
            if( !t ) return 1;
            const a = Math.min(1, (performance.now() - t) / 220);
            if( a < 1 ) {
                if( !chart.hecFadeQueued ) {
                    chart.hecFadeQueued = true;
                    requestAnimationFrame(() => { chart.hecFadeQueued = false; chart.draw(); });
                }
            } else
                mm.fadeStart[which] = 0;
            return a;
        };

        if( mm.showMax && e.max ) drawMarker(chart, e.max, MAX_COLOR, fmt(e.max.value, e.max.unit), true, alphaOf('max'));
        if( mm.showMin && e.min && (!mm.showMax || !e.max || e.min.x !== e.max.x || e.min.y !== e.max.y) )
            drawMarker(chart, e.min, MIN_COLOR, fmt(e.min.value, e.min.unit), false, alphaOf('min'));
    }

};


// --------------------------------------------------------------------------------------
// Chartjs reveal animation plugin
//
// The first time a graph receives data, it is drawn progressively from left to right.
// Panning and zooming stay instant.
// --------------------------------------------------------------------------------------

const reducedMotion = () => {
    try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch( e ) { return false; }
};

export function startReveal(chart, duration = 650)
{
    if( reducedMotion() ) return;
    chart.hecReveal = { start: performance.now(), duration };
    const step = () => {
        if( !chart.hecReveal ) return;
        chart.draw();
        if( performance.now() - chart.hecReveal.start < chart.hecReveal.duration ) requestAnimationFrame(step);
        else { chart.hecReveal = null; chart.draw(); }
    };
    requestAnimationFrame(step);
}

export const reveal_plugin = {

    id: 'hecreveal',

    beforeDatasetsDraw: (chart) => {
        const r = chart.hecReveal;
        if( !r ) return;
        const p = Math.min(1, (performance.now() - r.start) / r.duration);
        const e = 1 - Math.pow(1 - p, 3);
        const { ctx, chartArea: { left, right, top, bottom } } = chart;
        ctx.save();
        r.clipped = true;
        ctx.beginPath();
        ctx.rect(left - 2, top - 20, (right - left + 4) * e, bottom - top + 40);
        ctx.clip();
    },

    afterDatasetsDraw: (chart) => {
        const r = chart.hecReveal;
        if( r?.clipped ) {
            r.clipped = false;
            chart.ctx.restore();
        }
    }

};
