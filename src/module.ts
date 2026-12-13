import { PanelPlugin } from '@grafana/data';
import { JalaliPanel } from './components/JalaliPanel';
import { DEFAULT_PANEL_OPTIONS, JalaliPanelOptions } from './types';

export const plugin = new PanelPlugin<JalaliPanelOptions>(JalaliPanel).setPanelOptions((builder) => {
  return builder
    .addRadio({
      path: 'viewMode',
      name: 'حالت نمایش (View Mode)',
      description: 'انتخاب کنید این پنل به عنوان انتخابگر بازه زمانی، جدول یا نمودار سری زمانی عمل کند.',
      defaultValue: DEFAULT_PANEL_OPTIONS.viewMode,
      settings: {
        options: [
          { value: 'picker', label: 'انتخابگر بازه زمانی' },
          { value: 'table', label: 'جدول شمسی' },
          { value: 'timeseries', label: 'نمودار سری زمانی' },
        ],
      },
    })
    .addSelect({
      path: 'dateFormat',
      name: 'قالب نمایش تاریخ (Date Format)',
      defaultValue: DEFAULT_PANEL_OPTIONS.dateFormat,
      settings: {
        options: [
          { value: 'YYYY/MM/DD', label: 'YYYY/MM/DD (۱۴۰۴/۰۱/۰۱)' },
          { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD (1404-01-01)' },
          { value: 'D MMMM YYYY', label: 'D MMMM YYYY (۱ فروردین ۱۴۰۴)' },
        ],
      },
    })
    .addRadio({
      path: 'digits',
      name: 'نوع ارقام (Digits)',
      defaultValue: DEFAULT_PANEL_OPTIONS.digits,
      settings: {
        options: [
          { value: 'fa', label: 'ارقام فارسی (۰۱۲۳۴۵۶۷۸۹)' },
          { value: 'latn', label: 'ارقام لاتین (0123456789)' },
        ],
      },
    })
    .addTextInput({
      path: 'timeZoneOverride',
      name: 'منطقه زمانی (Time Zone Override)',
      description: 'خالی بگذارید تا از منطقه زمانی داشبورد استفاده شود (پیش‌فرض جایگزین: Asia/Tehran).',
      defaultValue: DEFAULT_PANEL_OPTIONS.timeZoneOverride,
      settings: {
        placeholder: 'Asia/Tehran',
      },
    })
    .addBooleanSwitch({
      path: 'showSeconds',
      name: 'نمایش ثانیه (Show Seconds)',
      defaultValue: DEFAULT_PANEL_OPTIONS.showSeconds,
    })
    .addBooleanSwitch({
      path: 'showGregorianTooltip',
      name: 'نمایش معادل میلادی در راهنما (Gregorian Tooltip)',
      defaultValue: DEFAULT_PANEL_OPTIONS.showGregorianTooltip,
    })
    .addNumberInput({
      path: 'pageSize',
      name: 'تعداد ردیف در هر صفحه (Table Page Size)',
      defaultValue: DEFAULT_PANEL_OPTIONS.pageSize,
      settings: {
        min: 5,
        max: 500,
        integer: true,
      },
      showIf: (config) => config.viewMode === 'table',
    })
    .addBooleanSwitch({
      path: 'showLegend',
      name: 'نمایش راهنمای سری‌ها (Show Legend)',
      defaultValue: DEFAULT_PANEL_OPTIONS.showLegend,
      showIf: (config) => config.viewMode === 'timeseries',
    });
});
