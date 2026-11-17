import React, { useEffect, useMemo, useRef, useState } from "react";
import { LoadingOverlay } from "@mantine/core";
import styled from "styled-components";
import {
  DiffEditor as Diff,
  loader,
  type DiffEditorProps,
  type DiffOnMount,
  useMonaco,
} from "@monaco-editor/react";
import debounce from "lodash.debounce";
import exampleJson from "../../data/example.json";
import useConfig from "../../store/useConfig";
import useDiff from "../../store/useDiff";
import useFile from "../../store/useFile";
import { getStructuralDiff } from "../../utils/structuralDiff";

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

const defaultJson = JSON.stringify(exampleJson, null, 2);

const DiffEditor = () => {
  const monaco = useMonaco();
  const setOriginal = useDiff(state => state.setOriginal);
  const setModified = useDiff(state => state.setModified);
  const setSideError = useDiff(state => state.setSideError);
  const setDiffEditor = useDiff(state => state.setDiffEditor);
  const fileType = useDiff(state => state.format);
  const [initial] = useState(() => ({
    original: useDiff.getState().original || defaultJson,
    modified: useDiff.getState().modified || defaultJson,
  }));
  const setChanges = useDiff(state => state.setChanges);
  const requestId = useRef(0);
  const jsonSchema = useFile(state => state.jsonSchema);
  const theme = useConfig(state => (state.darkmodeEnabled ? "vs-dark" : "light"));
  const jsonDefaults = (monaco?.languages as any)?.json?.jsonDefaults as
    { setDiagnosticsOptions: (options: unknown) => void } | undefined;
  const errors = useDiff(state => state.errors);

  const computeChanges = useMemo(() => {
    const run = async () => {
      const id = ++requestId.current;
      const { diffEditor, format, errors } = useDiff.getState();
      const models = diffEditor?.getModel();
      if (!models || models.original.isDisposed() || models.modified.isDisposed()) return;

      if (errors.original || errors.modified) {
        setChanges([]);
        return;
      }

      try {
        const result = await getStructuralDiff(
          models.original.getValue(),
          models.modified.getValue(),
          format
        );
        if (id === requestId.current) setChanges(result);
      } catch {
        if (id === requestId.current) setChanges([]);
      }
    };
    return debounce(run, 300);
  }, [setChanges]);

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

    markersListener.current?.dispose();
    markersListener.current = monacoInstance.editor.onDidChangeMarkers(uris => {
      const ids = uris.map(uri => uri.toString());
      if (ids.includes(o.uri.toString()) || ids.includes(m.uri.toString())) validate();
    });

    validate();

    o.updateOptions({ tabSize: 2 });
    m.updateOptions({ tabSize: 2 });
    setOriginal(o.getValue());
    setModified(m.getValue());

    o.onDidChangeContent(() => {
      setOriginal(o.getValue());
      computeChanges();
    });
    m.onDidChangeContent(() => {
      setModified(m.getValue());
      computeChanges();
    });

    computeChanges();

    [editor.getOriginalEditor(), editor.getModifiedEditor()].forEach(e => {
      e.onDidPaste(() => {
        e.getAction("editor.action.formatDocument")?.run();
      });
    });
  };

  useEffect(() => {
    if (diffEditorRef.current) setDiffEditor(diffEditorRef.current);

    return () => {
      markersListener.current?.dispose();
      setSideError("original", null);
      setSideError("modified", null);
      if (useDiff.getState().diffEditor === diffEditorRef.current) {
        setDiffEditor(null);
      }
      setChanges([]);
    };
  }, [setSideError]);

  useEffect(() => {
    computeChanges();
    return () => {
      computeChanges.cancel();
    };
  }, [errors, fileType, computeChanges]);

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
    <StyledWrapper>
      <Diff
        height="100%"
        width="100%"
        language={fileType}
        theme={theme}
        original={initial.original}
        modified={initial.modified}
        onMount={handleEditorMount}
        options={diffOptions}
        loading={<LoadingOverlay visible />}
      />
    </StyledWrapper>
  );
};

export default DiffEditor;

const StyledWrapper = styled.div`
  display: grid;
  width: 100%;
  height: 100%;
  min-width: 0;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
`;
