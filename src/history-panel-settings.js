// --------------------------------------------------------------------------------------
// Settings of the more info panel, edited in the dialog itself.
// The choices are saved on the device and applied over the infoPanel YAML of the card.
// --------------------------------------------------------------------------------------

import { readLook, saveLook, LOOK_COLORS } from "./history-panel-look.js";
import { getLanguage } from "./languages.js";

const KEY = 'history-explorer-panel-settings';
const HEC_VERSION = '1.0.68';

export const settingsState = { open: false, reopen: 0, tab: 'graph' };

const TEXT = {
    en: {
        title: 'Settings', close: 'Close',
        tab_graph: 'Graph', tab_time: 'Time', tab_tools: 'Tools', tab_cost: 'Cost', tab_exclude: 'Hide',
        height: 'Height', auto: 'Auto', line: 'Line', curves: 'Curved', lines: 'Straight', stepped: 'Steps',
        width: 'Thickness', fill: 'Fill under the line', color: 'Colour of this entity', theme: 'Theme', light: 'Light', dark: 'Dark',
        decimals: 'Decimals', ticks: 'Time labels', low: 'Few', medium: 'Normal', high: 'Many',
        fit: 'Fit the scale to the visible values', animations: 'Animations', unavailable: 'Show gaps when unavailable',
        range: 'Range when opening', quick: 'Quick ranges (today, this week…)', refresh: 'Update live',
        toolbar: 'Toolbar', invert: 'Swap the zoom buttons', interval: 'Interval selector of bar graphs',
        pinch: 'Pinch to zoom', tap: 'Tap to read the values',
        minmax: 'Max / Min', stats: 'Statistics', compare: 'Compare', compare_color: 'Colour of the compared period',
        heatmap: 'Heat map', events: 'Automations, scripts and scenes on the graph',
        currency: 'Currency', energy: 'Electricity per kWh', gas: 'Gas per m³', water: 'Water per m³',
        price_hint: 'A price (0.25) or a sensor with the price (sensor.price)',
        ex_hint: 'Hidden entities show the standard Home Assistant graph.',
        ex_entity: 'This entity', ex_domain: 'All %1 entities', ex_class: 'All %1 sensors', ex_list: 'Hidden', ex_none: 'Nothing hidden',
        ex_remove: 'Show again',
        reset: 'Reset all', copy: 'Copy YAML', copied: 'Copied', reopen: 'Close and reopen the dialog to see the standard graph.',
        saved: 'Saved on this device',
        card_title: 'Title', show_title: 'Show the title', line_height: 'Height of line graphs', bar_height: 'Height of bar graphs',
        legend: 'Legend', labels: 'Names next to timelines', toolbar_pos: 'Toolbar', selector: 'Entity search', top: 'Top', bottom: 'Bottom', both: 'Both', hidden: 'Hidden',
        hold: 'Keep the value until it changes', hold_hint: 'Auto: across long gaps and when the value goes to 0', always: 'Always', never: 'Never'
    },
    it: {
        title: 'Impostazioni', close: 'Chiudi',
        tab_graph: 'Grafico', tab_time: 'Periodo', tab_tools: 'Strumenti', tab_cost: 'Costo', tab_exclude: 'Escludi',
        height: 'Altezza', auto: 'Auto', line: 'Linea', curves: 'Curva', lines: 'Retta', stepped: 'Gradini',
        width: 'Spessore', fill: 'Riempimento sotto la linea', color: 'Colore di questa entità', theme: 'Tema', light: 'Chiaro', dark: 'Scuro',
        decimals: 'Decimali', ticks: 'Etichette del tempo', low: 'Poche', medium: 'Normali', high: 'Molte',
        fit: 'Adatta la scala ai valori visibili', animations: 'Animazioni', unavailable: 'Mostra i buchi quando non disponibile',
        range: 'Periodo all\'apertura', quick: 'Intervalli rapidi (oggi, questa settimana…)', refresh: 'Aggiorna in tempo reale',
        toolbar: 'Barra degli strumenti', invert: 'Inverti i pulsanti dello zoom', interval: 'Selettore intervallo dei grafici a barre',
        pinch: 'Zoom con due dita', tap: 'Tocca per leggere i valori',
        minmax: 'Max / Min', stats: 'Statistiche', compare: 'Confronta', compare_color: 'Colore del periodo confrontato',
        heatmap: 'Mappa di calore', events: 'Automazioni, script e scene sul grafico',
        currency: 'Valuta', energy: 'Elettricità al kWh', gas: 'Gas al m³', water: 'Acqua al m³',
        price_hint: 'Un prezzo (0,25) o un sensore con il prezzo (sensor.prezzo)',
        ex_hint: 'Le entità escluse mostrano il grafico standard di Home Assistant.',
        ex_entity: 'Questa entità', ex_domain: 'Tutte le entità %1', ex_class: 'Tutti i sensori %1', ex_list: 'Escluse', ex_none: 'Nessuna esclusione',
        ex_remove: 'Mostra di nuovo',
        reset: 'Ripristina tutto', copy: 'Copia YAML', copied: 'Copiato', reopen: 'Chiudi e riapri la finestra per vedere il grafico standard.',
        saved: 'Salvato su questo dispositivo',
        card_title: 'Titolo', show_title: 'Mostra il titolo', line_height: 'Altezza dei grafici a linee', bar_height: 'Altezza dei grafici a barre',
        legend: 'Legenda', labels: 'Nomi accanto alle timeline', toolbar_pos: 'Barra degli strumenti', selector: 'Ricerca entità', top: 'Sopra', bottom: 'Sotto', both: 'Entrambe', hidden: 'Nascosta',
        hold: 'Mantieni il valore fino al cambio', hold_hint: 'Auto: nei buchi lunghi e quando il valore va a 0', always: 'Sempre', never: 'Mai'
    }
};

