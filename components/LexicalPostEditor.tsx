"use client";

import { useCallback, useEffect, useState } from "react";
import { LexicalComposer } from "@lexical/react/LexicalComposer";
import { RichTextPlugin } from "@lexical/react/LexicalRichTextPlugin";
import { ContentEditable } from "@lexical/react/LexicalContentEditable";
import { HistoryPlugin } from "@lexical/react/LexicalHistoryPlugin";
import { OnChangePlugin } from "@lexical/react/LexicalOnChangePlugin";
import { ListPlugin } from "@lexical/react/LexicalListPlugin";
import { LinkPlugin } from "@lexical/react/LexicalLinkPlugin";
import { LexicalErrorBoundary } from "@lexical/react/LexicalErrorBoundary";
import { HeadingNode, QuoteNode } from "@lexical/rich-text";
import { ListItemNode, ListNode } from "@lexical/list";
import { LinkNode } from "@lexical/link";
import { ImageNode } from "@/components/lexical/ImageNode";
import type { EditorState } from "lexical";
import { ArticleBody } from "@/components/ArticleBody";
import { lexicalJsonToPreviewHtml } from "@/lib/lexical-client";
import { LexicalToolbar } from "@/components/LexicalToolbar";
import editorStyles from "@/components/lexical-editor.module.css";

const theme = {
  paragraph: "lex-p",
};

export function LexicalPostEditor({
  initialStateJson,
  onChange,
  imageUrls = [],
}: {
  initialStateJson: string;
  onChange: (json: string, previewHtml: string) => void;
  imageUrls?: { url: string; alt: string }[];
}) {
  const [previewHtml, setPreviewHtml] = useState("<p></p>");

  const initialConfig = {
    namespace: "PostEditor",
    theme,
    editable: true,
    onError: (e: Error) => {
      throw e;
    },
    nodes: [HeadingNode, QuoteNode, ListNode, ListItemNode, LinkNode, ImageNode],
    editorState: initialStateJson || undefined,
  };

  const handleChange = useCallback(
    (state: EditorState) => {
      const json = state.toJSON();
      const jsonStr = JSON.stringify(json);
      const html = lexicalJsonToPreviewHtml(json);
      setPreviewHtml(html);
      onChange(jsonStr, html);
    },
    [onChange],
  );

  useEffect(() => {
    if (initialStateJson) {
      try {
        const parsed = JSON.parse(initialStateJson) as unknown;
        setPreviewHtml(lexicalJsonToPreviewHtml(parsed));
      } catch {
        /* empty */
      }
    }
  }, [initialStateJson]);

  return (
    <div className={editorStyles.split}>
      <div className={editorStyles.editorPane}>
        <LexicalComposer initialConfig={initialConfig}>
          <LexicalToolbar imageUrls={imageUrls} />
          <div className={editorStyles.editableWrap}>
            <RichTextPlugin
              contentEditable={<ContentEditable className={editorStyles.editable} />}
              placeholder={<div className={editorStyles.placeholder}>Write…</div>}
              ErrorBoundary={LexicalErrorBoundary}
            />
          </div>
          <HistoryPlugin />
          <ListPlugin />
          <LinkPlugin />
          <OnChangePlugin onChange={handleChange} />
        </LexicalComposer>
      </div>
      <div className={editorStyles.previewPane}>
        <p className={editorStyles.previewLabel}>Live preview (A)</p>
        <div className={editorStyles.previewBody}>
          <ArticleBody html={previewHtml} />
        </div>
      </div>
    </div>
  );
}