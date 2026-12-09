
// --------------------------------------------------------------------------------------
// Widget mode: a compact, fixed graph to keep on a dashboard.
// No toolbar, no entity search, no panning. A header shows the current value and the
// change over the window. Tap opens the more info dialog (the full explorer, when the
// history info panel is enabled).
// --------------------------------------------------------------------------------------

// Options copied unchanged to the card configuration
const PASSTHROUGH = [
    'stateColors', 'stateColorSeed', 'stateTextMode', 'entityOptions', 'cost', 'events', 'lineMode', 'lineWidth',
    'rounding', 'decimation', 'uiColors', 'timeTicks', 'tooltip', 'statistics', 'refresh', 'showUnavailable',
    'axisAddMarginMin', 'axisAddMarginMax', 'uiLayout', 'animations', 'autoFitY', 'timelineBarHeight', 'cursor'
];

export function widgetEntities(w)
{
    let e = w.entities ?? ( w.entity ? [w.entity] : [] );
    if( !Array.isArray(e) ) e = [e];
    return e.map(x => ( typeof x === 'string' ) ? { entity: x } : { ...x }).filter(x => x.entity);
}

export function widgetToCardConfig(w, hass)
{
    const ents = widgetEntities(w);
    if( !ents.length ) throw new Error('history-explorer-widget: add at least one entity (entity: or entities:)');

    const st = hass?.states?.[ents[0].entity];
    const sc = st?.attributes?.state_class, unit = st?.attributes?.unit_of_measurement;
    const type = w.graph ?? ( ( sc === 'total_increasing' || sc === 'total' ) ? 'bar' : ( unit === undefined && sc !== 'measurement' ) ? 'timeline' : 'line' );

    const show = { header: true, extremas: false, axis: true, legend: false, pulse: true, ...( w.show ?? {} ) };
    const spark = w.style === 'sparkline';
    if( spark ) show.axis = false;
    const range = ( w.hours_to_show !== undefined ) ? `${w.hours_to_show}h` : String(w.range ?? '24h');
    // Navigator: the slider covers 'range', the graph shows 'window' (default: one day, or the whole range if shorter)
    const nav = ( show.navigator === true || w.zoom === 'slider' ) && type !== 'timeline' && !spark;
    const win = nav ? String(w.window ?? ( parseSpanMs(range) > 864e5 ? '24h' : range )) : range;

    const c = {};
    for( const k of PASSTHROUGH ) if( w[k] !== undefined ) c[k] = w[k];

    const multiTimeline = type === 'timeline' && ents.length > 1;

    return {
        ...c,
        cardName: w.cardName ?? `widget:${ents.map(e => e.entity).join(',')}`,
        header: 'hide',
        defaultTimeRange: win,
        defaultTimeOffset: w.offset,
        legendVisible: show.legend === true,
        labelsVisible: multiTimeline,
        labelAreaWidth: w.labelAreaWidth ?? ( multiTimeline ? 90 : ( type === 'timeline' || spark ) ? 0 : 46 ),
        timeTicks: w.timeTicks ?? { density: 'low' },
        showCurrentValues: false,
        uiLayout: { ...( w.uiLayout ?? {} ), toolbar: 'hide', selector: 'hide', interval: 'hide' },
        minMax: { enabled: false },
        rangeStats: { enabled: false },
        compare: { enabled: false },
        heatmap: { enabled: false },
        quickRanges: false,
        touch: { pinchZoom: false, tapValues: false },
        graphs: [{
            type,
            entities: ents,
            options: {
                height: w.height ?? ( spark ? 70 : type === 'bar' ? 120 : 150 ),
                interval: w.interval,
                ymin: w.ymin,
                ymax: w.ymax,
                stacked: w.stacked,
                thresholds: w.thresholds,
                bands: w.bands,
                showTimeLabels: show.axis !== false
            }
        }],
        hecWidget: {
            type,
            entities: ents,
            title: w.title,
            icon: w.icon,
            show,
            spark,
            nav: nav ? { span: parseSpanMs(range) } : null,
            tap_action: w.tap_action?.action ?? w.tap_action ?? 'more-info'
        }
    };
}

