import React, { useState } from 'react';
import { Dialog } from '../../ui/primitives/Dialog.tsx';

interface CreateCardModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (title: string) => void;
}

export function CreateCardModal({ open, onClose, onCreate }: CreateCardModalProps): React.JSX.Element | null {
  const [title, setTitle] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onCreate(title.trim());
    setTitle('');
    onClose();
  };

  if (!open) return null;

  return (
    <Dialog open={open} onClose={onClose} title="Create new card" className="cosmos-create-card-modal">
      <form className="cosmos-create-card-form" onSubmit={handleSubmit}>
        <label className="cosmos-create-card-label">
          <span>Title</span>
          <input
            className="cosmos-create-card-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            autoFocus
            required
          />
        </label>
        <div className="cosmos-create-card-actions">
          <button type="button" className="cosmos-create-card-btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="cosmos-create-card-btn cosmos-create-card-btn-primary" disabled={!title.trim()}>
            Create
          </button>
        </div>
      </form>
    </Dialog>
  );
}