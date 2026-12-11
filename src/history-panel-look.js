// --------------------------------------------------------------------------------------
// Appearance settings of the more info panel: graph height, line style, thickness, fill
// and colour. Chosen in a small popup and kept on this device (localStorage).
// --------------------------------------------------------------------------------------

import { ICONS } from "./history-ui.js";
import { i18n } from "./languages.js";

const KEY = 'history-explorer-panel-look';
export const LOOK_HEIGHTS = { s: 180, m: 250, l: 360, xl: 480 };
const COLORS = ['#3e95cd', '#26a69a', '#66bb6a', '#ffca28', '#ff7043', '#ef5350', '#ab47bc', '#78909c'];

export function readLook()
{
    try { return JSON.parse(window.localStorage.getItem(KEY)) ?? {}; } catch( e ) { return {}; }
}

function saveLook(l)
{
    try { window.localStorage.setItem(KEY, JSON.stringify(l)); } catch( e ) {}
}

// Height in px for the graph area. 'auto' grows with the screen height.
export function lookHeight(look, config, mobile)
{
    const sel = look.height ?? ( config?.lineGraphHeight ? null : 'auto' );
    if( sel && LOOK_HEIGHTS[sel] ) return LOOK_HEIGHTS[sel];
    if( sel === 'auto' ) {
        // A share of the screen height: on phones the graph uses the room left under the toolbar and chips
        const h = window.innerHeight * ( mobile ? 0.55 : 0.42 );
        return Math.round(Math.max(250, Math.min(mobile ? 640 : 460, h)));
    }
    return ( config?.lineGraphHeight ?? 250 ) * 1;
}

// Apply line style, width, fill and colour to the entity of a line / bar graph
export function applyLook(look, entity, type)
{
    const col = look.colors?.[entity.entity];
    if( col ) {
        entity.color = col;
        entity.fill = 'rgba(0,0,0,0)';
        entity.gradient = true;
    }
    if( type === 'bar' ) { if( col ) entity.fill = col; return; }
    if( look.mode ) entity.lineMode = look.mode;
    if( look.width ) entity.width = look.width;
    if( look.fill === false ) { entity.fill = 'rgba(0,0,0,0)'; entity.gradient = false; }
}

export const LOOK_STYLE = `
    .hec-look {
        position: absolute; z-index: 5;
        width: min(300px, calc(100vw - 48px)); box-sizing: border-box;
        padding: 12px 14px; border-radius: 16px;
        display: flex; flex-direction: column; gap: 10px;
        color: var(--primary-text-color);
        background: var(--card-background-color, var(--ha-card-background, #fff));
        border: 1px solid var(--divider-color, rgba(127,127,127,0.25));
        box-shadow: 0 6px 24px rgba(0,0,0,0.28);
    }
    .hec-look[hidden] { display: none; }
    .hec-look-row { display: flex; flex-direction: column; gap: 6px; }
    .hec-look-row > span { font-size: 12px; color: var(--secondary-text-color); }
    .hec-seg { display: flex; border-radius: 10px; overflow: hidden; border: 1px solid var(--divider-color, rgba(127,127,127,0.3)); }
    .hec-seg button {
        flex: 1 1 0; min-width: 0; padding: 7px 4px; border: none; background: transparent; color: inherit;
        font: inherit; font-size: 13px; cursor: pointer; border-left: 1px solid var(--divider-color, rgba(127,127,127,0.3));
    }
    .hec-seg button:first-child { border-left: none; }
    .hec-seg button[aria-pressed="true"] { background: color-mix(in srgb, var(--primary-color, #03a9f4) 22%, transparent); color: var(--primary-color, #03a9f4); font-weight: 600; }
    .hec-swatches { display: flex; flex-wrap: wrap; gap: 6px; }
    .hec-swatches button {
        width: 24px; height: 24px; border-radius: 50%; padding: 0; cursor: pointer;
        border: 2px solid transparent; outline: none; background-clip: padding-box;
        font-size: 11px; color: var(--secondary-text-color);
    }
    .hec-swatches button[aria-pressed="true"] { box-shadow: 0 0 0 2px var(--card-background-color, #fff), 0 0 0 4px var(--primary-text-color); }
    .hec-swatches .auto { background: conic-gradient(#3e95cd, #66bb6a, #ffca28, #ef5350, #ab47bc, #3e95cd); }
    .hec-look-reset { align-self: flex-end; border: none; background: transparent; color: var(--primary-color, #03a9f4); font: inherit; font-size: 13px; cursor: pointer; padding: 2px 0; }
`;

