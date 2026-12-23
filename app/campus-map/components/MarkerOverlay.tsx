import MarkerIcon from '@/app/campus-map/components/MarkerIcon';
import colors from '@/constants/colors';
import { Place, PlaceTypes } from '@/types/campusMapTypes';
import { NaverMapMarkerOverlay } from '@mj-studio/react-native-naver-map';

interface MarkerOverlayProps {
  place: Place;
  icon: PlaceTypes;
  selected: boolean;
  onPress: (place: Place) => void;
}

const MarkerOverlay = ({ place, icon, selected, onPress }: MarkerOverlayProps) => {
  const size = selected ? 48 : 36;

  return (
    <NaverMapMarkerOverlay
      latitude={place.latitude}
      longitude={place.longitude}
      width={size}
      height={size}
      minZoom={14}
      zIndex={selected ? 1 : 0}
      isHideCollidedSymbols
      isHideCollidedCaptions={selected}
      onTap={() => onPress(place)}
      caption={{
        text: place.name,
        textSize: selected ? 15 : 12,
        color: colors.light.contrast,
        minZoom: selected ? 14 : 16,
        offset: -1,
        haloColor: colors.light.container
      }}
    >
      <MarkerIcon campus={place.campus} type={icon} size={size} />
    </NaverMapMarkerOverlay>
  );
};

export default MarkerOverlay;
