import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  ApiError,
  findApiDocumentSchemaProblems,
  findUndeclaredApiRoutes,
  generateApiDocument,
} from '@nocobase/app-server/router';
import { ServiceContainer } from '@nocobase/service-provider';
import { describe, expect, it, vi } from 'vitest';

import routes, { apiRoutes } from '../../server/routes/index.js';
import {
  BUILDER_MANAGE,
  BUILDER_USE,
  type StudioAction,
} from '../../shared/access.js';

type Identity =
  | { readonly signedIn: false }
  | { readonly signedIn: true; readonly holds: readonly StudioAction[] };

async function application(identity: () => Identity) {
  const required = vi.fn();
  const checked = vi.fn();
  const container = new ServiceContainer();
  container.singleton(authenticationToken, () => ({
    required:
      () =>
      async (
        context: { json: (body: unknown, status: number) => unknown },
        next: () => Promise<void>,
      ) => {
        if (!identity().signedIn)
          return context.json({ code: 'UNAUTHENTICATED' }, 401);
        await next();
        return undefined;
      },
  }));
  const holds = (action: StudioAction) => {
    const who = identity();
    return who.signedIn && who.holds.includes(action);
  };
  container.singleton(authorizationToken, () => ({
    middleware:
      () =>
      async (
        context: { set: (key: string, value: unknown) => void },
        next: () => Promise<void>,
      ) => {
        context.set('authz', {
          require: (access: { action: StudioAction }) => {
            required(access);
            if (!holds(access.action))
              throw new ApiError({
                status: 'PERMISSION_DENIED',
                reason: 'AUTHORIZATION_DENIED',
                domain: 'authorization',
                message: 'Denied.',
              });
            return Promise.resolve();
          },
          can: (access: { action: StudioAction }) => {
            checked(access);
            return Promise.resolve(holds(access.action));
          },
        });
        await next();
      },
  }));
  const app = { container } as unknown as AppPluginApplication;
  return { router: await apiRoutes.createRouter(app), required, checked };
}

describe('GET /api/visualBuilder/me', () => {
  it('answers whether a holder of «Use» may also manage tables', async () => {
    let holds: StudioAction[] = ['use'];
    const { router, required, checked } = await application(() => ({
      signedIn: true,
      holds,
    }));

    const user = await router.request('/visualBuilder/me');
    expect(user.status).toBe(200);
    expect(await user.json()).toEqual({ data: { manageTables: false } });
    expect(required).toHaveBeenCalledWith(BUILDER_USE);
    expect(checked).toHaveBeenCalledWith(BUILDER_MANAGE);

    holds = ['use', 'manage'];
    const manager = await router.request('/visualBuilder/me');
    expect(await manager.json()).toEqual({ data: { manageTables: true } });
  });

  it('refuses whoever does not hold «Use», even with «Manage tables»', async () => {
    let identity: Identity = { signedIn: true, holds: [] };
    const { router, checked } = await application(() => identity);

    const denied = await router.request('/visualBuilder/me');
    expect(denied.status).toBe(403);
    expect(await denied.json()).toEqual({
      error: expect.objectContaining({ reason: 'AUTHORIZATION_DENIED' }),
    });

    identity = { signedIn: true, holds: ['manage'] };
    expect((await router.request('/visualBuilder/me')).status).toBe(403);
    expect(checked).not.toHaveBeenCalled();

    identity = { signedIn: false };
    expect((await router.request('/visualBuilder/me')).status).toBe(401);
  });

  it('declares itself in the API document', async () => {
    const { router } = await application(() => ({
      signedIn: true,
      holds: ['use'],
    }));
    expect(findUndeclaredApiRoutes(router)).toEqual([]);
    const document = await generateApiDocument(router, {
      info: { title: 'Test', version: '1.0.0' },
    });
    expect(findApiDocumentSchemaProblems(document)).toEqual([]);
    expect(
      Object.values(document.paths ?? {}).map((item) => item?.get?.operationId),
    ).toEqual(['visualBuilderGetMe']);
  });

  it('contributes only the builder API', () => {
    expect(routes).toEqual([apiRoutes]);
  });
});
