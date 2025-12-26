
export enum AppView {
  MAP = 'MAP',
  TRIPS = 'TRIPS',
  PROFILE = 'PROFILE',
  EDITOR = 'EDITOR'
}

export interface Waypoint {
  id: string;
  name: string;
  lat: number;
  lng: number;
  type: 'stop' | 'station' | 'terminal';
}

export interface Trip {
  id: string;
  date: string;
  route: string;
  cost: number;
  distance: string;
  status: 'completed' | 'ongoing' | 'cancelled';
}

export interface UserProfile {
  name: string;
  email: string;
  phone: string;
  emergencyContact: string;
}

export interface MapData {
  center: [number, number];
  zoom: number;
  waypoints: Waypoint[];
}
