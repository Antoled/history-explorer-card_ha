
// --------------------------------------------------------------------------------------
// Shared UI pieces for the card and the more-info panel: icons, styles, the Min / Max,
// statistics and comparison chips.
// --------------------------------------------------------------------------------------

import { i18n } from "./languages.js";
import { computeStats, energyParts } from "./history-stats.js";
import { initCompare, setCompare, syncCompareChips } from "./history-compare.js";

export const ICONS = {
    tune: 'M8,13C6.14,13 4.59,14.28 4.14,16H2V18H4.14C4.59,19.72 6.14,21 8,21C9.86,21 11.41,19.72 11.86,18H22V16H11.86C11.41,14.28 9.86,13 8,13M8,19C6.9,19 6,18.1 6,17C6,15.9 6.9,15 8,15C9.1,15 10,15.9 10,17C10,18.1 9.1,19 8,19M19.86,6C19.41,4.28 17.86,3 16,3C14.14,3 12.59,4.28 12.14,6H2V8H12.14C12.59,9.72 14.14,11 16,11C17.86,11 19.41,9.72 19.86,8H22V6H19.86M16,9C14.9,9 14,8.1 14,7C14,5.9 14.9,5 16,5C17.1,5 18,5.9 18,7C18,8.1 17.1,9 16,9Z',
    palette: 'M17.5,12A1.5,1.5 0 0,1 16,10.5A1.5,1.5 0 0,1 17.5,9A1.5,1.5 0 0,1 19,10.5A1.5,1.5 0 0,1 17.5,12M14.5,8A1.5,1.5 0 0,1 13,6.5A1.5,1.5 0 0,1 14.5,5A1.5,1.5 0 0,1 16,6.5A1.5,1.5 0 0,1 14.5,8M9.5,8A1.5,1.5 0 0,1 8,6.5A1.5,1.5 0 0,1 9.5,5A1.5,1.5 0 0,1 11,6.5A1.5,1.5 0 0,1 9.5,8M6.5,12A1.5,1.5 0 0,1 5,10.5A1.5,1.5 0 0,1 6.5,9A1.5,1.5 0 0,1 8,10.5A1.5,1.5 0 0,1 6.5,12M12,3A9,9 0 0,0 3,12A9,9 0 0,0 12,21A1.5,1.5 0 0,0 13.5,19.5C13.5,19.11 13.35,18.76 13.11,18.5C12.88,18.23 12.73,17.88 12.73,17.5A1.5,1.5 0 0,1 14.23,16H16A5,5 0 0,0 21,11C21,6.58 16.97,3 12,3Z',
    left:  'M15.41,16.58L10.83,12L15.41,7.41L14,6L8,12L14,18L15.41,16.58Z',
    right: 'M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z',
    zoom:  'M15.5,14L20.5,19L19,20.5L14,15.5V14.71L13.73,14.43C12.59,15.41 11.11,16 9.5,16A6.5,6.5 0 0,1 3,9.5A6.5,6.5 0 0,1 9.5,3A6.5,6.5 0 0,1 16,9.5C16,11.11 15.41,12.59 14.43,13.73L14.71,14H15.5M9.5,14C12,14 14,12 14,9.5C14,7 12,5 9.5,5C7,5 5,7 5,9.5C5,12 7,14 9.5,14M12,10H10V12H9V10H7V9H9V7H10V9H12V10Z',
    minus: 'M19,13H5V11H19V13Z',
    plus:  'M19,13H13V19H11V13H5V11H11V5H13V11H19V13Z',
    up:    'M7,15L12,10L17,15H7Z',
    down:  'M7,10L12,15L17,10H7Z',
    lock:  'M12,17C10.89,17 10,16.1 10,15C10,13.89 10.89,13 12,13A2,2 0 0,1 14,15A2,2 0 0,1 12,17M18,20V10H6V20H18M18,8A2,2 0 0,1 20,10V20A2,2 0 0,1 18,22H6C4.89,22 4,21.1 4,20V10C4,8.89 4.89,8 6,8H7V6A5,5 0 0,1 12,1A5,5 0 0,1 17,6V8H18M12,3A3,3 0 0,0 9,6V8H15V6A3,3 0 0,0 12,3Z',
    close: 'M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z',
    menu:  'M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z',
    sigma: 'M18,6H8.83L14.83,12L8.83,18H18V20H6V18L12,12L6,6V4H18V6Z',
    compare: 'M13.5,8H12V13L16.28,15.54L17,14.33L13.5,12.25V8M13,3A9,9 0 0,0 4,12H1L4.96,16.03L9,12H6A7,7 0 0,1 13,5A7,7 0 0,1 20,12A7,7 0 0,1 13,19C11.07,19 9.32,18.21 8.06,16.94L6.64,18.36C8.27,20 10.5,21 13,21A9,9 0 0,0 22,12A9,9 0 0,0 13,3Z',
    check: 'M21,7L9,19L3.5,13.5L4.91,12.09L9,16.17L19.59,5.59L21,7Z',
    download: 'M5,20H19V18H5M19,9H15V3H9V9H5L12,16L19,9Z',
    heat:  'M10,4V8H14V4H10M16,4V8H20V4H16M16,10V14H20V10H16M16,16V20H20V16H16M14,20V16H10V20H14M8,20V16H4V20H8M8,14V10H4V14H8M8,8V4H4V8H8M10,14H14V10H10V14M4,2H20A2,2 0 0,1 22,4V20A2,2 0 0,1 20,22H4C2.92,22 2,21.1 2,20V4A2,2 0 0,1 4,2Z',
    back:  'M20,13.5C20,17.09 17.09,20 13.5,20H6V18H13.5C16,18 18,16 18,13.5C18,11 16,9 13.5,9H7.83L10.91,12.09L9.5,13.5L4,8L9.5,2.5L10.92,3.91L7.83,7H13.5C17.09,7 20,9.91 20,13.5Z',
};

