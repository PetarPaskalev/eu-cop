import type { NativeStackScreenProps } from "@react-navigation/native-stack";

// Generated from the screen list; keep in sync with AppTabs.
export type AppStackParamList = {
  CardList: undefined;
  CardDetail: { id: string };
  CardOrderList: undefined;
  CardOrderDetail: { id: string };
  TransferList: undefined;
  TransferDetail: { id: string };
  StandingOrderList: undefined;
  StandingOrderDetail: { id: string };
  BeneficiaryList: undefined;
  BeneficiaryDetail: { id: string };
  GoalList: undefined;
  GoalDetail: { id: string };
  VaultList: undefined;
  VaultDetail: { id: string };
  BudgetList: undefined;
  BudgetDetail: { id: string };
  CategoryRuleList: undefined;
  CategoryRuleDetail: { id: string };
  StatementList: undefined;
  StatementDetail: { id: string };
  RedemptionList: undefined;
  RedemptionDetail: { id: string };
  PolicyList: undefined;
  PolicyDetail: { id: string };
  CoverageList: undefined;
  CoverageDetail: { id: string };
  DisputeList: undefined;
  DisputeDetail: { id: string };
  DeviceList: undefined;
  DeviceDetail: { id: string };
  NotificationSettingList: undefined;
  NotificationSettingDetail: { id: string };
  ReferralCodeList: undefined;
  ReferralCodeDetail: { id: string };
  [key: string]: object | undefined;
};

export type RootStackParamList = {
  Home: undefined;
  Onboarding: undefined;
  TeenWelcome: undefined;
  TeenSignup: undefined;
  TeenCardReady: undefined;
};

export type TeenStackScreenProps<T extends keyof RootStackParamList> = NativeStackScreenProps<RootStackParamList, T>;
export type RootScreenProps<T extends keyof RootStackParamList> = NativeStackScreenProps<RootStackParamList, T>;
