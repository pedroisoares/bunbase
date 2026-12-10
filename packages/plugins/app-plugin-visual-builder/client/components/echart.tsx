import {
  BarChart,
  FunnelChart,
  GaugeChart,
  HeatmapChart,
  LineChart,
  PieChart,
  ScatterChart,
  TreemapChart,
} from 'echarts/charts';
import {
  GraphicComponent,
  GridComponent,
  LegendComponent,
  TooltipComponent,
  VisualMapComponent,
} from 'echarts/components';
import * as echarts from 'echarts/core';
import { SVGRenderer } from 'echarts/renderers';
import { useEffect, useRef, type ReactElement } from 'react';

let registered = false;

/** Registers the parts of ECharts the chart blocks draw with, once: only these reach the application's bundle. */
function register(): void {
  if (registered) return;
  echarts.use([
    BarChart,
    LineChart,
    PieChart,
    FunnelChart,
    TreemapChart,
    HeatmapChart,
    GaugeChart,
    ScatterChart,
    GridComponent,
    TooltipComponent,
    LegendComponent,
    VisualMapComponent,
    GraphicComponent,
    SVGRenderer,
  ]);
  registered = true;
}

/**
 * An ECharts figure drawn as SVG, sized by its box and redrawn when the box changes, so a chart fills the block it sits
 * in on a dashboard of any width. `label` names the figure for screen readers, which read the table beside it rather
 * than a description ECharts would write.
 */
export function EChart(props: {
  readonly option: Record<string, unknown>;
  readonly label: string;
  readonly height?: number;
}): ReactElement {
  const boxRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);
  useEffect(() => {
    const element = boxRef.current;
    if (!element) return;
    register();
    const instance = echarts.init(element, null, { renderer: 'svg' });
    chartRef.current = instance;
    const observer =
      typeof ResizeObserver === 'undefined'
        ? undefined
        : new ResizeObserver(() => instance.resize());
    observer?.observe(element);
    return () => {
      observer?.disconnect();
      instance.dispose();
      chartRef.current = null;
    };
  }, []);
  useEffect(() => {
    chartRef.current?.setOption(props.option, { notMerge: true });
  }, [props.option]);
  return (
    <div
      ref={boxRef}
      role='img'
      aria-label={props.label}
      className='w-full'
      style={{ height: props.height ?? 280 }}
    />
  );
}
