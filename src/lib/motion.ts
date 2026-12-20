export function shouldReduceMotion(
  systemPreference: boolean,
  accessibilityPreference: boolean,
) {
  return systemPreference || accessibilityPreference;
}
