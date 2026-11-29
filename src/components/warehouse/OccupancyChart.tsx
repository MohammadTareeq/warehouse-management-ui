import Typography from '@mui/material/Typography';
import type { OccupancyDay } from '../../api/types';

const dateLabel = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', timeZone: 'UTC' });

export function OccupancyChart({ history, timezone }: { history: OccupancyDay[]; timezone: string }) {
  const capacity = history[0]?.capacity ?? 24;
  return <section className="surface padded" aria-labelledby="history-title">
    <div className="section-heading">
      <div>
        <Typography variant="h2" id="history-title">Seven-day occupancy</Typography>
        <p>Closing counts for the seven completed days · {timezone}</p>
      </div>
    </div>
    {history.length === 0 ? <p className="form-text">No historical occupancy is available.</p> :
      <figure className="history-chart" aria-labelledby="history-title">
        <div className="chart-area">
          <div className="chart-axis" aria-hidden="true">
            {[capacity, capacity * 0.75, capacity / 2, capacity * 0.25, 0].map((value) =>
              <span key={value}>{value}</span>)}
          </div>
          <ol className="chart-bars">
            {history.map(({ date, occupied, free, capacity: dayCapacity }) => {
              const label = dateLabel.format(new Date(date + 'T00:00:00Z'));
              return <li className="chart-day" key={date}
                aria-label={label + ', ' + occupied + ' occupied, ' + free + ' free'}
                title={label + ' · ' + occupied + ' occupied · ' + free + ' free'}>
                <div className="chart-column" aria-hidden="true">
                  <div className="chart-bar">
                    <span className="bar-free" style={{ flex: free / dayCapacity }} />
                    <span className="bar-occupied" style={{ flex: occupied / dayCapacity }} />
                  </div>
                </div>
                <span className="chart-date" aria-hidden="true">{label}</span>
                <span className="chart-count" aria-hidden="true">{occupied} / {dayCapacity}</span>
              </li>;
            })}
          </ol>
        </div>
        <figcaption>
          <ul className="legend">
            <li><span aria-hidden="true" className="legend-swatch swatch-chart-occupied" />Occupied</li>
            <li><span aria-hidden="true" className="legend-swatch swatch-chart-free" />Free capacity</li>
          </ul>
        </figcaption>
      </figure>}
  </section>;
}
