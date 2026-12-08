// --------------------------------------------------------------------------------------
// Statistics over the visible time range
//
// Line graphs : time weighted mean, change (last - first), energy for power sensors
//               (integral of W / kW over time) and consumption for counters (kWh, m³...)
// Bar graphs  : total of the visible bars and the average per bar
// --------------------------------------------------------------------------------------

const POWER_UNITS = { 'W': 1, 'kW': 1000, 'MW': 1000000 };
const COUNTER_UNITS = ['Wh', 'kWh', 'MWh', 'GJ', 'MJ', 'm³', 'L', 'l', 'ft³', 'CCF', 'gal'];

const toMs = (x) => {
    if( typeof x === 'number' ) return x;
    if( x && typeof x.valueOf === 'function' && typeof x.valueOf() === 'number' ) return x.valueOf();
    return Date.parse(x);
};

function lineStats(data, t0, t1, unit)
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

    let first = prev, last = prev;
    let area = 0, covered = 0;
    let tPrev = t0, vPrev = prev;
    let consumption = 0;

    for( ; i < n; i++ ) {
        const t = toMs(data[i].x);
        const v = Number(data[i].y);
        if( !isFinite(v) ) continue;
        if( t > t1 ) break;
        if( vPrev !== null ) {
            area += vPrev * (t - tPrev);
            covered += t - tPrev;
            if( v > vPrev ) consumption += v - vPrev;
        }
        if( first === null ) first = v;
        last = v;
        tPrev = t;
        vPrev = v;
    }

    // Hold the last value until the end of the range, but not into the future
    const tEnd = Math.min(t1, Date.now());
    if( vPrev !== null && tEnd > tPrev ) {
        area += vPrev * (tEnd - tPrev);
        covered += tEnd - tPrev;
    }

    if( first === null ) return null;

    const r = {
        mean: covered > 0 ? area / covered : last,
        delta: last - first,
    };

    if( POWER_UNITS[unit] !== undefined ) {
        // W * ms -> Wh
        r.energyWh = area * POWER_UNITS[unit] / 3600000;
    }

    if( COUNTER_UNITS.includes(unit) ) {
        r.consumption = consumption;
    }

    return r;
}

function barStats(data, t0, t1)
{
    let total = 0, count = 0;
    for( const d of data ) {
        const t = toMs(d.x);
        const v = Number(d.y);
        if( t < t0 || t > t1 || !isFinite(v) ) continue;
        total += v;
        count++;
    }
    if( !count ) return null;
    return { total, perBar: total / count };
}

// Returns one entry per visible (non comparison) dataset:
// { name, color, unit, stats, compare } where compare holds the stats of the matching
// comparison dataset, if any.
export function computeStats(chart, t0, t1)
{
    const type = chart.config.type;
    const datasets = chart.data.datasets;
    const out = [];

    const statsOf = (ds) => {
        if( !Array.isArray(ds.data) ) return null;
        if( type === 'bar' ) return barStats(ds.data, t0, t1);
        const pts = ds.hecRaw ? ds.hecRaw() : ds.data;
        return lineStats(pts, t0, t1, ds.unit);
    };

    datasets.forEach((ds, i) => {
        if( ds.isCompare ) return;
        if( !chart.isDatasetVisible(i) ) return;
        const stats = statsOf(ds);
        if( !stats ) return;
        const cmp = datasets.find(d => d.isCompare && d.compareOf === i);
        out.push({
            name: ds.name,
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
