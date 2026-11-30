/**
 * Using the AI assistant (`agents.chat` `use`): without it, the chat API and adding a personal runner answer 403, while
 * the team's chat settings stay readable; a run's token acts for who started it and is not asked.
 */
import { afterEach, describe, expect, it } from 'vitest';

import { SETTINGS_ACTIONS } from '../shared/access.js';
import { createHarness, type Harness } from './harness.js';

describe('using the AI assistant', () => {
  let h: Harness;
  afterEach(async () => {
    await h?.services.onlineAgent.shutdown();
    await h?.close();
  });

  it('is a settings item of its own, with one action', () => {
    expect(SETTINGS_ACTIONS['agents.chat']).toEqual(['use']);
  });

  it('refuses the chat API to a person without it, before anything is read or started', async () => {
    h = await createHarness();
    for (const [method, path, body] of [
      ['GET', '/agents/conversations', undefined],
      ['POST', '/agents/conversations', {}],
      ['GET', '/agents/chatAgents', undefined],
      ['GET', '/agents/chatPreferences', undefined],
      ['GET', '/agents/conversationAttention', undefined],
    ] as const) {
      const refused = await h.request(method, path, {
        user: 'bob',
        chat: false,
        ...(body ? { body } : {}),
      });
      expect(refused.status, `${method} ${path}`).toBe(403);
      expect(refused.body.error.message).toBe(
        'Using the AI assistant needs agents.chat use permission.',
      );
    }
    // The team's settings are not the assistant: the Agent settings page reads them.
    expect(
      (
        await h.request('GET', '/agents/chatSettings', {
          user: 'bob',
          chat: false,
        })
      ).status,
    ).toBe(200);
  });

  it('serves the chat API to a person who holds it', async () => {
    h = await createHarness();
    const listed = await h.request('GET', '/agents/conversations', {
      user: 'alice',
    });
    expect(listed.status).toBe(200);
    expect(
      (await h.request('GET', '/agents/chatAgents', { user: 'alice' })).status,
    ).toBe(200);
  });

  it('needs it, or managing runners, to add a personal runner', async () => {
    h = await createHarness();
    const route = '/agents/runners/registrationTokens';
    const refused = await h.request('POST', route, {
      user: 'bob',
      chat: false,
      body: {},
    });
    expect(refused.status).toBe(403);
    expect(
      (
        await h.request('POST', route, {
          user: 'bob',
          chat: false,
          can: ['agents.runners/manage'],
          body: {},
        })
      ).status,
    ).toBe(201);
    expect(
      (await h.request('POST', route, { user: 'alice', body: {} })).status,
    ).toBe(201);
  });
});
