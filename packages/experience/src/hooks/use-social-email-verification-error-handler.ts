import { SignInIdentifier, VerificationType } from '@logto/schemas';
import { useContext, useMemo } from 'react';
import { validate } from 'superstruct';

import UserInteractionContext from '@/Providers/UserInteractionContextProvider/UserInteractionContext';
import { sendVerificationCode } from '@/apis/experience';
import { type ContinueFlowInteractionEvent } from '@/types';
import { socialEmailVerificationErrorDataGuard } from '@/types/guard';

import useApi from './use-api';
import useErrorHandler, { type ErrorHandlers } from './use-error-handler';
import useNavigateWithPreservedSearchParams from './use-navigate-with-preserved-search-params';
import useToast from './use-toast';

/** Sends a code to the address of the social identity, and shows the page to enter it. */
const useSocialEmailVerificationErrorHandler = (
  interactionEvent: ContinueFlowInteractionEvent
): ErrorHandlers => {
  const { setToast } = useToast();
  const handleError = useErrorHandler();
  const navigate = useNavigateWithPreservedSearchParams();
  const { setVerificationId } = useContext(UserInteractionContext);
  const asyncSendVerificationCode = useApi(sendVerificationCode);

  return useMemo(
    () => ({
      'session.social_email_verification_required': async ({ data, message }) => {
        const [, state] = validate(data, socialEmailVerificationErrorDataGuard);

        if (!state) {
          setToast(message);
          return;
        }

        const [error, result] = await asyncSendVerificationCode(interactionEvent, {
          type: SignInIdentifier.Email,
          value: state.email,
        });

        if (error) {
          await handleError(error);
          return;
        }

        if (result) {
          setVerificationId(VerificationType.EmailVerificationCode, result.verificationId);
          navigate('/social/verify-email', { state: { ...state, interactionEvent } });
        }
      },
    }),
    [
      asyncSendVerificationCode,
      handleError,
      interactionEvent,
      navigate,
      setToast,
      setVerificationId,
    ]
  );
};

export default useSocialEmailVerificationErrorHandler;
