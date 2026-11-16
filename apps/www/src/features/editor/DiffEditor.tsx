import React, { useEffect, useRef, useState } from "react";
import { LoadingOverlay } from "@mantine/core";
import styled from "styled-components";
import {
  DiffEditor as Diff,
  loader,
  type DiffEditorProps,
  type DiffOnMount,
  useMonaco,
} from "@monaco-editor/react";
import useConfig from "../../store/useConfig";
import useDiff from "../../store/useDiff";
import useFile from "../../store/useFile";

loader.config({
  paths: {
    vs: "https://unpkg.com/monaco-editor@0.55.1/min/vs",
  },
});

const diffOptions: DiffEditorProps["options"] = {
  formatOnType: true,
  minimap: { enabled: false },
  stickyScroll: { enabled: false },
  scrollBeyondLastLine: false,
  placeholder: "Start typing...",
  automaticLayout: true,
  renderSideBySide: true,
  useInlineViewWhenSpaceIsLimited: true,
  originalEditable: true,
  ignoreTrimWhitespace: true,
  renderIndicators: false,

  scrollbar: {
    vertical: "hidden",
    handleMouseWheel: true,
    useShadows: false,
  },
  overviewRulerBorder: false,
};

const DiffEditor = () => {
  const monaco = useMonaco();
  const original = useDiff(state => state.original);
  const modified = useDiff(state => state.modified);
  const setOriginal = useDiff(state => state.setOriginal);
  const setModified = useDiff(state => state.setModified);
  const setSideError = useDiff(state => state.setSideError);
  const setDiffEditor = useDiff(state => state.setDiffEditor);
  const [initial] = useState(() => useFile.getState().contents);

  const jsonSchema = useFile(state => state.jsonSchema);
  const theme = useConfig(state => (state.darkmodeEnabled ? "vs-dark" : "light"));
  const fileType = useFile(state => state.format);
  const jsonDefaults = (monaco?.languages as any)?.json?.jsonDefaults as
    { setDiagnosticsOptions: (options: unknown) => void } | undefined;

  const diffEditorRef = useRef<Parameters<DiffOnMount>[0] | null>(null);
  const markersListener = useRef<{ dispose: () => void } | null>(null);

  const handleEditorMount: DiffOnMount = (editor, monacoInstance) => {
    diffEditorRef.current = editor;
    setDiffEditor(editor);

    const { original: o, modified: m } = editor.getModel()!;

    const firstError = (model: typeof o) =>
      monacoInstance.editor
        .getModelMarkers({ resource: model.uri })
        .find(marker => marker.severity === monacoInstance.MarkerSeverity.Error);

    const formatError = (marker?: ReturnType<typeof firstError>) =>
      marker ? marker.message : null;

    const validate = () => {
      setSideError("original", formatError(firstError(o)));
      setSideError("modified", formatError(firstError(m)));
    };

    markersListener.current = monacoInstance.editor.onDidChangeMarkers(uris => {
      const ids = uris.map(uri => uri.toString());
      if (ids.includes(o.uri.toString()) || ids.includes(m.uri.toString())) validate();
    });

    validate();

    o.updateOptions({ tabSize: 2 });
    m.updateOptions({ tabSize: 2 });
    o.onDidChangeContent(() => setOriginal(o.getValue()));
    m.onDidChangeContent(() => setModified(m.getValue()));

    [editor.getOriginalEditor(), editor.getModifiedEditor()].forEach(e => {
      e.onDidPaste(() => {
        e.getAction("editor.action.formatDocument")?.run();
      });
    });
  };

  useEffect(() => {
    return () => {
      markersListener.current?.dispose();
      setSideError("original", null);
      setSideError("modified", null);
      setDiffEditor(null);
    };
  }, [setSideError]);

  const getChanges = () => {
    const editor = diffEditorRef.current;
    if (!editor) return;
    const lineChanges = editor.getLineChanges();
    console.log(original, modified, lineChanges);
  };

  React.useEffect(() => {
    if (!jsonDefaults) return;

    jsonDefaults.setDiagnosticsOptions({
      validate: true,
      allowComments: true,
      enableSchemaRequest: true,
      ...(jsonSchema && {
        schemas: [
          {
            uri: "http://myserver/foo-schema.json",
            fileMatch: ["*"],
            schema: jsonSchema,
          },
        ],
      }),
    });
  }, [jsonDefaults, jsonSchema]);

  return (
    <StyledDiffWrapper>
      {/* <button onClick={getChanges}>Exportovat změny</button> */}
      <StyledWrapper>
        <Diff
          height="100%"
          width="100%"
          language={fileType}
          theme={theme}
          original={initial}
          modified={initial}
          keepCurrentOriginalModel
          keepCurrentModifiedModel
          onMount={handleEditorMount}
          options={diffOptions}
          loading={<LoadingOverlay visible />}
        />
      </StyledWrapper>
    </StyledDiffWrapper>
  );
};

export default DiffEditor;

const StyledDiffWrapper = styled.div`
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-width: 0;
  user-select: none;
`;

const StyledWrapper = styled.div`
  display: grid;
  width: 100%;
  height: 100%;
  min-width: 0;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
`;
