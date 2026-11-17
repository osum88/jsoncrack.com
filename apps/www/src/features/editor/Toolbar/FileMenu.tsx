import React from "react";
import { Flex, Menu } from "@mantine/core";
import { event as gaEvent } from "nextjs-google-analytics";
import { CgChevronDown } from "react-icons/cg";
import useDiff from "../../../store/useDiff";
import useFile from "../../../store/useFile";
import { useModal } from "../../../store/useModal";
import { StyledToolElement } from "./styles";

type FileMenuProps = {
  variant?: "original" | "modified" | null;
};

export const FileMenu = ({ variant = null }: FileMenuProps) => {
  const setVisible = useModal(state => state.setVisible);
  const getFormat = () => (variant ? useDiff.getState().format : useFile.getState().format);
  const setImportTarget = useDiff(state => state.setImportTarget);

  const getContents = () => {
    if (variant === "original") return useDiff.getState().original;
    if (variant === "modified") return useDiff.getState().modified;
    return useFile.getState().getContents();
  };

  const handleImport = () => {
    setImportTarget(variant);
    setVisible("ImportModal", true);
  };

  const handleSave = () => {
    const a = document.createElement("a");
    const file = new Blob([getContents()], { type: "text/plain" });

    a.href = window.URL.createObjectURL(file);
    a.download = `jsoncrack.${getFormat()}`;
    a.click();

    gaEvent("save_file", { label: getFormat() });
  };

  return (
    <Menu shadow="md" withArrow>
      <Menu.Target>
        <StyledToolElement title="File">
          <Flex align="center" gap={3}>
            File
            <CgChevronDown />
          </Flex>
        </StyledToolElement>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Item onClick={handleImport}>Import</Menu.Item>
        <Menu.Item onClick={handleSave}>Export</Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
};