// Plain HTML string version, for the parts of the card built with innerHTML
export const svgString = (d, size = 20) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" style="display:block"><path fill="currentColor" d="${d}"></path></svg>`;

export const SHARED_STYLE = `
    .hec-group {
        display: inline-flex;
        align-items: center;
        gap: 2px;
        padding: 2px;
        border-radius: 999px;
        background: var(--secondary-background-color, rgba(127,127,127,0.12));
        line-height: normal;
        vertical-align: middle;
    }
    .hec-group button, .hec-group select, .hec-selector button, .hec-chip, .hec-interval, .hec-close {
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
        margin: 0;
        padding: 0;
        border-radius: 50%;
        transition: background-color 120ms ease;
    }
    .hec-date {
        height: 32px;
        margin: 0;
        padding: 0 10px;
        border-radius: 16px;
        font-size: 14px;
        font-weight: 500;
        white-space: nowrap;
    }
    .hec-select {
        height: 32px;
        margin: 0;
        padding: 0 6px;
        border-radius: 16px;
        font-size: 14px;
        font-weight: 500;
        max-width: 96px;
        outline: none;
    }
    .hec-select option, .hec-interval option {
        color: var(--primary-text-color);
        background-color: var(--card-background-color, var(--ha-card-background, #fff));
    }
    .hec-icon:hover, .hec-date:hover, .hec-select:hover, .hec-close:hover {
        background-color: rgba(127,127,127,0.16);
    }
    .hec-group button:focus-visible, .hec-group select:focus-visible, .hec-chip:focus-visible, .hec-input:focus-visible {
        outline: 2px solid var(--primary-color);
        outline-offset: 1px;
    }
    .hec-input {
        height: 32px;
        box-sizing: border-box;
        padding: 0 12px;
        border-radius: 16px;
        border: 1px solid transparent;
        background: transparent;
        color: var(--primary-text-color);
        font: inherit;
        font-size: 14px;
        outline: none;
    }
    .hec-input::placeholder { color: var(--secondary-text-color); }
    .hec-chips {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
        margin-bottom: 8px;
        line-height: normal;
    }
    .hec-chip {
        --hec-chip-color: var(--primary-color);
        display: inline-flex;
        align-items: center;
        gap: 4px;
        height: 32px;
        padding: 0 12px 0 6px;
        border-radius: 8px;
        border: 1px solid var(--divider-color, rgba(127,127,127,0.3)) !important;
        font-size: 13px;
        color: var(--primary-text-color);
        transition: background-color 120ms ease, border-color 120ms ease;
    }
    .hec-chip.hec-max { --hec-chip-color: #f4511e; }
    .hec-chip.hec-min { --hec-chip-color: #1e88e5; }
    .hec-chip.hec-stats { --hec-chip-color: #8e24aa; }
    .hec-chip.hec-compare { --hec-chip-color: #00897b; }
    .hec-chip.hec-heat { --hec-chip-color: #e65100; padding: 0 6px; }
    .hec-chip-wrap { position: relative; display: inline-flex; }
    .hec-chips .hec-interval { margin-left: auto; height: 32px; align-self: center; }
    .hec-chip-icon { display: inline-flex; color: var(--hec-chip-color); }
    .hec-chip-label { font-weight: 500; }
    .hec-chip-value { color: var(--secondary-text-color); font-variant-numeric: tabular-nums; }
    .hec-chip:hover { background-color: rgba(127,127,127,0.10); }
    .hec-chip[aria-pressed="true"] {
        border-color: transparent !important;
        background-color: color-mix(in srgb, var(--hec-chip-color) 16%, transparent);
    }
    .hec-chip[aria-pressed="true"] .hec-chip-value { color: var(--primary-text-color); }
    .hec-icon[aria-pressed="true"] {
        color: var(--primary-color);
        background-color: color-mix(in srgb, var(--primary-color) 18%, transparent);
    }
    .hec-icon[hidden] { display: none; }
    @keyframes hec-in {
        from { opacity: 0; transform: translateY(-4px); }
        to { opacity: 1; transform: none; }
    }
    .hec-stats-strip {
        display: flex;
        flex-direction: column;
        gap: 6px;
        margin: 0 0 10px 0;
        line-height: normal;
        animation: hec-in 180ms ease-out;
    }
    .hec-stats-strip[hidden] { display: none; }
    .hec-stat-row {
        display: flex;
        flex-wrap: wrap;
        align-items: stretch;
        gap: 6px;
    }
    .hec-stat-name {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        min-width: 0;
        padding-right: 4px;
        font-size: 12px;
        color: var(--secondary-text-color);
    }
    .hec-stat-row.hec-tl .hec-stat { padding: 4px 10px; border-radius: 10px; }
    .hec-stat-row.hec-tl .hec-stat-v { font-size: 13px; }
    .hec-stat-row.hec-tl .hec-stat-name { flex-basis: 100%; }
    @media (min-width: 600px) { .hec-stat-row.hec-tl .hec-stat-name { flex-basis: 110px; } }
    .hec-cmp-mark { display: inline-block; width: 12px; height: 0; margin-right: 4px; vertical-align: middle; border-top: 2px dashed var(--hec-cmp); }
    .hec-stat-dot { width: 8px; height: 8px; border-radius: 50%; flex: none; }
    .hec-stat {
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 1px;
        padding: 6px 12px;
        border-radius: 12px;
        background: var(--secondary-background-color, rgba(127,127,127,0.12));
    }
    .hec-stat-k { font-size: 11px; color: var(--secondary-text-color); letter-spacing: 0.2px; }
    .hec-stat-v { font-size: 15px; font-weight: 500; color: var(--primary-text-color); font-variant-numeric: tabular-nums; white-space: nowrap; }
    .hec-stat-c { font-size: 11px; color: var(--secondary-text-color); font-variant-numeric: tabular-nums; white-space: nowrap; }
    .hec-stat-c .up { color: #e53935; }
    .hec-stat-c .down { color: #43a047; }
    .hec-stat-c .flat { color: var(--secondary-text-color); }
    .hec-popover {
        position: absolute;
        top: calc(100% + 4px);
        left: 0;
        z-index: 6;
        min-width: 210px;
        padding: 6px 0;
        border-radius: 12px;
        box-shadow: 0 4px 16px rgba(0,0,0,0.24);
        border: 1px solid var(--divider-color, rgba(127,127,127,0.25));
        color: var(--primary-text-color);
        background-color: var(--card-background-color, var(--ha-card-background, #fff));
        animation: hec-in 140ms ease-out;
        line-height: normal;
    }
    .hec-popover[hidden] { display: none; }
    .hec-popover button {
        display: flex;
        align-items: center;
        gap: 10px;
        width: 100%;
        padding: 9px 14px;
        border: none;
        background: transparent;
        color: inherit;
        font: inherit;
        font-size: 14px;
        text-align: left;
        cursor: pointer;
    }
    .hec-popover button:hover { background-color: rgba(127,127,127,0.12); }
    .hec-popover .hec-check { width: 18px; display: inline-flex; color: var(--primary-color); }
    .hec-popover .hec-sep { height: 1px; margin: 6px 0; background: var(--divider-color, rgba(127,127,127,0.25)); }
    .hec-popover label {
        display: flex;
        flex-direction: column;
        gap: 4px;
        padding: 0 14px 8px 42px;
        font-size: 12px;
        color: var(--secondary-text-color);
    }
    .hec-popover input[type=date] {
        height: 32px;
        padding: 0 8px;
        border-radius: 8px;
        border: 1px solid var(--divider-color, rgba(127,127,127,0.3));
        background: transparent;
        color: var(--primary-text-color);
        font: inherit;
        font-size: 14px;
        color-scheme: light dark;
    }
    .hec-interval {
        height: 26px;
        padding: 0 6px;
        border-radius: 13px;
        font-size: 12px;
        background: var(--secondary-background-color, rgba(127,127,127,0.12));
    }
    .hec-close {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 26px;
        height: 26px;
        padding: 0;
        border-radius: 50%;
        color: var(--secondary-text-color);
    }
`;