export const WIDGET_STYLE = `
    .hec-wg-head { display: flex; flex-direction: column; gap: 6px; padding: 14px 16px 0 16px; cursor: pointer; }
    .hec-wg-title { display: flex; align-items: center; gap: 8px; min-width: 0; font-size: 16px; font-weight: 500; color: var(--primary-text-color); }
    .hec-wg-title:empty { display: none; }
    .hec-wg-title span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .hec-wg-vals { display: flex; flex-wrap: wrap; gap: 6px 22px; }
    .hec-wg-vals:empty { display: none; }
    .hec-wg-val { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
    .hec-wg-num { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; line-height: 1; }
    .hec-wg-num b { font-size: 30px; font-weight: 600; letter-spacing: -0.5px; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .hec-wg-vals.multi .hec-wg-num b { font-size: 22px; }
    .hec-wg-num b u { text-decoration: none; font-size: 15px; font-weight: 500; letter-spacing: 0; margin-left: 4px; color: var(--secondary-text-color); }
    .hec-wg-pill { font-size: 12px; font-weight: 600; padding: 3px 8px; border-radius: 8px; white-space: nowrap; font-variant-numeric: tabular-nums;
                   color: var(--secondary-text-color); background: color-mix(in srgb, var(--secondary-text-color) 14%, transparent); }
    .hec-wg-leg { font-size: 12px; color: var(--secondary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .hec-wg-leg i { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 6px; vertical-align: 0; }
    .hec-widget #graphlist { padding-top: 0 !important; padding-bottom: 8px !important; margin-top: 6px !important; }
    .hec-widget canvas { cursor: pointer; }
    .hec-widget [id^="ca-"] { display: none !important; }
    .hec-widget.spark #graphlist { padding: 0 !important; margin-top: 6px !important; }
    .hec-wg-pulse { position: absolute; left: 0; top: 0; pointer-events: none; }
    .hec-wg-nav { position: relative; height: 36px; margin-top: 2px; }
    .hec-wg-nav canvas { position: absolute; inset: 0; width: 100%; height: 100%; touch-action: none; cursor: grab; }
`;

export function widgetHeaderHtml(instance)
{
    const w = instance.widget;
    if( !w?.show?.header ) return '';
    const hass = instance._hass;
    const first = w.entities[0].entity;
    const title = w.title ?? ( ( w.entities.length === 1 ) ? ( w.entities[0].name ?? hass?.states?.[first]?.attributes?.friendly_name ?? first ) : '' );
    const icon = w.icon;
    return `<div class="hec-wg-head" id="hec-wg-head">
        <div class="hec-wg-title">${icon ? `<ha-icon icon="${icon}" style="--mdc-icon-size:20px"></ha-icon>` : ''}${title ? `<span>${title}</span>` : ''}</div>
        <div class="hec-wg-vals${w.entities.length > 1 ? ' multi' : ''}" id="hec-wg-vals"></div>
    </div>`;
}

function fmtNumber(instance, v, unit)
{
    const lang = instance._hass?.locale?.language ?? instance._hass?.language;
    const d = instance.pconfig.roundingPrecision ?? 2;
    let s;
    try { s = v.toLocaleString(lang, { maximumFractionDigits: Math.abs(v) >= 100 ? 0 : Math.abs(v) >= 10 ? Math.min(d, 1) : d }); } catch( e ) { s = String(Math.round(v * 100) / 100); }
    return unit ? `${s} ${unit}` : s;
}

function stateText(instance, id)
{
    const hass = instance._hass;
    const so = hass?.states?.[id];
    if( !so ) return '–';
    try { if( hass.formatEntityState ) return hass.formatEntityState(so); } catch( e ) {}
    const u = so.attributes?.unit_of_measurement;
    return u ? `${so.state} ${u}` : so.state;
}

