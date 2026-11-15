import './styles/App.scss';

import i18next from 'i18next';
import { FC, Suspense, lazy, memo, useEffect } from 'react';
import { ConfigProvider } from 'antd';
import { BrowserRouter as Router, Navigate, Route, Routes, useLocation } from 'react-router-dom';

import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';

import { persistor, store, useAppDispatch, useAppSelector } from './store/store';
import { accountActions } from './store/slices/account';
import { Spinner } from './components/spinner/spinner';
import type { ReactElement } from 'react';

const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const AuthCallback = lazy(() => import('./pages/AuthCallback'));
const Profile = lazy(() => import('./pages/Profile'));
const Page404 = lazy(() => import('./pages/404'));

const AuthBootstrap: FC<{ children: ReactElement }> = ({ children }) => {
  const dispatch = useAppDispatch();
  const initialized = useAppSelector((state) => state.account.initialized);

  useEffect(() => {
    dispatch(accountActions.initializeAuth());
  }, [dispatch]);

  return <Spinner loading={!initialized}>{children}</Spinner>;
};

const RequireAuth: FC<{ children: ReactElement }> = ({ children }) => {
  const user = useAppSelector((state) => state.account.user);
  const location = useLocation();

  if (!user) {
    const returnTo = `${location.pathname}${location.search}`;
    sessionStorage.setItem('kc_return_to', returnTo);
    return <Navigate to='/login' replace />;
  }

  return children;
};

const AppRoutes = memo(() => (
  <Suspense fallback={<Spinner loading />}>
    <Routes>
      <Route path='/login' element={<Login />} />
      <Route path='/register' element={<Register />} />
      <Route path='/auth/callback' element={<AuthCallback />} />
      <Route
        path='/profile'
        element={
          <RequireAuth>
            <Profile />
          </RequireAuth>
        }
      />
      <Route path='/' element={<Navigate to='/profile' replace />} />
      <Route path='*' element={<Page404 />} />
    </Routes>
  </Suspense>
));

const RootComponent = () => {
  const language = useAppSelector((state) => state.language.language);

  useEffect(() => {
    document.documentElement.setAttribute('lang', language);
    i18next.changeLanguage(language);
  }, [language]);

  return (
    <Router>
      <AuthBootstrap>
        <AppRoutes />
      </AuthBootstrap>
    </Router>
  );
};

function App() {
  return (
    <ConfigProvider theme={{ token: { fontFamily: 'SpotifyMixUI' } }}>
      <Provider store={store}>
        <PersistGate loading={null} persistor={persistor}>
          <RootComponent />
        </PersistGate>
      </Provider>
    </ConfigProvider>
  );
}

export default App;
