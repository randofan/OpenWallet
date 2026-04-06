import { useRef, useState } from 'react'
import { api } from '../api/client'
import { useFetch } from '../hooks/useFetch'

interface KeyInfo {
  prefix: string | null
  has_key: boolean
}

interface GenerateResponse {
  raw_key: string
  prefix: string
}

export default function Settings() {
  const [rawKey, setRawKey] = useState<string | null>(null)
  const [generating, setGenerating] = useState(false)
  const [copied, setCopied] = useState(false)
  const keyRef = useRef<HTMLInputElement>(null)

  const { data: keyInfo, refetch } = useFetch<KeyInfo>(
    () => api.get<KeyInfo>('/settings/agent-key'),
    [],
  )

  async function handleGenerate() {
    if (
      keyInfo?.has_key &&
      !window.confirm('Generating a new key will immediately invalidate your existing key. Continue?')
    ) return

    setGenerating(true)
    setRawKey(null)
    setCopied(false)
    try {
      const { raw_key } = await api.post<GenerateResponse>('/settings/agent-key/generate', {})
      setRawKey(raw_key)
      refetch()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to generate key')
    } finally {
      setGenerating(false)
    }
  }

  function handleCopy() {
    if (!rawKey) return
    navigator.clipboard.writeText(rawKey).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    })
  }

  return (
    <div className="p-6 md:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
        <p className="mt-1 text-sm text-slate-500">Manage your OpenWallet configuration</p>
      </div>

      {/* Agent API Key panel */}
      <div className="max-w-2xl rounded-xl border border-slate-200 bg-white p-6">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Agent API Key</h2>
            <p className="mt-1 text-sm text-slate-500">
              This key allows your AI agent (e.g. openclaw) to call the OpenWallet API. It only
              has access to <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">/agent/config</code> and{' '}
              <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">/agent/log</code> — it cannot
              manage your cards or rules.
            </p>
          </div>
        </div>

        {/* Current key status */}
        <div className="mb-4 rounded-lg bg-slate-50 px-4 py-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            Current key
          </p>
          {keyInfo?.has_key ? (
            <p className="mt-1 font-mono text-sm text-slate-700">
              {keyInfo.prefix}
              <span className="text-slate-400">••••••••••••••••••••••••••••••••</span>
            </p>
          ) : (
            <p className="mt-1 text-sm text-slate-400 italic">No key generated</p>
          )}
        </div>

        {/* One-time reveal */}
        {rawKey && (
          <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-4">
            <div className="mb-2 flex items-center gap-2">
              <svg className="h-4 w-4 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <p className="text-xs font-semibold text-amber-700">
                This key is shown only once. Copy it now — you will not see it again.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                ref={keyRef}
                readOnly
                value={rawKey}
                className="flex-1 rounded border border-amber-200 bg-white px-3 py-2 font-mono text-xs text-slate-800 outline-none"
                onFocus={(e) => e.target.select()}
              />
              <button
                onClick={handleCopy}
                className={`whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition ${
                  copied
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-amber-100 text-amber-700 hover:bg-amber-200'
                }`}
              >
                {copied ? 'Copied!' : 'Copy'}
              </button>
            </div>
          </div>
        )}

        <button
          onClick={handleGenerate}
          disabled={generating}
          className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
        >
          {generating ? 'Generating…' : keyInfo?.has_key ? 'Rotate Key' : 'Generate Key'}
        </button>

        {/* Setup snippet */}
        {keyInfo?.has_key && !rawKey && (
          <div className="mt-6 border-t border-slate-100 pt-5">
            <p className="mb-2 text-sm font-semibold text-slate-700">Connect to openclaw</p>
            <p className="mb-3 text-sm text-slate-500">
              Copy the skill to your openclaw project and set these environment variables:
            </p>
            <pre className="overflow-x-auto rounded-lg bg-slate-900 px-4 py-3 text-xs text-slate-200">
{`cp -r skill/ /path/to/openclaw/.claude/skills/openwallet/

export OPENWALLET_API_URL=http://localhost:8000
export OPENWALLET_API_KEY=owak_<your_key>`}
            </pre>
          </div>
        )}
      </div>
    </div>
  )
}
