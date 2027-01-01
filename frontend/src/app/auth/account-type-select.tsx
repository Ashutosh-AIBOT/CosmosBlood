import React from 'react';

export interface AccountTypeSelectProps {
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}

const ACCOUNT_GROUPS: readonly { group: string; items: readonly { value: string; label: string }[] }[] = [
  {
    group: 'Personal',
    items: [
      { value: 'user', label: 'User (Earthly Identity) · L8' },
    ],
  },
  {
    group: 'System',
    items: [
      { value: 'absolute', label: 'Absolute' },
    ],
  },
  {
    group: 'Void',
    items: [
      { value: 'scope:L1', label: 'The Void (L1)' },
      { value: 'scope:L2:v1', label: 'Void 01 (L2)' },
      { value: 'scope:L2:v2', label: 'Void 02 (L2)' },
      { value: 'scope:L2:v3', label: 'Void 03 (L2)' },
    ],
  },
  {
    group: 'Cosmos',
    items: [
      { value: 'scope:L3', label: 'Galaxy (L3)' },
      { value: 'scope:L4', label: 'Spiral Arm (L4)' },
      { value: 'scope:L5', label: 'Star System (L5)' },
      { value: 'scope:L6:earth', label: 'Planet / Earth (L6)' },
      { value: 'scope:L7', label: 'Place (L7)' },
    ],
  },
  {
    group: 'Organizations',
    items: [
      { value: 'scope:L9', label: 'Company (L9)' },
    ],
  },
];

export function AccountTypeSelect({ value, disabled = false, onChange }: AccountTypeSelectProps): React.JSX.Element {
  return (
    <label className="cosmos-auth-label">
      <span>Account type</span>
      <select
        name="accountType"
        aria-label="Account type"
        className="cosmos-auth-select"
        disabled={disabled}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {ACCOUNT_GROUPS.map((g) => (
          <optgroup key={g.group} label={g.group}>
            {g.items.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  );
}