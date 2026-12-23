export interface ShuttleRouteProps {
  shuttleId: string;
  origin: string;
  destination: string;
  note: string | null;
  nextDepartureTime: string;
}

export interface ShuttleBusProps {
  shuttleBusId: string;
  busName: string;
  isRunning: boolean;
  times: ShuttleTimeProps[];
}

export interface ShuttleTimeProps {
  arrivalStop: string;
  arrivalTime: string;
}
