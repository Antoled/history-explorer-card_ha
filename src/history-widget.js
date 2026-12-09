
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

    const c = {};
    for( const k of PASSTHROUGH ) if( w[k] !== undefined ) c[k] = w[k];

    const multiTimeline = type === 'timeline' && ents.length > 1;

    return {
        ...c,
        cardName: w.cardName ?? `widget:${ents.map(e => e.entity).join(',')}`,
        header: 'hide',
        defaultTimeRange: range,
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
            tap_action: w.tap_action?.action ?? w.tap_action ?? 'more-info'
        }
    };
}

export const WIDGET_STYLE = `
    .hec-wg-head { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 4px 16px; padding: 14px 16px 0 16px; cursor: pointer; }
    .hec-wg-title { display: flex; align-items: center; gap: 8px; min-width: 0; font-size: 15px; font-weight: 500; color: var(--secondary-text-color); }
    .hec-wg-title span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .hec-wg-vals { display: flex; flex-wrap: wrap; gap: 4px 18px; justify-content: flex-end; margin-left: auto; }
    .hec-wg-val { display: flex; flex-direction: column; align-items: flex-end; line-height: 1.15; }
    .hec-wg-val b { font-size: 24px; font-weight: 500; color: var(--primary-text-color); font-variant-numeric: tabular-nums; white-space: nowrap; }
    .hec-wg-vals.multi .hec-wg-val b { font-size: 18px; }
    .hec-wg-val small { font-size: 12px; color: var(--secondary-text-color); white-space: nowrap; font-variant-numeric: tabular-nums; }
    .hec-wg-val small i { font-style: normal; display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 5px; vertical-align: 0; }
    .hec-widget #graphlist { padding-top: 0 !important; padding-bottom: 8px !important; margin-top: 4px !important; }
    .hec-widget canvas { cursor: pointer; }
    .hec-widget [id^="ca-"] { display: none !important; }
    .hec-widget.spark #graphlist { padding: 0 !important; margin-top: 6px !important; }
    .hec-wg-pulse { position: absolute; left: 0; top: 0; pointer-events: none; }
`;

export function widgetHeaderHtml(instance)
{
    const w = instance.widget;
    if( !w?.show?.header ) return '';
    const hass = instance._hass;
    const first = w.entities[0].entity;
    const title = w.title ?? ( ( w.entities.length === 1 ) ? ( w.entities[0].name ?? hass?.states?.[first]?.attributes?.friendly_name ?? first ) : '' );
    const icon = w.icon ?? ( w.entities.length === 1 ? hass?.states?.[first]?.attributes?.icon : undefined );
    return `<div class="hec-wg-head" id="hec-wg-head">
        <div class="hec-wg-title">${icon ? `<ha-icon icon="${icon}" style="--mdc-icon-size:20px"></ha-icon>` : ''}<span>${title ?? ''}</span></div>
        <div class="hec-wg-vals${w.entities.length > 1 ? ' multi' : ''}" id="hec-wg-vals"></div>
    </div>`;
}

function fmtNumber(instance, v, unit)
{
    const lang = instance._hass?.locale?.language ?? instance._hass?.language;
    const d = instance.pconfig.roundingPrecision ?? 2;
    let s;
    try { s = v.toLocaleString(lang, { maximumFractionDigits: Math.abs(v) >= 100 ? Math.min(d, 1) : d }); } catch( e ) { s = String(Math.round(v * 100) / 100); }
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

// Refresh the values in the header: current state, and change (line) or total (bar) over the window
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

    let html = '';
    if( w.type === 'timeline' && multi ) { box.innerHTML = ''; return; }
    w.entities.slice(0, 4).forEach((e, i) => {
        const ds = g?.chart?.data?.datasets?.[i];
        let sub = '', main = null;
        if( ds && Array.isArray(ds.data) && ( w.type === 'line' || w.type === 'bar' ) ) {
            const pts = ds.data.filter(p => { const t = toMs(p.x); return t >= t0 && t <= t1 && isFinite(Number(p.y)); });
            if( w.type === 'bar' ) {
                // Meters: the consumption in the window is the headline, the meter reading goes below
                const tot = pts.reduce((a, p) => a + Number(p.y), 0);
                if( pts.length ) { main = fmtNumber(instance, tot, ds.unit); sub = stateText(instance, e.entity); }
            } else if( pts.length > 1 ) {
                const d = Number(pts[pts.length - 1].y) - Number(pts[0].y);
                const arrow = Math.abs(d) < 1e-9 ? '•' : d > 0 ? '▲' : '▼';
                sub = `${arrow} ${fmtNumber(instance, Math.abs(d), ds.unit)}`;
            }
        }
        const color = ( typeof ds?.borderColor === 'string' ) ? ds.borderColor : null;
        const name = multi ? ( e.name ?? instance._hass?.states?.[e.entity]?.attributes?.friendly_name ?? e.entity ) : '';
        const subLine = [ multi && color ? `<i style="background:${color}"></i>${name}` : '', sub ].filter(Boolean).join(' · ');
        html += `<div class="hec-wg-val"><b>${main ?? stateText(instance, e.entity)}</b>${subLine ? `<small>${subLine}</small>` : ''}</div>`;
    });
    if( box.innerHTML !== html ) box.innerHTML = html;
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
