import { TemplateType } from '@logto/connector-kit';
import {
  ConnectorType,
  InteractionEvent,
  SignInIdentifier,
  type SignInExperience,
  UsersPasswordEncryptionMethod,
  VerificationType,
} from '@logto/schemas';
import { pickDefault } from '@logto/shared/esm';

import { mockSignInExperience } from '#src/__mocks__/sign-in-experience.js';
import { mockUser } from '#src/__mocks__/user.js';
import { createMockLogContext } from '#src/test-utils/koa-audit-log.js';
import { createMockProvider } from '#src/test-utils/oidc-provider.js';
import { MockTenant } from '#src/test-utils/tenant.js';
import { createContextWithRouteParameters } from '#src/utils/test-utils.js';

import { type Interaction, type WithHooksAndLogsContext } from '../types.js';

import { EmailCodeVerification } from './verifications/code-verification.js';
import { SocialVerification } from './verifications/social-verification.js';

const { jest } = import.meta;

const ExperienceInteraction = await pickDefault(import('./experience-interaction.js'));

const socialId = 'social-verification-id';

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

describe('verifying the email address of a social identity', () => {
  const requireEmailVerification = { socialSignIn: { requireEmailVerification: true } };

  const setUp = (
    email: string,
    { target, ...options }: { target?: string } & Partial<SignInExperience> = {}
  ) => {
    const { interaction, tenant } = createInteraction({
      signInExperience: { ...requireEmailVerification, ...options },
      target,
    });
    const { libraries, queries } = tenant;
    const social = new SocialVerification(libraries, queries, {
      id: socialId,
      type: VerificationType.Social,
      connectorId: 'connector',
      socialUserInfo: { id: 'social-user', email },
    });
    jest.spyOn(social, 'identifyRelatedUser').mockResolvedValue(mockUser);
    jest.spyOn(social, 'toSyncedProfile').mockResolvedValue({});
    jest.spyOn(social, 'getTokenSetSecret').mockImplementation(async () => {});
    interaction.setVerificationRecord(social);

    const setCode = (value: string, verified: boolean) => {
      interaction.setVerificationRecord(
        new EmailCodeVerification(libraries, queries, {
          id: 'email-verification-id',
          type: VerificationType.EmailVerificationCode,
          identifier: { type: SignInIdentifier.Email, value },
          templateType: TemplateType.SignIn,
          verified,
        })
      );
    };

    return { interaction, setCode };
  };

  const required = {
    code: 'session.social_email_verification_required',
    status: 422,
    data: { email: 'foo@acme.com' },
  };

  it('should refuse to link before the code is verified', async () => {
    const { interaction, setCode } = setUp('foo@acme.com');

    await expect(interaction.identifyUser(socialId, true)).rejects.toMatchObject(required);

    setCode('foo@acme.com', false);
    await expect(interaction.identifyUser(socialId, true)).rejects.toMatchObject(required);

    setCode('someone-else@acme.com', true);
    await expect(interaction.identifyUser(socialId, true)).rejects.toMatchObject(required);
    expect(interaction.identifiedUserId).toBeUndefined();
  });

  it('should link once the code is verified', async () => {
    const { interaction, setCode } = setUp('foo@acme.com');
    setCode('Foo@acme.com', true);

    await interaction.identifyUser(socialId, true);
    expect(interaction.identifiedUserId).toBe(mockUser.id);
  });

  it('should link without a code when the provider hosts the mailbox', async () => {
    const { interaction } = setUp('foo@gmail.com');

    await interaction.identifyUser(socialId, true);
    expect(interaction.identifiedUserId).toBe(mockUser.id);
  });

  it('should ask for a code for the same address at another provider', async () => {
    const { interaction } = setUp('foo@gmail.com', { target: 'github' });

    await expect(interaction.identifyUser(socialId, true)).rejects.toMatchObject({
      code: 'session.social_email_verification_required',
    });
  });

  it('should link without a code when the setting is off', async () => {
    const { interaction } = setUp('foo@acme.com', { socialSignIn: {} });

    await interaction.identifyUser(socialId, true);
    expect(interaction.identifiedUserId).toBe(mockUser.id);
  });
});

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
