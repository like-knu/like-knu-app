import SegmentedSetting from '@/app/more/components/SegmentedSetting';
import { useCampus } from '@/common/contexts/CampusContext';
import { Campuses, campusName } from '@/constants/campus';
import { campusColors } from '@/constants/colors';

const CampusSetting = () => {
  const { campus: selectedCampus, changeCampus } = useCampus();

  return (
    <SegmentedSetting
      options={Object.values(Campuses).map((campus) => ({
        value: campus,
        label: campusName[campus].name,
        selectedColor: campusColors[campus]
      }))}
      selected={selectedCampus}
      onSelect={changeCampus}
    />
  );
};

export default CampusSetting;
