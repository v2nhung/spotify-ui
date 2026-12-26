import { FC, memo, useEffect, useRef, useState } from 'react';
import { Button } from 'antd';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

import { beginLogin } from '../../auth/keycloak';
import { useAppSelector } from '../../store/store';
import { useToast } from '../../components/Toast/toast';

const LOGIN_ERROR_MESSAGES: Record<string, string> = {
  invalid_state: 'Your login session expired. Please try again.',
  missing_code: 'Login was cancelled or did not return a code.',
  login_failed: 'Login failed. Please try again.',
};

interface LoginLocationState {
  from?: string;
}

const getSafeReturnTo = (from?: string) =>
  from && from.startsWith('/') && !from.startsWith('//') ? from : '/';

const Login: FC = memo(() => {
  const { t } = useTranslation(['auth']);
  const location = useLocation();
  const toast = useToast();
  const [redirecting, setRedirecting] = useState(false);
  const user = useAppSelector((state) => state.account.user);
  const error = new URLSearchParams(location.search).get('error');
  const state = location.state as LoginLocationState | null;
  const returnTo = getSafeReturnTo(state?.from);

  const shownErrorRef = useRef<string | null>(null);

  useEffect(() => {
    if (!error || shownErrorRef.current === error) return;
    shownErrorRef.current = error;
    toast.error(t(LOGIN_ERROR_MESSAGES[error] ?? LOGIN_ERROR_MESSAGES.login_failed));
  }, [error, t, toast]);

  if (user) {
    return <Navigate to={returnTo} replace />;
  }

  const handleLogin = async () => {
    if (redirecting) return;
    setRedirecting(true);
    try {
      await beginLogin(returnTo);
    } catch {
      setRedirecting(false);
    }
  };

  return (
    <main className='auth-wrapper'>
      <div className='auth-card'>
        <h1>{t('Log in to Spotify')}</h1>
        <p>{t('Continue with your account to start listening.')}</p>

        <div className='auth-actions'>
          <Button
            type='primary'
            size='large'
            block
            loading={redirecting}
            disabled={redirecting}
            onClick={() => {
              void handleLogin();
            }}
          >
            {t('Log in')}
          </Button>
        </div>

        <p className='auth-alt'>
          {t('New here?')} <Link to='/register'>{t('Create an account')}</Link>
        </p>
      </div>
    </main>
  );
});

Login.displayName = 'Login';

export default Login;
