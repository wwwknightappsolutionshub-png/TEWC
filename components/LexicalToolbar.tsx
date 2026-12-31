"use client";

import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
  $getSelection,
  $isRangeSelection,
  FORMAT_TEXT_COMMAND,
  REDO_COMMAND,
  UNDO_COMMAND,
} from "lexical";
import { $setBlocksType } from "@lexical/selection";
import { $createHeadingNode, $createQuoteNode } from "@lexical/rich-text";
import { INSERT_UNORDERED_LIST_COMMAND } from "@lexical/list";
import { $toggleLink } from "@lexical/link";
import { $insertNodes } from "lexical";
import { $createImageNode } from "@/components/lexical/ImageNode";
import styles from "@/components/lexical-editor.module.css";

function ToolbarButton({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <button className={styles.toolBtn} type="button" onClick={onClick}>
      {label}
    </button>
  );
}

export function LexicalToolbar({
  imageUrls = [],
}: {
  imageUrls?: { url: string; alt: string }[];
}) {
  const [editor] = useLexicalComposerContext();

  return (
    <div className={styles.toolbar}>
      <ToolbarButton
        label="Bold"
        onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, "bold")}
      />
      <ToolbarButton
        label="Italic"
        onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, "italic")}
      />
      <ToolbarButton
        label="H2"
        onClick={() =>
          editor.update(() => {
            const selection = $getSelection();
            if ($isRangeSelection(selection)) {
              $setBlocksType(selection, () => $createHeadingNode("h2"));
            }
          })
        }
      />
      <ToolbarButton
        label="Quote"
        onClick={() =>
          editor.update(() => {
            const selection = $getSelection();
            if ($isRangeSelection(selection)) {
              $setBlocksType(selection, () => $createQuoteNode());
            }
          })
        }
      />
      {imageUrls.length > 0 && (
        <ToolbarButton
          label="Image"
          onClick={() => {
            const pick = window.prompt(
              `Image URL:\n${imageUrls.map((m) => m.url).join("\n")}`,
              imageUrls[0]?.url,
            );
            if (!pick) return;
            const alt =
              imageUrls.find((m) => m.url === pick)?.alt ||
              window.prompt("Alt text") ||
              "";
            editor.update(() => {
              $insertNodes([$createImageNode({ src: pick, altText: alt })]);
            });
          }}
        />
      )}
      <ToolbarButton
        label="List"
        onClick={() => editor.dispatchCommand(INSERT_UNORDERED_LIST_COMMAND, undefined)}
      />
      <ToolbarButton
        label="Link"
        onClick={() => {
          const url = window.prompt("URL");
          if (!url) return;
          editor.update(() => {
            const selection = $getSelection();
            if ($isRangeSelection(selection)) $toggleLink(url);
          });
        }}
      />
      <ToolbarButton
        label="Undo"
        onClick={() => editor.dispatchCommand(UNDO_COMMAND, undefined)}
      />
      <ToolbarButton
        label="Redo"
        onClick={() => editor.dispatchCommand(REDO_COMMAND, undefined)}
      />
    </div>
  );
}