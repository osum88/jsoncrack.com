import React from "react";
import styled from "styled-components";
import type { StructuralChange } from "../../utils/structuralDiff";

type VisualType = "ADD" | "REMOVE" | "MODIFY";

const VISUAL: Record<StructuralChange["type"], { label: VisualType; color: string; bg: string }> = {
  added: { label: "ADD", color: "#10b981", bg: "rgba(16, 185, 129, 0.10)" },
  removed: { label: "REMOVE", color: "#f43f5e", bg: "rgba(244, 63, 94, 0.10)" },
  changed: { label: "MODIFY", color: "#eab308", bg: "rgba(234, 179, 8, 0.10)" },
};
const ERROR_COLOR = "#f43f5e";
const ERROR_BG = "rgba(244, 63, 94, 0.10)";

const SIDE_LABEL = { original: "ORIGINAL", modified: "MODIFIED" } as const;

const formatValue = (val: unknown): string => {
  if (val === undefined) return "undefined";
  if (typeof val === "string") return JSON.stringify(val);
  if (typeof val === "object" && val !== null) return JSON.stringify(val);
  return String(val);
};

type Props = {
  changes: StructuralChange[];
  errors?: { original: string | null; modified: string | null };
};

export const DiffChangesList = ({ changes, errors }: Props) => {
  const sideErrors = (["original", "modified"] as const).filter(side => errors?.[side]);

  if (sideErrors.length > 0) {
    return (
      <StyledList>
        {sideErrors.map(side => (
          <StyledItem key={side} $color={ERROR_COLOR} $bg={ERROR_BG}>
            <StyledBody>
              <StyledBadge $color={ERROR_COLOR}>INVALID · {SIDE_LABEL[side]}</StyledBadge>
              <StyledValue $color={ERROR_COLOR}>{errors?.[side]}</StyledValue>
            </StyledBody>
          </StyledItem>
        ))}
      </StyledList>
    );
  }

  if (changes.length === 0) {
    return (
      <StyledList>
        <StyledEmpty>Žádné změny</StyledEmpty>
      </StyledList>
    );
  }
  return (
    <StyledList>
      {changes.map(change => {
        const { label, color, bg } = VISUAL[change.type];

        return (
          <StyledItem key={change.path} $color={color} $bg={bg}>
            <StyledBody>
              <StyledBadge $color={color}>{label}</StyledBadge>
              <StyledPath title={change.path}>{change.path}</StyledPath>

              {change.type !== "added" && (
                <StyledValue $color={color}>
                  <span>from: </span>
                  {formatValue(change.before)}
                </StyledValue>
              )}
              {change.type !== "removed" && (
                <StyledValue $color={color}>
                  <span>to: </span>
                  {formatValue(change.after)}
                </StyledValue>
              )}
            </StyledBody>
          </StyledItem>
        );
      })}
    </StyledList>
  );
};

const StyledList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  height: 100%;
  min-height: 0;
  padding: 8px;
  overflow-y: auto;
  overflow-x: hidden;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  background: ${({ theme }) => theme.DIFF_CHANGES_LIST};

  &::-webkit-scrollbar {
    width: 4px;
  }
  &::-webkit-scrollbar-thumb {
    background: ${({ theme }) => theme.BACKGROUND_MODIFIER_ACCENT};
    border-radius: 4px;
  }
`;

const StyledItem = styled.div<{ $color: string; $bg: string }>`
  padding: 10px 12px;
  background: ${({ $bg }) => $bg};
  border: 1px solid ${({ $color }) => `${$color}33`};
  border-radius: 6px;
`;

const StyledBadge = styled.div<{ $color: string }>`
  font-weight: 600;
  letter-spacing: 0.05em;
  color: ${({ $color }) => $color};
`;

const StyledBody = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
`;

const StyledPath = styled.div`
  overflow: hidden;
  font-size: 13px;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: ${({ theme }) => theme.INTERACTIVE_ACTIVE};
`;

const StyledValue = styled.div<{ $color: string }>`
  line-height: 1.5;
  word-break: break-all;
  color: ${({ $color }) => $color};

  span {
    opacity: 0.7;
  }
`;

const StyledEmpty = styled.div`
  padding: 24px 0;
  text-align: center;
  color: ${({ theme }) => theme.INTERACTIVE_NORMAL};
`;
