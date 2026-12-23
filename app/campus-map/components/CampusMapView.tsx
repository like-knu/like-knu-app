import MarkerOverlay from '@/app/campus-map/components/MarkerOverlay';
import { PLACE_FILTERS, PlaceFilter } from '@/constants/placeFilters';
import { Campuses } from '@/constants/campus';
import { Place } from '@/types/campusMapTypes';
import { NaverMapView, NaverMapViewRef } from '@mj-studio/react-native-naver-map';
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const CAMPUS_CAMERA = {
  [Campuses.SINGWAN]: { latitude: 36.469096, longitude: 127.140598, zoom: 15 },
  [Campuses.CHEONAN]: { latitude: 36.8511, longitude: 127.1508, zoom: 15.8 },
  [Campuses.YESAN]: { latitude: 36.6693, longitude: 126.8612, zoom: 15 }
};

interface CampusMapViewProps {
  campus: Campuses;
  places: Place[];
  filter: PlaceFilter | null;
  selectedPlace: Place | null;
  onSelectPlace: (place: Place | null) => void;
}

const CampusMapView = ({ campus, places, filter, selectedPlace, onSelectPlace }: CampusMapViewProps) => {
  const { bottom } = useSafeAreaInsets();
  const mapRef = useRef<NaverMapViewRef>(null);
  const mountedRef = useRef(false);

  useEffect(() => {
    // 처음 위치는 initialCamera가 잡는다.
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    if (!selectedPlace) {
      mapRef.current?.animateCameraTo(CAMPUS_CAMERA[campus]);
    }
  }, [campus, filter]);

  useEffect(() => {
    if (!selectedPlace) return;
    // 아래쪽 카드에 가리지 않게 화면 위쪽에 맞춘다.
    mapRef.current?.animateCameraTo({
      latitude: selectedPlace.latitude,
      longitude: selectedPlace.longitude,
      zoom: 17,
      pivot: { x: 0.5, y: 0.3 }
    });
  }, [selectedPlace]);

  return (
    <NaverMapView
      ref={mapRef}
      style={{ flex: 1 }}
      initialCamera={CAMPUS_CAMERA[campus]}
      minZoom={13}
      isShowZoomControls={false}
      // Android에서는 지도가 내비게이션 바 뒤까지 그려져 네이버 로고와 축척이 가려진다.
      mapPadding={Platform.OS === 'android' ? { bottom } : undefined}
      onTapMap={() => onSelectPlace(null)}
    >
      {places.map(place => (
        <MarkerOverlay
          key={`${place.id}-${filter}`}
          place={place}
          icon={filter ? PLACE_FILTERS[filter].icon : place.type}
          selected={place.id === selectedPlace?.id}
          onPress={onSelectPlace}
        />
      ))}
    </NaverMapView>
  );
};

export default CampusMapView;
