import { FC, memo, useState } from 'react';
import { Button, Form, Input } from 'antd';
import { isAxiosError } from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

import { accountService } from '../../services/account';
import { useToast } from '../../components/Toast/toast';

interface RegisterFormValues {
  username: string;
  email: string;
  password: string;
  fullName?: string;
}

interface ApiErrorBody {
  message?: string;
  error?: string;
}

const getRegisterErrorMessage = (error: unknown): string | undefined => {
  if (!isAxiosError(error)) return undefined;
  const data = error.response?.data as ApiErrorBody | string | undefined;
  if (typeof data === 'string') return data;
  return data?.message || data?.error;
};

const normalizePayload = (values: RegisterFormValues) => ({
  username: values.username.trim(),
  email: values.email.trim(),
  password: values.password,
  fullName: values.fullName?.trim() || undefined,
});

const Register: FC = memo(() => {
  const { t } = useTranslation(['auth']);
  const navigate = useNavigate();
  const toast = useToast();
  const [loading, setLoading] = useState(false);

  const onFinish = async (values: RegisterFormValues) => {
    if (loading) return;
    setLoading(true);
    try {
      await accountService.registerUser(normalizePayload(values));
      toast.success(t('Account created. Please log in.'));
      navigate('/login', { replace: true });
    } catch (error) {
      toast.error(getRegisterErrorMessage(error) ?? t('Registration failed. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className='auth-wrapper'>
      <div className='auth-card'>
        <h1>{t('Create an account')}</h1>

        <Form<RegisterFormValues>
          layout='vertical'
          requiredMark={false}
          disabled={loading}
          onFinish={onFinish}
        >
          <Form.Item
            label={t('Username')}
            name='username'
            rules={[
              { required: true, message: t('Username is required.') },
              { whitespace: true, message: t('Username cannot be blank.') },
              { min: 3, max: 50, message: t('Username must be 3-50 characters.') },
            ]}
          >
            <Input autoComplete='username' />
          </Form.Item>

          <Form.Item
            label={t('Email')}
            name='email'
            rules={[
              { required: true, message: t('Email is required.') },
              { type: 'email', message: t('Email is invalid.') },
              { max: 100, message: t('Email must be at most 100 characters.') },
            ]}
          >
            <Input autoComplete='email' />
          </Form.Item>

          <Form.Item
            label={t('Password')}
            name='password'
            rules={[
              { required: true, message: t('Password is required.') },
              { min: 8, message: t('Password must be at least 8 characters.') },
              { max: 72, message: t('Password must be at most 72 characters.') },
            ]}
          >
            <Input.Password autoComplete='new-password' />
          </Form.Item>

          <Form.Item
            label={t('Full name')}
            name='fullName'
            rules={[{ max: 100, message: t('Full name must be at most 100 characters.') }]}
          >
            <Input autoComplete='name' />
          </Form.Item>

          <Button
            type='primary'
            size='large'
            htmlType='submit'
            loading={loading}
            disabled={loading}
            block
          >
            {t('Register')}
          </Button>
        </Form>

        <p className='auth-alt'>
          {t('Already have an account?')} <Link to='/login'>{t('Log in')}</Link>
        </p>
      </div>
    </main>
  );
});

Register.displayName = 'Register';

export default Register;
