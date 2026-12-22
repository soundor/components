import { ThemeProvider } from '@soundor/components/theme';
import { render } from '@soundor/react';

import { demos } from './demos';
import { Frame } from './frame';

// The page picks the demo with `?demo=<name>`, the gallery by default, and
// the dark theme with `?theme=dark`. The demos are designed for light, so they
// ask for it: the library's own default is dark. This project only has the web
// runtime, so the page's location is there.
const search =
  (globalThis as { location?: { search: string } }).location?.search ?? '';
const query = new URLSearchParams(search);
const name = query.get('demo') ?? 'gallery';
const Demo = demos[name] ?? demos.gallery!;
const theme = query.get('theme') === 'dark' ? 'dark' : 'light';

render(
  <ThemeProvider theme={theme}>
    <Frame>
      <Demo />
    </Frame>
  </ThemeProvider>,
);
