import React from "react";
import { Flex, Menu, Popover, Text } from "@mantine/core";
import styled from "styled-components";
import { IoMdCheckmark } from "react-icons/io";
import { LuChevronDown } from "react-icons/lu";
import { VscCheck, VscError } from "react-icons/vsc";
import { formats } from "../../enums/file.enum";
import useDiff from "../../store/useDiff";
import useFile from "../../store/useFile";
import { FileMenu } from "./Toolbar/FileMenu";

const StyledBottomBar = styled.div`
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4px 1rem;
  border-bottom: 1px solid ${({ theme }) => theme.BACKGROUND_MODIFIER_ACCENT};
  background: ${({ theme }) => theme.TOOLBAR_BG};
  z-index: 2;
  flex-shrink: 0;

  @media screen and (max-width: 320px) {
    display: none;
  }
`;

const StyledSide = styled.div`
  display: flex;
  align-items: center;
  flex: 1;
  min-width: 0;
  padding: 0 1rem;
`;

const StyledLeft = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  flex: 1;
`;

const StyledRight = styled.div`
  display: flex;
  align-items: center;
  gap: 0;
`;

const StyledBottomBarItem = styled.button<{ $bg?: string }>`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  width: fit-content;
  margin: 0;
  height: 26px;
  padding: 2px 8px;
  font-size: 12px;
  font-weight: 500;
  color: ${({ theme }) => theme.INTERACTIVE_NORMAL};
  background: ${({ $bg }) => $bg || "transparent"};
  border: none;
  border-radius: 6px;
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow: hidden;
  cursor: pointer;
  transition:
    background-color 120ms ease,
    color 120ms ease;

  &:hover:not(&:disabled) {
    background-color: ${({ theme }) =>
      theme.BACKGROUND_SECONDARY === "#f2f3f5"
        ? "rgba(0, 0, 0, 0.05)"
        : "rgba(255, 255, 255, 0.05)"};
    color: ${({ theme }) => theme.INTERACTIVE_HOVER};
  }

  &:disabled {
    opacity: 0.4;
    cursor: default;
  }
`;

const StyledFileMenu = styled.div`
  button {
    height: 26px;
    padding: 2px 8px;
    font-size: 12px;
    font-weight: 400;
    border-radius: 6px;
  }
`;

type ValidItemProps = {
  error: string | null;
};

const ValidItem = ({ error }: ValidItemProps) => {
  return (
    <StyledBottomBarItem>
      {error ? (
        <Popover width="auto" shadow="md" position="top" withArrow>
          <Popover.Target>
            <Flex align="center" gap={2}>
              <VscError color="red" />
              <Text c="red" fw={500} fz="xs">
                Invalid
              </Text>
            </Flex>
          </Popover.Target>
          <Popover.Dropdown style={{ pointerEvents: "none" }}>
            <Text size="xs">{error}</Text>
          </Popover.Dropdown>
        </Popover>
      ) : (
        <Flex align="center" gap={2}>
          <VscCheck />
          <Text size="xs">Valid</Text>
        </Flex>
      )}
    </StyledBottomBarItem>
  );
};

export const DiffBottomBar = () => {
  const data = useFile(state => state.fileData);
  const currentFormat = useDiff(state => state.format);
  const setFormat = useDiff(state => state.setFormat);
  const sideErrors = useDiff(state => state.errors);

  React.useEffect(() => {
    if (data?.name) window.document.title = `${data.name} | JSON Crack`;
  }, [data]);

  return (
    <StyledBottomBar>
      <StyledLeft>
        <StyledSide>
          <ValidItem error={sideErrors?.original} />
          <StyledFileMenu>
            <FileMenu variant="original" />
          </StyledFileMenu>
        </StyledSide>

        <StyledSide>
          <ValidItem error={sideErrors?.modified} />
          <StyledFileMenu>
            <FileMenu variant="modified" />
          </StyledFileMenu>
        </StyledSide>
      </StyledLeft>

      <StyledRight>
        <Menu offset={8}>
          <Menu.Target>
            <StyledBottomBarItem>
              <Flex align="center" gap={2}>
                <Text size="xs">{currentFormat?.toUpperCase()}</Text>
                <LuChevronDown size={12} />
              </Flex>
            </StyledBottomBarItem>
          </Menu.Target>
          <Menu.Dropdown>
            {formats.map(format => (
              <Menu.Item
                key={format.value}
                onClick={() => setFormat(format.value)}
                rightSection={currentFormat === format.value && <IoMdCheckmark />}
              >
                {format.label}
              </Menu.Item>
            ))}
          </Menu.Dropdown>
        </Menu>
      </StyledRight>
    </StyledBottomBar>
  );
};
