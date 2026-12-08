// --------------------------------------------------------------------------------------
// Statistics over the visible time range
//
// Line graphs : time weighted mean, change (last - first), energy for power sensors
//               (integral of W / kW over time), consumption for counters (kWh, m³...),
//               cost when a price is configured, time above the threshold lines
// Bar graphs  : total of the visible bars, average per bar, cost
// Timelines   : time on, number of activations, average and longest on period, or the
//               time spent in the most frequent states
// --------------------------------------------------------------------------------------

const POWER_UNITS = { 'W': 1, 'kW': 1000, 'MW': 1000000 };
const COUNTER_UNITS = ['Wh', 'kWh', 'MWh', 'GJ', 'MJ', 'm³', 'L', 'l', 'ft³', 'CCF', 'gal'];

// Conversion of a counter unit to the unit of the price (kWh for energy, m³ for gas and water)
const PRICE_UNIT_FACTORS = { 'Wh': 0.001, 'kWh': 1, 'MWh': 1000, 'W': 1, 'kW': 1, 'MW': 1, 'm³': 1, 'L': 0.001, 'l': 0.001 };

const ON_STATES = ['on', 'open', 'home', 'playing', 'heat', 'cool', 'heat_cool', 'heating', 'cooling', 'detected', 'unlocked'];

export const toMs = (x) => {
    if( typeof x === 'number' ) return x;
    if( x && typeof x.valueOf === 'function' && typeof x.valueOf() === 'number' ) return x.valueOf();
    return Date.parse(x);
};

function lineStats(data, t0, t1, unit, opts)
{
    const n = data.length;
    if( !n ) return null;

    let i = 0;
    let prev = null;          // last sample at or before t0

    while( i < n && toMs(data[i].x) <= t0 ) {
        const v = Number(data[i].y);
        if( isFinite(v) ) prev = v;
        i++;
    }

    const power = POWER_UNITS[unit];
    const counter = COUNTER_UNITS.includes(unit);
    const price = opts?.price;
    const factor = PRICE_UNIT_FACTORS[unit] ?? 1;
    const thresholds = opts?.thresholds ?? [];
    const above = thresholds.map(() => 0);

    let first = prev, last = prev;
    let area = 0, covered = 0;
    let tPrev = t0, vPrev = prev;
    let consumption = 0, cost = 0;

    const segment = (tA, tB, v) => {
        const dt = tB - tA;
        if( dt <= 0 ) return;
        area += v * dt;
        covered += dt;
        if( power !== undefined && price ) cost += v * dt * power / 3600000 / 1000 * price(tA);
        thresholds.forEach((th, k) => { if( v > th ) above[k] += dt; });
    };

    for( ; i < n; i++ ) {
        const t = toMs(data[i].x);
        const v = Number(data[i].y);
        if( !isFinite(v) ) continue;
        if( t > t1 ) break;
        if( vPrev !== null ) {
            segment(tPrev, t, vPrev);
            if( v > vPrev ) {
                consumption += v - vPrev;
                if( counter && price ) cost += (v - vPrev) * factor * price(t);
            }
        }
        if( first === null ) first = v;
        last = v;
        tPrev = t;
        vPrev = v;
    }

    // Hold the last value until the end of the range, but not into the future
    const tEnd = Math.min(t1, Date.now());
    if( vPrev !== null && tEnd > tPrev ) segment(tPrev, tEnd, vPrev);

    if( first === null ) return null;

    const r = {
        mean: covered > 0 ? area / covered : last,
        delta: last - first,
    };

    if( power !== undefined ) r.energyWh = area * power / 3600000;      // W * ms -> Wh
    if( counter ) r.consumption = consumption;
    if( price && ( power !== undefined || counter ) ) r.cost = cost;
    if( thresholds.length ) r.above = thresholds.map((th, k) => ({ value: th, ms: above[k] }));

    return r;
}

function barStats(data, t0, t1, unit, opts)
{
    const price = opts?.price;
    const factor = PRICE_UNIT_FACTORS[unit] ?? 1;
    let total = 0, count = 0, cost = 0;
    for( const d of data ) {
        const t = toMs(d.x);
        const v = Number(d.y);
        if( t < t0 || t > t1 || !isFinite(v) ) continue;
        total += v;
        count++;
        if( price ) cost += v * factor * price(t);
    }
    if( !count ) return null;
    const r = { total, perBar: total / count };
    if( price && PRICE_UNIT_FACTORS[unit] !== undefined ) r.cost = cost;
    return r;
}

