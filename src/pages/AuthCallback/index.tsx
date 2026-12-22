import { FC, memo, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

import { parseCallbackParams, pkceSession, validateState } from '../../auth/keycloak';
import { Spinner } from '../../components/spinner/spinner';
import { accountActions } from '../../store/slices/account';
import { useAppDispatch } from '../../store/store';

const AuthCallback: FC = memo(() => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const handled = useRef(false);

  useEffect(() => {
    if (handled.current) return;
    handled.current = true;

    const { code, state, error } = parseCallbackParams();

    if (error || !code) {
      navigate(`/login?error=${encodeURIComponent(error || 'missing_code')}`, { replace: true });
      return;
    }

    if (!validateState(state)) {
      navigate('/login?error=invalid_state', { replace: true });
      return;
    }

    window.history.replaceState({}, document.title, window.location.pathname);

    const savedReturnTo = pkceSession.getReturnTo();
    const returnTo =
      savedReturnTo.startsWith('/') && !savedReturnTo.startsWith('//') ? savedReturnTo : '/';

    dispatch(accountActions.completeLogin(code))
      .unwrap()
      .then(() => navigate(returnTo, { replace: true }))
      .catch(() => navigate('/login?error=login_failed', { replace: true }));
  }, [dispatch, navigate]);

  return (
    <div className='auth-wrapper'>
      <Spinner loading />
    </div>
  );
});

AuthCallback.displayName = 'AuthCallback';

export default AuthCallback;
