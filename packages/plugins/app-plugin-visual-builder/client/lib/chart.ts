/**
 * The figures of a chart block, worked out from the totals of the records API: the groups in their order, the series
 * that split them, and the ECharts option that draws them. Everything here is pure, so the figures are tested without
 * a browser and the component only hands the option to ECharts.
 */
import {
  UNREADABLE_GROUP,
  bucketRun,
  isTimeField,
} from '../../shared/charts.js';
export {
  ADDITIVE_CHART_TYPES,
  TEXT_CHART_TYPES,
  chartFitsTotal,
  isAdditive,
} from '../../shared/charts.js';
import type { RecordTotals } from '../../shared/list-format.js';
import type { ChartType, DateBucket } from '../../shared/pages.js';
import type { FieldView } from '../../shared/tables.js';

/** The key of the group or series that gathers the ones a chart has no room for. */
export const OTHER = '\u0000other';

/** The most slices of a pie or rectangles of a treemap, «Other» included, and the most series a chart shows. */
export const MAX_SLICES = 8;
export const MAX_SERIES = 5;

/** The most groups a chart ranks by their totals shows, «Other» included: the people or linked records it groups by. */
export const MAX_RANKED = 20;

/** The total `key` of every record a chart's block holds, or `null` when no record holds a value. */
export function chartValue(
  totals: RecordTotals,
  key: string,
): number | string | null {
  return totals.totals[key] ?? null;
}

/** One series of a chart: the value of `seriesBy` it stands for (`undefined` without one), and a total per group. */
export interface ChartSeries {
  readonly key: string | null | undefined;
  readonly values: readonly (number | null)[];
}

/** What a chart draws: its groups in order, and one series, or one per value of the field that splits them. */
export interface ChartData {
  readonly categories: readonly (string | null)[];
  readonly series: readonly ChartSeries[];
}

/**
 * The values of `field` a chart shows, in order: a choice field's choices, every one even without records; `true` and
 * `false`; or each period from the first to the last a record falls in; then `null` while records hold no value.
 */
export function orderedValues(
  field: Pick<FieldView, 'kind' | 'name' | 'choices'>,
  present: readonly (string | null)[],
  bucket: DateBucket = 'month',
): (string | null)[] {
  const held = present.filter(
    (value): value is string => value !== null && value !== UNREADABLE_GROUP,
  );
  const values: (string | null)[] =
    field.kind === 'choice'
      ? [
          ...(field.choices ?? []),
          ...held.filter((value) => !field.choices?.includes(value)),
        ]
      : field.kind === 'boolean'
        ? ['true', 'false']
        : isTimeField(field)
          ? bucketRun(held, bucket)
          : [...new Set(held)];
  if (present.includes(UNREADABLE_GROUP)) values.push(UNREADABLE_GROUP);
  if (present.includes(null)) values.push(null);
  return values;
}