const t = (k, a) => { const v = ( TEXT[getLanguage()] ?? TEXT.en )[k] ?? TEXT.en[k] ?? k; return a ? v.replace('%1', a) : v; };
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// --------------------------------------------------------------------------------------
// Storage and merge
// --------------------------------------------------------------------------------------

export function readSettings(key = KEY)
{
    try { return JSON.parse(window.localStorage.getItem(key)) ?? {}; } catch( e ) { return {}; }
}

function saveSettings(s, key = KEY)
{
    try { window.localStorage.setItem(key, JSON.stringify(s)); } catch( e ) {}
}

const isObj = (o) => o && typeof o === 'object' && !Array.isArray(o);

function merge(a, b)
{
    if( !isObj(b) ) return b === undefined ? a : b;
    const out = isObj(a) ? { ...a } : {};
    for( const k in b ) out[k] = isObj(b[k]) ? merge(out[k], b[k]) : b[k];
    return out;
}

// The YAML config of the card with the choices made in the dialog on top
export function effectiveConfig(yaml, key = KEY)
{
    return merge(yaml ?? {}, readSettings(key));
}

function getPath(o, path)
{
    return path.split('.').reduce((x, k) => x?.[k], o);
}

function setPath(o, path, v)
{
    const keys = path.split('.');
    let x = o;
    for( const k of keys.slice(0, -1) ) { if( !isObj(x[k]) ) x[k] = {}; x = x[k]; }
    x[keys[keys.length - 1]] = v;
}

// --------------------------------------------------------------------------------------
// YAML export
// --------------------------------------------------------------------------------------

function yamlScalar(v)
{
    if( typeof v === 'string' ) return /^[\w.\-]+$/.test(v) && !/^(true|false|yes|no|on|off|null)$/i.test(v) && isNaN(Number(v)) ? v : `'${v.replace(/'/g, "''")}'`;
    return String(v);
}

function toYaml(o, ind = '')
{
    let s = '';
    for( const [k, v] of Object.entries(o) ) {
        if( v === undefined ) continue;
        const key = /^[\w\-]+$/.test(k) ? k : `'${k}'`;
        if( isObj(v) ) { const inner = toYaml(v, ind + '  '); if( inner ) s += `${ind}${key}:\n${inner}`; }
        else if( Array.isArray(v) ) s += `${ind}${key}:\n` + v.map(x => `${ind}  - ${yamlScalar(x)}\n`).join('');
        else s += `${ind}${key}: ${yamlScalar(v)}\n`;
    }
    return s;
}

