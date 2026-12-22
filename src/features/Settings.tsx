import { useRef, useState } from 'react';
import { Download, Upload, Database, ShieldCheck } from 'lucide-react';
import { backupJSON, restoreJSON, requestPersistentStorage } from '../db';

export default function Settings() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setMessage('');
    try { await action(); }
    catch (error) { setMessage(`Error: ${String(error)}`); }
    finally { setBusy(false); }
  };

  const exportData = () => run(async () => {
    const blob = new Blob([await backupJSON()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `BBF-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage('Backup exported successfully.');
  });

  const importData = (file?: File) => {
    if (!file) return;
    void run(async () => {
      await restoreJSON(await file.text());
      setMessage('Data imported successfully. Existing records preserved.');
    });
  };

  const persist = () => run(async () => {
    const granted = await requestPersistentStorage();
    setMessage(granted ? 'Persistent storage enabled.' : 'Persistent storage unavailable.');
  });

  return (
    <section>
      <h1 className="page-title">Settings</h1>
      <div className="panel">
        <h3><Database size={18} /> Data Management</h3>
        <p className="muted">Manage your personal data and backups.</p>
        <div className="settings-actions">
          <button className="btn" disabled={busy} onClick={() => fileRef.current?.click()}><Upload size={17} /> Import Data</button>
          <button className="btn" disabled={busy} onClick={exportData}><Download size={17} /> Export Backup</button>
          <button className="btn" disabled={busy} onClick={persist}><ShieldCheck size={17} /> Persistent Storage</button>
        </div>
        <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={e => {
          importData(e.target.files?.[0]);
          e.target.value = '';
        }} />
        {message && <p className="muted" role="status">{message}</p>}
      </div>
    </section>
  );
}