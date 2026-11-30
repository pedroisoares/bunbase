import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import plugin from '../../client/plugin.js';
import VisualBuilderPage from '../../client/pages/visual-builder-page.js';
import {
  VISUAL_BUILDER_PACKAGE,
  type VisualBuilderMe,
} from '../../shared/access.js';

async function renderPage(answer: VisualBuilderMe | Response) {
  const calls: { path: string }[] = [];
  await renderWithApp(
    <QueryClientProvider client={new QueryClient()}>
      <VisualBuilderPage />
    </QueryClientProvider>,
    {
      plugins: [plugin()],
      namespace: VISUAL_BUILDER_PACKAGE,
      fetch: answerApi((call) => {
        calls.push(call);
        return answer instanceof Response ? answer : { data: answer };
      }),
    },
  );
  await screen.findByRole('heading', { level: 1, name: 'Visual builder' });
  return { calls };
}

describe('visual builder page', () => {
  it('shows that a person without «Manage tables» sees the tables but cannot change them', async () => {
    const { calls } = await renderPage({ manageTables: false });

    expect(
      await screen.findByText(
        /You can see the builder’s tables but not change them/,
      ),
    ).toBeInTheDocument();
    expect(calls[0]).toMatchObject({ path: 'visualBuilder/me' });
    expect(screen.getByText('No tables yet')).toBeInTheDocument();
  });

  it('shows that a holder of «Manage tables» may change them', async () => {
    await renderPage({ manageTables: true });

    expect(
      await screen.findByText(
        'You can create, change and delete the builder’s tables.',
      ),
    ).toBeInTheDocument();
  });

  it('says so when the permissions cannot be read', async () => {
    await renderPage(
      Response.json({ error: { message: 'Denied.' } }, { status: 403 }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Your permissions could not be loaded.',
    );
  });
});
