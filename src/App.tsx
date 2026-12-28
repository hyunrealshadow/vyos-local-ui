import { type ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { UiLabelsProvider } from '@unrealshadow/ui-kit/lib/labels';
import { Toaster } from '@unrealshadow/ui-kit/components/sonner';
import { TooltipProvider } from '@unrealshadow/ui-kit/components/tooltip';
import { queryClient } from '@/api/queryClient';
import { ThemeProvider } from '@/context/ThemeContext';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { normalizeLocale } from '@/i18n';
import { UI_KIT_LABELS } from '@/i18n/uiKitLabels';
import { router } from '@/router';

function UiLabelsBridge({ children }: { children: ReactNode }) {
  const { i18n } = useTranslation();
  const locale = normalizeLocale(i18n.resolvedLanguage || i18n.language);
  return <UiLabelsProvider labels={UI_KIT_LABELS[locale]}>{children}</UiLabelsProvider>;
}

function InnerApp() {
  const auth = useAuth();
  return <RouterProvider router={router} context={{ auth }} />;
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <UiLabelsBridge>
          <TooltipProvider delay={150}>
            <AuthProvider>
              <InnerApp />
              <Toaster
                position="top-right"
                offset={{ top: 16, right: 20 }}
                mobileOffset={{ top: 12, left: 12, right: 12 }}
              />
            </AuthProvider>
          </TooltipProvider>
        </UiLabelsBridge>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
