export interface ClubSummary {
  id: number;
  name: string;
  campus: string;
  category: string;
  tag: string;
  updatedAt: string;
}

/** 서버는 회장단 번호와 모집 정보도 보내지만 오래된 내용이라 쓰지 않는다. */
export interface ClubDetails extends ClubSummary {
  introduction: string;
  logoImageUrl?: string;
  /** 계정 이름이거나 전체 주소 */
  instagram?: string;
  youtubeUrl?: string;
  homepageUrl?: string;
}
