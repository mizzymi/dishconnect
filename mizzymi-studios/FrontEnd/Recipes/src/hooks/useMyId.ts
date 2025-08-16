import { useMemo } from 'react';
import { useSelector } from 'react-redux';

export const useMyId = () => {
  const reduxUser = useSelector((s: any) => s.auth?.user);
  return useMemo(() => {
    const fromRedux = reduxUser?._id ?? reduxUser?.id ?? reduxUser?.userId ?? '';
    if (fromRedux) {
      const id = String(fromRedux).trim();
      localStorage.setItem('UserId', id);
      return id;
    }
    return (localStorage.getItem('UserId') ?? '').trim();
  }, [reduxUser]);
};
