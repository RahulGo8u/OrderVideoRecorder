// Navigation type definitions

import type { NativeStackScreenProps } from '@react-navigation/native-stack';

export type RootStackParamList = {
  Home: undefined;
  Record: undefined;
  Search: { orderId?: string } | undefined;
  OrderList: undefined;
  Statistics: undefined;
  Settings: undefined;
};

export type HomeScreenProps = NativeStackScreenProps<RootStackParamList, 'Home'>;
export type RecordScreenProps = NativeStackScreenProps<RootStackParamList, 'Record'>;
export type SearchScreenProps = NativeStackScreenProps<RootStackParamList, 'Search'>;
export type OrderListScreenProps = NativeStackScreenProps<RootStackParamList, 'OrderList'>;
export type StatisticsScreenProps = NativeStackScreenProps<RootStackParamList, 'Statistics'>;
export type SettingsScreenProps = NativeStackScreenProps<RootStackParamList, 'Settings'>;