// Additional styles for the card itself (light DOM, inside HA's shadow roots)
export const CARD_STYLE = SHARED_STYLE + `
    history-explorer-card .hec-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
        padding: 0 16px;
        line-height: normal;
    }
    history-explorer-card .hec-selector {
        display: inline-flex;
        align-items: center;
        gap: 2px;
        padding: 2px;
        border-radius: 999px;
        background: var(--secondary-background-color, rgba(127,127,127,0.12));
        flex: 1 1 220px;
        max-width: 560px;
        min-width: 0;
        margin-inline: auto;
        position: relative;
    }
    history-explorer-card .hec-selector .hec-menu { right: 0; top: calc(100% + 4px); }
    history-explorer-card .hec-selector .hec-input { flex: 1 1 auto; min-width: 0; width: auto !important; }
    history-explorer-card .hec-menu {
        display: none;
        position: absolute;
        text-align: left;
        min-width: 180px;
        overflow: auto;
        padding: 4px 0;
        border-radius: 12px;
        box-shadow: 0 4px 16px rgba(0,0,0,0.24);
        border: 1px solid var(--divider-color, rgba(127,127,127,0.25));
        z-index: 3;
        color: var(--primary-text-color);
        background-color: var(--card-background-color, var(--ha-card-background, #fff));
    }
    history-explorer-card .hec-menu a {
        display: block;
        padding: 8px 16px;
        text-decoration: none;
        color: inherit;
        font-size: 14px;
    }
    history-explorer-card .hec-menu a:hover { background-color: rgba(127,127,127,0.12); }
`;


