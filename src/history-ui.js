
// --------------------------------------------------------------------------------------
// Shared UI pieces for the card and the more-info panel: icons, styles and the
// Min / Max chips logic.
// --------------------------------------------------------------------------------------

export const ICONS = {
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
    .hec-chip-icon { display: inline-flex; color: var(--hec-chip-color); }
    .hec-chip-label { font-weight: 500; }
    .hec-chip-value { color: var(--secondary-text-color); font-variant-numeric: tabular-nums; }
    .hec-chip:hover { background-color: rgba(127,127,127,0.10); }
    .hec-chip[aria-pressed="true"] {
        border-color: transparent !important;
        background-color: color-mix(in srgb, var(--hec-chip-color) 16%, transparent);
    }
    .hec-chip[aria-pressed="true"] .hec-chip-value { color: var(--primary-text-color); }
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
        return { min: !!d?.min, max: !!d?.max };
    } catch( e ) {
        return { min: false, max: false };
    }
}

export function writeMinMaxState(key, s)
{
    try {
        const all = JSON.parse(window.localStorage.getItem(STORAGE_KEY)) ?? {};
        all[key] = { min: s.min, max: s.max };
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
    } catch( e ) {}
}

export function chipsHtml(id)
{
    return `<div class="hec-chips hec-graph-chips">
        <button id="hmx-${id}" class="hec-chip hec-max" aria-pressed="false" title="Max"><span class="hec-chip-icon">${svgString(ICONS.up)}</span><span class="hec-chip-label">Max</span><span class="hec-chip-value">–</span></button>
        <button id="hmn-${id}" class="hec-chip hec-min" aria-pressed="false" title="Min"><span class="hec-chip-icon">${svgString(ICONS.down)}</span><span class="hec-chip-label">Min</span><span class="hec-chip-value">–</span></button>
    </div>`;
}

// Creates the min/max controller object read by the Chart.js minmax plugin and wires the two chips
export function createMinMax(instance, chipMin, chipMax, storageKey, redraw)
{
    const moment = window.HXLocal_moment;
    const state = readMinMaxState(storageKey);
    const lang = instance._hass?.locale?.language ?? instance._hass?.language;
    const digits = instance.pconfig.roundingPrecision;

    const formatValue = (v, unit) => {
        let s;
        try { s = v.toLocaleString(lang, { maximumFractionDigits: digits }); } catch( e ) { s = String(Math.round(v * 10 ** digits) / 10 ** digits); }
        return unit ? `${s} ${unit}` : s;
    };

    const formatTime = (t) => {
        const m = moment(t);
        if( !m.isValid() ) return '';
        const days = moment(instance.endTime).diff(moment(instance.startTime), 'hours') > 24;
        return m.format(days ? 'D MMM HH:mm' : 'HH:mm');
    };

    let last = '';

    const mm = {
        showMin: state.min,
        showMax: state.max,
        format: formatValue,
        onUpdate: (e) => {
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
        }
    };

    const sync = () => {
        chipMin.setAttribute('aria-pressed', String(state.min));
        chipMax.setAttribute('aria-pressed', String(state.max));
        mm.showMin = state.min;
        mm.showMax = state.max;
    };

    const toggle = (which) => {
        state[which] = !state[which];
        writeMinMaxState(storageKey, state);
        sync();
        redraw();
    };

    chipMin.addEventListener('click', () => toggle('min'));
    chipMax.addEventListener('click', () => toggle('max'));

    sync();

    return mm;
}