function timelineStats(data, t0, t1)
{
    const tEnd = Math.min(t1, Date.now());
    const byState = new Map();
    let onMs = 0, count = 0, maxMs = 0, total = 0;
    let hasOnOff = false;

    // Merge consecutive segments with the same state (the cache splits them at day
    // boundaries and Home Assistant restarts record the same state again)
    const runs = [];
    for( const d of data ) {
        const s0 = toMs(d[0]), s1 = toMs(d[1]), state = String(d[2]);
        if( ( state === 'unknown' || state === 'unavailable' ) && s1 - s0 < 60000 ) continue;
        const last = runs[runs.length - 1];
        if( last && last.state === state && s0 - last.b < 600000 ) last.b = Math.max(last.b, s1);
        else runs.push({ a: s0, b: s1, state });
    }

    let onRuns = 0;
    for( const r of runs ) {
        const state = r.state;
        if( ON_STATES.includes(state) || state === 'off' || state === 'closed' || state === 'not_home' || state === 'clear' ) hasOnOff = true;
        const a = Math.max(r.a, t0);
        const b = Math.min(r.b, tEnd);
        if( !(b > a) ) continue;
        const ms = b - a;
        total += ms;
        byState.set(state, (byState.get(state) ?? 0) + ms);
        if( ON_STATES.includes(state) ) {
            onMs += ms;
            onRuns++;
            maxMs = Math.max(maxMs, ms);
            if( r.a >= t0 ) count++;
        }
    }

    if( !total ) return null;

    if( hasOnOff ) return { kind: 'onoff', onMs, count, maxMs, avgMs: onRuns ? onMs / onRuns : 0, pct: onMs / total };

    const top = Array.from(byState.entries())
        .filter(([s]) => s !== 'multiple')
        .sort((x, y) => y[1] - x[1])
        .slice(0, 3)
        .map(([state, ms]) => ({ state, ms, pct: ms / total }));
    return { kind: 'states', top };
}

// Returns one entry per visible (non comparison) dataset:
// { name, color, unit, stats, compare } where compare holds the stats of the matching
// comparison dataset, if any.
// opts.priceFor(dataset) returns a price function of time (or null), opts.thresholds the
// threshold values of the graph.
export function computeStats(chart, t0, t1, opts = {})
{
    const type = chart.config.type;
    const datasets = chart.data.datasets;
    const out = [];

    const statsOf = (ds) => {
        if( !Array.isArray(ds.data) ) return null;
        const o = { price: opts.priceFor?.(ds) ?? null, thresholds: opts.thresholds };
        if( type === 'bar' ) return barStats(ds.data, t0, t1, ds.unit, o);
        if( type === 'timeline' ) return timelineStats(ds.data, t0, t1);
        const pts = ds.hecRaw ? ds.hecRaw() : ds.data;
        return lineStats(pts, t0, t1, ds.unit, o);
    };

    datasets.forEach((ds, i) => {
        if( ds.isCompare ) return;
        if( !chart.isDatasetVisible(i) ) return;
        const stats = statsOf(ds);
        if( !stats ) return;
        const cmp = datasets.find(d => d.isCompare && d.compareOf === i);
        out.push({
            index: i,
            name: ( type === 'timeline' ) ? chart.data.labels?.[i] : ds.name,
            color: ds.borderColor,
            unit: ds.unit,
            stats,
            compare: cmp ? statsOf(cmp) : null
        });
    });

    return out;
}

// Formats an energy value given in Wh with a sensible unit
export function energyParts(wh)
{
    const a = Math.abs(wh);
    if( a >= 1e6 ) return [wh / 1e6, 'MWh'];
    if( a >= 1000 ) return [wh / 1000, 'kWh'];
    return [wh, 'Wh'];
}

// --------------------------------------------------------------------------------------
// Prices
//
//   cost:
//     currency: '€'
//     energy: 0.25                      # per kWh
//     energy: sensor.electricity_price  # current value of a sensor
//     energy: { '00:00': 0.20, '08:00': 0.30, '19:00': 0.25 }   # by time of day
//     gas: 1.10                         # per m³
//     water: 2.00                       # per m³
// --------------------------------------------------------------------------------------

function parseTariff(def, hass)
{
    if( def === undefined || def === null ) return null;
    if( typeof def === 'number' ) return () => def;
    if( typeof def === 'string' ) {
        if( def.includes('.') && hass?.states?.[def] ) return () => Number(hass.states[def].state) || 0;
        const v = Number(def);
        return isFinite(v) ? () => v : null;
    }
    if( typeof def === 'object' ) {
        const slots = Object.entries(def).map(([k, v]) => {
            const [h, m] = String(k).split(':').map(Number);
            return [(h || 0) * 60 + (m || 0), Number(v)];
        }).sort((a, b) => a[0] - b[0]);
        if( !slots.length ) return null;
        return (t) => {
            const d = new Date(t);
            const mins = d.getHours() * 60 + d.getMinutes();
            let p = slots[slots.length - 1][1];
            for( const [s, v] of slots ) if( mins >= s ) p = v;
            return p;
        };
    }
    return null;
}

export function buildPricing(cost, hass)
{
    if( !cost ) return null;
    const energy = parseTariff(cost.energy, hass);
    const gas = parseTariff(cost.gas, hass);
    const water = parseTariff(cost.water, hass);
    if( !energy && !gas && !water ) return null;
    return {
        currency: cost.currency ?? '€',
        priceFor: (ds, deviceClass) => {
            const u = ds.unit;
            if( deviceClass === 'gas' ) return gas;
            if( deviceClass === 'water' ) return water;
            if( POWER_UNITS[u] !== undefined || ['Wh', 'kWh', 'MWh'].includes(u) ) return energy;
            return null;
        }
    };
}
