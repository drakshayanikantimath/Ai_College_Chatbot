import React, { useEffect, useState } from 'react';
import { Check, Copy, FileCode2, FolderTree, Terminal } from 'lucide-react';
import type { SourceFileEntry } from '../types.ts';

export const SourceExplorerView: React.FC = () => {
  const [files, setFiles] = useState<SourceFileEntry[]>([]);
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  useEffect(() => {
    const fetchFiles = async () => {
      try {
        const res = await fetch('/api/source-files');
        const data = (await res.json()) as { files: SourceFileEntry[] };
        setFiles(data.files);
        if (data.files.length > 0) {
          setSelectedPath(data.files[0].path);
        }
      } finally {
        setLoading(false);
      }
    };
    void fetchFiles();
  }, []);

  const selectedFile = files.find((f) => f.path === selectedPath) ?? files[0] ?? null;

  const handleCopy = async (entry: SourceFileEntry) => {
    await navigator.clipboard.writeText(entry.content);
    setCopiedPath(entry.path);
    setTimeout(() => setCopiedPath(null), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Execution Guide */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-bold text-slate-900">
              Python + Flask + SQLite Mini-Project Source Kit
            </h1>
            <p className="text-sm text-slate-600">
              Complete VS Code project files for <code className="font-mono">college-enquiry-chatbot/</code> using Flask, SQLite, TF-IDF Vectorizer, and Cosine Similarity.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-900">
              <FolderTree className="w-4 h-4" aria-hidden="true" />
              <span>01. Create Workspace</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Open <code className="font-mono">college-enquiry-chatbot</code> in Visual Studio Code with{' '}
              <code className="font-mono">database/</code>, <code className="font-mono">templates/</code>, and{' '}
              <code className="font-mono">static/</code> folders.
            </p>
          </div>

          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-900">
              <Terminal className="w-4 h-4" aria-hidden="true" />
              <span>02. Install Dependencies</span>
            </div>
            <pre className="text-xs font-mono text-slate-800 bg-white p-2 rounded border border-slate-200 overflow-x-auto">
              pip install -r requirements.txt
            </pre>
          </div>

          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-900">
              <Terminal className="w-4 h-4" aria-hidden="true" />
              <span>03. Initialize DB &amp; Run</span>
            </div>
            <pre className="text-xs font-mono text-slate-800 bg-white p-2 rounded border border-slate-200 overflow-x-auto">
              {`python database.py\npython app.py`}
            </pre>
          </div>
        </div>
      </section>

      {/* File Browser & Code Viewer */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[540px]">
        <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 p-4 space-y-2 bg-slate-50">
          <h2 className="font-display text-sm font-semibold text-slate-900 px-2 pb-1">
            Project Files ({files.length})
          </h2>
          {loading ? (
            <p className="text-xs text-slate-500 px-2">Loading project files...</p>
          ) : (
            <div className="space-y-1">
              {files.map((file) => {
                const active = selectedFile?.path === file.path;
                return (
                  <button
                    key={file.path}
                    type="button"
                    onClick={() => setSelectedPath(file.path)}
                    className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors flex items-start gap-2.5 ${
                      active
                        ? 'bg-blue-900 text-white'
                        : 'text-slate-700 hover:bg-slate-200/70'
                    }`}
                  >
                    <FileCode2
                      className={`w-4 h-4 shrink-0 mt-0.5 ${active ? 'text-blue-200' : 'text-slate-400'}`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-mono font-semibold truncate">{file.path}</div>
                      <div
                        className={`text-xs truncate mt-0.5 ${
                          active ? 'text-blue-100' : 'text-slate-500'
                        }`}
                      >
                        {file.description}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        <div className="lg:col-span-8 flex flex-col min-w-0">
          {selectedFile ? (
            <>
              <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between gap-4 bg-white">
                <div className="min-w-0">
                  <div className="text-sm font-mono font-semibold text-slate-900 truncate">
                    {selectedFile.path}
                  </div>
                  <div className="text-xs text-slate-500 truncate">{selectedFile.description}</div>
                </div>

                <button
                  type="button"
                  onClick={() => void handleCopy(selectedFile)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  {copiedPath === selectedFile.path ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copy File</span>
                    </>
                  )}
                </button>
              </div>

              <pre className="flex-1 p-5 overflow-auto text-xs font-mono leading-relaxed text-slate-800 bg-slate-50/70 max-h-[560px]">
                <code>{selectedFile.content}</code>
              </pre>
            </>
          ) : (
            <div className="p-8 text-sm text-slate-500">Select a file to inspect its source code.</div>
          )}
        </div>
      </section>
    </div>
  );
};
