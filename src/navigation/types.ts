export type RootStackParamList = {
  RootTabs: undefined;
  AddRecordModal: { recordId?: string } | undefined;
  Oil: undefined;
  RecordDetails: { recordId: string };
  TimingBelt: undefined;
};

export type RootTabParamList = {
  Dashboard: undefined;
  Fuel: undefined;
  Diagnostics: undefined;
  Market:
    | {
        initialQuery?: string;
        partLabel?: string;
      }
    | undefined;
  History: undefined;
  Garage: undefined;
};
