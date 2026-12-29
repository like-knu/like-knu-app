export enum BusType {
  SHUTTLE = 'shuttle-bus',
  CITY = 'city-bus'
}

export const busTypes = [
  { value: BusType.SHUTTLE, name: '셔틀버스' },
  { value: BusType.CITY, name: '시내버스' }
];

export enum RouteType {
  OUTGOING = 'outgoing',
  INCOMING = 'incoming'
}

export const routeTypes = [
  { value: RouteType.OUTGOING, name: '학교에서 출발' },
  { value: RouteType.INCOMING, name: '학교에 도착' }
];
