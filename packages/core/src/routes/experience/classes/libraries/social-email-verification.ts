import { GoogleConnector, type SocialUserInfo } from '@logto/connector-kit';

import { isRecord } from '#src/utils/type.js';

const googleMailDomains = Object.freeze(['gmail.com', 'googlemail.com']);

/**
 * Whether the social provider hosts the mailbox of the address, so that signing in at the provider
 * proves control of the mailbox today. For Google that is an address at Gmail, or at the domain of
 * a Google Workspace, which Google names in the `hd` claim.
 *
 * @see {@link https://developers.google.com/identity/gsi/web/guides/verify-google-id-token}
 */
export const isMailboxHostedByProvider = (
  target: string,
  { email, rawData }: SocialUserInfo
): boolean => {
  if (target !== GoogleConnector.target || !email) {
    return false;
  }

  const domain = email.slice(email.lastIndexOf('@') + 1).toLowerCase();
  const hostedDomain = isRecord(rawData) ? rawData.hd : undefined;

  return (
    googleMailDomains.includes(domain) ||
    (typeof hostedDomain === 'string' && hostedDomain.toLowerCase() === domain)
  );
};