// Storage key of the settings of a dashboard card
export const cardSettingsKey = (cardName) => `history-explorer-card-settings:${cardName ?? 'default'}`;

function exportYaml(yaml, ctx)
{
    if( ctx?.mode === 'card' ) {
        const cfg = effectiveConfig(yaml, ctx.key);
        delete cfg.type;
        return 'type: custom:history-explorer-card\n' + toYaml(cfg);
    }
    const cfg = effectiveConfig(yaml);
    const look = readLook();
    if( look.height && look.height !== 'auto' ) cfg.lineGraphHeight = { s: 180, m: 250, l: 360, xl: 480 }[look.height];
    if( look.mode ) cfg.lineMode = look.mode;
    if( look.width ) cfg.lineWidth = look.width;
    for( const [e, c] of Object.entries(look.colors ?? {}) ) setPath(cfg, `entityOptions.${e.replace(/\./g, '\u0000')}.color`, c);
    // entity ids contain dots: undo the placeholder used for setPath
    if( cfg.entityOptions ) cfg.entityOptions = Object.fromEntries(Object.entries(cfg.entityOptions).map(([k, v]) => [k.replace(/\u0000/g, '.'), v]));
    return 'type: custom:history-explorer-card\ninfoPanel:\n' + toYaml(cfg, '  ');
}

// --------------------------------------------------------------------------------------
// UI
// --------------------------------------------------------------------------------------

