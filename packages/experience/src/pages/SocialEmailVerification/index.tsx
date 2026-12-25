import { SignInIdentifier, VerificationType } from '@logto/schemas';
import { useContext, useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import { is } from 'superstruct';

import SecondaryPageLayout from '@/Layout/SecondaryPageLayout';
import UserInteractionContext from '@/Providers/UserInteractionContextProvider/UserInteractionContext';
import TextLink from '@/components/TextLink';
import useResendVerificationCode from '@/containers/VerificationCode/use-resend-verification-code';
import ErrorPage from '@/pages/ErrorPage';
import Button from '@/shared/components/Button';
import VerificationCodeInput, { defaultLength } from '@/shared/components/VerificationCode';
import { UserFlow } from '@/types';
import { socialEmailVerificationStateGuard } from '@/types/guard';

import styles from './index.module.scss';
import useSocialEmailVerification from './use-social-email-verification';

type Props = {
  readonly email: string;
  readonly onSubmit: (code: string) => Promise<void>;
  readonly errorMessage?: string;
  readonly clearErrorMessage: () => void;
};

const CodeForm = ({ email, onSubmit, errorMessage, clearErrorMessage }: Props) => {
  const { t } = useTranslation();
  const [code, setCode] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // The page state names the interaction event, as in the continue flow
  const { seconds, isRunning, onResendVerificationCode } = useResendVerificationCode(
    UserFlow.Continue,
    { type: SignInIdentifier.Email, value: email }
  );

  const submit = async (value: string[]) => {
    if (isSubmitting || value.length !== defaultLength || !value.every(Boolean)) {
      return;
    }

    setIsSubmitting(true);
    await onSubmit(value.join(''));
    setIsSubmitting(false);
    setCode([]);
  };

  return (
    <form className={styles.form}>
      <VerificationCodeInput
        name="passcode"
        value={code}
        error={errorMessage}
        onChange={(value) => {
          clearErrorMessage();
          setCode(value);
          void submit(value);
        }}
      />
      <div className={styles.message}>
        {isRunning ? (
          <Trans components={{ span: <span key="counter" /> }}>
            {t('description.resend_after_seconds', { seconds })}
          </Trans>
        ) : (
          <Trans
            components={{
              a: (
                <TextLink
                  onClick={async () => {
                    clearErrorMessage();
                    await onResendVerificationCode();
                    setCode([]);
                  }}
                />
              ),
            }}
          >
            {t('description.resend_passcode')}
          </Trans>
        )}
      </div>
      <Button
        title="action.continue"
        type="primary"
        isLoading={isSubmitting}
        onClick={() => {
          void submit(code);
        }}
      />
    </form>
  );
};

/** The code that proves the address of a social identity, before an account is linked or created. */
const SocialEmailVerification = () => {
  const { t } = useTranslation();
  const { state } = useLocation();
  const { verificationIdsMap } = useContext(UserInteractionContext);
  const isStateValid = is(state, socialEmailVerificationStateGuard);
  const { submit, errorMessage, clearErrorMessage } = useSocialEmailVerification(
    isStateValid ? state : undefined
  );
  const verificationId = verificationIdsMap[VerificationType.EmailVerificationCode];

  if (!isStateValid || !verificationId || !verificationIdsMap[VerificationType.Social]) {
    return <ErrorPage title="error.invalid_session" />;
  }

  return (
    <SecondaryPageLayout
      title="description.verify_email"
      description="description.enter_passcode"
      descriptionProps={{ address: t('description.email'), target: state.email }}
    >
      <CodeForm
        email={state.email}
        errorMessage={errorMessage}
        clearErrorMessage={clearErrorMessage}
        onSubmit={submit}
      />
    </SecondaryPageLayout>
  );
};

export default SocialEmailVerification;
