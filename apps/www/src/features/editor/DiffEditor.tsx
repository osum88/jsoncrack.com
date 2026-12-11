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
import useConfig from "../../store/useConfig";
import useDiff, { loadDiffSession } from "../../store/useDiff";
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

type DiffEditorInstance = Parameters<DiffOnMount>[0];

const DiffEditor = () => {
  const monaco = useMonaco();
  const setOriginal = useDiff(state => state.setOriginal);
  const setModified = useDiff(state => state.setModified);
  const setSideError = useDiff(state => state.setSideError);
  const setDiffEditor = useDiff(state => state.setDiffEditor);
  const errors = useDiff(state => state.errors);
  const fileType = useDiff(state => state.format);
  const setChanges = useDiff(state => state.setChanges);
  const [initial] = useState(() => {
    const session = loadDiffSession();
    const state = useDiff.getState();
    const format = session.format ?? state.format;
    if (format !== state.format) useDiff.setState({ format });
    return {
      original: session.original ?? state.original,
      modified: session.modified ?? state.modified,
    };
  });
  const [editor, setEditor] = useState<DiffEditorInstance | null>(null);

  // Counter used to discard results of outdated async diff computations
  const requestId = useRef(0);
  const jsonSchema = useFile(state => state.jsonSchema);
  const theme = useConfig(state => (state.darkmodeEnabled ? "vs-dark" : "light"));
  const jsonDefaults = (monaco?.languages as any)?.json?.jsonDefaults as
    { setDiagnosticsOptions: (options: unknown) => void } | undefined;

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

  const handleEditorMount: DiffOnMount = editorInstance => {
    setEditor(editorInstance);

    const models = editorInstance.getModel();
    models?.original.updateOptions({ tabSize: 2 });
    models?.modified.updateOptions({ tabSize: 2 });

    [editorInstance.getOriginalEditor(), editorInstance.getModifiedEditor()].forEach(e => {
      e.onDidPaste(() => {
        e.getAction("editor.action.formatDocument")?.run();
      });
    });
  };

  useEffect(() => {
    if (!editor || !monaco) return;
    const models = editor.getModel();
    if (!models) return;

    const { original: o, modified: m } = models;
    setDiffEditor(editor);

    const firstError = (model: typeof o) =>
      monaco.editor
        .getModelMarkers({ resource: model.uri })
        .find(marker => marker.severity === monaco.MarkerSeverity.Error)?.message ?? null;

    const validate = () => {
      setSideError("original", firstError(o));
      setSideError("modified", firstError(m));
    };

    const disposables = [
      monaco.editor.onDidChangeMarkers(uris => {
        const ids = uris.map(uri => uri.toString());
        if (ids.includes(o.uri.toString()) || ids.includes(m.uri.toString())) validate();
      }),
      o.onDidChangeContent(() => {
        setOriginal(o.getValue());
        computeChanges();
      }),
      m.onDidChangeContent(() => {
        setModified(m.getValue());
        computeChanges();
      }),
    ];

    setOriginal(o.getValue());
    setModified(m.getValue());
    validate();
    computeChanges();

    return () => {
      disposables.forEach(d => d.dispose());
    };
  }, [editor, monaco, setSideError, setOriginal, setModified, setDiffEditor, computeChanges]);

  useEffect(() => {
    return () => {
      setSideError("original", null);
      setSideError("modified", null);
      setDiffEditor(null);
      setChanges([]);
    };
  }, [setSideError, setDiffEditor, setChanges]);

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
