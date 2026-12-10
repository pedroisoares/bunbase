/**
 * The parts of ECharts the chart blocks use. ECharts 5 ships its subpath declarations with extensionless relative
 * imports, which TypeScript's NodeNext resolution does not follow, so its `echarts/core`, `echarts/charts`,
 * `echarts/components` and `echarts/renderers` would read as empty; these declarations stand in for them.
 */
declare module 'echarts/core' {
  export interface ECharts {
    setOption(
      option: Readonly<Record<string, unknown>>,
      options?: { readonly notMerge?: boolean },
    ): void;
    resize(): void;
    dispose(): void;
  }
  export function init(
    element: HTMLElement,
    theme?: string | Readonly<Record<string, unknown>> | null,
    options?: { readonly renderer?: 'canvas' | 'svg' },
  ): ECharts;
  export function use(extensions: readonly unknown[]): void;
}

declare module 'echarts/charts' {
  export const BarChart: unknown;
  export const FunnelChart: unknown;
  export const GaugeChart: unknown;
  export const HeatmapChart: unknown;
  export const LineChart: unknown;
  export const PieChart: unknown;
  export const ScatterChart: unknown;
  export const TreemapChart: unknown;
}

declare module 'echarts/components' {
  export const GraphicComponent: unknown;
  export const GridComponent: unknown;
  export const LegendComponent: unknown;
  export const TooltipComponent: unknown;
  export const VisualMapComponent: unknown;
}

declare module 'echarts/renderers' {
  export const SVGRenderer: unknown;
}
