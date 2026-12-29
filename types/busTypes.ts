export interface CityBusRouteProps {
  routeId?: string;
  origin: string;
  destination: string;
  nextArrivalTime?: string | null;
}

export interface CityBusProps extends CityBusRouteProps {
  arrivalStop: string;
  departureStop: string;
  buses: BusArrivalProps[];
}

export interface BusArrivalProps {
  busNumber: string | null;
  remainingTime: string | null;
  busColor: string | null;
  arrivalAt?: string | null;
}

export interface ShuttleRouteProps {
  shuttleId: string;
  origin: string;
  destination: string;
  note: string | null;
  /** 이전 버전 서버에서는 출발 시각 목록 대신 이 문구만 온다. */
  nextDepartureTime: string | null;
  shuttleType: 'CIRCULAR_BUS' | 'SCHOOL_BUS' | null;
  /** 'MONDAY'처럼 운행하는 요일 */
  operatingDays: string[];
  /** 하루 동안 첫 정류장에서 출발하는 시각. '07:40' 형식이며 이른 순서다. */
  departureTimes: string[];
  operation: ShuttleOperationProps;
}

export interface ShuttleOperationProps {
  /** 오늘이나 다음 버스의 출발일이 운행 기간 안인지 여부 */
  isOperating: boolean;
  /** 이번 학기에 남은 버스가 있는지 여부 */
  hasNextDeparture: boolean;
  /** 운행 중이거나 마지막으로 운행한 학기. 운행 기간을 모르면 아래 값과 함께 null이다. */
  periodName: string | null;
  startDate: string | null;
  endDate: string | null;
  nextStartDate: string | null;
}

export interface ShuttleBusProps {
  shuttleBusId: string;
  busName: string;
  times: ShuttleTimeProps[];
}

export interface ShuttleTimeProps {
  arrivalStop: string;
  arrivalTime: string;
}
