import {
  ConnectorType,
  InteractionEvent,
  type SignInExperience,
  UsersPasswordEncryptionMethod,
} from '@logto/schemas';
import { pickDefault } from '@logto/shared/esm';

import { mockSignInExperience } from '#src/__mocks__/sign-in-experience.js';
import { mockUser } from '#src/__mocks__/user.js';
import { createMockLogContext } from '#src/test-utils/koa-audit-log.js';
import { createMockProvider } from '#src/test-utils/oidc-provider.js';
import { MockTenant } from '#src/test-utils/tenant.js';
import { createContextWithRouteParameters } from '#src/utils/test-utils.js';

import { type Interaction, type WithHooksAndLogsContext } from '../types.js';

const { jest } = import.meta;

const ExperienceInteraction = await pickDefault(import('./experience-interaction.js'));

const createInteraction = ({
  signInExperience,
  interactionEvent = InteractionEvent.SignIn,
  target = 'google',
  result = {},
}: {
  signInExperience: Partial<SignInExperience>;
  interactionEvent?: InteractionEvent;
  target?: string;
  result?: Record<string, unknown>;
}) => {
  const updateUserById = jest.fn().mockResolvedValue(mockUser);
  const signOutUser = jest.fn();
  const tenant = new MockTenant(
    createMockProvider(),
    {
      users: { findUserById: jest.fn().mockResolvedValue(mockUser), updateUserById },
      signInExperiences: {
        findDefaultSignInExperience: jest
          .fn()
          .mockResolvedValue({ ...mockSignInExperience, ...signInExperience }),
      },
    },
    undefined,
    {
      users: { signOutUser },
      ssoConnectors: { getAvailableSsoConnectors: jest.fn().mockResolvedValue([]) },
      socials: {
        getConnector: jest
          .fn()
          .mockResolvedValue({ type: ConnectorType.Social, metadata: { target } }),
      },
    }
  );
  const interactionDetails = {
    jti: 'session-id',
    params: {},
    result: { interactionEvent, ...result },
  } as unknown as Interaction;
  const ctx: WithHooksAndLogsContext = {
    assignReleaseOnSuccessInteractionHookResult: jest.fn(),
    assignReleaseAnywayInteractionHookResult: jest.fn(),
    appendDataHookContext: jest.fn(),
    appendExceptionHookContext: jest.fn(),
    ...createContextWithRouteParameters(),
    ...createMockLogContext(),
    interactionDetails,
  };

  return {
    interaction: new ExperienceInteraction(ctx, tenant, interactionDetails),
    tenant,
    updateUserById,
    signOutUser,
  };
};

const reset = async (endSessionsOnReset?: boolean) => {
  const { interaction, updateUserById, signOutUser } = createInteraction({
    signInExperience: { passwordPolicy: { endSessionsOnReset } },
    interactionEvent: InteractionEvent.ForgotPassword,
    result: {
      userId: mockUser.id,
      profile: {
        passwordEncrypted: 'digest',
        passwordEncryptionMethod: UsersPasswordEncryptionMethod.Argon2i,
      },
    },
  });

  await interaction.submit();
  expect(updateUserById).toHaveBeenCalledTimes(1);

  return signOutUser;
};

describe('ending sessions when a password is reset', () => {
  it('should end the sessions and revoke the grants when the setting is on', async () => {
    expect(await reset(true)).toHaveBeenCalledWith(mockUser.id, { revokeGrants: true });
  });

  it('should leave the sessions alone by default', async () => {
    expect(await reset()).not.toHaveBeenCalled();
  });
});
