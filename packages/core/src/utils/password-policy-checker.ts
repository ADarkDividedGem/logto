import fs from 'node:fs/promises';

import { PasswordPolicyChecker, type PasswordPolicy } from '@logto/core-kit';
import { type DeepPartial } from '@silverhand/essentials';

import { EnvSet } from '#src/env-set/index.js';

/** How many characters may have been added to one end of a listed password. */
const maxAddedCharacters = 4;

/**
 * Whether the password is in the list: as it is, reversed, or with up to four characters taken off
 * one end. Case does not matter.
 */
export const isPasswordListed = (password: string, list: ReadonlySet<string>): boolean => {
  const lowerCased = password.toLowerCase();
  const { length } = lowerCased;

  if (
    list.has(lowerCased) ||
    // eslint-disable-next-line @silverhand/fp/no-mutating-methods -- a new array
    list.has([...lowerCased].reverse().join(''))
  ) {
    return true;
  }

  return Array.from({ length: Math.min(maxAddedCharacters, length - 1) }, (_, index) => index + 1)
    .flatMap((added) => [lowerCased.slice(added), lowerCased.slice(0, length - added)])
    .some((candidate) => list.has(candidate));
};

/** The lists in memory by path. A list that cannot be read is tried again at the next password. */
const lists = new Map<string, Promise<ReadonlySet<string>>>();

const loadList = async (path: string): Promise<ReadonlySet<string>> => {
  const content = await fs.readFile(path, 'utf8');

  return new Set(
    content
      .split('\n')
      .map((line) => line.trim().toLowerCase())
      .filter(Boolean)
  );
};

const getList = async (path: string): Promise<ReadonlySet<string>> => {
  const list = lists.get(path) ?? loadList(path);
  lists.set(path, list);

  try {
    return await list;
  } catch (error: unknown) {
    lists.delete(path);
    throw error;
  }
};

class ListedPasswordPolicyChecker extends PasswordPolicyChecker {
  constructor(
    policy: DeepPartial<PasswordPolicy>,
    private readonly listPath: string
  ) {
    super(policy);
  }

  /** Looks in our own list, and sends nothing about the password anywhere. */
  override async hasBeenPwned(password: string): Promise<boolean> {
    return isPasswordListed(password, await getList(this.listPath));
  }
}

/**
 * The checker for a tenant's password policy. With `PASSWORD_LIST_PATH` set, leaked passwords are
 * looked up in that file, one password a line, instead of at Have I Been Pwned.
 */
export const createPasswordPolicyChecker = (
  policy: DeepPartial<PasswordPolicy>
): PasswordPolicyChecker => {
  const { passwordListPath } = EnvSet.values;

  return passwordListPath
    ? new ListedPasswordPolicyChecker(policy, passwordListPath)
    : new PasswordPolicyChecker(policy);
};
