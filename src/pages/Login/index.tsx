import { FC, memo } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

import { beginLogin } from '../../auth/keycloak';
import { WhiteButton } from '../../components/Button';
import { useAppSelector } from '../../store/store';

const Login: FC = memo(() => {
  const [t] = useTranslation(['auth']);
  const location = useLocation();
  const user = useAppSelector((state) => state.account.user);
  const error = new URLSearchParams(location.search).get('error');
  const from = (location.state as { from?: string } | null)?.from;
  const returnTo = from && from.startsWith('/') && !from.startsWith('//') ? from : '/';

  if (user) {
    return <Navigate to={returnTo} replace />;
  }

  return (
    <div className='auth-wrapper'>
      <div className='auth-card'>
        <h1>{t('Log in to Spotify')}</h1>
        <p>{t('Continue with your account to start listening.')}</p>

        {error ? <p className='auth-error'>{t('Login failed. Please try again.')}</p> : null}

        <div className='auth-actions'>
          <WhiteButton
            title={t('Log in')}
            onClick={() => {
              void beginLogin(returnTo);
            }}
          />
        </div>

        <p className='auth-alt'>
          {t('New here?')} <Link to='/register'>{t('Create an account')}</Link>
        </p>
      </div>
    </div>
  );
});

Login.displayName = 'Login';

export default Login;
