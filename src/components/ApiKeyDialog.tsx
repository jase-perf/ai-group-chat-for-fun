import { useState } from 'react';
import { useStore } from '../store.ts';
import { CloseIcon } from './icons.tsx';
import { backdropStyle, fieldLabelStyle } from './sharedStyles.ts';

export function ApiKeyDialog() {
  const open = useStore((s) => s.keyDialogOpen);
  if (!open) return null;
  // Mounting the content fresh on every open initializes the draft from the stored key.
  return <ApiKeyDialogContent />;
}

function ApiKeyDialogContent() {
  const apiKey = useStore((s) => s.apiKey);
  const setApiKey = useStore((s) => s.setApiKey);
  const setKeyDialogOpen = useStore((s) => s.setKeyDialogOpen);
  const [draft, setDraft] = useState(apiKey);

  const save = () => {
    setApiKey(draft.trim());
    setKeyDialogOpen(false);
  };

  return (
    <div
      onClick={() => {
        setKeyDialogOpen(false);
      }}
      style={{ ...backdropStyle, zIndex: 70, display: 'grid', placeItems: 'center', padding: 16 }}
    >
      <div
        onClick={(e) => {
          e.stopPropagation();
        }}
        style={{
          width: '100%',
          maxWidth: 440,
          background: '#fff',
          borderRadius: 16,
          boxShadow: '0 24px 64px rgba(0,0,0,.28)',
          padding: 20,
          animation: 'rtPop .18s ease',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <div
            style={{
              fontFamily: "'Space Grotesk'",
              fontWeight: 700,
              fontSize: 16,
              flex: 1,
            }}
          >
            Anthropic API key
          </div>
          <button
            className="icon-btn-strong"
            onClick={() => {
              setKeyDialogOpen(false);
            }}
            style={{
              width: 30,
              height: 30,
              border: 'none',
              background: 'rgba(0,0,0,.05)',
              borderRadius: 9,
              display: 'grid',
              placeItems: 'center',
              cursor: 'pointer',
              color: '#57534c',
            }}
          >
            <CloseIcon size={13} />
          </button>
        </div>

        <p style={{ fontSize: 12.5, color: '#57534c', lineHeight: 1.5, margin: '0 0 14px' }}>
          Roundtable runs entirely in your browser: your key is stored only in this browser&apos;s
          local storage and used to call the Anthropic API directly. Create a key in the{' '}
          <a href="https://platform.claude.com/" target="_blank" rel="noreferrer">
            Anthropic Console
          </a>
          .
        </p>

        <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span style={fieldLabelStyle}>API key</span>
          <input
            className="field"
            type="password"
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') save();
            }}
            placeholder="sk-ant-…"
            autoFocus
          />
        </label>

        <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
          <button
            onClick={save}
            style={{
              flex: 1,
              padding: 11,
              borderRadius: 10,
              border: 'none',
              background: '#5B5BD6',
              color: '#fff',
              fontWeight: 600,
              fontSize: 13.5,
              cursor: 'pointer',
            }}
          >
            Save key
          </button>
          {apiKey !== '' && (
            <button
              className="danger-btn"
              onClick={() => {
                setApiKey('');
                setDraft('');
              }}
              style={{
                flex: 'none',
                padding: '11px 16px',
                borderRadius: 10,
                border: '1px solid rgba(192,48,74,.4)',
                background: '#fff',
                color: '#c0304a',
                fontWeight: 600,
                fontSize: 13,
                cursor: 'pointer',
              }}
            >
              Clear
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
