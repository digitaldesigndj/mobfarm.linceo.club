import { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, FileJson, FileText } from 'lucide-react';
import type { GeneratedDatapack } from '../lib/datapackGenerator';

interface FilesViewProps {
  datapack: GeneratedDatapack;
  onDownload: () => void;
  downloading: boolean;
}

function renderMcLine(line: string, idx: number, language: 'mcfunction' | 'json' | 'text') {
  if (language === 'mcfunction') {
    if (line.trimStart().startsWith('#')) {
      return (
        <div key={idx} className="text-slate-500">
          {line || ' '}
        </div>
      );
    }
    const firstSpace = line.indexOf(' ');
    if (firstSpace > 0) {
      const cmd = line.slice(0, firstSpace);
      const rest = line.slice(firstSpace);
      return (
        <div key={idx}>
          <span className="text-amber-400">{cmd}</span>
          <span className="text-slate-200">{rest}</span>
        </div>
      );
    }
  }
  return <div key={idx}>{line || ' '}</div>;
}

export function FilesView({ datapack, onDownload, downloading }: FilesViewProps) {
  const [selectedPath, setSelectedPath] = useState(
    () => datapack.files.find((f) => f.path.endsWith('/build.mcfunction'))?.path ?? datapack.files[0]?.path,
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const activeFile = useMemo(
    () => datapack.files.find((f) => f.path === selectedPath) ?? datapack.files[0],
    [datapack.files, selectedPath],
  );

  const copyText = (text: string, key: string) => {
    navigator.clipboard?.writeText(text).then(() => {
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1600);
    }).catch(() => {});
  };

  const buildCommand = `/function ${datapack.namespace}:build`;

  return (
    <div className="fixed inset-0 top-[60px] z-20 bg-[#0f131a] flex flex-col md:flex-row">
      {/* File Tree */}
      <aside className="w-full md:w-[320px] border-b md:border-b-0 md:border-r border-white/8 flex flex-col shrink-0 max-h-[260px] md:max-h-none">
        <div className="px-5 py-4 border-b border-white/8">
          <div className="font-display text-sm font-semibold text-slate-100 truncate">
            {datapack.zipName}
          </div>
          <div className="text-xs text-slate-400 mt-1 flex items-center gap-2 font-mono tabular-nums">
            <span>{datapack.files.length + 1} files</span>
            <span aria-hidden="true">·</span>
            <span>{datapack.commandCount} ops</span>
            <span aria-hidden="true">·</span>
            <span>fmt {datapack.packFormat}</span>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto py-2">
          {datapack.files.map((file) => {
            const active = file.path === activeFile?.path;
            const Icon =
              file.language === 'json'
                ? FileJson
                : file.language === 'text'
                  ? FileText
                  : FileCode2;
            const shortName = file.path.split('/').pop() ?? file.path;
            const dirName = file.path.includes('/')
              ? file.path.slice(0, file.path.lastIndexOf('/'))
              : 'root';
            return (
              <button
                key={file.path}
                type="button"
                onClick={() => setSelectedPath(file.path)}
                className={`w-full text-left px-4 py-2 flex items-start gap-2.5 transition-colors cursor-pointer ${
                  active
                    ? 'bg-amber-500/12 text-slate-100'
                    : 'text-slate-400 hover:bg-white/[0.03] hover:text-slate-200'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${active ? 'text-amber-400' : 'text-slate-500'}`} />
                <div className="min-w-0">
                  <div className="text-xs font-mono truncate">{shortName}</div>
                  <div className="text-[11px] text-slate-500 truncate">{dirName}</div>
                </div>
              </button>
            );
          })}
          <div className="px-4 py-2 flex items-start gap-2.5 text-slate-500">
            <FileText className="w-3.5 h-3.5 mt-0.5 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-mono truncate">pack.png</div>
              <div className="text-[11px] truncate">Generated 128×128 icon</div>
            </div>
          </div>
        </div>
      </aside>

      {/* Code Viewer */}
      <main className="flex-1 min-w-0 flex flex-col">
        <div className="px-6 py-3.5 border-b border-white/8 flex flex-wrap items-center justify-between gap-3 bg-[#121721]">
          <div className="min-w-0">
            <div className="text-xs font-mono text-slate-200 truncate">{activeFile?.path}</div>
            <div className="text-[11px] text-slate-400 mt-0.5 truncate">{activeFile?.summary}</div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => copyText(buildCommand, 'cmd')}
              className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium rounded-md border border-white/10 text-slate-200 hover:bg-white/5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedKey === 'cmd' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedKey === 'cmd' ? 'Copied' : 'Copy Command'}
            </button>
            <button
              type="button"
              onClick={() => activeFile && copyText(activeFile.content, 'file')}
              className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium rounded-md border border-white/10 text-slate-200 hover:bg-white/5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedKey === 'file' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedKey === 'file' ? 'Copied File' : 'Copy File'}
            </button>
            <button
              type="button"
              onClick={onDownload}
              disabled={downloading}
              className="inline-flex items-center gap-1.5 h-8 px-3.5 text-xs font-medium rounded-md bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              <Download className="w-3.5 h-3.5" />
              {downloading ? 'Packing...' : 'Download .zip'}
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-6 bg-[#0b0f16]">
          <pre className="text-xs font-mono leading-relaxed text-slate-200 whitespace-pre">
            {activeFile?.content
              .split('\n')
              .slice(0, 600)
              .map((line, i) => renderMcLine(line, i, activeFile.language))}
          </pre>
          {activeFile && activeFile.content.split('\n').length > 600 && (
            <p className="mt-4 text-xs text-slate-500 font-mono">
              Showing first 600 lines in browser preview. Download the .zip for all{' '}
              {activeFile.content.split('\n').length.toLocaleString()} lines.
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