// Build / toggle the popup under the button, inside 'host' (position: relative).
// onChange(look) rebuilds the graph.
export function toggleLookMenu(host, btn, entityId, type, onChange)
{
    let pop = host.querySelector(':scope > .hec-look');
    if( pop && !pop.hidden ) { pop.hidden = true; btn.setAttribute('aria-expanded', 'false'); return; }
    pop?.remove();
    pop = document.createElement('div');
    pop.className = 'hec-look';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', i18n('ui.tools.look'));
    host.appendChild(pop);
    const hr = host.getBoundingClientRect(), br = btn.getBoundingClientRect();
    pop.style.top = `${br.bottom - hr.top + 6}px`;
    pop.style.right = '0px';
    btn.setAttribute('aria-expanded', 'true');

    // Close when clicking outside
    if( btn.hecOutside ) window.removeEventListener('pointerdown', btn.hecOutside, true);
    btn.hecOutside = (ev) => {
        if( pop.hidden || !pop.isConnected ) return;
        const path = ev.composedPath();
        if( path.includes(pop) || path.includes(btn) ) return;
        pop.hidden = true;
        btn.setAttribute('aria-expanded', 'false');
    };
    window.addEventListener('pointerdown', btn.hecOutside, true);

    function seg(key, opts, cur)
    {
        return `<div class="hec-seg" data-key="${key}">` + opts.map(([v, t]) =>
            `<button data-v="${v}" aria-pressed="${String(cur) === String(v)}">${t}</button>`).join('') + '</div>';
    }

    function render()
    {
        const look = readLook();
        const line = ( type === 'line' );
        const h = look.height ?? 'auto';
        const col = look.colors?.[entityId] ?? '';
        pop.innerHTML =
            `<div class="hec-look-row"><span>${i18n('ui.tools.look_height')}</span>` +
                seg('height', [['s', 'S'], ['m', 'M'], ['l', 'L'], ['xl', 'XL'], ['auto', i18n('ui.tools.look_auto')]], h) + '</div>' +
            ( line ? `<div class="hec-look-row"><span>${i18n('ui.tools.look_line')}</span>` +
                seg('mode', [['curves', i18n('ui.tools.look_curves')], ['lines', i18n('ui.tools.look_lines')], ['stepped', i18n('ui.tools.look_stepped')]], look.mode ?? 'curves') + '</div>' +
              `<div class="hec-look-row"><span>${i18n('ui.tools.look_width')}</span>` +
                seg('width', [[1, '1'], [2, '2'], [3, '3'], [4, '4']], look.width ?? 2) + '</div>' +
              `<div class="hec-look-row"><span>${i18n('ui.tools.look_fill')}</span>` +
                seg('fill', [['true', i18n('ui.tools.look_on')], ['false', i18n('ui.tools.look_off')]], look.fill === false ? 'false' : 'true') + '</div>' : '' ) +
            ( type === 'line' || type === 'bar' ? `<div class="hec-look-row"><span>${i18n('ui.tools.look_color')}</span><div class="hec-swatches">` +
                `<button class="auto" data-c="" aria-pressed="${!col}" aria-label="Auto" title="Auto"></button>` +
                COLORS.map(c => `<button data-c="${c}" style="background:${c}" aria-pressed="${col === c}" aria-label="${c}"></button>`).join('') +
              '</div></div>' : '' ) +
            `<button class="hec-look-reset">${i18n('ui.tools.look_reset')}</button>`;

        pop.querySelectorAll('.hec-seg button').forEach(b => b.onclick = () => {
            const key = b.parentNode.dataset.key;
            const l = readLook();
            let v = b.dataset.v;
            if( key === 'width' ) v = Number(v);
            if( key === 'fill' ) v = ( v === 'true' );
            l[key] = v;
            saveLook(l); render(); onChange(l);
        });
        pop.querySelectorAll('.hec-swatches button').forEach(b => b.onclick = () => {
            const l = readLook();
            l.colors = l.colors ?? {};
            if( b.dataset.c ) l.colors[entityId] = b.dataset.c; else delete l.colors[entityId];
            saveLook(l); render(); onChange(l);
        });
        pop.querySelector('.hec-look-reset').onclick = () => {
            const l = readLook();
            const colors = l.colors ?? {};
            delete colors[entityId];
            saveLook({ colors }); render(); onChange(readLook());
        };
    }

    render();
}
