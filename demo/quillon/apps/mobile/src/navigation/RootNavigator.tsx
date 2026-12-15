import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useSession } from "../hooks/useSession";
import { AppTabs } from "./AppTabs";
import { OnboardingStack } from "./OnboardingStack";
import { TeenWelcome } from "../screens/teen/TeenWelcome";
import { TeenSignup } from "../screens/teen/TeenSignup";
import { TeenCardReady } from "../screens/teen/TeenCardReady";
import type { RootStackParamList } from "./types";

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  const session = useSession();
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {session.status === "signedIn" ? (
        <Stack.Screen name="Home" component={AppTabs} />
      ) : (
        <>
          <Stack.Screen name="Onboarding" component={OnboardingStack} />
          <Stack.Screen name="TeenWelcome" component={TeenWelcome} />
          <Stack.Screen name="TeenSignup" component={TeenSignup} />
          <Stack.Screen name="TeenCardReady" component={TeenCardReady} />
        </>
      )}
    </Stack.Navigator>
  );
}