// --------------------------------------------------------------------------------------
// Min / Max chips
// --------------------------------------------------------------------------------------

const STORAGE_KEY = 'history-explorer-minmax';

export function readMinMaxState(key)
{
    try {
        const all = JSON.parse(window.localStorage.getItem(STORAGE_KEY)) ?? {};
        const d = all[key];
        return { min: !!d?.min, max: !!d?.max, stats: !!d?.stats };
    } catch( e ) {
        return { min: false, max: false, stats: false };
    }
}

export function writeMinMaxState(key, s)
{
    try {
        const all = JSON.parse(window.localStorage.getItem(STORAGE_KEY)) ?? {};
        all[key] = { min: s.min, max: s.max, stats: s.stats };
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
    } catch( e ) {}
}

export function chipsHtml(id, opts = {})
{
    const stats = opts.stats !== false, compare = opts.compare !== false, minmax = opts.minmax !== false;
    let html = `<div class="hec-chips hec-graph-chips">`;
    if( minmax ) html += `
        <button id="hmx-${id}" class="hec-chip hec-max" aria-pressed="false" title="Max"><span class="hec-chip-icon">${svgString(ICONS.up)}</span><span class="hec-chip-label">Max</span><span class="hec-chip-value">–</span></button>
        <button id="hmn-${id}" class="hec-chip hec-min" aria-pressed="false" title="Min"><span class="hec-chip-icon">${svgString(ICONS.down)}</span><span class="hec-chip-label">Min</span><span class="hec-chip-value">–</span></button>`;
    if( stats ) html += `
        <button id="hst-${id}" class="hec-chip hec-stats" aria-pressed="false"><span class="hec-chip-icon">${svgString(ICONS.sigma, 18)}</span><span class="hec-chip-label">${i18n('ui.tools.stats')}</span></button>`;
    if( compare ) html += `
        <span class="hec-chip-wrap"><button id="hcp-${id}" class="hec-chip hec-compare" aria-pressed="false" aria-haspopup="menu"><span class="hec-chip-icon">${svgString(ICONS.compare, 18)}</span><span class="hec-chip-label">${i18n('ui.tools.compare')}</span><span class="hec-chip-value" style="display:none"></span></button></span>`;
    if( opts.heat ) html += `
        <button id="hhm-${id}" class="hec-chip hec-heat" aria-pressed="false" aria-label="${i18n('ui.tools.heatmap')}" title="${i18n('ui.tools.heatmap')}"><span class="hec-chip-icon">${svgString(ICONS.heat, 18)}</span></button>`;
    if( opts.extra ) html += opts.extra;
    html += `</div>`;
    if( stats ) html += `<div id="hss-${id}" class="hec-stats-strip" hidden></div>`;
    return html;
}

