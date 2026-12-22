import { expect, test } from 'vitest';

declare global {
  interface ImportMeta {
    /** Vite's, for the sources below. */
    glob(
      patterns: string[],
      options: { query: '?raw'; import: 'default'; eager: true },
    ): Record<string, string>;
  }
}

// Every source file but the palettes themselves, and tests.
const sources = import.meta.glob(
  [
    '../**/*.{ts,tsx}',
    '!../**/*.test.{ts,tsx}',
    '!../test-utils.ts',
    '!./tokens.ts',
  ],
  { query: '?raw', import: 'default', eager: true },
);

// CSS's names, but for `lime`, `lavender` and `coral`: in this library those
// name the theme's voices. `transparent` is not here either: it is no colour
// of a theme's, and the same in all of them.
const names = `aliceblue antiquewhite aqua aquamarine azure beige bisque black
   blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse
   chocolate cornflowerblue cornsilk crimson cyan darkblue darkcyan
   darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta
   darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen
   darkslateblue darkslategray darkslategrey darkturquoise darkviolet
   deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite
   forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green
   greenyellow grey honeydew hotpink indianred indigo ivory khaki
   lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan
   lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon
   lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue
   lightyellow limegreen linen magenta maroon mediumaquamarine mediumblue
   mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen
   mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin
   navajowhite navy oldlace olive olivedrab orange orangered orchid
   palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff
   peru pink plum powderblue purple rebeccapurple red rosybrown royalblue
   saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue
   slateblue slategray slategrey snow springgreen steelblue tan teal thistle
   tomato turquoise violet wheat white whitesmoke yellow yellowgreen`.split(
  /\s+/,
);
const literal = new RegExp(
  [
    '#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\\b',
    '\\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix)\\(\\s*[\\d.]',
    `(['"\`])(?:${names.join('|')})\\1`,
  ].join('|'),
  'gi',
);

function literalsIn(source: string) {
  const code = source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|\s)\/\/.*$/gm, '');
  return [...code.matchAll(literal)].map(([found]) => found);
}

test('the check finds hex, functional and named colours, not comments', () => {
  expect(
    literalsIn(`
      a = '#fff'; b = "#10121a80"; c = 'rgba(0, 0, 0, 0.5)'; d = 'white';
      // '#123456'
      /* 'red' */
      e = 'transparent'; f = 'coral';
    `),
  ).toEqual(['#fff', '#10121a80', 'rgba(0', "'white'"]);
});

test('no component has a colour of its own: all come from the theme', () => {
  expect(Object.keys(sources).length).toBeGreaterThan(60);
  const found = Object.entries(sources).flatMap(([file, source]) =>
    literalsIn(source).map((color) => `${file}: ${color}`),
  );
  expect(found).toEqual([]);
});
