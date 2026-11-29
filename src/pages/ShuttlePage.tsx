import BatteryChargingFullOutlined from '@mui/icons-material/BatteryChargingFullOutlined';
import RefreshOutlined from '@mui/icons-material/RefreshOutlined';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import LinearProgress from '@mui/material/LinearProgress';
import Typography from '@mui/material/Typography';
import { useCallback } from 'react';
import { warehouseApi } from '../api/warehouse';
import { useAuth } from '../auth/AuthContext';
import { Loading, PageHeading, ResourceError } from '../components/Common';
import { useResource } from '../hooks/useResource';

const statuses = {
  idle: { label: 'Idle', color: 'success' },
  busy: { label: 'Busy', color: 'warning' },
  offline: { label: 'Offline', color: 'error' },
} as const;

export function ShuttlePage() {
  const { request } = useAuth();
  const getShuttle = useCallback((signal: AbortSignal) => warehouseApi.shuttle(request, signal), [request]);
  const resource = useResource(getShuttle);
  const shuttle = resource.data;

  return <>
    <PageHeading title="Shuttle status" description="View the warehouse shuttle’s operational status and battery level."
      action={<Button variant="outlined" startIcon={<RefreshOutlined />} disabled={resource.pending}
        onClick={() => void resource.refresh()}>Refresh</Button>}
    />
    <div className="section-stack">
      {resource.error && <ResourceError message={resource.error} hasData={Boolean(shuttle)}
        retry={() => void resource.refresh()} />}
      {resource.pending && !shuttle && <Loading label="Loading shuttle status…" />}
      {shuttle && <div className="shuttle-grid">
        <section className="surface padded">
          <div className="section-heading">
            <Typography variant="h2">Shuttle</Typography>
            <Chip label={statuses[shuttle.status].label} color={statuses[shuttle.status].color} size="small" variant="outlined" />
          </div>
          <p className="shuttle-id">{shuttle.identifier}</p>
          <p className="form-text">Shuttle identifier</p>
        </section>
        <section className="surface padded">
          <div className="section-heading">
            <Typography variant="h2">Battery level</Typography>
            <BatteryChargingFullOutlined color="primary" aria-hidden="true" />
          </div>
          <strong className="battery-value">{shuttle.battery_percentage}%</strong>
          <LinearProgress variant="determinate" value={shuttle.battery_percentage}
            color={shuttle.battery_percentage < 20 ? 'warning' : 'primary'} aria-label="Battery level"
            sx={{ height: 9, borderRadius: 5, mt: 1.5 }} />
        </section>
      </div>}
    </div>
  </>;
}
