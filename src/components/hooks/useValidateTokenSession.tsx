// hooks/useValidateTokenSession.ts
import { useEffect } from 'react';
import { useAuth } from '../features/AuthContext';
import axios from 'axios';
import { host } from '../../utilities/util';

export const useValidateTokenSession = (onSuccess?: () => void) => {
  const { token, user, login, logout } = useAuth();

  useEffect(() => {
    if (token && !user) {
      axios.get(`${host}auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then(res => {
          if (res.data.status === 'success') {
            login(token, res.data.data);
            onSuccess?.();
          } else {
            logout();
          }
        })
        .catch(logout);
    }
  }, [token, user, login, logout, onSuccess]);
};
