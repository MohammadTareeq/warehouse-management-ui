import TextField from '@mui/material/TextField';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { ApiError } from '../../api/client';
import type { LoadInput, Location, Pallet } from '../../api/types';
import { useAction } from '../../hooks/useAction';
import { ActionDialog, SelectField } from '../FormControls';

export type StockOperation = { type: 'load'; destination?: string } | { type: 'unload'; pallet: Pallet };

const textFields = [
  { name: 'pallet_number', label: 'Pallet number', maxLength: 64 },
  { name: 'barcode', label: 'Barcode', maxLength: 128 },
  { name: 'product_name', label: 'Product name', maxLength: 200 },
] as const;

export function StockDialog({ operation, available, onLoad, onUnload, onClose }: {
  operation: StockOperation;
  available: Location[];
  onLoad: (input: LoadInput) => Promise<void>;
  onUnload: (pallet: Pallet) => Promise<void>;
  onClose: () => void;
}) {
  const action = useAction();
  const [fields, setFields] = useState({
    pallet_number: '', barcode: '', product_name: '', quantity: '',
    destination: operation.type === 'load' ? operation.destination ?? '' : '',
  });
  const destinationAvailable = available.some(({ code }) => code === fields.destination);

  function update(name: keyof typeof fields, value: string) {
    setFields((current) => ({ ...current, [name]: value }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void action.run(async () => {
      if (operation.type === 'unload') {
        await onUnload(operation.pallet);
        return;
      }
      const errors: Record<string, string> = {};
      for (const { name, label } of textFields) {
        if (!fields[name].trim()) errors[name] = label + ' is required.';
      }
      const quantity = Number(fields.quantity);
      if (!/^\d+$/.test(fields.quantity) || quantity < 1 || quantity > 2_147_483_647) {
        errors.quantity = 'Enter a whole number between 1 and 2,147,483,647.';
      }
      if (!destinationAvailable) errors.destination = 'Choose an available storage location.';
      if (Object.keys(errors).length) throw new ApiError('Review the highlighted fields.', 400, errors);
      await onLoad({
        pallet_number: fields.pallet_number.trim(), barcode: fields.barcode.trim(),
        product_name: fields.product_name.trim(), quantity, destination: fields.destination,
      });
    });
  }

  if (operation.type === 'unload') return <ActionDialog
    title="Unload pallet" action="Unload pallet" danger pending={action.pending} error={action.error}
    onClose={onClose} onSubmit={submit}
  >
    <p className="form-text">Return <strong>{operation.pallet.pallet_number}</strong> from{' '}
      <strong>{operation.pallet.location}</strong> to A1 and remove it from warehouse stock?</p>
  </ActionDialog>;

  return <ActionDialog title="Load pallet" action="Load pallet" pending={action.pending}
    error={action.error} onClose={onClose} onSubmit={submit}>
    {textFields.map(({ name, label, maxLength }) => <TextField
      key={name} label={label} autoFocus={name === 'pallet_number'} required
      value={fields[name]} onChange={(event) => update(name, event.target.value)}
      error={Boolean(action.fields[name])} helperText={action.fields[name]}
      slotProps={{ htmlInput: { maxLength } }}
    />)}
    <TextField
      label="Quantity" required value={fields.quantity} onChange={(event) => update('quantity', event.target.value)}
      error={Boolean(action.fields.quantity)} helperText={action.fields.quantity}
      slotProps={{ htmlInput: { inputMode: 'numeric' } }}
    />
    <SelectField
      label="Destination storage location" required value={destinationAvailable ? fields.destination : ''}
      onChange={(event) => update('destination', event.target.value)}
      error={Boolean(action.fields.destination || (fields.destination && !destinationAvailable))}
      helperText={action.fields.destination || (fields.destination && !destinationAvailable
        ? 'This location is no longer available. Choose another.' : undefined)}
    >
      <option value="">Choose a free location</option>
      {available.map(({ code }) => <option value={code} key={code}>{code}</option>)}
    </SelectField>
  </ActionDialog>;
}
