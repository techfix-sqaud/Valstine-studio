import { useRef } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip as ChartTooltip, XAxis, YAxis } from "recharts";
import { Download, PenLine, Share2 } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@valstine/ui/components/ui/tooltip";
import { NotebookBlock } from "../NotebookBlock";
import type { SqlBlockData, VisualBlockData } from "../../../lib/polyglot/types";

export interface VisualCanvasBlockProps {
  block: VisualBlockData;
  sourceBlock: SqlBlockData | undefined;
  collapsed: boolean;
  sqlBlocks: SqlBlockData[];
  onToggleCollapsed: () => void;
  onChangeSource: (sourceBlockId: string) => void;
  onRemove: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
}

/** Downloads an inline <svg> as a PNG by rasterizing it through an offscreen canvas. */
function exportSvgAsPng(svg: SVGSVGElement, filename: string) {
  const serializer = new XMLSerializer();
  const svgString = serializer.serializeToString(svg);
  const svgBlob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(svgBlob);
  const image = new Image();
  image.onload = () => {
    const canvas = document.createElement("canvas");
    const rect = svg.getBoundingClientRect();
    canvas.width = rect.width || 640;
    canvas.height = rect.height || 320;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      const link = document.createElement("a");
      link.href = canvas.toDataURL("image/png");
      link.download = filename;
      link.click();
    }
    URL.revokeObjectURL(url);
  };
  image.src = url;
}

/**
 * Visual canvas block: an interactive recharts multi-series line chart built
 * from a prior SQL block's result, with a small toolbar. "Export as PNG" is
 * real (rasterizes the rendered SVG); "Edit chart spec" and "Embed" are
 * disabled with a tooltip explaining they're coming soon, since a spec
 * editor/embed flow doesn't exist yet — no fake buttons that pretend to work.
 */
export function VisualCanvasBlock({
  block,
  sourceBlock,
  collapsed,
  sqlBlocks,
  onToggleCollapsed,
  onChangeSource,
  onRemove,
  onMoveUp,
  onMoveDown,
}: VisualCanvasBlockProps) {
  const chartWrapperRef = useRef<HTMLDivElement>(null);
  const result = sourceBlock?.result;

  const numericColumns =
    result?.columns.filter((column) =>
      result.rows.some((row) => typeof row[column] === "number"),
    ) ?? [];
  const labelColumn = result?.columns.find((column) => !numericColumns.includes(column)) ?? result?.columns[0];

  const handleExport = () => {
    const svg = chartWrapperRef.current?.querySelector("svg");
    if (!svg) return;
    exportSvgAsPng(svg, `${block.title.replace(/\s+/g, "_").toLowerCase()}.png`);
  };

  const LINE_COLORS = ["hsl(var(--accent))", "#4ade80", "#fb923c", "#f472b6"];

  return (
    <NotebookBlock
      kind="visual"
      title={block.title}
      onRemove={onRemove}
      onMoveUp={onMoveUp}
      onMoveDown={onMoveDown}
      collapsed={collapsed}
      onToggleCollapsed={onToggleCollapsed}
      meta={result ? <span>{result.rowCount} pts</span> : undefined}
    >
      <div className="flex items-center gap-2 border-b border-panel-border bg-muted px-3 py-2 text-[11px] text-muted-foreground">
        <span>from</span>
        <select
          value={block.sourceBlockId ?? ""}
          onChange={(event) => onChangeSource(event.target.value)}
          className="rounded border border-panel-border bg-card px-2 py-1 text-[11px] text-foreground"
        >
          <option value="" disabled>
            Select a SQL block…
          </option>
          {sqlBlocks.map((sqlBlock) => (
            <option key={sqlBlock.id} value={sqlBlock.id}>
              {sqlBlock.title}
            </option>
          ))}
        </select>
        <div className="ml-auto flex items-center gap-1">
          <button
            onClick={handleExport}
            disabled={!result}
            title="Export as PNG"
            className="flex h-6 w-6 items-center justify-center rounded text-muted-foreground transition hover:bg-accent/50 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
          </button>
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                disabled
                className="flex h-6 w-6 cursor-not-allowed items-center justify-center rounded text-muted-foreground/50"
              >
                <PenLine className="h-3.5 w-3.5" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="top">Edit chart spec — coming soon</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                disabled
                className="flex h-6 w-6 cursor-not-allowed items-center justify-center rounded text-muted-foreground/50"
              >
                <Share2 className="h-3.5 w-3.5" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="top">Embed — coming soon</TooltipContent>
          </Tooltip>
        </div>
      </div>
      <div className="p-3" ref={chartWrapperRef}>
        {result && labelColumn && numericColumns.length ? (
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={result.rows}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey={labelColumn} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }} />
                <YAxis tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }} />
                <ChartTooltip
                  contentStyle={{
                    background: "hsl(var(--popover))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: 8,
                    fontSize: 11,
                  }}
                />
                {numericColumns.map((column, index) => (
                  <Line
                    key={column}
                    type="monotone"
                    dataKey={column}
                    stroke={LINE_COLORS[index % LINE_COLORS.length]}
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-panel-border px-4 py-10 text-center text-sm text-muted-foreground">
            Run the referenced SQL block to build this chart.
          </div>
        )}
      </div>
    </NotebookBlock>
  );
}
