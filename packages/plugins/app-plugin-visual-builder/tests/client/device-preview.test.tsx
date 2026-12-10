import { renderWithApp } from '@nocobase/app-testing/client';
import { fireEvent, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { DevicePreviewButton } from '../../client/components/device-preview.js';
import plugin from '../../client/plugin.js';
import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';

it('shows the saved page in a frame as wide as the screen chosen, and says when changes are not saved yet', async () => {
  await renderWithApp(<DevicePreviewButton path='/pages/tickets' unsaved />, {
    plugins: [plugin()],
    namespace: VISUAL_BUILDER_PACKAGE,
  });
  fireEvent.click(screen.getByRole('button', { name: 'Preview on devices' }));

  const frame = (await screen.findByTitle(
    'The page on a Phone',
  )) as HTMLIFrameElement;
  expect(frame.getAttribute('src')).toMatch(/\/pages\/tickets$/u);
  expect(frame.width).toBe('390');
  expect(
    screen.getByText(
      'Shows the page as last saved: save to see the changes you are making.',
    ),
  ).toBeTruthy();

  fireEvent.click(screen.getByRole('radio', { name: /Tablet/u }));
  expect(
    (screen.getByTitle('The page on a Tablet') as HTMLIFrameElement).width,
  ).toBe('768');
  expect(
    screen.getByRole('radio', { name: /Tablet/u }).getAttribute('aria-checked'),
  ).toBe('true');
});
