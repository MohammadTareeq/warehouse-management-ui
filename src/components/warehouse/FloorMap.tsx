import AddOutlined from '@mui/icons-material/AddOutlined';
import Inventory2Outlined from '@mui/icons-material/Inventory2Outlined';
import LocationOnOutlined from '@mui/icons-material/LocationOnOutlined';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import { Fragment } from 'react';
import type { Location, Pallet } from '../../api/types';

const states = { free: 'Free', occupied: 'Occupied', transfer: 'Transfer' };
const columns = ['A', 'B', 'C', 'D', 'E'];
const rows = [1, 2, 3, 4, 5];

export function FloorMap({ locations, selected, onSelect, stale }: {
  locations: Location[]; selected: string | null; onSelect: (code: string) => void; stale: boolean;
}) {
  const cells = new Map(locations.map((location) => [location.code, location]));
  return <section className="surface padded" aria-labelledby="floor-title">
    <div className="section-heading">
      <div>
        <Typography variant="h2" id="floor-title">Floor layout</Typography>
        <p>Select a cell to inspect it.</p>
      </div>
      <span className={'map-status' + (stale ? ' paused' : '')}>
        <span aria-hidden="true" className={'connection-dot' + (stale ? '' : ' online')} />
        {stale ? 'Updates delayed' : 'Live updates'}
      </span>
    </div>
    <div className="warehouse-floor" role="group" aria-label="Warehouse floor">
      <span aria-hidden="true" />
      {columns.map((column) => <span className="axis-label" key={column} aria-hidden="true">{column}</span>)}
      {rows.map((row) => <Fragment key={row}>
        <span className="axis-label" aria-hidden="true">{row}</span>
        {columns.map((column) => {
          const code = column + row;
          const location = cells.get(code);
          if (!location) return <span key={code} />;
          const stateLabel = states[location.state];
          return <button
            key={code}
            type="button"
            className={'floor-cell ' + location.state}
            aria-label={code + ' ' + stateLabel}
            aria-pressed={selected === code}
            onClick={() => onSelect(code)}
          >
            <strong>{code}</strong>
            <span className="cell-state">{stateLabel}</span>
          </button>;
        })}
      </Fragment>)}
    </div>
    <ul className="legend" aria-label="Location legend">
      <li><span aria-hidden="true" className="legend-swatch swatch-free" />Free storage</li>
      <li><span aria-hidden="true" className="legend-swatch swatch-occupied" />Occupied storage</li>
      <li><span aria-hidden="true" className="legend-swatch swatch-transfer" />Transfer point</li>
    </ul>
  </section>;
}

export function LocationDetails({ location, onLoad, onUnload }: {
  location: Location | undefined;
  onLoad?: (code: string) => void;
  onUnload?: (pallet: Pallet) => void;
}) {
  const pallet = location?.pallet;
  return <section className="surface padded" aria-labelledby="location-details-title">
    <Typography variant="h2" id="location-details-title">Location details</Typography>
    {!location ? <div className="empty-panel">
      <span className="empty-icon"><LocationOnOutlined aria-hidden="true" /></span>
      <strong>No location selected</strong>
      <p>Select a cell on the map to see its details.</p>
    </div> : <>
      <div className="section-heading" style={{ marginTop: 16 }}>
        <strong>{location.code}</strong>
        <Chip
          size="small" label={states[location.state]}
          color={location.state === 'occupied' ? 'error' : location.state === 'free' ? 'success' : 'primary'}
          variant="outlined"
        />
      </div>
      {pallet ? <>
        <dl className="detail-list">
          <dt>Pallet number</dt><dd>{pallet.pallet_number}</dd>
          <dt>Barcode</dt><dd>{pallet.barcode}</dd>
          <dt>Product name</dt><dd>{pallet.product_name}</dd>
          <dt>Quantity</dt><dd>{pallet.quantity.toLocaleString()}</dd>
          <dt>Location</dt><dd>{pallet.location}</dd>
        </dl>
        {onUnload && <div className="detail-action"><Button
          variant="outlined" color="error" startIcon={<Inventory2Outlined />}
          onClick={() => onUnload(pallet)}
        >Unload pallet</Button></div>}
      </> : <>
        <p className="form-text" style={{ marginTop: 12 }}>{location.kind === 'transfer'
          ? 'Pallets enter and leave the warehouse here.'
          : 'This storage location is available.'}</p>
        {location.state === 'free' && onLoad && <div className="detail-action"><Button
          variant="outlined" startIcon={<AddOutlined />} onClick={() => onLoad(location.code)}
        >Load here</Button></div>}
      </>}
    </>}
  </section>;
}
