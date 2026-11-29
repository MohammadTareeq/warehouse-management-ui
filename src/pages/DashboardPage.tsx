import RefreshOutlined from '@mui/icons-material/RefreshOutlined';
import Button from '@mui/material/Button';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { useCallback } from 'react';
import { warehouseApi } from '../api/warehouse';
import { useAuth } from '../auth/AuthContext';
import { Loading, PageHeading, ResourceError } from '../components/Common';
import { OccupancyCards } from '../components/warehouse/OccupancyCards';
import { OccupancyChart } from '../components/warehouse/OccupancyChart';
import { useResource } from '../hooks/useResource';

export function DashboardPage() {
  const { request } = useAuth();
  const loadDashboard = useCallback((signal: AbortSignal) => warehouseApi.dashboard(request, signal), [request]);
  const resource = useResource(loadDashboard);
  const dashboard = resource.data;

  return <>
    <PageHeading title="Auditor dashboard" description="Review live inventory and historical storage capacity."
      action={<Button variant="outlined" startIcon={<RefreshOutlined />} disabled={resource.pending}
        onClick={() => void resource.refresh()}>Refresh</Button>}
    />
    <div className="section-stack">
      {resource.error && <ResourceError message={resource.error} hasData={Boolean(dashboard)}
        retry={() => void resource.refresh()} />}
      {resource.pending && !dashboard && <Loading label="Loading dashboard…" />}
      {dashboard && <>
        <OccupancyCards occupancy={dashboard.occupancy} percentage />
        <OccupancyChart history={dashboard.history} timezone={dashboard.timezone} />
        <section className="surface" aria-labelledby="active-pallets-title">
          <div className="table-title">
            <Typography variant="h2" id="active-pallets-title">Current pallets</Typography>
          </div>
          {dashboard.pallets.length === 0
            ? <div className="empty-panel"><strong>No pallets in stock</strong><p>Active pallets appear here after loading.</p></div>
            : <div className="table-shell" role="region" aria-label="Current pallets table" tabIndex={0}>
              <Table size="small" aria-labelledby="active-pallets-title">
                <TableHead><TableRow>
                  <TableCell>Location</TableCell><TableCell>Pallet number</TableCell>
                  <TableCell>Product</TableCell><TableCell>Barcode</TableCell><TableCell align="right">Quantity</TableCell>
                </TableRow></TableHead>
                <TableBody>
                  {dashboard.pallets.map((pallet) => <TableRow key={pallet.id}>
                    <TableCell component="th" scope="row">{pallet.location}</TableCell>
                    <TableCell>{pallet.pallet_number}</TableCell><TableCell>{pallet.product_name}</TableCell>
                    <TableCell>{pallet.barcode}</TableCell><TableCell align="right">{pallet.quantity.toLocaleString()}</TableCell>
                  </TableRow>)}
                </TableBody>
              </Table>
            </div>}
        </section>
      </>}
    </div>
  </>;
}
