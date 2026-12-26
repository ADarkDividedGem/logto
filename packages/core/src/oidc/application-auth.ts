import { ApplicationAuthMethod, ApplicationType, type CustomClientMetadata } from '@logto/schemas';
import { conditional } from '@silverhand/essentials';
import { type AllClientMetadata } from 'oidc-provider';

/**
 * How an application proves itself, and whether it has to push its authorization requests first.
 *
 * Native and SPA clients are public clients, so they do not authenticate at the token endpoint.
 * Traditional web apps and M2M apps are confidential clients: they use client secret based auth
 * unless they are set to prove themselves with their own key.
 */
export const getApplicationAuthMetadata = (
  type: ApplicationType,
  {
    applicationAuthMethod = ApplicationAuthMethod.ClientSecretBasic,
    applicationJwks,
    pushedAuthorizationRequired,
  }: Pick<
    CustomClientMetadata,
    'applicationAuthMethod' | 'applicationJwks' | 'pushedAuthorizationRequired'
  > = {}
): AllClientMetadata => {
  const pushed = conditional(
    pushedAuthorizationRequired && { require_pushed_authorization_requests: true }
  );

  if (type === ApplicationType.Native || type === ApplicationType.SPA) {
    return { token_endpoint_auth_method: 'none', ...pushed };
  }

  return {
    token_endpoint_auth_method: applicationAuthMethod,
    ...conditional(
      applicationAuthMethod === ApplicationAuthMethod.PrivateKeyJwt &&
        applicationJwks && { jwks: applicationJwks }
    ),
    ...pushed,
  };
};
