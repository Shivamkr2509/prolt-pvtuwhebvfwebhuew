import { useUser, useIsReturningUser } from '@/contexts/UserContext';
import { ConsumerSavingsSnapshot } from './ConsumerSavingsSnapshot';
import { TraderRevenueCockpit } from './TraderRevenueCockpit';

interface StatefulLandingViewProps {
  children: React.ReactNode; // The public landing content
}

export function StatefulLandingView({ children }: StatefulLandingViewProps) {
  const { userState } = useUser();
  const isReturning = useIsReturningUser();

  // If not logged in, show public landing
  if (!userState.isLoggedIn) {
    return <>{children}</>;
  }

  // If logged in and returning user, show personalized view
  if (isReturning) {
    if (userState.userType === 'trader') {
      return <TraderRevenueCockpit />;
    }
    return <ConsumerSavingsSnapshot />;
  }

  // If logged in but new user, show public landing with onboarding prompts
  // The individual pages handle onboarding flows
  return <>{children}</>;
}