// Creates the controller object read by the Chart.js minmax plugin and wires the chips:
// Min / Max markers, the statistics strip and the comparison menu. Any chip can be null.
export function createMinMax(instance, chipMin, chipMax, storageKey, redraw, extras = {})
{
    const moment = window.HXLocal_moment;
    const state = readMinMaxState(storageKey);
    const lang = instance._hass?.locale?.language ?? instance._hass?.language;
    const digits = instance.pconfig.roundingPrecision;
    const { chipStats, strip, chipCompare } = extras;

    const num = (v, d = digits) => {
        try { return v.toLocaleString(lang, { maximumFractionDigits: d }); } catch( e ) { return String(Math.round(v * 10 ** d) / 10 ** d); }
    };

    const formatValue = (v, unit) => {
        const s = num(v);
        return unit ? `${s} ${unit}` : s;
    };

    const formatTime = (t) => {
        const m = moment(t);
        if( !m.isValid() ) return '';
        const days = moment(instance.endTime).diff(moment(instance.startTime), 'hours') > 24;
        return m.format(days ? 'D MMM HH:mm' : 'HH:mm');
    };

    let last = '';
    let lastStats = '';
    let statsCache = { data: null, t0: 0, t1: 0, result: null };

    const mm = {
        showMin: state.min,
        showMax: state.max,
        fadeStart: { min: 0, max: 0 },
        format: formatValue,
        onUpdate: (e) => {
            if( !chipMin || !chipMax ) return;
            const txt = (p) => {
                if( !p ) return '–';
                let s = `${formatValue(p.value, p.unit)} · ${formatTime(p.time)}`;
                if( e.multi && p.name ) s += ` · ${p.name}`;
                return s;
            };
            const tMin = txt(e.min), tMax = txt(e.max);
            const key = tMin + '|' + tMax;
            if( key === last ) return;
            last = key;
            chipMin.querySelector('.hec-chip-value').textContent = tMin;
            chipMax.querySelector('.hec-chip-value').textContent = tMax;
        },
        onDraw: (chart) => {
            if( !strip || !state.stats ) return;
            chart.hecStrip = strip;
            const t0 = window.HXLocal_moment(instance.startTime).valueOf();
            const t1 = window.HXLocal_moment(instance.endTime).valueOf();
            const data = chart.data.datasets.map(d => d.data);
            const same = statsCache.result && statsCache.t0 === t0 && statsCache.t1 === t1 &&
                         statsCache.data.length === data.length && statsCache.data.every((d, i) => d === data[i]);
            if( !same ) {
                const opts = {
                    priceFor: instance.pricing ? (ds) => instance.pricing.priceFor(ds, ds.entity_id ? instance.getDeviceClass(ds.entity_id) : undefined) : null,
                    thresholds: ( chart.hecThresholds ?? [] ).filter(t => t.stats !== false && isFinite(Number(t.value))).map(t => Number(t.value))
                };
                statsCache = { data, t0, t1, result: computeStats(chart, t0, t1, opts) };
            }
            const html = renderStats(statsCache.result, chart.config.type, chart);
            if( html !== lastStats ) {
                lastStats = html;
                strip.innerHTML = html;
                chart.hecStatsLines = Array.from(strip.querySelectorAll('.hec-stat-row')).map(r =>
                    Array.from(r.children).map(c => c.classList.contains('hec-stat-name') ? c.textContent.trim() + ':' :
                        Array.from(c.children).map(x => x.textContent.trim()).filter(x => x).join(' ')).join('   '));
            }
        }
    };

    // Statistics strip rendering
    const pct = (a, b) => {
        if( !isFinite(a) || !isFinite(b) || Math.abs(b) < 1e-9 ) return '';
        const p = (a - b) / Math.abs(b) * 100;
        const cls = Math.abs(p) < 0.5 ? 'flat' : p > 0 ? 'up' : 'down';
        return ` <span class="${cls}">${p > 0 ? '+' : ''}${num(p, 0)}%</span>`;
    };
    const cmpLabel = () => instance.compare?.mode ? (chipCompare?.querySelector('.hec-chip-value')?.textContent || '') : '';
    const tile = (k, v, c = '') => `<div class="hec-stat"><span class="hec-stat-k">${k}</span><span class="hec-stat-v">${v}</span>${c ? `<span class="hec-stat-c">${c}</span>` : ''}</div>`;
    const signed = (v, unit) => (v > 0 ? '+' : '') + formatValue(v, unit);

    const money = (v) => {
        const cur = instance.pricing?.currency ?? '€';
        return `${num(v, 2)} ${cur}`;
    };
    const dur = (ms) => {
        const m = Math.round(ms / 60000);
        if( m < 60 ) return `${m} min`;
        const h = Math.floor(m / 60), mm = m % 60;
        if( h < 24 ) return mm ? `${h} h ${mm} min` : `${h} h`;
        const d = Math.floor(h / 24), hh = h % 24;
        return hh ? `${d} ${i18n('ui.tools.u_day')} ${hh} h` : `${d} ${i18n('ui.tools.u_day')}`;
    };
    const costTile = (s, c, cl) => ( s.cost !== undefined ) ? tile(i18n('ui.tools.cost'), money(s.cost), c?.cost !== undefined ? `${cl} ${money(c.cost)}${pct(s.cost, c.cost)}` : '') : '';

    const renderStats = (rows, type, chart) => {
        if( !rows?.length ) return `<div class="hec-stat-row">${tile(i18n('ui.tools.stats'), '–')}</div>`;
        const multi = rows.length > 1;
        const label = cmpLabel();
        const stateName = (st, idx) => {
            try { return chart.options.elements.textFunction(st, chart.data.datasets, idx) || st; } catch( e ) { return st; }
        };
        return rows.map(r => {
            const s = r.stats, c = r.compare;
            // The compared values get a mark in the colour of the comparison line
            const cds = c ? chart.data.datasets.find(d => d.isCompare && d.compareOf === r.index) : null;
            const cl = cds?.hecColor ? `<span class="hec-cmp-mark" style="--hec-cmp:${cds.hecColor}"></span>${label}` : label;
            let h = `<div class="hec-stat-row${type === 'timeline' ? ' hec-tl' : ''}">`;
            if( multi ) h += `<span class="hec-stat-name">${type === 'timeline' ? '' : `<span class="hec-stat-dot" style="background:${r.color}"></span>`}${r.name ?? ''}</span>`;
            if( type === 'timeline' ) {
                if( s.kind === 'onoff' ) {
                    h += tile(i18n('ui.tools.on_time'), dur(s.onMs), `${num(s.pct * 100, 0)}%`);
                    h += tile(i18n('ui.tools.activations'), String(s.count));
                    if( s.onMs > 0 ) {
                        h += tile(i18n('ui.tools.avg_duration'), dur(s.avgMs));
                        h += tile(i18n('ui.tools.longest'), dur(s.maxMs));
                    }
                } else
                    for( const t of s.top ) h += tile(stateName(t.state, r.index), dur(t.ms), `${num(t.pct * 100, 0)}%`);
            } else if( type === 'bar' ) {
                h += tile(i18n('ui.tools.total'), formatValue(s.total, r.unit), c ? `${cl} ${formatValue(c.total, r.unit)}${pct(s.total, c.total)}` : '');
                h += tile(i18n('ui.tools.per_interval'), formatValue(s.perBar, r.unit), c ? `${cl} ${formatValue(c.perBar, r.unit)}` : '');
                h += costTile(s, c, cl);
            } else {
                h += tile(i18n('ui.tools.mean'), formatValue(s.mean, r.unit), c ? `${cl} ${formatValue(c.mean, r.unit)}` : '');
                h += tile(i18n('ui.tools.delta'), signed(s.delta, r.unit), c ? `${cl} ${signed(c.delta, r.unit)}` : '');
                if( s.energyWh !== undefined ) {
                    const [v, u] = energyParts(s.energyWh);
                    let cc = '';
                    if( c?.energyWh !== undefined ) { const [cv, cu] = energyParts(c.energyWh); cc = `${cl} ${formatValue(cv, cu)}${pct(s.energyWh, c.energyWh)}`; }
                    h += tile(i18n('ui.tools.energy'), formatValue(v, u), cc);
                }
                if( s.consumption !== undefined )
                    h += tile(i18n('ui.tools.consumption'), formatValue(s.consumption, r.unit), c?.consumption !== undefined ? `${cl} ${formatValue(c.consumption, r.unit)}${pct(s.consumption, c.consumption)}` : '');
                h += costTile(s, c, cl);
                for( const a of s.above ?? [] )
                    h += tile(`${i18n('ui.tools.above')} ${formatValue(a.value, r.unit)}`, dur(a.ms));
            }
            return h + `</div>`;
        }).join('');
    };

    const sync = () => {
        chipMin?.setAttribute('aria-pressed', String(state.min));
        chipMax?.setAttribute('aria-pressed', String(state.max));
        chipStats?.setAttribute('aria-pressed', String(state.stats));
        if( strip ) strip.hidden = !state.stats;
        mm.showMin = state.min;
        mm.showMax = state.max;
    };

    const toggle = (which) => {
        state[which] = !state[which];
        if( state[which] && (which === 'min' || which === 'max') ) mm.fadeStart[which] = performance.now();
        if( which === 'stats' ) lastStats = '';
        writeMinMaxState(storageKey, state);
        sync();
        redraw();
    };

    // onclick, so wiring the same chips again (more-info entity change) replaces the handlers
    if( chipMin ) chipMin.onclick = () => toggle('min');
    if( chipMax ) chipMax.onclick = () => toggle('max');
    if( chipStats ) chipStats.onclick = () => toggle('stats');

    if( chipCompare && !chipCompare.hecCompareWired ) { chipCompare.hecCompareWired = true; attachCompareMenu(instance, chipCompare); }

    sync();

    return mm;
}


