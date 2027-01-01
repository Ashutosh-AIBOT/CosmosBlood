import React from 'react';

export interface AccountTypeSelectProps {
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}

const ACCOUNT_TYPES: readonly { value: string; label: string }[] = [
  { value: 'user', label: 'User (L8)' },
  { value: 'scope:L1', label: 'The Void (L1)' },
  { value: 'scope:L2', label: 'Void 01 (L2)' },
  { value: 'scope:L3', label: 'Galaxy (L3)' },
  { value: 'scope:L4', label: 'Spiral Arm (L4)' },
  { value: 'scope:L5', label: 'Star System (L5)' },
  { value: 'scope:L6', label: 'Planet / Earth (L6)' },
  { value: 'scope:L7', label: 'Place (L7)' },
  { value: 'scope:L9', label: 'Company (L9)' },
];

export function AccountTypeSelect({ value, disabled = false, onChange }: AccountTypeSelectProps): JSX.Element {
  return (
    <label className="cosmos-auth-label">
      <span>Account type</span>
      <select
        name="accountType"
        aria-label="Account type"
        disabled={disabled}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {ACCOUNT_TYPES.map((t) => (
          <option key={t.value} value={t.value}>
            {t.label}
          </option>
        ))}
      </select>
    </label>
  );
}