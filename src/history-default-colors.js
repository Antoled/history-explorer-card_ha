
// --------------------------------------------------------------------------------------
// Default colors for line graphs
// --------------------------------------------------------------------------------------

export const defaultColors = [

    { 'color': '#3e95cd', 'fill': 'rgba(151,187,205,0.15)' },
    { 'color': '#95cd3e', 'fill': 'rgba(187,205,151,0.15)' },
    { 'color': '#cd3e3e', 'fill': 'rgba(205,151,151,0.15)' },
    { 'color': '#3ecd95', 'fill': 'rgba(151,205,187,0.15)' },
    { 'color': '#cd953e', 'fill': 'rgba(205,187,151,0.15)' },

    { 'color': '#953ecd', 'fill': 'rgba(187,151,205,0.15)' },
    { 'color': '#175ec8', 'fill': 'rgba(151,187,205,0.15)' },
    { 'color': '#ff7f00', 'fill': 'rgba(225,179,133,0.15)' },
    { 'color': '#cd3e95', 'fill': 'rgba(205,151,187,0.15)' },

];


// --------------------------------------------------------------------------------------
// Predefined state colors for timeline history
// --------------------------------------------------------------------------------------

export const defaultGood = '#66a61e';
const defaultBad = '#b5342d';
const defaultMultiple = '#e5ad23';

const activeRed = '#cd3e3e';
const activeGreen = '#3ecd3e';
const multipleRed = 'rgb(213, 142, 142)';
const multipleGreen = 'rgb(142, 213, 142)';

export const defaultInactiveLight = '#dddddd';
export const defaultInactiveDark = '#383838';

export const stateColors = {

    // Special states

    'unknown' : "#888888",
    'unavailable' : "#aaaaaa",
    'idle' : "#aaaaaa",

    // on = red , off = inactive (default fallback used for all device classes not explicitely mentioned)

    'on' : activeRed, 
    'off' : defaultInactiveLight,
    'binary_sensor.multiple' : multipleRed,

    // on = green , off = inactive

    'battery_charging.on': activeGreen,
    'battery_charging.multiple': multipleGreen,
    'plug.on': activeGreen,
    'plug.multiple': multipleGreen,
    'running.on': activeGreen,
    'running.multiple': multipleGreen,
    'update.on': activeGreen,
    'update.multiple': multipleGreen,

    // on = good (green), off = bad (red)

    'connectivity.on': defaultGood,
    'connectivity.off': defaultBad,
    'connectivity.multiple': defaultMultiple,
    'power.on': defaultGood,
    'power.off': defaultBad,
    'power.multiple': defaultMultiple,
    'presence.on': defaultGood,
    'presence.off': defaultBad,
    'presence.multiple': defaultMultiple,

    // on = bad (red), off = good (green)

    'gas.on': defaultBad,
    'gas.off': defaultGood,
    'gas.multiple': defaultMultiple,
    'smoke.on': defaultBad,
    'smoke.off': defaultGood,
    'smoke.multiple': defaultMultiple,
    'problem.on': defaultBad,
    'problem.off': defaultGood,
    'problem.multiple': defaultMultiple,
    'safety.on': defaultBad,
    'safety.off': defaultGood,
    'safety.multiple': defaultMultiple,

    // person domain

    'person.home' : '#66a61e',
    'person.not_home' : '#b5342d',
    'person.arriving' : '#d5bd43',
    'person.leaving' : '#d5bd43',
    'person.multiple' : '#e5ad23',

    // weather domain

    'weather.cloudy' : '#91acce',
    'weather.fog' : '#adadad',
    'weather.rainy' : '#5285df',
    'weather.partlycloudy' : '#11a3e9',
    'weather.sunny' : '#e9db11',
    'weather.multiple' : '#aaaaaa',

    // automation domain

    'automation.on': activeGreen,
    'automation.multiple': multipleGreen,

    // 

    'input_select.Arret' : defaultInactiveLight, 
    'input_select.Eco' : '#44739e', 
    'input_select.Confort - 2' : '#53b8ba', 
    'input_select.Confort - 1' : '#984ea3', 
    'input_select.Confort' : '#e99745',

    // 

    'sensor.WCDMA' : '#44739e', 
    'sensor.LTE' : '#984ea3',

};

