import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { onlineManager } from '@tanstack/react-query';

export function useConnectivity() {
  const [isOnline, setIsOnline] = useState(true);
  const [isConnected, setIsConnected] = useState<boolean | null>(null);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state: NetInfoState) => {
      const online = state.isConnected === true && state.isInternetReachable !== false;
      setIsConnected(state.isConnected);
      setIsOnline(online);
      onlineManager.setOnline(online);
    });

    const appSubscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void NetInfo.fetch().then((network) => {
          const online = network.isConnected === true && network.isInternetReachable !== false;
          setIsConnected(network.isConnected);
          setIsOnline(online);
          onlineManager.setOnline(online);
        });
      }
    });

    void NetInfo.fetch().then((network) => {
      const online = network.isConnected === true && network.isInternetReachable !== false;
      setIsConnected(network.isConnected);
      setIsOnline(online);
      onlineManager.setOnline(online);
    });

    return () => {
      unsubscribe();
      appSubscription.remove();
    };
  }, []);

  return { isOnline, isConnected };
}
