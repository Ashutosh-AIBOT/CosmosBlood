import React from 'react';
import { Dialog } from '../../ui/primitives/Dialog.tsx';

interface DeleteCardModalProps {
  open: boolean;
  cardTitle: string;
  onClose: () => void;
  onDelete: () => void;
}

export function DeleteCardModal({ open, cardTitle, onClose, onDelete }: DeleteCardModalProps): React.JSX.Element | null {
  if (!open) return null;

  return (
    <Dialog open={open} onClose={onClose} title="Delete card" className="cosmos-delete-card-modal">
      <p className="cosmos-delete-card-message">
        Delete "{cardTitle}"? This cannot be undone.
      </p>
      <div className="cosmos-delete-card-actions">
        <button type="button" className="cosmos-delete-card-btn" onClick={onClose}>
          Cancel
        </button>
        <button type="button" className="cosmos-delete-card-btn cosmos-delete-card-btn-danger" onClick={onDelete}>
          Delete
        </button>
      </div>
    </Dialog>
  );
}