export const SETTINGS_STYLE = `
    .hec-set {
        margin: 4px 0 14px 0; border-radius: 16px; overflow: hidden;
        background: color-mix(in srgb, var(--primary-text-color) 4%, var(--card-background-color, var(--ha-card-background, #fff)));
        border: 1px solid var(--divider-color, rgba(127,127,127,0.22));
        color: var(--primary-text-color); font-size: 14px;
    }
    ha-card > .hec-set { width: calc(100% - 32px); max-width: 680px; margin: 4px auto 14px auto; box-sizing: border-box; }
    .hec-set-head { display: flex; align-items: center; gap: 8px; padding: 10px 8px 0 16px; }
    .hec-set-head div { flex: 1 1 auto; display: flex; flex-direction: column; }
    .hec-set-head b { font-size: 15px; font-weight: 600; }
    .hec-set-head small { color: var(--secondary-text-color); font-size: 11px; }
    .hec-set-x { width: 36px; height: 36px; border: none; border-radius: 50%; background: transparent; color: var(--secondary-text-color); cursor: pointer; font-size: 20px; line-height: 1; }
    .hec-set-x:hover { background: rgba(127,127,127,0.14); }
    .hec-tabs { display: flex; flex-wrap: wrap; gap: 6px; padding: 10px 12px 8px 12px; }
    .hec-tabs button {
        flex: 1 1 auto; padding: 6px 10px; border-radius: 18px; cursor: pointer; font: inherit; font-size: 13px; font-weight: 500; white-space: nowrap;
        border: 1px solid var(--divider-color, rgba(127,127,127,0.3)); background: transparent; color: var(--secondary-text-color);
    }
    .hec-tabs button[aria-selected="true"] { background: var(--primary-color, #03a9f4); border-color: transparent; color: var(--text-primary-color, #fff); }
    .hec-set-body { padding: 2px 16px 8px 16px; }
    .hec-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 44px; padding: 4px 0; border-top: 1px solid var(--divider-color, rgba(127,127,127,0.14)); }
    .hec-row:first-child { border-top: none; }
    .hec-row.col { flex-direction: column; align-items: stretch; gap: 8px; padding: 10px 0; }
    .hec-row > label, .hec-row > span { flex: 1 1 auto; min-width: 0; }
    .hec-row .hint { display: block; font-size: 12px; color: var(--secondary-text-color); margin-top: 2px; }
    .hec-seg2 { display: flex; border-radius: 10px; overflow: hidden; border: 1px solid var(--divider-color, rgba(127,127,127,0.3)); flex: 0 0 auto; }
    .hec-row.col .hec-seg2 { flex: 1 1 auto; }
    .hec-seg2 button {
        flex: 1 1 0; min-width: 34px; padding: 7px 6px; border: none; background: transparent; color: inherit; white-space: nowrap;
        font: inherit; font-size: 13px; cursor: pointer; border-left: 1px solid var(--divider-color, rgba(127,127,127,0.3));
    }
    .hec-seg2 button:first-child { border-left: none; }
    .hec-seg2 button[aria-pressed="true"] { background: color-mix(in srgb, var(--primary-color, #03a9f4) 22%, transparent); color: var(--primary-color, #03a9f4); font-weight: 600; }
    .hec-sw { position: relative; flex: 0 0 auto; width: 44px; height: 26px; margin: 0; appearance: none; -webkit-appearance: none; cursor: pointer;
        border-radius: 13px; background: color-mix(in srgb, var(--secondary-text-color) 35%, transparent); transition: background .15s; }
    .hec-sw::after { content: ''; position: absolute; left: 3px; top: 3px; width: 20px; height: 20px; border-radius: 50%; background: #fff; box-shadow: 0 1px 3px rgba(0,0,0,.3); transition: transform .15s; }
    .hec-sw:checked { background: var(--primary-color, #03a9f4); }
    .hec-sw:checked::after { transform: translateX(18px); }
    .hec-sw:focus-visible, .hec-seg2 button:focus-visible, .hec-tabs button:focus-visible { outline: 2px solid var(--primary-color, #03a9f4); outline-offset: 2px; }
    .hec-in { flex: 0 0 140px; width: 140px; box-sizing: border-box; padding: 8px 10px; border-radius: 10px; font: inherit; font-size: 14px;
        border: 1px solid var(--divider-color, rgba(127,127,127,0.35)); background: var(--card-background-color, transparent); color: inherit; }
    .hec-in.short { flex-basis: 80px; width: 80px; }
    .hec-in.wide { flex: 1 1 auto; width: 100%; }
    .hec-dots { display: flex; flex-wrap: wrap; gap: 8px; }
    .hec-dots button { width: 26px; height: 26px; border-radius: 50%; padding: 0; cursor: pointer; border: none; }
    .hec-dots button[aria-pressed="true"] { box-shadow: 0 0 0 2px var(--card-background-color, #fff), 0 0 0 4px var(--primary-text-color); }
    .hec-dots .auto { background: conic-gradient(#3e95cd, #66bb6a, #ffca28, #ef5350, #ab47bc, #3e95cd); }
    .hec-note { font-size: 12px; color: var(--secondary-text-color); padding: 8px 0 4px 0; }
    .hec-chiplist { display: flex; flex-wrap: wrap; gap: 6px; }
    .hec-chiplist button { display: inline-flex; align-items: center; gap: 6px; padding: 5px 10px; border-radius: 14px; cursor: pointer; font: inherit; font-size: 12px;
        border: 1px solid var(--divider-color, rgba(127,127,127,0.3)); background: transparent; color: inherit; }
    .hec-set-foot { display: flex; justify-content: space-between; gap: 8px; padding: 8px 12px 12px 12px; }
    .hec-set-foot button { padding: 8px 14px; border-radius: 18px; cursor: pointer; font: inherit; font-size: 13px; font-weight: 500;
        border: 1px solid var(--divider-color, rgba(127,127,127,0.3)); background: transparent; color: var(--primary-color, #03a9f4); }
`;

// ctx: { host, before, yaml, hass, entityId, type, onLook(), onConfig() }
export function toggleSettings(ctx, forceOpen = false)
{
    let box = ctx.host.querySelector(':scope > .hec-set');
    if( box && !forceOpen ) { box.remove(); settingsState.open = false; ctx.button?.setAttribute('aria-expanded', 'false'); return; }
    box?.remove();
    box = document.createElement('div');
    box.className = 'hec-set';
    box.setAttribute('role', 'region');
    box.setAttribute('aria-label', t('title'));
    ctx.host.insertBefore(box, ctx.before ?? null);
    settingsState.open = true;
    ctx.button?.setAttribute('aria-expanded', 'true');
    renderSettings(box, ctx);
}

