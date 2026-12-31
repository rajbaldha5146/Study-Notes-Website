import React, { useState } from "react";
import { Copy, Check } from "lucide-react";

function extractText(node) {
  if (typeof node === "string") return node;
  if (typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(extractText).join("");
  if (node?.props?.children) return extractText(node.props.children);
  return "";
}

function normalizeLang(raw) {
  const lower = (raw || "").toLowerCase();
  if (lower === "csharp" || lower === "cs" || lower === "c-sharp") return "c#";
  if (lower === "js") return "javascript";
  if (lower === "ts") return "typescript";
  if (lower === "sh" || lower === "shell") return "bash";
  return lower;
}

export default function CodeBlock({ children, ...props }) {
  const [copied, setCopied] = useState(false);

  const child = Array.isArray(children) ? children[0] : children;
  const className = child?.props?.className || "";
  const match = /language-([^\s]+)/.exec(className);
  const lang = normalizeLang(match ? match[1] : "");

  const handleCopy = () => {
    const text = extractText(child?.props?.children || "");
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="code-block-shell">
      <div className="code-block-header">
        <span className="code-block-lang">{lang || "text"}</span>
        <button
          type="button"
          onClick={handleCopy}
          className={`code-block-copy ${copied ? "copied" : ""}`}
          title={copied ? "Copied!" : "Copy code"}
          aria-label={copied ? "Code copied" : "Copy code to clipboard"}
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>
      <pre {...props}>{children}</pre>
    </div>
  );
}
