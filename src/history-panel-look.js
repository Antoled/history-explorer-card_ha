// --------------------------------------------------------------------------------------
// Appearance settings of the more info panel: graph height, line style, thickness, fill
// and colour. Chosen in a small popup and kept on this device (localStorage).
// --------------------------------------------------------------------------------------


const KEY = 'history-explorer-panel-look';
export const LOOK_HEIGHTS = { s: 180, m: 250, l: 360, xl: 480 };
export const LOOK_COLORS = ['#3e95cd', '#26a69a', '#66bb6a', '#ffca28', '#ff7043', '#ef5350', '#ab47bc', '#78909c'];

export function readLook()
{
    try { return JSON.parse(window.localStorage.getItem(KEY)) ?? {}; } catch( e ) { return {}; }
}

export function saveLook(l)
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

