import type { LineageGraphData, LineageNodeKind } from "../../../lib/polyglot/types";

const NODE_WIDTH = 168;
const NODE_HEIGHT = 40;

const KIND_FILL: Record<LineageNodeKind, string> = {
  table: "hsl(var(--muted))",
  model: "hsl(var(--accent) / 0.18)",
  block: "hsl(var(--card))",
  dashboard: "hsl(var(--accent) / 0.30)",
};

const KIND_STROKE: Record<LineageNodeKind, string> = {
  table: "hsl(var(--border))",
  model: "hsl(var(--accent))",
  block: "hsl(var(--border))",
  dashboard: "hsl(var(--accent))",
};

/**
 * A small, dependency-free SVG DAG: upstream raw table(s) -> transformation
 * model -> downstream block/dashboard. No graph library — plain SVG with
 * coordinates baked into the fixture data (4-6 node scope), matched against
 * the design-token CSS variables so it renders correctly in all 4 themes.
 */
export function LineageGraph({ data }: { data: LineageGraphData }) {
  const nodeById = new Map(data.nodes.map((node) => [node.id, node]));
  const maxX = Math.max(...data.nodes.map((n) => n.x), 0) + NODE_WIDTH + 20;
  const maxY = Math.max(...data.nodes.map((n) => n.y), 0) + NODE_HEIGHT + 20;

  return (
    <svg
      viewBox={`0 0 ${maxX} ${maxY}`}
      className="h-full w-full min-h-[220px]"
      role="img"
      aria-label="Lineage graph"
    >
      <defs>
        <marker id="lineage-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill="hsl(var(--muted-foreground))" />
        </marker>
      </defs>

      {data.edges.map((edge, index) => {
        const from = nodeById.get(edge.from);
        const to = nodeById.get(edge.to);
        if (!from || !to) return null;
        const x1 = from.x + NODE_WIDTH;
        const y1 = from.y + NODE_HEIGHT / 2;
        const x2 = to.x;
        const y2 = to.y + NODE_HEIGHT / 2;
        const midX = (x1 + x2) / 2;
        return (
          <path
            key={`${edge.from}-${edge.to}-${index}`}
            d={`M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`}
            fill="none"
            stroke="hsl(var(--muted-foreground))"
            strokeWidth={1.5}
            markerEnd="url(#lineage-arrow)"
          />
        );
      })}

      {data.nodes.map((node) => (
        <g key={node.id} transform={`translate(${node.x}, ${node.y})`}>
          <rect
            width={NODE_WIDTH}
            height={NODE_HEIGHT}
            rx={8}
            fill={KIND_FILL[node.kind]}
            stroke={KIND_STROKE[node.kind]}
            strokeWidth={1.5}
          />
          <text
            x={NODE_WIDTH / 2}
            y={NODE_HEIGHT / 2 - 5}
            textAnchor="middle"
            fontSize={9}
            fill="hsl(var(--muted-foreground))"
            style={{ textTransform: "uppercase", letterSpacing: "0.08em" }}
          >
            {node.kind}
          </text>
          <text
            x={NODE_WIDTH / 2}
            y={NODE_HEIGHT / 2 + 10}
            textAnchor="middle"
            fontSize={11}
            fill="hsl(var(--foreground))"
          >
            {node.label.length > 24 ? `${node.label.slice(0, 22)}…` : node.label}
          </text>
        </g>
      ))}
    </svg>
  );
}