// --------------------------------------------------------------------------------------
// Comparison menu
// --------------------------------------------------------------------------------------

export function attachCompareMenu(instance, chip)
{
    const c = initCompare(instance);
    c.chips.add(chip);
    syncCompareChips(instance);

    const wrap = chip.parentNode;
    let pop = null;

    const close = () => {
        if( pop ) pop.hidden = true;
        chip.setAttribute('aria-expanded', 'false');
        document.removeEventListener('pointerdown', outside, true);
    };

    const outside = (e) => {
        if( !e.composedPath().includes(wrap) ) close();
    };

    const item = (mode, label) => {
        const sel = ( c.mode ?? null ) === mode;
        return `<button data-mode="${mode ?? ''}" role="menuitemradio" aria-checked="${sel}"><span class="hec-check">${sel ? svgString(ICONS.check, 18) : ''}</span>${label}</button>`;
    };

    const build = () => {
        const moment = window.HXLocal_moment;
        const today = moment().format('YYYY-MM-DD');
        const date = c.mode === 'date' ? c.date : moment(instance.startTime).subtract(1, 'day').format('YYYY-MM-DD');
        pop.innerHTML =
            item(null, i18n('ui.tools.compare_off')) +
            `<div class="hec-sep"></div>` +
            item('day', i18n('ui.tools.prev_day')) +
            item('week', i18n('ui.tools.prev_week')) +
            item('month', i18n('ui.tools.prev_month')) +
            item('year', i18n('ui.tools.prev_year')) +
            `<div class="hec-sep"></div>` +
            item('date', i18n('ui.tools.pick_date')) +
            `<label><input type="date" max="${today}" value="${date}" aria-label="${i18n('ui.tools.pick_date')}"></label>`;
        pop.querySelectorAll('button').forEach(b => b.addEventListener('click', (e) => {
            e.stopPropagation();
            const mode = b.dataset.mode || null;
            if( mode === 'date' ) {
                const v = pop.querySelector('input').value;
                if( !v ) { pop.querySelector('input').focus(); return; }
                setCompare(instance, 'date', v);
            } else
                setCompare(instance, mode);
            close();
        }));
        const input = pop.querySelector('input');
        input.addEventListener('click', (e) => e.stopPropagation());
        input.addEventListener('change', () => {
            if( input.value ) { setCompare(instance, 'date', input.value); close(); }
        });
    };

    chip.addEventListener('click', (e) => {
        e.stopPropagation();
        if( !pop ) {
            pop = document.createElement('div');
            pop.className = 'hec-popover';
            pop.setAttribute('role', 'menu');
            pop.hidden = true;
            wrap.appendChild(pop);
        }
        if( !pop.hidden ) { close(); return; }
        build();
        pop.hidden = false;
        chip.setAttribute('aria-expanded', 'true');
        document.addEventListener('pointerdown', outside, true);
    });
}
