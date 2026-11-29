export type Role = 'admin' | 'auditor' | 'technician';
export type AssignableRole = Exclude<Role, 'admin'>;

export interface Account {
  id: number;
  username: string;
  role: Role | null;
  is_active: boolean;
}

export interface SignedInUser extends Account {
  role: Role;
}

export interface Credentials {
  username: string;
  password: string;
}

export interface LoginResult {
  user: SignedInUser;
  csrf_token: string;
}

export interface Pallet {
  id: number;
  pallet_number: string;
  barcode: string;
  product_name: string;
  quantity: number;
  location: string;
}

export interface Location {
  code: string;
  kind: 'storage' | 'transfer';
  state: 'free' | 'occupied' | 'transfer';
  pallet: Pallet | null;
}

export interface Occupancy {
  capacity: number;
  occupied: number;
  free: number;
}

export interface WarehouseMap {
  locations: Location[];
  occupancy: Occupancy;
}

export interface OccupancyDay extends Occupancy {
  date: string;
}

export interface WarehouseDashboard {
  occupancy: Occupancy;
  timezone: string;
  history: OccupancyDay[];
  pallets: Pallet[];
}

export interface Shuttle {
  identifier: string;
  status: 'idle' | 'busy' | 'offline';
  battery_percentage: number;
}

export interface LoadInput {
  pallet_number: string;
  barcode: string;
  product_name: string;
  quantity: number;
  destination: string;
}

export interface NewAccount extends Credentials {
  role: AssignableRole;
}
