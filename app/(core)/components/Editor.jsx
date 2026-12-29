// app/(core)/components/Editor.jsx
// The JSON view of the article editor (/blog/create).
"use client";
import AceEditor from "react-ace";

import "ace-builds/src-noconflict/mode-json";
import "ace-builds/src-noconflict/theme-github";
import "ace-builds/src-noconflict/theme-github_dark";

export default function Editor({ value, onChange }) {
  // shortcut: the theme is read once; reopen the view after changing it.
  const light = document.body.dataset.theme === "light";
  return (
    <AceEditor
      mode="json"
      theme={light ? "github" : "github_dark"}
      value={value}
      onChange={onChange}
      name="json_editor"
      width="100%"
      height="600px"
      fontSize={14}
      tabSize={2}
      showPrintMargin={false}
      editorProps={{ $blockScrolling: true }}
      setOptions={{ useWorker: false }}
    />
  );
}
