import { useEffect } from "react";
import dynamic from "next/dynamic";
import Head from "next/head";
import { useRouter } from "next/router";
import { useMantineColorScheme } from "@mantine/core";
import "@mantine/dropzone/styles.css";
import styled, { ThemeProvider } from "styled-components";
import { Allotment } from "allotment";
import "allotment/dist/style.css";
import { generateNextSeo } from "next-seo/pages";
import { SEO } from "../constants/seo";
import { darkTheme, lightTheme } from "../constants/theme";
import { DiffBottomBar } from "../features/editor/DiffBottomBar";
import { DiffChangesList } from "../features/editor/DiffChangesList";
import { FullscreenDropzone } from "../features/editor/FullscreenDropzone";
import { Toolbar } from "../features/editor/Toolbar";
import useConfig from "../store/useConfig";
import useDiff from "../store/useDiff";
import useFile from "../store/useFile";
import { getStructuralDiff, type StructuralChange } from "../utils/structuralDiff";

const ModalController = dynamic(() => import("../features/modals/ModalController"));
// Temporarily hidden. Re-enable by restoring this import and the <EditorChoiceModal /> render below.
// const EditorChoiceModal = dynamic(
//   () =>
//     import("../features/modals/EditorChoiceModal").then(mod => ({
//       default: mod.EditorChoiceModal,
//     })),
//   { ssr: false }
// );
const ExternalMode = dynamic(() => import("../features/editor/ExternalMode"));

export const StyledPageWrapper = styled.div`
  display: flex;
  flex-direction: column;
  height: 100vh;
  width: 100%;

  @media only screen and (max-width: 320px) {
    height: 100vh;
  }
`;

export const StyledEditorWrapper = styled.div`
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
`;

export const StyledEditor = styled(Allotment)`
  position: relative !important;
  display: flex;
  background: ${({ theme }) => theme.BACKGROUND_SECONDARY};

  @media only screen and (max-width: 320px) {
    height: 100vh;
  }
`;

const DiffEditor = dynamic(() => import("../features/editor/DiffEditor"), {
  ssr: false,
});

const ComparePage = () => {
  const { query, isReady } = useRouter();
  const { setColorScheme } = useMantineColorScheme();
  const checkEditorSession = useFile(state => state.checkEditorSession);
  const darkmodeEnabled = useConfig(state => state.darkmodeEnabled);
  const changes = useDiff(state => state.changes);
  const errors = useDiff(state => state.errors);

  useEffect(() => {
    if (isReady) checkEditorSession(query?.json);
  }, [checkEditorSession, isReady, query]);

  useEffect(() => {
    setColorScheme(darkmodeEnabled ? "dark" : "light");
  }, [darkmodeEnabled, setColorScheme]);

  return (
    <>
      <Head>
        {generateNextSeo({
          ...SEO,
          title: "Compare | JSON Crack",
          description:
            "JSON Crack Compare is a tool for visualizing into graphs, analyzing, editing, formatting, querying, transforming and validating JSON, CSV, YAML, XML, and more.",
          canonical: "https://jsoncrack.com/compare",
        })}
      </Head>
      <ThemeProvider theme={darkmodeEnabled ? darkTheme : lightTheme}>
        {/* <ExternalMode /> */} {/*  TODO  odkomentovat*/}
        <ModalController />
        {/* <EditorChoiceModal /> */}
        <StyledEditorWrapper>
          <StyledPageWrapper>
            <Toolbar />
            <StyledEditorWrapper>
              <StyledEditor proportionalLayout={false}>
                <Allotment.Pane preferredSize={350} minSize={0} maxSize={800}>
                  <DiffChangesList changes={changes} errors={errors} />
                </Allotment.Pane>
                <Allotment.Pane minSize={0}>
                  <DiffBottomBar />
                  <DiffEditor />
                </Allotment.Pane>
              </StyledEditor>
              <FullscreenDropzone />
            </StyledEditorWrapper>
          </StyledPageWrapper>
        </StyledEditorWrapper>
      </ThemeProvider>
    </>
  );
};

export default ComparePage;
