import { useCallback, useEffect, useRef, useState } from 'react';

import { Dropdown, Popconfirm, Space } from 'antd';
import { Link } from 'react-router-dom';
import { CloseIcon } from '../../../Icons';
import { WhiteButton } from '../../../Button';

// Utils
import { useTranslation } from 'react-i18next';

// Redux
import { uiActions } from '../../../../store/slices/ui';
import { loginToSpotify } from '../../../../store/slices/auth';
import { accountActions } from '../../../../store/slices/account';
import { useAppDispatch, useAppSelector } from '../../../../store/store';

// Constants
import { ARTISTS_DEFAULT_IMAGE } from '../../../../constants/spotify';
import useIsMobile from '../../../../utils/isMobile';

const LoginButton = () => {
  const { t } = useTranslation(['home']);
  const dispatch = useAppDispatch();
  const tooltipOpen = useAppSelector((state) => state.ui.loginButtonOpen);

  const onClose = useCallback(() => {
    dispatch(uiActions.closeLoginButton());
  }, [dispatch]);

  return (
    <Popconfirm
      icon={null}
      open={tooltipOpen}
      onCancel={onClose}
      placement='bottomLeft'
      rootClassName='login-tooltip'
      cancelText={<CloseIcon />}
      title={t('You’re logged out')}
      cancelButtonProps={{ type: 'text' }}
      okButtonProps={{ className: 'white-button small' }}
      description={t('Log in to add this to your Liked Songs.')}
    >
      <WhiteButton title={t('Log In')} onClick={() => dispatch(loginToSpotify())} />
    </Popconfirm>
  );
};

const Header = ({ opacity }: { opacity: number; title?: string }) => {
  const isMobile = useIsMobile();
  const dispatch = useAppDispatch();
  const { t } = useTranslation(['navbar', 'profile', 'auth']);

  const user = useAppSelector(
    (state) => state.auth.user,
    (prev, next) => prev?.id === next?.id
  );

  const avatarUrl =
    user?.avatarUrl ||
    (user?.images && user.images.length ? user.images[0].url : ARTISTS_DEFAULT_IMAGE);

  const [imageError, setImageError] = useState(false);
  const refreshAttemptedRef = useRef(false);

  useEffect(() => {
    setImageError(false);
  }, [avatarUrl]);

  useEffect(() => {
    refreshAttemptedRef.current = false;
  }, [user?.id]);

  const handleAvatarError = () => {
    if (!refreshAttemptedRef.current) {
      refreshAttemptedRef.current = true;
      void dispatch(accountActions.refreshAvatarUrl())
        .unwrap()
        .catch(() => setImageError(true));
      return;
    }
    setImageError(true);
  };

  return (
    <div
      className={`flex r-0 w-full flex-row items-center justify-between bg-gray-900 rounded-t-md z-10`}
      style={{ backgroundColor: `rgba(12, 12, 12, ${opacity}%)` }}
    >
      <div className='flex flex-row items-center'>
        <Space>
          {!isMobile ? (
            <a
              target='_blank'
              rel='noreferrer'
              className='contact-me'
              href='https://github.com/francoborrelli/spotify-react-web-client'
            >
              <span>{t('Source code')}</span>
            </a>
          ) : null}

          {/*
          <div className='news'>
            <News />
          </div> */}

          {user ? (
            <Dropdown
              trigger={['click']}
              placement='bottomRight'
              menu={{
                items: [
                  {
                    key: 'profile',
                    label: <Link to={`/users/${user.id}`}>{t('Profile')}</Link>,
                  },
                  { type: 'divider' },
                  {
                    key: 'logout',
                    label: t('Log out'),
                    danger: true,
                  },
                ],
                onClick: ({ key }) => {
                  if (key === 'logout') {
                    void dispatch(accountActions.logout());
                  }
                },
              }}
            >
              <div className='avatar-container' style={{ cursor: 'pointer' }}>
                <img
                  className='avatar'
                  id='user-avatar'
                  alt='User Avatar'
                  style={{ marginTop: -1 }}
                  src={imageError ? ARTISTS_DEFAULT_IMAGE : avatarUrl}
                  onError={handleAvatarError}
                />
              </div>
            </Dropdown>
          ) : (
            <LoginButton />
          )}
        </Space>
      </div>
    </div>
  );
};

export default Header;