const toMs = (x) => ( typeof x === 'number' ) ? x : ( x && typeof x.valueOf() === 'number' ) ? x.valueOf() : window.HXLocal_moment(x).valueOf();

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Refresh the values in the header: big current value in the colour of its line, the change over
// the window in a pill (line graphs), or the consumption in the window (bar graphs)
export function updateWidgetHeader(instance)
{
    const w = instance.widget;
    if( !w?.show?.header ) return;
    const box = instance._this?.querySelector?.('#hec-wg-vals');
    if( !box ) return;
    const g = instance.graphs?.[0];
    const t0 = window.HXLocal_moment(instance.startTime).valueOf();
    const t1 = window.HXLocal_moment(instance.endTime).valueOf();
    const multi = w.entities.length > 1;
    const hass = instance._hass;

    let html = '';
    if( w.type === 'timeline' && multi ) { if( box.innerHTML ) box.innerHTML = ''; return; }
    w.entities.slice(0, 4).forEach((e, i) => {
        const ds = g?.chart?.data?.datasets?.[i];
        const so = hass?.states?.[e.entity];
        const unit = ds?.unit ?? so?.attributes?.unit_of_measurement ?? '';
        const color = ( typeof ds?.borderColor === 'string' && w.type !== 'timeline' ) ? ds.borderColor : 'var(--primary-text-color)';
        let num = null, pill = '', caption = '';

        if( ds && Array.isArray(ds.data) && ( w.type === 'line' || w.type === 'bar' ) ) {
            const pts = ds.data.filter(p => { const t = toMs(p.x); return t >= t0 && t <= t1 && isFinite(Number(p.y)); });
            if( w.type === 'bar' ) {
                // Meters: the consumption in the window is the headline, the meter reading goes below
                if( pts.length ) { num = fmtNumber(instance, pts.reduce((a, p) => a + Number(p.y), 0)); caption = stateText(instance, e.entity); }
            } else if( pts.length > 1 ) {
                const d = Number(pts[pts.length - 1].y) - Number(pts[0].y);
                const arrow = Math.abs(d) < 1e-9 ? '•' : d > 0 ? '▲' : '▼';
                pill = `${arrow} ${fmtNumber(instance, Math.abs(d), unit)}`;
            }
        }
        if( num === null ) {
            const v = Number(so?.state);
            num = ( so && so.state !== '' && isFinite(v) && w.type !== 'timeline' ) ? fmtNumber(instance, v) : null;
        }
        const big = ( num !== null ) ? `${esc(num)}${unit ? `<u>${esc(unit)}</u>` : ''}` : esc(stateText(instance, e.entity));
        const name = e.name ?? so?.attributes?.friendly_name ?? e.entity;
        const legend = multi ? `<i style="background:${color}"></i>${esc(name)}` : '';
        const below = [legend, caption ? esc(caption) : ''].filter(Boolean).join(' · ');
        html += `<div class="hec-wg-val"><div class="hec-wg-num"><b style="color:${color}">${big}</b>${pill ? `<span class="hec-wg-pill">${esc(pill)}</span>` : ''}</div>${below ? `<div class="hec-wg-leg">${below}</div>` : ''}</div>`;
    });
    if( box.innerHTML !== html ) box.innerHTML = html;
}

// '30m', '24h', '7d', '2w', '1o' (month), '1y' -> ms
export function parseSpanMs(s)
{
    const m = String(s ?? '').trim().match(/^([\d.]+)\s*([mhdwoy]?)$/);
    if( !m ) return 86400000;
    return Number(m[1]) * { m: 6e4, h: 36e5, d: 864e5, w: 6048e5, o: 2592e6, y: 31536e6 }[m[2] || 'h'];
}

