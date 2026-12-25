import { InteractionEvent, SignInIdentifier, VerificationType } from '@logto/schemas';
import { useCallback, useContext, useMemo } from 'react';

import UserInteractionContext from '@/Providers/UserInteractionContextProvider/UserInteractionContext';
import { continueSocialWithVerifiedEmail } from '@/apis/experience';
import useGeneralVerificationCodeErrorHandler from '@/containers/VerificationCode/use-general-verification-code-error-handler';
import useApi from '@/hooks/use-api';
import useErrorHandler, { type ErrorHandlers } from '@/hooks/use-error-handler';
import useGlobalRedirectTo from '@/hooks/use-global-redirect-to';
import useSubmitInteractionErrorHandler from '@/hooks/use-submit-interaction-error-handler';
import { type ContinueFlowInteractionEvent } from '@/types';

type State = { email: string; interactionEvent: ContinueFlowInteractionEvent };

const useSocialEmailVerification = (state?: State) => {
  const interactionEvent = state?.interactionEvent;
  const { verificationIdsMap } = useContext(UserInteractionContext);
  const handleError = useErrorHandler();
  const redirectTo = useGlobalRedirectTo();
  const asyncContinue = useApi(continueSocialWithVerifiedEmail);
  const { errorMessage, clearErrorMessage, generalVerificationCodeErrorHandlers } =
    useGeneralVerificationCodeErrorHandler();
  const submitErrorHandler = useSubmitInteractionErrorHandler(
    interactionEvent ?? InteractionEvent.SignIn,
    { replace: true }
  );
  const errorHandlers = useMemo<ErrorHandlers>(
    () => ({ ...generalVerificationCodeErrorHandlers, ...submitErrorHandler }),
    [generalVerificationCodeErrorHandlers, submitErrorHandler]
  );

  const submit = useCallback(
    async (code: string) => {
      const socialVerificationId = verificationIdsMap[VerificationType.Social];
      const verificationId = verificationIdsMap[VerificationType.EmailVerificationCode];

      if (!state || !socialVerificationId || !verificationId) {
        return;
      }

      const [error, result] = await asyncContinue(state.interactionEvent, socialVerificationId, {
        identifier: { type: SignInIdentifier.Email, value: state.email },
        verificationId,
        code,
      });

      if (error) {
        await handleError(error, errorHandlers);
        return;
      }

      if (result?.redirectTo) {
        await redirectTo(result.redirectTo);
      }
    },
    [asyncContinue, errorHandlers, handleError, redirectTo, state, verificationIdsMap]
  );

  return { submit, errorMessage, clearErrorMessage };
};

export default useSocialEmailVerification;
