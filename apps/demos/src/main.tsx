import { ThemeProvider } from '@soundor/components/theme';
import { render } from '@soundor/react';

import { demos } from './demos';
import { Frame } from './frame';
import { query, usePageTheme } from './page-theme';

// The page picks the demo with `?demo=<name>`, the gallery by default, and
// its theme: dark unless it asks for light (`page-theme.ts`).
const Demo = demos[query.get('demo') ?? 'gallery'] ?? demos.gallery!;

function App() {
  return (
    <ThemeProvider theme={usePageTheme()}>
      <Frame>
        <Demo />
      </Frame>
    </ThemeProvider>
  );
}

render(<App />);
