// --------------------------------------------------------------------------------------
// Export the visible graphs as a single PNG image
//
// The image has a header with the title, the visible time range and the active
// comparison, then every graph as it is drawn on screen (including the Min / Max
// markers and the comparison overlay) and the statistics rows when they are shown.
// --------------------------------------------------------------------------------------

import { compareLabel } from "./history-compare.js";

function cssColor(el, prop, fallback)
{
    const v = el ? getComputedStyle(el)[prop] : '';
    if( !v || v === 'transparent' || /rgba\(.*,\s*0\)$/.test(v) ) return fallback;
    return v;
}

export function exportImage(instance, title)
{
    const moment = window.HXLocal_moment;
    const graphs = instance.graphs.filter(g => g.canvas?.isConnected && g.canvas.width > 0 && g.canvas.clientWidth > 0);
    if( !graphs.length ) return;

    const root = instance._this.querySelector('#maincard');
    const dark = !!instance.ui.darkMode;
    const bg = cssColor(root?.closest?.('ha-card') ?? root, 'backgroundColor', null) ?? cssColor(root, 'backgroundColor', dark ? '#1c1c1c' : '#ffffff');
    const fg = cssColor(root, 'color', dark ? '#e1e1e1' : '#212121');
    const fg2 = dark ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.55)';
    const font = 'Roboto, "Helvetica Neue", Helvetica, Arial, sans-serif';

    // Work in the canvases' own resolution so the image is as sharp as the screen
    const k = graphs[0].canvas.width / graphs[0].canvas.clientWidth;
    const pad = 20 * k;
    const width = Math.max(...graphs.map(g => g.canvas.width)) + pad * 2;

    const t0 = moment(instance.startTime), t1 = moment(instance.endTime);
    const sameYear = t0.year() === t1.year() && t0.year() === moment().year();
    const f = sameYear ? 'D MMM HH:mm' : 'D MMM YYYY HH:mm';
    let subtitle = `${t0.format(f)} – ${t1.format(f)}`;
    const cl = compareLabel(instance);
    if( cl ) subtitle += `   ·   vs ${cl}`;

    if( !title ) {
        const names = [];
        for( const g of graphs ) for( const d of g.chart.data.datasets ) if( !d.isCompare && d.name && !names.includes(d.name) ) names.push(d.name);
        if( !names.length ) for( const g of graphs ) for( const l of (g.chart.data.labels ?? []) ) if( l && !names.includes(l) ) names.push(l);
        title = names.slice(0, 4).join(', ') + ( names.length > 4 ? ` +${names.length - 4}` : '' );
    }

    const lineH = 18 * k;
    const statsLines = graphs.map(g => ( g.chart.hecStrip && !g.chart.hecStrip.hidden && g.chart.hecStatsLines ) ? g.chart.hecStatsLines : []);

    const header = 64 * k;
    const gap = 12 * k;
    let height = header + pad;
    graphs.forEach((g, i) => { height += g.canvas.height + gap + statsLines[i].length * lineH; });
    height += 16 * k;

    const out = document.createElement('canvas');
    out.width = Math.ceil(width);
    out.height = Math.ceil(height);
    const ctx = out.getContext('2d');

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, out.width, out.height);

    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = fg;
    ctx.font = `500 ${18 * k}px ${font}`;
    ctx.fillText(title || 'History', pad, pad + 18 * k);
    ctx.fillStyle = fg2;
    ctx.font = `400 ${13 * k}px ${font}`;
    ctx.fillText(subtitle, pad, pad + 40 * k);

    let y = header + pad / 2;
    graphs.forEach((g, i) => {
        for( const line of statsLines[i] ) {
            ctx.fillStyle = fg2;
            ctx.font = `400 ${12.5 * k}px ${font}`;
            ctx.fillText(line, pad, y + 13 * k);
            y += lineH;
        }
        ctx.drawImage(g.canvas, pad, y);
        y += g.canvas.height + gap;
    });

    ctx.fillStyle = fg2;
    ctx.font = `400 ${10 * k}px ${font}`;
    ctx.textAlign = 'right';
    ctx.fillText('History Explorer Card', out.width - pad, out.height - 8 * k);

    const name = `history-${moment().format('YYYY-MM-DD_HHmmss')}.png`;
    out.toBlob((blob) => {
        if( !blob ) return;
        if( typeof saveAs === 'function' ) saveAs(blob, name);
        else {
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = name;
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 5000);
        }
    }, 'image/png');
}