// Rounded bars with a vertical gradient (widgets only, opt-in per chart)
export function installRoundBars()
{
    const R = window.HXLocal_Chart?.elements?.Rectangle;
    if( !R || R.prototype.hecRound ) return;
    const orig = R.prototype.draw;
    R.prototype.hecRound = true;
    R.prototype.draw = function() {
        const chart = this._chart;
        if( !chart?.options?.hecRoundBars ) return orig.apply(this, arguments);
        const vm = this._view, ctx = chart.ctx;
        const left = vm.x - vm.width / 2, w = vm.width;
        const top = Math.min(vm.y, vm.base), bottom = Math.max(vm.y, vm.base), h = bottom - top;
        if( !(w > 0) || !(h > 0.5) ) return;
        const up = vm.y <= vm.base;
        const r = Math.min(4, w / 2, h);
        const c = vm.backgroundColor;
        let fill = c;
        if( typeof c === 'string' ) {
            const g = ctx.createLinearGradient(0, top, 0, bottom);
            const soft = fade(c, 0.45);
            g.addColorStop(0, up ? c : soft);
            g.addColorStop(1, up ? soft : c);
            fill = g;
        }
        ctx.save();
        ctx.fillStyle = fill;
        ctx.beginPath();
        if( up ) {
            ctx.moveTo(left, bottom); ctx.lineTo(left, top + r); ctx.quadraticCurveTo(left, top, left + r, top);
            ctx.lineTo(left + w - r, top); ctx.quadraticCurveTo(left + w, top, left + w, top + r); ctx.lineTo(left + w, bottom);
        } else {
            ctx.moveTo(left, top); ctx.lineTo(left, bottom - r); ctx.quadraticCurveTo(left, bottom, left + r, bottom);
            ctx.lineTo(left + w - r, bottom); ctx.quadraticCurveTo(left + w, bottom, left + w, bottom - r); ctx.lineTo(left + w, top);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    };
}

function fade(c, a)
{
    const s = c.trim();
    if( s[0] === '#' ) {
        let h = s.slice(1);
        if( h.length === 3 ) h = h.split('').map(x => x + x).join('');
        const n = parseInt(h.slice(0, 6), 16);
        return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
    }
    const m = s.match(/^rgba?\(([^)]+)\)/);
    if( m ) { const p = m[1].split(','); return `rgba(${p[0]},${p[1]},${p[2]},${a * ( p[3] !== undefined ? Number(p[3]) : 1 )})`; }
    return s;
}

// Widget look: dashed horizontal grid, no vertical grid, rounded bars
export function applyWidgetLook(chart, type)
{
    const y = chart.options.scales.yAxes[0], x = chart.options.scales.xAxes[0];
    y.gridLines.borderDash = [3, 4];
    x.gridLines.display = false;
    if( type === 'bar' ) {
        installRoundBars();
        chart.options.hecRoundBars = true;
    }
    chart.update();
}

export function widgetTap(instance, entity)
{
    const w = instance.widget;
    if( !w || w.tap_action === 'none' ) return;
    const id = entity ?? w.entities[0].entity;
    instance._this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId: id }, bubbles: true, composed: true }));
}

// Sparkline look: no axes, no grid
export function applySparkline(chart)
{
    const y = chart.options.scales.yAxes[0], x = chart.options.scales.xAxes[0];
    y.ticks.display = false; y.gridLines.display = false; y.gridLines.drawBorder = false; y.scaleLabel.display = false;
    x.ticks.display = false; x.gridLines.display = false; x.gridLines.drawBorder = false;
    chart.options.layout = { padding: { left: 0, right: 6, top: 6, bottom: 2 } };
    chart.update();
}