function seg(set, opts, cur)
{
    return `<div class="hec-seg2" role="group">` + opts.map(([v, l]) =>
        `<button data-set="${set}" data-v='${esc(JSON.stringify(v))}' aria-pressed="${JSON.stringify(cur) === JSON.stringify(v)}">${esc(l)}</button>`).join('') + '</div>';
}

function sw(set, on, label)
{
    return `<input type="checkbox" role="switch" class="hec-sw" data-set="${set}" ${on ? 'checked' : ''} aria-label="${esc(label)}">`;
}

function row(label, control, opts = {})
{
    return `<div class="hec-row${opts.col ? ' col' : ''}"><span>${esc(label)}${opts.hint ? `<span class="hint">${esc(opts.hint)}</span>` : ''}</span>${control}</div>`;
}

function dots(set, cur, colors)
{
    return `<div class="hec-dots"><button class="auto" data-set="${set}" data-v='""' aria-pressed="${!cur}" aria-label="Auto" title="Auto"></button>` +
        colors.map(c => `<button data-set="${set}" data-v='${JSON.stringify(c)}' style="background:${c}" aria-pressed="${cur === c}" aria-label="${c}"></button>`).join('') + '</div>';
}

function renderSettings(box, ctx)
{
    const card = ( ctx.mode === 'card' );
    const cfg = effectiveConfig(ctx.yaml, ctx.key);
    const look = readLook();
    const g = (p, d) => getPath(cfg, p) ?? d;
    const numeric = card || ( ctx.type === 'line' || ctx.type === 'bar' );
    if( card && settingsState.tab === 'exclude' ) settingsState.tab = 'graph';
    const tab = settingsState.tab;

    let body = '';
    if( tab === 'graph' && card ) {
        body += row(t('card_title'), `<input class="hec-in wide" data-set="cfg:header" data-kind="text" placeholder="History explorer" value="${esc(g('header', '') === 'hide' ? '' : g('header', ''))}" aria-label="${esc(t('card_title'))}">`, { col: true });
        body += row(t('show_title'), sw('cfg:header', g('header', '') !== 'hide', t('show_title')));
        body += row(t('line_height'), seg('cfg:lineGraphHeight', [[150, 'S'], [250, 'M'], [350, 'L'], [450, 'XL']], Number(g('lineGraphHeight', 250))), { col: true });
        body += row(t('bar_height'), seg('cfg:barGraphHeight', [[100, 'S'], [150, 'M'], [220, 'L'], [300, 'XL']], Number(g('barGraphHeight', 150))), { col: true });
        body += row(t('line'), seg('cfg:lineMode', [['curves', t('curves')], ['lines', t('lines')], ['stepped', t('stepped')]], g('lineMode', 'curves')), { col: true });
        body += row(t('hold'), seg('cfg:lineHold', [['auto', t('auto')], ['always', t('always')], ['never', t('never')]], g('lineHold', 'auto')), { col: true, hint: t('hold_hint') });
        body += row(t('width'), seg('cfg:lineWidth', [[1, '1'], [2, '2'], [3, '3'], [4, '4']], Number(g('lineWidth', 2))));
        body += row(t('theme'), seg('cfg:uimode', [['auto', t('auto')], ['light', t('light')], ['dark', t('dark')]], g('uimode', 'auto')));
        body += row(t('decimals'), seg('cfg:rounding', [[0, '0'], [1, '1'], [2, '2'], [3, '3']], Number(g('rounding', 2))));
        body += row(t('fit'), sw('cfg:autoFitY', g('autoFitY', true) !== false, t('fit')));
        body += row(t('ticks'), seg('cfg:timeTicks.density', [['low', t('low')], ['medium', t('medium')], ['high', t('high')]], g('timeTicks.density', 'high')), { col: true });
        body += row(t('legend'), sw('cfg:legendVisible', g('legendVisible', true) !== false, t('legend')));
        body += row(t('labels'), sw('cfg:labelsVisible', g('labelsVisible', true) !== false, t('labels')));
        body += row(t('animations'), sw('cfg:animations', g('animations', true) !== false, t('animations')));
        body += row(t('unavailable'), sw('cfg:showUnavailable', g('showUnavailable', false) === true, t('unavailable')));
    }
    else if( tab === 'time' && card ) {
        body += row(t('range'), seg('cfg:defaultTimeRange', [['6h', '6 h'], ['12h', '12 h'], ['24h', '1 g'], ['48h', '2 g'], ['7d', '7 g'], ['30d', '30 g']], normRange(g('defaultTimeRange', '24'))), { col: true });
        body += row(t('toolbar_pos'), seg('cfg:uiLayout.toolbar', [['top', t('top')], ['bottom', t('bottom')], ['both', t('both')]], ['top', 'bottom', 'both'].includes(g('uiLayout.toolbar', 'top')) ? g('uiLayout.toolbar', 'top') : 'top'), { col: true });
        body += row(t('selector'), seg('cfg:uiLayout.selector', [['top', t('top')], ['bottom', t('bottom')], ['hide', t('hidden')]], g('uiLayout.selector', 'bottom')), { col: true });
        body += row(t('quick'), sw('cfg:quickRanges', g('quickRanges', true) !== false, t('quick')));
        body += row(t('refresh'), sw('cfg:refresh.automatic', g('refresh.automatic', false) === true, t('refresh')));
        body += row(t('invert'), sw('cfg:uiLayout.invertZoom', g('uiLayout.invertZoom', false) === true, t('invert')));
        body += row(t('interval'), sw('cfg:uiLayout.interval', g('uiLayout.interval', 'show') !== 'hide', t('interval')));
        body += row(t('pinch'), sw('cfg:touch.pinchZoom', g('touch.pinchZoom', true) !== false, t('pinch')));
        body += row(t('tap'), sw('cfg:touch.tapValues', g('touch.tapValues', true) !== false, t('tap')));
    }
    else if( tab === 'graph' ) {
        body += row(t('height'), seg('look:height', [['s', 'S'], ['m', 'M'], ['l', 'L'], ['xl', 'XL'], ['auto', t('auto')]], look.height ?? 'auto'), { col: true });
        if( ctx.type === 'line' ) {
            body += row(t('line'), seg('look:mode', [['curves', t('curves')], ['lines', t('lines')], ['stepped', t('stepped')]], look.mode ?? 'curves'), { col: true });
            body += row(t('hold'), seg('cfg:lineHold', [['auto', t('auto')], ['always', t('always')], ['never', t('never')]], g('lineHold', 'auto')), { col: true, hint: t('hold_hint') });
            body += row(t('width'), seg('look:width', [[1, '1'], [2, '2'], [3, '3'], [4, '4']], look.width ?? 2));
            body += row(t('fill'), sw('look:fill', look.fill !== false, t('fill')));
        }
        if( numeric ) body += row(t('color'), dots('look:color', look.colors?.[ctx.entityId] ?? '', LOOK_COLORS), { col: true });
        body += row(t('theme'), seg('cfg:uimode', [['auto', t('auto')], ['light', t('light')], ['dark', t('dark')]], g('uimode', 'auto')));
        if( numeric ) {
            body += row(t('decimals'), seg('cfg:rounding', [[0, '0'], [1, '1'], [2, '2'], [3, '3']], Number(g('rounding', 2))));
            body += row(t('fit'), sw('cfg:autoFitY', g('autoFitY', true) !== false, t('fit')));
        }
        body += row(t('ticks'), seg('cfg:timeTicks.density', [['low', t('low')], ['medium', t('medium')], ['high', t('high')]], g('timeTicks.density', 'high')), { col: true });
        body += row(t('animations'), sw('cfg:animations', g('animations', true) !== false, t('animations')));
        body += row(t('unavailable'), sw('cfg:showUnavailable', g('showUnavailable', false) === true, t('unavailable')));
    }
    else if( tab === 'time' && !card ) {
        body += row(t('range'), seg('cfg:defaultTimeRange', [['6h', '6 h'], ['12h', '12 h'], ['24h', '1 g'], ['48h', '2 g'], ['7d', '7 g'], ['30d', '30 g']], normRange(g('defaultTimeRange', '24'))), { col: true });
        body += row(t('quick'), sw('cfg:quickRanges', g('quickRanges', true) !== false, t('quick')));
        body += row(t('refresh'), sw('cfg:refresh.automatic', g('refresh.automatic', true) !== false, t('refresh')));
        body += row(t('toolbar'), sw('cfg:uiLayout.toolbar', g('uiLayout.toolbar', 'show') !== 'hide', t('toolbar')));
        body += row(t('invert'), sw('cfg:uiLayout.invertZoom', g('uiLayout.invertZoom', false) === true, t('invert')));
        body += row(t('interval'), sw('cfg:uiLayout.interval', g('uiLayout.interval', 'show') !== 'hide', t('interval')));
        body += row(t('pinch'), sw('cfg:touch.pinchZoom', g('touch.pinchZoom', true) !== false, t('pinch')));
        body += row(t('tap'), sw('cfg:touch.tapValues', g('touch.tapValues', true) !== false, t('tap')));
    }
    else if( tab === 'tools' ) {
        body += row(t('minmax'), sw('cfg:minMax.enabled', g('minMax.enabled', true) !== false, t('minmax')));
        body += row(t('stats'), sw('cfg:rangeStats.enabled', g('rangeStats.enabled', true) !== false, t('stats')));
        body += row(t('compare'), sw('cfg:compare.enabled', g('compare.enabled', true) !== false, t('compare')));
        body += row(t('compare_color'), dots('cfg:compare.color', g('compare.color', ''), ['#ff9800', '#e91e63', '#9c27b0', '#00bcd4', '#8bc34a', '#9e9e9e']), { col: true });
        body += row(t('heatmap'), sw('cfg:heatmap.enabled', g('heatmap.enabled', true) !== false, t('heatmap')));
        const ev = g('events', false);
        body += row(t('events'), sw('cfg:events', !!ev && ev.enabled !== false, t('events')));
    }
    else if( tab === 'cost' ) {
        const cur = g('cost.currency', '€');
        body += row(t('currency'), seg('cfg:cost.currency', [['€', '€'], ['$', '$'], ['£', '£'], ['CHF', 'CHF']], cur));
        const price = (k, l) => row(l, `<input class="hec-in" data-set="cfg:cost.${k}" data-kind="price" inputmode="decimal" placeholder="0,25" value="${esc(g('cost.' + k, '') ?? '')}" aria-label="${esc(l)}">`);
        body += price('energy', t('energy'));
        body += price('gas', t('gas'));
        body += price('water', t('water'));
        body += `<div class="hec-note">${esc(t('price_hint'))}</div>`;
    }
    else if( tab === 'exclude' ) {
        const ex = g('exclude', {}) ?? {};
        const st = ctx.hass?.states?.[ctx.entityId];
        const domain = ctx.entityId.split('.')[0];
        const dc = st?.attributes?.device_class;
        body += `<div class="hec-note">${esc(t('ex_hint'))}</div>`;
        body += row(t('ex_entity'), sw(`ex:${ctx.entityId}`, !!ex[ctx.entityId], t('ex_entity')));
        body += row(t('ex_domain', domain), sw(`ex:${domain}`, !!ex[domain], t('ex_domain', domain)));
        if( dc ) body += row(t('ex_class', dc), sw(`ex:${dc}`, !!ex[dc], t('ex_class', dc)));
        const list = Object.keys(ex).filter(k => ex[k]);
        body += row(t('ex_list'), list.length ? `<div class="hec-chiplist">${list.map(k => `<button data-set="ex:${esc(k)}" data-v="false" title="${esc(t('ex_remove'))}">${esc(k)} <span aria-hidden="true">×</span></button>`).join('')}</div>` : `<span class="hint">${esc(t('ex_none'))}</span>`, { col: true });
    }

    const tabs = [['graph', t('tab_graph')], ['time', t('tab_time')], ['tools', t('tab_tools')], ['cost', t('tab_cost')]];
    if( !card ) tabs.push(['exclude', t('tab_exclude')]);
    box.innerHTML =
        `<div class="hec-set-head"><div><b>${esc(t('title'))}</b><small>${esc(t('saved'))} · v${HEC_VERSION}</small></div><button class="hec-set-x" aria-label="${esc(t('close'))}" title="${esc(t('close'))}">×</button></div>` +
        `<div class="hec-tabs" role="tablist">` + tabs.map(([k, l]) => `<button role="tab" data-tab="${k}" aria-selected="${k === tab}">${esc(l)}</button>`).join('') + '</div>' +
        `<div class="hec-set-body" role="tabpanel">${body}</div>` +
        `<div class="hec-set-foot"><button class="hec-reset">${esc(t('reset'))}</button><button class="hec-copy">${esc(t('copy'))}</button></div>`;

    box.querySelector('.hec-set-x').onclick = () => toggleSettings(ctx);
    box.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { settingsState.tab = b.dataset.tab; renderSettings(box, ctx); box.querySelector('.hec-tabs [aria-selected="true"]')?.focus(); });
    box.querySelector('.hec-reset').onclick = () => {
        try { window.localStorage.removeItem(ctx.key ?? KEY); } catch( e ) {}
        if( !card ) saveLook({});
        settingsState.reopen = Date.now();
        settingsState.reopenKey = ctx.key ?? KEY;
        ctx.onConfig();
    };
    box.querySelector('.hec-copy').onclick = (ev) => {
        const b = ev.currentTarget;
        const txt = exportYaml(ctx.yaml, ctx);
        const done = () => { b.textContent = t('copied') + ' ✓'; setTimeout(() => b.textContent = t('copy'), 1800); };
        if( navigator.clipboard?.writeText ) navigator.clipboard.writeText(txt).then(done, () => fallbackCopy(txt, done));
        else fallbackCopy(txt, done);
    };

    box.querySelectorAll('button[data-set]').forEach(b => b.onclick = () => change(b.dataset.set, JSON.parse(b.dataset.v), box, ctx));
    box.querySelectorAll('input.hec-sw').forEach(i => i.onchange = () => change(i.dataset.set, i.checked, box, ctx));
    box.querySelectorAll('input.hec-in').forEach(i => i.onchange = () => {
        if( i.dataset.kind === 'text' ) { change(i.dataset.set, i.value.trim() || null, box, ctx); return; }
        const s = i.value.trim().replace(',', '.');
        const v = ( s === '' ) ? null : ( s.includes('.') && isNaN(Number(s)) ) ? i.value.trim() : Number(s);
        if( v !== null && typeof v === 'number' && !isFinite(v) ) return;
        change(i.dataset.set, v, box, ctx);
    });
}

