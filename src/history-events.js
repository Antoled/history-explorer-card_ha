
// --------------------------------------------------------------------------------------
// Events from the logbook (automations, scripts, scenes...) shown as markers on the graphs
// --------------------------------------------------------------------------------------

const DOMAIN_COLORS = { script: '#8e24aa', scene: '#fb8c00', button: '#00897b', input_button: '#00897b' };
const ACTIVATION_DOMAINS = ['scene', 'button', 'input_button'];
const MAX_SPAN = 31 * 86400000;

// events: true | ['automation.*', ...] | { entities: [...], color, timelines }
export function parseEventsConfig(cfg)
{
    if( !cfg ) return null;
    let o = cfg;
    if( cfg === true ) o = {};
    else if( Array.isArray(cfg) || typeof cfg === 'string' ) o = { entities: cfg };
    if( o.enabled === false ) return null;
    let entities = o.entities ?? ['automation.*', 'script.*', 'scene.*'];
    if( !Array.isArray(entities) ) entities = [entities];
    entities = entities.map(e => ( typeof e === 'string' ) ? e : e?.entity).filter(Boolean);
    return { entities, color: o.color, onTimelines: o.timelines === true, list: [], from: 0, to: 0, fetched: 0, key: '', tid: 0 };
}

function expandEntities(instance, patterns)
{
    const out = new Set();
    for( const p of patterns ) {
        if( p.includes('*') ) {
            const re = instance.matchWildcardPattern(p);
            for( const s in instance._hass.states ) if( re.test(s) ) out.add(s);
        } else
            out.add(p);
    }
    return [...out];
}

export function updateEvents(instance)
{
    const ev = instance.events;
    if( !ev || !instance._hass?.callWS ) return;

    const moment = window.HXLocal_moment;
    const t0 = moment(instance.startTime).valueOf();
    const t1 = moment(instance.endTime).valueOf();
    if( !isFinite(t0) || !isFinite(t1) || t1 - t0 > MAX_SPAN ) return;

    const now = Date.now();
    const stale = ( t1 > ev.fetched - 60000 ) && ( now - ev.fetched > 60000 );
    if( t0 >= ev.from && t1 <= ev.to && !stale ) return;

    clearTimeout(ev.tid);
    ev.tid = setTimeout(() => {
        const span = t1 - t0;
        const from = t0 - span / 2;
        const to = Math.min(t1 + span / 2, now + 60000);
        const ids = expandEntities(instance, ev.entities);
        if( !ids.length ) return;
        const key = `${from}|${to}`;
        if( ev.key === key ) return;
        ev.key = key;
        instance._hass.callWS({
            type: 'logbook/get_events',
            start_time: new Date(from).toISOString(),
            end_time: new Date(to).toISOString(),
            entity_ids: ids
        }).then((rows) => {
            const list = [];
            for( const r of rows ?? [] ) {
                const id = r.entity_id;
                if( !id ) continue;
                const domain = id.split('.')[0];
                if( r.state !== undefined ) {
                    // State changes are only interesting for entities whose state is the activation time
                    if( !ACTIVATION_DOMAINS.includes(domain) || r.state === 'unavailable' || r.state === 'unknown' ) continue;
                }
                const t = ( typeof r.when === 'number' ) ? r.when * 1000 : moment(r.when).valueOf();
                if( !isFinite(t) ) continue;
                const name = r.name ?? instance._hass.states[id]?.attributes?.friendly_name ?? id;
                list.push({ t, name, entity_id: id, message: r.message, color: ev.color ?? DOMAIN_COLORS[domain] });
            }
            list.sort((a, b) => a.t - b.t);
            ev.list = list;
            ev.from = from;
            ev.to = to;
            ev.fetched = Date.now();
            for( const g of instance.graphs ) g.chart?.draw();
        }).catch((e) => {
            ev.key = '';
            console.warn('history-explorer-card: logbook events', e?.message ?? e);
        });
    }, 300);
}
