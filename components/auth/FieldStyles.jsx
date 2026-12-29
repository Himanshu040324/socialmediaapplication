// The look of the form fields in this folder. AuthCard has it built in. Other pages that use
// the fields need it once.
export default function FieldStyles() {
  return (
    <style>{`
      .form { display: flex; flex-direction: column; gap: 16px; }
      .field { display: flex; flex-direction: column; gap: 7px; }
      .field-label { font-size: 11px; font-weight: 500; color: var(--mv-muted); letter-spacing: 0.06em; text-transform: uppercase; }
      .field-hint { font-size: 12px; color: var(--mv-muted); margin: 0; line-height: 1.5; }
      .input-wrap { position: relative; display: flex; align-items: center; }
      .input-icon { position: absolute; left: 14px; color: var(--mv-dim); pointer-events: none; flex-shrink: 0; }
      .input {
        width: 100%; height: 44px; background: var(--mv-surface-2);
        border: 0.5px solid var(--mv-border); border-radius: 10px;
        padding: 0 44px 0 42px; font-size: 14px; color: var(--mv-text);
        font-family: 'Syne', sans-serif; outline: none;
        transition: border-color 0.2s, background 0.2s;
      }
      .input::placeholder { color: var(--mv-dim); }
      .input:focus { border-color: var(--mv-primary); background: #1a1a30; }
      .eye-btn { position: absolute; right: 14px; background: none; border: none; cursor: pointer; color: var(--mv-dim); padding: 0; display: flex; align-items: center; transition: color 0.15s; }
      .eye-btn:hover { color: var(--mv-muted); }
    `}</style>
  );
}