// Pulsing dot on the latest value of each line, drawn on its own small canvas so the graph
// isn't redrawn every frame. Off when the system asks for reduced motion.
export function startPulse(instance, g)
{
    if( g.type !== 'line' || g.pulse ) return;
    const host = g.canvas.parentNode;
    const c = document.createElement('canvas');
    c.className = 'hec-wg-pulse';
    host.style.position = host.style.position || 'relative';
    host.appendChild(c);
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const state = g.pulse = { c, t0: performance.now(), raf: 0 };

    const frame = (now) => {
        state.raf = 0;
        if( !c.isConnected ) return;
        const chart = g.chart;
        const W = g.canvas.clientWidth, H = g.canvas.clientHeight, dpr = window.devicePixelRatio || 1;
        if( c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr) ) {
            c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
            c.style.width = W + 'px'; c.style.height = H + 'px';
        }
        c.style.left = g.canvas.offsetLeft + 'px';
        c.style.top = g.canvas.offsetTop + 'px';
        const ctx = c.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W, H);
        const xs = chart.scales['x-axis-0'], ys = chart.scales['y-axis-0'];
        const area = chart.chartArea;
        if( xs && ys && area ) {
            const ph = ((now - state.t0) % 1800) / 1800;
            chart.data.datasets.forEach((ds, i) => {
                if( ds.isCompare || !chart.isDatasetVisible(i) || !Array.isArray(ds.data) || !ds.data.length ) return;
                // Latest real sample (not the point that holds the value up to "now")
                const p = ds.data[ds.data.length - 1];
                const x = Math.min(area.right, xs.getPixelForValue(Math.min(Date.now(), toMs(p.x))));
                const y = ys.getPixelForValue(Number(p.y));
                if( !isFinite(x) || !isFinite(y) || x < area.left ) return;
                const col = ( typeof ds.borderColor === 'string' ) ? ds.borderColor : '#03a9f4';
                if( !reduce ) {
                    ctx.globalAlpha = 0.45 * (1 - ph);
                    ctx.fillStyle = col;
                    ctx.beginPath(); ctx.arc(x, y, 3.5 + 9 * ph, 0, Math.PI * 2); ctx.fill();
                }
                ctx.globalAlpha = 1;
                ctx.fillStyle = col;
                ctx.strokeStyle = instance.ui?.darkMode ? '#1c1c1c' : '#ffffff';
                ctx.lineWidth = 2;
                ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            });
        }
        if( !reduce ) state.raf = requestAnimationFrame((t) => setTimeout(() => frame(performance.now()), 30));
    };
    state.redraw = () => { if( reduce ) frame(performance.now()); };
    frame(performance.now());
}

// --------------------------------------------------------------------------------------
// Navigator: overview of the whole range with a window that can be dragged and resized
// --------------------------------------------------------------------------------------

