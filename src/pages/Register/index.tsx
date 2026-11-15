import { FC, memo, useState } from 'react';
import { Button, Form, Input, message } from 'antd';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

import { accountService } from '../../services/account';

interface RegisterFormValues {
  username: string;
  email: string;
  password: string;
  fullName?: string;
}

const Register: FC = memo(() => {
  const [t] = useTranslation(['auth']);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const onFinish = async (values: RegisterFormValues) => {
    setLoading(true);
    try {
      await accountService.registerUser(values);
      message.success(t('Account created. Please log in.'));
      navigate('/login');
    } catch (error) {
      const detail = (error as any)?.response?.data?.message;
      message.error(detail || t('Registration failed. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className='auth-wrapper'>
      <div className='auth-card'>
        <h1>{t('Create an account')}</h1>

        <Form<RegisterFormValues>
          layout='vertical'
          requiredMark={false}
          onFinish={onFinish}
        >
          <Form.Item
            label={t('Username')}
            name='username'
            rules={[{ required: true }, { min: 3 }, { max: 50 }]}
          >
            <Input autoComplete='username' />
          </Form.Item>

          <Form.Item
            label={t('Email')}
            name='email'
            rules={[{ required: true }, { type: 'email' }, { max: 100 }]}
          >
            <Input autoComplete='email' />
          </Form.Item>

          <Form.Item
            label={t('Password')}
            name='password'
            rules={[{ required: true }, { min: 8 }, { max: 72 }]}
          >
            <Input.Password autoComplete='new-password' />
          </Form.Item>

          <Form.Item label={t('Full name')} name='fullName' rules={[{ max: 100 }]}>
            <Input autoComplete='name' />
          </Form.Item>

          <Button type='primary' htmlType='submit' loading={loading} block>
            {t('Register')}
          </Button>
        </Form>

        <p className='auth-alt'>
          {t('Already have an account?')} <Link to='/login'>{t('Log in')}</Link>
        </p>
      </div>
    </div>
  );
});

Register.displayName = 'Register';

export default Register;
