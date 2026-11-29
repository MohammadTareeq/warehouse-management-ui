import GridViewOutlined from '@mui/icons-material/GridViewOutlined';
import Inventory2Outlined from '@mui/icons-material/Inventory2Outlined';
import PieChartOutline from '@mui/icons-material/PieChartOutline';
import CheckBoxOutlineBlank from '@mui/icons-material/CheckBoxOutlineBlank';
import type { Occupancy } from '../../api/types';

export function OccupancyCards({ occupancy, percentage = false }: {
  occupancy: Occupancy; percentage?: boolean;
}) {
  const metrics = [
    { label: 'Occupied locations', value: occupancy.occupied, icon: Inventory2Outlined, tone: 'occupied' },
    { label: 'Free locations', value: occupancy.free, icon: CheckBoxOutlineBlank, tone: 'free' },
    { label: 'Storage capacity', value: occupancy.capacity, icon: GridViewOutlined, tone: 'capacity' },
  ];
  if (percentage) metrics.push({
    label: 'Occupancy',
    value: Math.round(occupancy.occupied * 100 / occupancy.capacity),
    icon: PieChartOutline,
    tone: 'percentage',
  });
  return <section className={'metric-grid' + (percentage ? ' metric-four' : '')} aria-label="Current occupancy">
    {metrics.map(({ label, value, tone, icon: Icon }) => <div key={label} className="surface metric-card">
      <span className={'metric-icon ' + tone}><Icon fontSize="small" aria-hidden="true" /></span>
      <div>
        <strong className="metric-value">{value}{tone === 'percentage' ? '%' : ''}</strong>
        <span className="metric-label">{label}</span>
      </div>
    </div>)}
  </section>;
}