export const stateColorsDark = {

    'off' : defaultInactiveDark, 

    'input_select.Arret' : defaultInactiveDark, 

};

export function parseColor(c)
{
    if( c && c.constructor == Object ) return c;
    while( c && c.startsWith('--') ) c = getComputedStyle(document.body).getPropertyValue(c);
    return c;
}

export function parseColorRange(r, v)
{
    let c, c1, m, n;

    for( let i in r ) {
        const j = i*1;
        if( v >= j && (m == undefined || j > m) ) { c = r[i]; m = j; }
        if( v < j && (n == undefined || j < n) ) { c1 = r[i]; n = j; }
    }

    return c ?? c1;
}


// --------------------------------------------------------------------------------------
// Material style state colors for timelines (modern style)
//
// Active states get a saturated accent, inactive states a neutral tone that sits on the
// timeline track. Good / bad device classes keep their green / red meaning.
// --------------------------------------------------------------------------------------

const mAmber = '#ffb300';
const mAmberLight = '#ffd54f';
const mGreen = '#43a047';
const mGreenLight = '#a5d6a7';
const mRed = '#e53935';
const mOrange = '#fb8c00';
const mOffLight = '#e3e6ea';
const mOffDark = '#3a3f47';

export const modernStateColors = {

    'unknown' : '#9e9e9e',
    'unavailable' : '#bdbdbd',
    'idle' : '#cfd8dc',

    'on' : mAmber,
    'off' : mOffLight,
    'binary_sensor.multiple' : mAmberLight,

    'battery_charging.on': mGreen,
    'battery_charging.multiple': mGreenLight,
    'plug.on': mGreen,
    'plug.multiple': mGreenLight,
    'running.on': mGreen,
    'running.multiple': mGreenLight,
    'update.on': '#1e88e5',
    'update.multiple': '#90caf9',

    'connectivity.on': mGreen,
    'connectivity.off': mRed,
    'connectivity.multiple': mOrange,
    'power.on': mGreen,
    'power.off': mRed,
    'power.multiple': mOrange,
    'presence.on': mGreen,
    'presence.off': mOffLight,
    'presence.multiple': mGreenLight,

    'gas.on': mRed,
    'gas.off': mOffLight,
    'gas.multiple': mOrange,
    'smoke.on': mRed,
    'smoke.off': mOffLight,
    'smoke.multiple': mOrange,
    'problem.on': mRed,
    'problem.off': mOffLight,
    'problem.multiple': mOrange,
    'safety.on': mRed,
    'safety.off': mOffLight,
    'safety.multiple': mOrange,
    'moisture.on': '#1e88e5',
    'moisture.multiple': '#90caf9',

    'person.home' : mGreen,
    'person.not_home' : '#78909c',
    'person.arriving' : mAmberLight,
    'person.leaving' : mAmberLight,
    'person.multiple' : mAmber,

    'automation.on': mGreen,
    'automation.multiple': mGreenLight,
    'light.on': '#ffc107',
    'light.multiple': mAmberLight,

    'climate.heat': '#ff7043',
    'climate.cool': '#29b6f6',
    'climate.heat_cool': '#ab47bc',
    'climate.auto': '#66bb6a',
    'climate.dry': '#ffca28',
    'climate.fan_only': '#26c6da',
    'climate.off': mOffLight,

    'input_select.Arret' : mOffLight,

};

export const modernStateColorsDark = {

    'off' : mOffDark,
    'idle' : '#455a64',
    'unavailable' : '#616161',
    'presence.off' : mOffDark,
    'gas.off' : mOffDark,
    'smoke.off' : mOffDark,
    'problem.off' : mOffDark,
    'safety.off' : mOffDark,
    'climate.off' : mOffDark,
    'input_select.Arret' : mOffDark,

};
