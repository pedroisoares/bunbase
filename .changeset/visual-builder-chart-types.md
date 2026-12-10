---
'@nocobase/app-plugin-visual-builder': minor
---

The chart block of the visual builder draws thirteen more kinds of chart with Apache ECharts in the theme's colours: a gauge, bars, columns, line, area, pie, donut, funnel, treemap, waterfall, heatmap, a table and a scatter of two number fields, besides the KPI card, which can now show its share of a goal. A chart groups the records by a choice, yes or no, or date field, a date by day, month, quarter or year in the viewer's time zone, and can split each group by a second choice or yes or no field. The records totals API takes `bucket`, `seriesBy` and `timeZone`, and `GET /api/visualBuilder/data/{table}/records/points` lists the points of a scatter chart; both refuse a field the caller may not read. The plugin now declares `echarts` `^5.5.0` as a peer dependency, which the application templates already provide.
