export type ViewMode = 'picker' | 'table' | 'timeseries';

export type JalaliDateFormat = 'YYYY/MM/DD' | 'YYYY-MM-DD' | 'D MMMM YYYY';

export type DigitStyle = 'fa' | 'latn';

export interface JalaliPanelOptions {
  viewMode: ViewMode;
  dateFormat: JalaliDateFormat;
  digits: DigitStyle;
  timeZoneOverride: string;
  showSeconds: boolean;
  showGregorianTooltip: boolean;
  pageSize: number;
  showLegend: boolean;
}

export const DEFAULT_PANEL_OPTIONS: JalaliPanelOptions = {
  viewMode: 'picker',
  dateFormat: 'YYYY/MM/DD',
  digits: 'fa',
  timeZoneOverride: '',
  showSeconds: true,
  showGregorianTooltip: true,
  pageSize: 25,
  showLegend: true,
};
