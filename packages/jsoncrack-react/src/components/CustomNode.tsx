import React from "react";
import type { NodeProps } from "reaflow";
import { Node } from "reaflow";
import type { NodeData } from "../types";
import { ObjectNode } from "./ObjectNode";
import { SelectionContext } from "./SelectionContext";
import { TextNode } from "./TextNode";

type CustomNodeProps = NodeProps<NodeData> & {
  onNodeClick?: (node: NodeData) => void;
};

const CustomNodeBase = ({ onNodeClick, ...nodeProps }: CustomNodeProps) => {
  const { selectedIds, toggleSelect } = React.useContext(SelectionContext);
  const data = nodeProps.properties as NodeData;
  const selected = selectedIds.has(data.id);

  const handleNodeClick = React.useCallback(
    (_: React.MouseEvent<SVGGElement, MouseEvent>, data: NodeData) => {
      onNodeClick?.(data);
    },
    [onNodeClick]
  );

  const handleContextMenu = React.useCallback(
    (event: React.MouseEvent) => {
      event.preventDefault();
      event.stopPropagation();
      toggleSelect(data.id);
    },
    [toggleSelect, data.id]
  );

  return (
    <g onContextMenu={handleContextMenu}>
      <Node
        {...nodeProps}
        onClick={handleNodeClick as any}
        animated={false}
        label={null as any}
        onEnter={event => {
          event.currentTarget.style.stroke = "#3B82F6";
        }}
        onLeave={event => {
          event.currentTarget.style.stroke = selected ? "#3B82F6" : "var(--node-stroke)";
        }}
        style={{
          fill: "var(--node-fill)",
          stroke: selected ? "#3B82F6" : "var(--node-stroke)",
          strokeWidth: 1,
        }}
      >
        {({ node, x, y }) => {
          if (nodeProps.properties.text[0]?.key == null) {
            return <TextNode node={nodeProps.properties as NodeData} x={x} y={y} />;
          }

          return <ObjectNode node={node as NodeData} x={x} y={y} />;
        }}
      </Node>
    </g>
  );
};

export const CustomNode = React.memo(CustomNodeBase);