export function startNavigator(instance, g)
{
    const w = instance.widget;
    if( !w?.nav || g.nav ) return;
    const host = g.canvas.parentNode;
    const box = document.createElement('div');
    box.className = 'hec-wg-nav';
    const c = document.createElement('canvas');
    box.appendChild(c);
    host.parentNode.insertBefore(box, host.nextSibling);
    const N = g.nav = { box, c, data: null, fetched: 0, drag: null, timer: 0 };

    const moment = window.HXLocal_moment;
    const range = () => { const now = Date.now(); return [now - w.nav.span, now]; };
    const area = () => { const a = g.chart.chartArea; return { L: a?.left ?? 0, R: a?.right ?? c.clientWidth }; };
    const toX = (t) => { const [a, b] = range(), { L, R } = area(); return L + (t - a) / (b - a) * (R - L); };
    const toT = (x) => { const [a, b] = range(), { L, R } = area(); return a + (x - L) / (R - L) * (b - a); };

    const fetch = () => {
        const [a, b] = range();
        const type = ( g.type === 'bar' ) ? 'change' : 'mean';
        const ids = w.entities.map(e => e.entity);
        const v = instance.version ?? [2023, 1];
        const req = {
            type: ( v[0] > 2022 || v[1] >= 11 ) ? 'recorder/statistics_during_period' : 'history/statistics_during_period',
            start_time: new Date(a).toISOString(), end_time: new Date(b).toISOString(),
            period: ( w.nav.span <= 2 * 864e5 ) ? '5minute' : 'hour',
            statistic_ids: ids, types: [type, 'state', 'sum']
        };
        N.fetched = Date.now();
        instance._hass.callWS(req).then((res) => {
            N.data = ids.map(id => {
                let prev = null;
                return ( res?.[id] ?? [] ).map(r => {
                    let y = r[type];
                    if( type === 'change' && ( y === undefined || y === null ) && r.sum != null ) { y = ( prev === null ) ? null : r.sum - prev; prev = r.sum; }
                    if( type === 'mean' && ( y === undefined || y === null ) ) y = r.state;
                    return { t: toMs(r.start), y };
                }).filter(p => p.y !== null && p.y !== undefined && isFinite(p.y));
            });
            draw();
        }).catch(() => { N.data = null; draw(); });
    };

    const draw = () => {
        if( !c.isConnected ) return;
        const W = c.clientWidth, H = c.clientHeight, dpr = window.devicePixelRatio || 1;
        if( !W || !H ) return;
        if( c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr) ) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
        const ctx = c.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W, H);
        const { L, R } = area();
        const dark = instance.ui?.darkMode;
        const accent = getComputedStyle(c).getPropertyValue('--primary-color').trim() || '#03a9f4';
        const top = 3, bot = H - 3;

        // Track
        ctx.fillStyle = dark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)';
        ctx.beginPath(); if( ctx.roundRect ) ctx.roundRect(L, top, R - L, bot - top, 6); else ctx.rect(L, top, R - L, bot - top); ctx.fill();

        // Overview lines
        (N.data ?? []).forEach((pts, i) => {
            if( pts.length < 2 ) return;
            let lo = Infinity, hi = -Infinity;
            for( const p of pts ) { lo = Math.min(lo, p.y); hi = Math.max(hi, p.y); }
            if( g.type === 'bar' ) lo = Math.min(lo, 0);
            if( hi - lo < 1e-9 ) hi = lo + 1;
            const yOf = (v) => bot - 3 - (v - lo) / (hi - lo) * (bot - top - 8);
            const col = g.chart.data.datasets[i]?.borderColor;
            const color = ( typeof col === 'string' ) ? col : accent;
            ctx.beginPath();
            pts.forEach((p, k) => { const x = toX(p.t), y = yOf(p.y); if( k ) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
            ctx.strokeStyle = fade(color, 0.75); ctx.lineWidth = 1; ctx.stroke();
            ctx.lineTo(toX(pts[pts.length - 1].t), bot); ctx.lineTo(toX(pts[0].t), bot); ctx.closePath();
            ctx.fillStyle = fade(color, 0.12); ctx.fill();
        });

        // Window
        const s = Math.max(L, toX(moment(instance.startTime).valueOf()));
        const e = Math.min(R, toX(moment(instance.endTime).valueOf()));
        ctx.fillStyle = fade(accent, 0.16);
        ctx.fillRect(s, top, Math.max(1, e - s), bot - top);
        ctx.strokeStyle = fade(accent, 0.55); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(s, top + 0.5); ctx.lineTo(e, top + 0.5); ctx.moveTo(s, bot - 0.5); ctx.lineTo(e, bot - 0.5); ctx.stroke();
        for( const x of [s, e] ) {
            ctx.fillStyle = accent;
            ctx.beginPath(); if( ctx.roundRect ) ctx.roundRect(x - 4, top + 5, 8, bot - top - 10, 3); else ctx.rect(x - 4, top + 5, 8, bot - top - 10); ctx.fill();
            ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = 0.85; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(x - 1, H / 2 - 4); ctx.lineTo(x - 1, H / 2 + 4); ctx.moveTo(x + 1, H / 2 - 4); ctx.lineTo(x + 1, H / 2 + 4); ctx.stroke();
            ctx.globalAlpha = 1;
        }
    };

    // Apply a new window [t0, t1] to the graph
    const apply = (t0, t1, final) => {
        const span = t1 - t0;
        const mins = Math.max(1, Math.round(span / 60000));
        if( mins < 60 ) instance.setTimeRangeMinutes(mins, false);
        else {
            const hrs = mins / 60;
            const std = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 24, 48, 72, 96, 120, 144, 168, 336, 504, 720, 2184, 4368, 8760];
            instance.setTimeRange(std.reduce((a, b) => Math.abs(b - hrs) < Math.abs(a - hrs) ? b : a), false);
            instance.activeRange.timeRangeHours = Math.floor(mins / 60);
            instance.activeRange.timeRangeMinutes = mins % 60;
        }
        instance.startTime = moment(t0).format('YYYY-MM-DDTHH:mm:ss');
        instance.endTime = moment(t1).format('YYYY-MM-DDTHH:mm:ss');
        instance.state.autoScroll = Date.now() - t1 < 90000;
        for( const gg of instance.graphs ) {
            const xa = gg.chart.options.scales.xAxes[0];
            xa.time.unit = instance.activeRange.tickStepUnit;
            xa.time.stepSize = instance.activeRange.tickStepSize;
            xa.time.min = instance.startTime;
            xa.time.max = instance.endTime;
            gg.chart.update(0);
        }
        draw();
        clearTimeout(N.timer);
        N.timer = setTimeout(() => { if( !instance.state.loading ) instance.updateHistory(); else N.timer = setTimeout(() => instance.updateHistory(), 400); }, final ? 0 : 250);
    };

    c.addEventListener('pointerdown', (ev) => {
        ev.stopPropagation();
        const r = c.getBoundingClientRect();
        const x = ev.clientX - r.left;
        const s = toX(moment(instance.startTime).valueOf()), e = toX(moment(instance.endTime).valueOf());
        const mode = ( Math.abs(x - s) <= 12 ) ? 'l' : ( Math.abs(x - e) <= 12 ) ? 'r' : ( x > s && x < e ) ? 'm' : 'j';
        N.drag = { mode, x0: x, t0: moment(instance.startTime).valueOf(), t1: moment(instance.endTime).valueOf() };
        c.setPointerCapture(ev.pointerId);
        c.style.cursor = 'grabbing';
        if( mode === 'j' ) {
            const [a, b] = range(), span = N.drag.t1 - N.drag.t0;
            let t0 = toT(x) - span / 2; t0 = Math.max(a, Math.min(b - span, t0));
            N.drag.t0 = t0; N.drag.t1 = t0 + span; N.drag.mode = 'm'; N.drag.x0 = x;
            apply(N.drag.t0, N.drag.t1, false);
        }
    });
    c.addEventListener('pointermove', (ev) => {
        const r = c.getBoundingClientRect();
        const x = ev.clientX - r.left;
        if( !N.drag ) {
            const s = toX(moment(instance.startTime).valueOf()), e = toX(moment(instance.endTime).valueOf());
            c.style.cursor = ( Math.abs(x - s) <= 12 || Math.abs(x - e) <= 12 ) ? 'ew-resize' : ( x > s && x < e ) ? 'grab' : 'pointer';
            return;
        }
        const [a, b] = range();
        const dt = toT(x) - toT(N.drag.x0);
        const minSpan = 30 * 60000;
        let t0 = N.drag.t0, t1 = N.drag.t1;
        if( N.drag.mode === 'm' ) { const span = t1 - t0; t0 = Math.max(a, Math.min(b - span, t0 + dt)); t1 = t0 + span; }
        else if( N.drag.mode === 'l' ) t0 = Math.max(a, Math.min(t1 - minSpan, t0 + dt));
        else t1 = Math.min(b, Math.max(t0 + minSpan, t1 + dt));
        apply(t0, t1, false);
    });
    const end = (ev) => {
        if( !N.drag ) return;
        N.drag = null;
        c.style.cursor = 'grab';
        apply(moment(instance.startTime).valueOf(), moment(instance.endTime).valueOf(), true);
    };
    c.addEventListener('pointerup', end);
    c.addEventListener('pointercancel', end);
    c.addEventListener('click', (ev) => ev.stopPropagation());

    N.redraw = () => { if( Date.now() - N.fetched > 600000 ) fetch(); else draw(); };
    new ResizeObserver(draw).observe(c);
    fetch();
}