/** A total as a number to draw, or `null`: a count without records is zero, any other total without them nothing. */
function numberOf(value: unknown, counting: boolean): number | null {
  if (value === null || value === undefined) return counting ? 0 : null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

/** The groups and series of a chart from the totals of its records, grouped by `group` and split by `series`. */
export function chartData(
  totals: RecordTotals,
  key: string,
  group: Pick<FieldView, 'kind' | 'name' | 'choices'>,
  bucket?: DateBucket,
  series?: Pick<FieldView, 'kind' | 'name' | 'choices'>,
  ranked = false,
): ChartData {
  const counting = key.startsWith('count.');
  const rows = totals.groups ?? [];
  const categories = orderedValues(
    group,
    rows.map((row) => row.value),
    bucket,
  );
  const keys: (string | null | undefined)[] = series
    ? orderedValues(
        series,
        rows.map((row) => row.series ?? null),
      )
    : [undefined];
  const byKey = new Map(
    rows.map((row) => [
      JSON.stringify([row.value, series ? (row.series ?? null) : null]),
      row.totals[key],
    ]),
  );
  const data = {
    categories,
    series: keys.map((split) => ({
      key: split,
      values: categories.map((value) =>
        numberOf(byKey.get(JSON.stringify([value, split ?? null])), counting),
      ),
    })),
  };
  return ranked ? rank(data, counting || key.startsWith('sum.')) : data;
}

/**
 * The groups of `data` from the largest total to the smallest, at most `MAX_RANKED`, the rest added up as «Other» when
 * the total adds up and left out when it does not: the people or linked records a chart groups by have no order.
 */
export function rank(data: ChartData, additive: boolean): ChartData {
  const totalAt = (index: number) =>
    data.series.reduce((sum, item) => sum + (item.values[index] ?? 0), 0);
  const order = data.categories
    .map((_, index) => index)
    .sort((a, b) => totalAt(b) - totalAt(a));
  if (order.length <= MAX_RANKED)
    return {
      categories: order.map((index) => data.categories[index] ?? null),
      series: data.series.map((item) => ({
        ...item,
        values: order.map((index) => item.values[index] ?? null),
      })),
    };
  const kept = order.slice(0, additive ? MAX_RANKED - 1 : MAX_RANKED);
  const rest = order.slice(kept.length);
  return {
    categories: [
      ...kept.map((index) => data.categories[index] ?? null),
      ...(additive ? [OTHER] : []),
    ],
    series: data.series.map((item) => ({
      ...item,
      values: [
        ...kept.map((index) => item.values[index] ?? null),
        ...(additive
          ? [rest.reduce((sum, index) => sum + (item.values[index] ?? 0), 0)]
          : []),
      ],
    })),
  };
}

const sum = (values: readonly (number | null)[]) =>
  values.reduce<number>((total, value) => total + Math.abs(value ?? 0), 0);

/**
 * At most `MAX_SERIES` series, so each keeps a colour of its own: the largest, in their order, and the rest added up
 * as «Other» when the total adds up, or left out when it does not (`hidden` says how many).
 */
export function foldSeries(
  data: ChartData,
  additive: boolean,
): ChartData & { readonly hidden: number } {
  if (data.series.length <= MAX_SERIES) return { ...data, hidden: 0 };
  const room = additive ? MAX_SERIES - 1 : MAX_SERIES;
  const kept = new Set(
    [...data.series]
      .sort((a, b) => sum(b.values) - sum(a.values))
      .slice(0, room),
  );
  const rest = data.series.filter((item) => !kept.has(item));
  const series = data.series.filter((item) => kept.has(item));
  if (!additive)
    return { ...data, series, hidden: data.series.length - series.length };
  return {
    ...data,
    hidden: 0,
    series: [
      ...series,
      {
        key: OTHER,
        values: data.categories.map((_, index) =>
          rest.reduce<number>(
            (total, item) => total + (item.values[index] ?? 0),
            0,
          ),
        ),
      },
    ],
  };
}

/**
 * The slices of a pie, donut or treemap: a group with its total, the largest first, at most `MAX_SLICES`, the
 * smallest added up as «Other»; groups of no total are left out.
 */
export function slices(
  data: ChartData,
): { readonly key: string | null; readonly value: number }[] {
  const values = data.series[0]?.values ?? [];
  const all = data.categories
    .map((key, index) => ({ key, value: values[index] ?? 0 }))
    .filter((slice) => slice.value > 0)
    .sort((a, b) => b.value - a.value);
  if (all.length <= MAX_SLICES) return all;
  const rest = all.slice(MAX_SLICES - 1);
  return [
    ...all.slice(0, MAX_SLICES - 1),
    {
      key: OTHER,
      value: rest.reduce((total, slice) => total + slice.value, 0),
    },
  ];
}

/** A step of a waterfall: where its column starts and how tall it is, rising or falling, or the end total. */
export interface WaterfallStep {
  readonly base: number;
  readonly rise: number | null;
  readonly fall: number | null;
  readonly total: number | null;
}

/** The steps of a waterfall: each group's total added to the ones before it, then the sum of them all. */
export function waterfall(values: readonly (number | null)[]): WaterfallStep[] {
  let running = 0;
  const steps: WaterfallStep[] = values.map((raw) => {
    const value = raw ?? 0;
    const start = running;
    running += value;
    return value >= 0
      ? { base: start, rise: value, fall: null, total: null }
      : { base: running, rise: null, fall: -value, total: null };
  });
  steps.push({
    base: Math.min(0, running),
    rise: null,
    fall: null,
    total: Math.abs(running),
  });
  return steps;
}

/** The colours a chart takes from the application's theme, as `rgb()` ECharts can blend. */
export interface ChartPalette {
  /** The categorical colours, in their fixed order. */
  readonly series: readonly string[];
  /** The colour of «Other» and of a waterfall's total. */
  readonly muted: string;
  readonly text: string;
  readonly mutedText: string;
  readonly grid: string;
  readonly surface: string;
  /** The first colour, faint over the surface: the lowest cell of a heatmap. */
  readonly tint: string;
}

/** The words a chart shows beside its figures. */
export interface ChartTexts {
  readonly measure: string;
  readonly rise: string;
  readonly fall: string;
  readonly total: string;
}

export interface ChartOptionInput {
  readonly type: ChartType;
  readonly data: ChartData;
  readonly additive: boolean;
  readonly palette: ChartPalette;
  readonly texts: ChartTexts;
  /** The name of a group or series: a choice, «Yes», a month, «No value», «Other». */
  readonly label: (
    key: string | null | undefined,
    role: 'group' | 'series',
  ) => string;
  /** A total as the person reads it. */
  readonly format: (value: number) => string;
  /** For a gauge, the end of its dial; for a scatter, the names of its axes and its points. */
  readonly goal?: number;
  readonly axes?: readonly [string, string];
  readonly points?: readonly (readonly [number, number])[];
}

type Option = Record<string, unknown>;

/** The tooltip, axes and grid every chart with axes shares: thin, recessive lines and text in the text colours. */
function frame(input: ChartOptionInput): Option {
  const { palette } = input;
  return {
    animationDuration: 300,
    textStyle: { color: palette.text, fontFamily: 'inherit' },
    tooltip: {
      confine: true,
      backgroundColor: palette.surface,
      borderColor: palette.grid,
      textStyle: { color: palette.text },
      valueFormatter: (value: unknown) =>
        typeof value === 'number'
          ? input.format(value)
          : typeof value === 'string'
            ? value
            : '—',
    },
  };
}

function axisStyle(palette: ChartPalette, format?: (value: number) => string) {
  return {
    axisLine: { lineStyle: { color: palette.grid } },
    axisTick: { show: false },
    axisLabel: {
      color: palette.mutedText,
      hideOverlap: true,
      ...(format ? { formatter: (value: number) => format(value) } : {}),
    },
    splitLine: { lineStyle: { color: palette.grid, type: 'dashed' } },
  };
}

function legend(input: ChartOptionInput, count: number): Option {
  return count > 1
    ? {
        legend: {
          top: 0,
          type: 'scroll',
          textStyle: { color: input.palette.text },
          icon: 'roundRect',
          itemWidth: 10,
          itemHeight: 10,
        },
      }
    : {};
}

/** The text colour that reads on a mark of `color`: white on a dark one, near-black on a light one such as yellow. */
export function inkOn(color: string): string {
  const match = /rgba?\((\d+)[ ,]+(\d+)[ ,]+(\d+)/.exec(color);
  if (!match) return '#ffffff';
  const [r, g, b] = [match[1], match[2], match[3]].map((part) => {
    const channel = Number(part) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  // The ink of the higher contrast: near-black (luminance 0.01) or white.
  return (luminance + 0.05) / 0.06 > 1.05 / (luminance + 0.05)
    ? '#191919'
    : '#ffffff';
}

const colorAt = (palette: ChartPalette, key: unknown, index: number) =>
  key === OTHER
    ? palette.muted
    : (palette.series[index % palette.series.length] ?? palette.muted);

/** The ECharts option of a chart of groups, a gauge or a scatter; a KPI card and a table are drawn without one. */
export function chartOption(input: ChartOptionInput): Option {
  const { type, palette } = input;
  const base = frame(input);
  const categories = input.data.categories.map((key) =>
    input.label(key, 'group'),
  );
  const named = input.data.series.length > 1;
  const top = named ? 36 : 24;
  const grid = { left: 8, right: 16, top, bottom: 8, containLabel: true };
  switch (type) {
    case 'bars':
    case 'columns':
    case 'line':
    case 'area': {
      const upright = type !== 'bars';
      const stacked = named && input.additive && type !== 'line';
      // Upright columns name every group, slanted when they are many, as long as the names still fit.
      const slanted =
        type === 'columns' && categories.length > 6 && categories.length <= 24;
      const category = {
        type: 'category',
        data: categories,
        ...axisStyle(palette),
        ...(slanted
          ? {
              axisLabel: {
                color: palette.mutedText,
                interval: 0,
                rotate: 30,
                width: 96,
                overflow: 'truncate',
              },
            }
          : {}),
        splitLine: { show: false },
        ...(type === 'bars' ? { inverse: true } : {}),
        ...(type === 'line' || type === 'area'
          ? {
              boundaryGap: false,
              axisLabel: {
                color: palette.mutedText,
                hideOverlap: true,
                alignMinLabel: 'left',
                alignMaxLabel: 'right',
              },
            }
          : {}),
      };
      const value = { type: 'value', ...axisStyle(palette, input.format) };
      return {
        ...base,
        ...legend(input, input.data.series.length),
        tooltip: {
          ...(base.tooltip as Option),
          trigger: 'axis',
          axisPointer: {
            type: upright && type !== 'columns' ? 'line' : 'shadow',
          },
        },
        grid,
        xAxis: upright ? category : value,
        yAxis: upright ? value : category,
        series: input.data.series.map((item, index) => {
          const color = colorAt(palette, item.key, index);
          const name = named
            ? input.label(item.key, 'series')
            : input.texts.measure;
          return type === 'bars' || type === 'columns'
            ? {
                type: 'bar',
                name,
                data: item.values,
                ...(stacked ? { stack: 'total' } : {}),
                barMaxWidth: 40,
                itemStyle: {
                  color,
                  borderRadius: stacked
                    ? 0
                    : upright
                      ? [4, 4, 0, 0]
                      : [0, 4, 4, 0],
                  ...(stacked
                    ? { borderColor: palette.surface, borderWidth: 1 }
                    : {}),
                },
                ...(named
                  ? {}
                  : {
                      label: {
                        show: input.data.categories.length <= 12,
                        position: upright ? 'top' : 'right',
                        color: palette.text,
                        formatter: (params: { value: unknown }) =>
                          typeof params.value === 'number'
                            ? input.format(params.value)
                            : '',
                      },
                    }),
              }
            : {
                type: 'line',
                name,
                data: item.values,
                ...(stacked ? { stack: 'total' } : {}),
                connectNulls: false,
                symbolSize: 8,
                showSymbol: input.data.categories.length <= 24,
                lineStyle: { width: 2, color },
                itemStyle: { color },
                ...(type === 'area'
                  ? { areaStyle: { color, opacity: stacked ? 0.55 : 0.18 } }
                  : {}),
              };
        }),
      };
    }
    case 'pie':
    case 'donut':
    case 'treemap': {
      const parts = slices(input.data);
      const data = parts.map((slice, index) => {
        const color = colorAt(palette, slice.key, index);
        return {
          name: input.label(slice.key, 'group'),
          value: slice.value,
          itemStyle: { color },
          label: { color: inkOn(color), fontWeight: 600 },
        };
      });
      if (type === 'treemap')
        return {
          ...base,
          tooltip: { ...(base.tooltip as Option), trigger: 'item' },
          series: [
            {
              type: 'treemap',
              name: input.texts.measure,
              data,
              roam: false,
              nodeClick: false,
              breadcrumb: { show: false },
              width: '100%',
              height: '100%',
              itemStyle: {
                borderColor: palette.surface,
                borderWidth: 2,
                gapWidth: 2,
              },
              label: {
                show: true,
                formatter: (params: { name: string; value: number }) =>
                  `${params.name}\n${input.format(params.value)}`,
              },
            },
          ],
        };
      const whole = parts.reduce((total, slice) => total + slice.value, 0);
      return {
        ...base,
        tooltip: { ...(base.tooltip as Option), trigger: 'item' },
        legend: {
          bottom: 0,
          type: 'scroll',
          textStyle: { color: palette.text, width: 88, overflow: 'truncate' },
          pageTextStyle: { color: palette.mutedText },
          pageIconColor: palette.text,
          pageIconInactiveColor: palette.grid,
          icon: 'circle',
          itemWidth: 10,
          itemHeight: 10,
        },
        ...(type === 'donut'
          ? {
              graphic: [
                {
                  type: 'text',
                  left: 'center',
                  top: '38%',
                  style: {
                    text: input.format(whole),
                    fill: palette.text,
                    fontSize: 20,
                    fontWeight: 600,
                    textAlign: 'center',
                  },
                },
              ],
            }
          : {}),
        series: [
          {
            type: 'pie',
            name: input.texts.measure,
            data,
            radius: type === 'donut' ? ['42%', '64%'] : [0, '64%'],
            center: ['50%', '42%'],
            itemStyle: { borderColor: palette.surface, borderWidth: 2 },
            // The share of each slice inside it, in the ink that reads on its colour; a thin slice shows none.
            label: {
              show: type === 'pie',
              position: 'inside',
              formatter: (params: { percent: number }) =>
                `${String(Math.round(params.percent))}%`,
            },
            minShowLabelAngle: 18,
            labelLine: { show: false },
          },
        ],
      };
    }
    case 'funnel': {
      const values = input.data.series[0]?.values ?? [];
      return {
        ...base,
        tooltip: { ...(base.tooltip as Option), trigger: 'item' },
        series: [
          {
            type: 'funnel',
            name: input.texts.measure,
            sort: 'none',
            gap: 2,
            left: '4%',
            width: '58%',
            minSize: '8%',
            data: input.data.categories.map((key, index) => ({
              name: input.label(key, 'group'),
              value: values[index] ?? 0,
            })),
            itemStyle: { color: palette.series[0], borderWidth: 0 },
            labelLine: { lineStyle: { color: palette.grid } },
            label: {
              position: 'right',
              color: palette.text,
              formatter: (params: { name: string; value: number }) =>
                `${params.name}: ${input.format(params.value)}`,
            },
          },
        ],
      };
    }
    case 'waterfall': {
      const steps = waterfall(input.data.series[0]?.values ?? []);
      const names = [...categories, input.texts.total];
      const stack = (
        name: string,
        pick: (step: WaterfallStep) => number | null,
        color: string,
      ) => ({
        type: 'bar',
        name,
        stack: 'waterfall',
        barMaxWidth: 40,
        data: steps.map(pick),
        itemStyle: { color, borderRadius: [4, 4, 0, 0] },
        label: {
          show: steps.length <= 12,
          position: 'top',
          color: palette.text,
          formatter: (params: { value: unknown }) =>
            typeof params.value === 'number' && params.value !== 0
              ? input.format(params.value)
              : '',
        },
      });
      return {
        ...base,
        legend: {
          top: 0,
          data: [
            ...(steps.some((step) => step.rise) ? [input.texts.rise] : []),
            ...(steps.some((step) => step.fall) ? [input.texts.fall] : []),
            input.texts.total,
          ],
          textStyle: { color: palette.text },
          icon: 'roundRect',
          itemWidth: 10,
          itemHeight: 10,
        },
        tooltip: {
          ...(base.tooltip as Option),
          trigger: 'axis',
          axisPointer: { type: 'shadow' },
        },
        grid: { ...grid, top: 52 },
        xAxis: {
          type: 'category',
          data: names,
          ...axisStyle(palette),
          splitLine: { show: false },
        },
        yAxis: { type: 'value', ...axisStyle(palette, input.format) },
        series: [
          {
            type: 'bar',
            stack: 'waterfall',
            silent: true,
            tooltip: { show: false },
            itemStyle: { color: 'transparent', borderColor: 'transparent' },
            data: steps.map((step) => step.base),
          },
          stack(
            input.texts.rise,
            (step) => step.rise,
            palette.series[0] ?? palette.muted,
          ),
          stack(
            input.texts.fall,
            (step) => step.fall,
            palette.series[1] ?? palette.muted,
          ),
          stack(input.texts.total, (step) => step.total, palette.muted),
        ],
      };
    }
    case 'heatmap': {
      const rows = input.data.series.map((item) =>
        input.label(item.key, 'series'),
      );
      const cells = input.data.series.flatMap((item, row) =>
        item.values.map((value, column) => [column, row, value ?? 0] as const),
      );
      const highest = Math.max(0, ...cells.map((cell) => cell[2]));
      const color = palette.series[0] ?? palette.muted;
      return {
        ...base,
        tooltip: {
          ...(base.tooltip as Option),
          trigger: 'item',
          formatter: (params: { value: readonly [number, number, number] }) =>
            `${categories[params.value[0]] ?? ''} · ${rows[params.value[1]] ?? ''}: ${input.format(params.value[2])}`,
        },
        grid: { ...grid, bottom: 48 },
        xAxis: {
          type: 'category',
          data: categories,
          ...axisStyle(palette),
          axisLabel: {
            color: palette.mutedText,
            interval: categories.length <= 12 ? 0 : 'auto',
            overflow: 'truncate',
            width: 72,
          },
          splitArea: { show: false },
        },
        yAxis: {
          type: 'category',
          data: rows,
          inverse: true,
          ...axisStyle(palette),
          splitArea: { show: false },
        },
        visualMap: {
          min: 0,
          max: highest || 1,
          calculable: false,
          orient: 'horizontal',
          left: 'center',
          bottom: 0,
          itemHeight: 120,
          textStyle: { color: palette.mutedText },
          formatter: (value: number) => input.format(value),
          inRange: { color: [palette.tint, color] },
        },
        series: [
          {
            type: 'heatmap',
            name: input.texts.measure,
            data: cells,
            itemStyle: {
              borderColor: palette.surface,
              borderWidth: 2,
              borderRadius: 4,
            },
            label: {
              show: cells.length <= 60,
              color: palette.text,
              formatter: (params: {
                value: readonly [number, number, number];
              }) => input.format(params.value[2]),
            },
          },
        ],
      };
    }
    case 'gauge': {
      const value = input.data.series[0]?.values[0] ?? 0;
      return {
        ...base,
        series: [
          {
            type: 'gauge',
            name: input.texts.measure,
            min: 0,
            max: input.goal ?? Math.max(1, value),
            startAngle: 210,
            endAngle: -30,
            progress: {
              show: true,
              roundCap: true,
              width: 14,
              itemStyle: { color: palette.series[0] },
            },
            axisLine: {
              roundCap: true,
              lineStyle: { width: 14, color: [[1, palette.grid]] },
            },
            pointer: { show: false },
            axisTick: { show: false },
            splitLine: { show: false },
            axisLabel: { show: false },
            anchor: { show: false },
            title: { show: false },
            detail: {
              valueAnimation: true,
              offsetCenter: [0, '0%'],
              fontSize: 24,
              fontWeight: 600,
              color: palette.text,
              formatter: (shown: number) => input.format(shown),
            },
            data: [{ value, name: input.texts.measure }],
          },
        ],
      };
    }
    case 'scatter': {
      const [x, y] = input.axes ?? ['', ''];
      return {
        ...base,
        tooltip: {
          ...(base.tooltip as Option),
          trigger: 'item',
          formatter: (params: { value: readonly [number, number] }) =>
            `${x}: ${input.format(params.value[0])}<br/>${y}: ${input.format(params.value[1])}`,
        },
        grid: { ...grid, bottom: 24, left: 24 },
        xAxis: {
          type: 'value',
          name: x,
          nameLocation: 'middle',
          nameGap: 28,
          scale: true,
          nameTextStyle: { color: palette.mutedText },
          ...axisStyle(palette, input.format),
        },
        yAxis: {
          type: 'value',
          name: y,
          nameLocation: 'middle',
          nameGap: 44,
          scale: true,
          nameTextStyle: { color: palette.mutedText },
          ...axisStyle(palette, input.format),
        },
        series: [
          {
            type: 'scatter',
            name: `${x} × ${y}`,
            symbolSize: 8,
            data: input.points ?? [],
            itemStyle: {
              color: palette.series[0],
              opacity: 0.75,
              borderColor: palette.surface,
              borderWidth: 1,
            },
          },
        ],
      };
    }
    case 'number':
    case 'table':
      return base;
  }
}
