import { FC, memo } from 'react';
import { useTranslation } from 'react-i18next';

import { WhiteButton } from '../../components/Button';
import { accountActions } from '../../store/slices/account';
import { useAppDispatch, useAppSelector } from '../../store/store';

const Profile: FC = memo(() => {
  const [t] = useTranslation(['auth']);
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.account.user);

  if (!user) return null;

  return (
    <div className='auth-wrapper'>
      <div className='auth-card'>
        <h1>{t('Your profile')}</h1>

        <dl className='auth-profile'>
          <dt>{t('Username')}</dt>
          <dd>{user.username}</dd>

          <dt>{t('Email')}</dt>
          <dd>{user.email || '-'}</dd>

          <dt>{t('Full name')}</dt>
          <dd>{user.fullName || '-'}</dd>
        </dl>

        <div className='auth-actions'>
          <WhiteButton
            title={t('Log out')}
            onClick={() => {
              void dispatch(accountActions.logout());
            }}
          />
        </div>
      </div>
    </div>
  );
});

Profile.displayName = 'Profile';

export default Profile;
