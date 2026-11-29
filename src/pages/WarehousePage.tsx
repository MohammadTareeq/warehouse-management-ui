import AddOutlined from '@mui/icons-material/AddOutlined';
import Button from '@mui/material/Button';
import { useCallback, useState } from 'react';
import { ApiError } from '../api/client';
import type { LoadInput, Pallet } from '../api/types';
import { warehouseApi } from '../api/warehouse';
import { stockRoles } from '../auth/access';
import { useAuth } from '../auth/AuthContext';
import { Loading, PageHeading, ResourceError, SuccessNotice } from '../components/Common';
import { FloorMap, LocationDetails } from '../components/warehouse/FloorMap';
import { OccupancyCards } from '../components/warehouse/OccupancyCards';
import { StockDialog } from '../components/warehouse/StockDialog';
import type { StockOperation } from '../components/warehouse/StockDialog';
import { useResource } from '../hooks/useResource';

export function WarehousePage() {
  const { state, request } = useAuth();
  const canMove = state.status === 'signed-in' && stockRoles.includes(state.user.role);
  const loadMap = useCallback((signal: AbortSignal) => warehouseApi.map(request, signal), [request]);
  const resource = useResource(loadMap, 2_000);
  const [selection, setSelection] = useState<string | null>(null);
  const [operation, setOperation] = useState<StockOperation | null>(null);
  const [notice, setNotice] = useState('');
  const available = resource.data?.locations.filter((location) => location.state === 'free') ?? [];
  const selected = resource.data?.locations.find((location) => location.code === selection);

  function showLoad(destination?: string) {
    setOperation({ type: 'load', destination });
  }

  async function move(work: () => Promise<void>) {
    try {
      await work();
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) void resource.refresh();
      throw error;
    }
    await resource.refresh();
    setOperation(null);
  }

  function load(input: LoadInput) {
    return move(async () => {
      const pallet = await warehouseApi.load(request, input);
      setSelection(pallet.location);
      setNotice('Pallet ' + pallet.pallet_number + ' loaded into ' + pallet.location + '.');
    });
  }

  function unload(pallet: Pallet) {
    return move(async () => {
      await warehouseApi.unload(request, pallet.location, pallet.id);
      setNotice('Pallet ' + pallet.pallet_number + ' unloaded from ' + pallet.location + '.');
    });
  }

  return <>
    <PageHeading title="Warehouse map" description="Inspect storage locations and current pallet placement."
      action={canMove && <Button variant="contained" startIcon={<AddOutlined />}
        disabled={available.length === 0} onClick={() => showLoad()}>Load pallet</Button>}
    />
    <div className="section-stack">
      {resource.error && <ResourceError message={resource.error} hasData={Boolean(resource.data)}
        retry={() => void resource.refresh()} />}
      {resource.pending && !resource.data && <Loading label="Loading warehouse map…" />}
      {resource.data && <>
        <OccupancyCards occupancy={resource.data.occupancy} />
        <div className="map-layout">
          <FloorMap locations={resource.data.locations} selected={selection} onSelect={setSelection}
            stale={Boolean(resource.error)} />
          <LocationDetails location={selected}
            onLoad={canMove ? showLoad : undefined}
            onUnload={canMove ? (pallet) => setOperation({ type: 'unload', pallet }) : undefined} />
        </div>
        {canMove && available.length === 0 && <p className="form-text">All storage locations are occupied.</p>}
      </>}
    </div>
    {canMove && resource.data && operation && <StockDialog
      operation={operation} available={available} onLoad={load} onUnload={unload}
      onClose={() => setOperation(null)} />}
    <SuccessNotice message={notice} clear={() => setNotice('')} />
  </>;
}
