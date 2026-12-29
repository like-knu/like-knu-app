/**
 * 운영하지 않는 날에는 메뉴 대신 '운영없음', '운영 안 함', '휴일' 같은 문구가 등록된다. 띄어쓰기를 없앤 뒤 비교한다.
 * '제육덮밥 아몬드브리즈'처럼 메뉴가 두 개뿐인 끼니도 있어 개수로는 판단하지 않는다.
 */
const CLOSED_NOTICE = /운영(없|안|하지|중단)|미운영|미제공|휴무|휴일|휴관|휴업|방학/;

export const isClosedNotice = (menus: string | null) =>
  CLOSED_NOTICE.test((menus ?? '').replace(/\s/g, ''));