function fallbackCopy(txt, done)
{
    const ta = document.createElement('textarea');
    ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); done(); } catch( e ) {}
    ta.remove();
}

function normRange(r)
{
    const s = String(r);
    if( /^\d+$/.test(s) ) return `${s}h`;
    return { '1d': '24h', '2d': '48h', '1w': '7d', '1o': '30d' }[s] ?? s;
}

function change(set, v, box, ctx)
{
    const [kind, path] = [set.slice(0, set.indexOf(':')), set.slice(set.indexOf(':') + 1)];

    if( kind === 'look' ) {
        const l = readLook();
        if( path === 'color' ) { l.colors = l.colors ?? {}; if( v ) l.colors[ctx.entityId] = v; else delete l.colors[ctx.entityId]; }
        else l[path] = v;
        saveLook(l);
        renderSettings(box, ctx);
        ctx.onLook();
        return;
    }

    const s = readSettings(ctx.key ?? KEY);
    if( kind === 'ex' ) {
        setPath(s, 'exclude', { ...( s.exclude ?? {} ), [path]: v });
    } else {
        let val = v;
        if( typeof v === 'boolean' && ( path === 'uiLayout.toolbar' || path === 'uiLayout.interval' ) ) val = v ? 'show' : 'hide';
        if( path === 'header' && typeof v === 'boolean' ) val = v ? null : 'hide';
        if( path === 'events' ) val = { enabled: !!v };
        if( path === 'compare.color' && !v ) val = null;
        setPath(s, path, val);
    }
    // null removes the choice so the YAML value (or the default) applies again
    const clean = (o) => { for( const k in o ) { if( o[k] === null ) delete o[k]; else if( isObj(o[k]) ) { clean(o[k]); if( !Object.keys(o[k]).length ) delete o[k]; } } return o; };
    saveSettings(clean(s), ctx.key ?? KEY);
    settingsState.reopen = Date.now();
    settingsState.reopenKey = ctx.key ?? KEY;
    ctx.onConfig();
}
