import type { ApiRequest } from './client';
import type {
  Account, AssignableRole, LoadInput, NewAccount, Pallet, Shuttle, WarehouseDashboard, WarehouseMap,
} from './types';

export const warehouseApi = {
  map: (request: ApiRequest, signal: AbortSignal) =>
    request<WarehouseMap>('/warehouse/map/', { signal }),
  load: (request: ApiRequest, body: LoadInput) =>
    request<Pallet>('/warehouse/load/', { method: 'POST', body }),
  unload: (request: ApiRequest, location: string, palletId: number) =>
    request<void>('/warehouse/unload/', { method: 'POST', body: { location, pallet_id: palletId } }),
  shuttle: (request: ApiRequest, signal: AbortSignal) =>
    request<Shuttle>('/warehouse/shuttle/', { signal }),
  dashboard: (request: ApiRequest, signal: AbortSignal) =>
    request<WarehouseDashboard>('/warehouse/dashboard/', { signal }),
};

export const usersApi = {
  list: (request: ApiRequest, signal: AbortSignal) => request<Account[]>('/users/', { signal }),
  create: (request: ApiRequest, body: NewAccount) =>
    request<Account>('/users/', { method: 'POST', body }),
  changeRole: (request: ApiRequest, id: number, role: AssignableRole) =>
    request<Account>('/users/' + id + '/role/', { method: 'PATCH', body: { role } }),
  resetPassword: (request: ApiRequest, id: number, password: string) =>
    request<void>('/users/' + id + '/password/', { method: 'POST', body: { password } }),
  deactivate: (request: ApiRequest, id: number) =>
    request<Account>('/users/' + id + '/deactivate/', { method: 'POST' }),
};
