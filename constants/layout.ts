import { ViewStyle } from 'react-native';

/** 펼친 폴더블이나 태블릿처럼 넓은 화면에서 내용이 양 끝으로 벌어지지 않게 가운데로 모은다. */
export const contentWidth: ViewStyle = {
  width: '100%',
  maxWidth: 640,
  alignSelf: 'center'
};
