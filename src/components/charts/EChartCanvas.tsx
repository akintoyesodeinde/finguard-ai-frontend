import { useEffect, useRef } from "react";
import * as echarts from "echarts";
import type { EChartsOption } from "echarts";
import { useUiStore } from "@/stores/uiStore";

interface EChartCanvasProps {
  option: EChartsOption;
  height?: number | string;
  ariaLabel?: string;
}

export function EChartCanvas({
  option,
  height = 300,
  ariaLabel = "Financial risk chart",
}: EChartCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);
  const theme = useUiStore((s) => s.theme);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const instance = echarts.init(el, theme === "dark" ? "dark" : undefined, {
      renderer: "canvas",
    });
    chartRef.current = instance;

    const ro = new ResizeObserver(() => {
      instance.resize();
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      instance.dispose();
      chartRef.current = null;
    };
  }, [theme]);

  useEffect(() => {
    const instance = chartRef.current;
    if (!instance) return;
    instance.setOption(
      {
        backgroundColor: "transparent",
        ...option,
      },
      { notMerge: true },
    );
  }, [option, theme]);

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={ariaLabel}
      style={{ width: "100%", height }}
    />
  );
}
