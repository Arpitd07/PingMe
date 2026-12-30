import { Toaster as Sonner } from 'sonner';

import { useTheme } from '@/features/theme/theme-provider';

const Toaster = () => {
  const { theme } = useTheme();
  return <Sonner theme={theme} position="top-center" richColors />;
};

export { Toaster };
