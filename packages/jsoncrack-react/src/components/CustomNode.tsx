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
  const { selectedIds } = React.useContext(SelectionContext);
  const selected = selectedIds.has((nodeProps.properties as NodeData).id);

  const handleNodeClick = React.useCallback(
    (_: React.MouseEvent<SVGGElement, MouseEvent>, data: NodeData) => {
      onNodeClick?.(data);
    },
    [onNodeClick]
  );

  return (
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
  );
};

export const CustomNode = React.memo(CustomNodeBase);
