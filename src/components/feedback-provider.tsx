import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';

import { Toast } from '@/components/ui';

type FeedbackTone = 'success' | 'error' | 'info';
type FeedbackItem = { message: string; tone: FeedbackTone } | null;
type FeedbackContextValue = {
  showToast: (message: string, tone?: FeedbackTone) => void;
  clearToast: () => void;
};

const FeedbackContext = createContext<FeedbackContextValue | null>(null);

export function FeedbackProvider({ children }: PropsWithChildren) {
  const [feedback, setFeedback] = useState<FeedbackItem>(null);
  const clearToast = useCallback(() => setFeedback(null), []);
  const showToast = useCallback((message: string, tone: FeedbackTone = 'success') => {
    setFeedback({ message, tone });
  }, []);

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(clearToast, 3500);
    return () => clearTimeout(timer);
  }, [clearToast, feedback]);

  const value = useMemo(() => ({ showToast, clearToast }), [clearToast, showToast]);

  return (
    <FeedbackContext.Provider value={value}>
      {children}
      {feedback ? (
        <View pointerEvents="box-none" style={styles.toast}>
          <Toast message={feedback.message} tone={feedback.tone} />
        </View>
      ) : null}
    </FeedbackContext.Provider>
  );
}

export function useFeedback(): FeedbackContextValue {
  const context = useContext(FeedbackContext);
  if (!context) throw new Error('useFeedback must be used within FeedbackProvider.');
  return context;
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 24,
  },
});
