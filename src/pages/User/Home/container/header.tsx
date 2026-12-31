// I18n
import { useTranslation } from 'react-i18next';
import { useAppDispatch, useAppSelector } from '../../../../store/store';
import { ChangeEvent, DragEvent, FC, memo, useEffect, useRef, useState } from 'react';
import { accountActions } from '../../../../store/slices/account';
import { useToast } from '../../../../components/Toast/toast';
import { ARTISTS_DEFAULT_IMAGE } from '../../../../constants/spotify';

const MAX_AVATAR_SIZE_BYTES = 5 * 1024 * 1024;

const CameraIcon = () => (
  <svg viewBox='0 0 24 24' width='24' height='24' fill='currentColor' aria-hidden='true'>
    <path d='M9.5 3.5A2 2 0 0 1 11.3 2.5h1.4a2 2 0 0 1 1.8 1L15.6 5H19a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3h3.4l1.1-1.5ZM12 17.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11Zm0-2a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z' />
  </svg>
);

export const UserHeader: FC<{ color: string }> = memo((props) => {
  const { t } = useTranslation(['profile', 'auth']);
  const dispatch = useAppDispatch();
  const toast = useToast();

  const user = useAppSelector((state) => state.profile.user);
  const accountUser = useAppSelector((state) => state.account.user);
  const isOwnProfile = !!accountUser && accountUser.id === user?.id;
  const username = (isOwnProfile ? accountUser?.username : user?.username) || undefined;
  const fullName = (isOwnProfile ? accountUser?.fullName : user?.fullName) || undefined;
  const email = (isOwnProfile ? accountUser?.email : user?.email) || undefined;

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const baseAvatarUrl =
    user?.avatarUrl ||
    user?.images?.[0]?.url ||
    (isOwnProfile ? accountUser?.avatarUrl : undefined) ||
    ARTISTS_DEFAULT_IMAGE;
  const avatarUrl = previewUrl || baseAvatarUrl;

  const [imageError, setImageError] = useState(false);
  const refreshAttemptedRef = useRef(false);

  useEffect(() => {
    setImageError(false);
  }, [avatarUrl]);

  useEffect(() => {
    refreshAttemptedRef.current = false;
  }, [user?.id]);

  const handleAvatarError = () => {
    if (previewUrl) return;

    if (isOwnProfile && !refreshAttemptedRef.current) {
      refreshAttemptedRef.current = true;
      void dispatch(accountActions.refreshAvatarUrl())
        .unwrap()
        .catch(() => setImageError(true));
      return;
    }

    setImageError(true);
  };

  const processAvatarFile = async (file: File) => {
    if (uploading) return;

    if (!file.type.startsWith('image/')) {
      toast.error(t('Please choose an image file.'));
      return;
    }
    if (file.size > MAX_AVATAR_SIZE_BYTES) {
      toast.error(t('Image must be 5MB or smaller.'));
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
    setUploading(true);
    try {
      await dispatch(accountActions.updateAvatar(file)).unwrap();
      toast.success(t('Avatar updated.'));
    } catch {
      toast.error(t('Failed to update avatar. Please try again.'));
    } finally {
      setUploading(false);
      setPreviewUrl(null);
      URL.revokeObjectURL(objectUrl);
    }
  };

  const handleAvatarChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) void processAvatarFile(file);
  };

  const handleDrop = (e: DragEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void processAvatarFile(file);
  };

  const handleDragLeave = (e: DragEvent<HTMLButtonElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setIsDragging(false);
    }
  };

  return (
    <div className='profile-header'>
      <div
        className='profile-header-cover'
        style={{
          backgroundColor: props.color,
        }}
      ></div>

      <div className='profile-header-background'></div>
      <div className='profile-header-content'>
        {/* Image section */}
        <div></div>
        <div className='profile-img-container'>
          <div className='profile-img'>
            <div
              style={{
                borderRadius: 4,
                height: '100%',
                width: '100%',
              }}
            >
              <img
                src={imageError ? ARTISTS_DEFAULT_IMAGE : avatarUrl}
                alt={user?.display_name}
                onError={handleAvatarError}
              />
            </div>

            {isOwnProfile ? (
              <>
                <button
                  type='button'
                  className={`profile-img-edit${isDragging ? ' is-dragging' : ''}${
                    uploading ? ' is-uploading' : ''
                  }`}
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (!uploading) setIsDragging(true);
                  }}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  aria-label={t('Change photo')}
                  title={t('Change photo')}
                >
                  {uploading ? (
                    <>
                      <span className='profile-img-spinner' aria-hidden='true' />
                      <span>{t('Uploading...')}</span>
                    </>
                  ) : (
                    <>
                      <CameraIcon />
                      <span>{t('Change photo')}</span>
                    </>
                  )}
                </button>
                <input
                  ref={fileInputRef}
                  type='file'
                  accept='image/*'
                  hidden
                  onChange={handleAvatarChange}
                />
              </>
            ) : null}
          </div>
        </div>

        {/* Text Section */}
        <div className='profile-header-text'>
          <span className='type'>{t('Profile')}</span>

          <span className='profile-header-name-container'>
            <h1>{user?.display_name}</h1>
          </span>

          <div className='profile-header-details-container'>
            {/* `followers` was removed from GET /me in Feb 2026, so only show it when present. */}
            {user?.followers?.total != null ? (
              <span data-encore-id='text'>
                {user.followers.total} {t('Followers')}
              </span>
            ) : null}
            {username ? (
              <span data-encore-id='text' style={{ marginRight: 16 }}>
                {t('Username')}: {username}
              </span>
            ) : null}
            {fullName ? (
              <span data-encore-id='text' style={{ marginRight: 16 }}>
                {t('Full name')}: {fullName}
              </span>
            ) : null}
            {email ? (
              <span data-encore-id='text' style={{ marginRight: 16 }}>
                {t('Email')}: {email}
              </span>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
});
