import { Campuses } from '@/constants/campus';

export type WebsiteCategory = 'academic' | 'support' | 'college';

export interface WebsiteNotice {
  title: string;
  items: { label: string; detail: string }[];
  description: string;
  campusKiosk?: Record<Campuses, string>;
}

export interface WebsiteItem {
  id: string;
  title: string;
  description: string;
  url?: string;
  notice?: WebsiteNotice;
  category: WebsiteCategory;
  campus?: Campuses;
  keywords: string[];
}

export const WEBSITE_CATEGORIES: { key: WebsiteCategory; title: string }[] = [
  { key: 'academic', title: '학사 · 학습' },
  { key: 'support', title: '학생지원 · 생활' },
  { key: 'college', title: '단과대학' }
];

export const KNU_WEBSITES: WebsiteItem[] = [
  {
    id: 'portal',
    title: '포털 (통합정보시스템)',
    description: '학적 · 성적 조회 · 등록 · 장학 · 외박 신청',
    url: 'https://portal.kongju.ac.kr',
    category: 'academic',
    keywords: ['포털', '통합정보', '성적', '휴학', '복학', '등록금', '장학', '외박']
  },
  {
    id: 'lms',
    title: '스마트학습관리시스템 (LMS)',
    description: '강의 자료 · 과제 제출 · 온라인 수업',
    url: 'https://knulms.kongju.ac.kr',
    category: 'academic',
    keywords: ['lms', '이러닝', '사이버강의', '과제', '출석', '원격수업']
  },
  {
    id: 'sugang',
    title: '수강신청 시스템',
    description: '장바구니 · 수강신청 · 개설강좌 조회',
    url: 'https://sugang.kongju.ac.kr',
    category: 'academic',
    keywords: ['수강신청', '장바구니', '강의계획서', '시간표']
  },
  {
    id: 'library',
    title: '도서관',
    description: '도서 검색 · 대출 연장 · 열람실 좌석 예약',
    url: 'https://library.kongju.ac.kr',
    category: 'academic',
    keywords: ['도서관', '열람실', '좌석', '대출', '논문']
  },
  {
    id: 'main',
    title: '국립공주대학교 대표 홈페이지',
    description: '학교 안내 · 학사 및 일반 공지사항',
    url: 'https://www.kongju.ac.kr',
    category: 'academic',
    keywords: ['공주대', '국립공주대', '홈페이지', '학사공지', '학생소식']
  },
  {
    id: 'valueup',
    title: '비교과 통합관리시스템 (VALUE UP)',
    description: '비교과 프로그램 신청 · 이수 내역 조회',
    url: 'https://extra.kongju.ac.kr',
    category: 'support',
    keywords: ['밸류업', 'valueup', '비교과', '마일리지', '장학금']
  },
  {
    id: 'dormitory',
    title: '학생생활관 (기숙사)',
    description: '모집 공지 · 입퇴사 및 생활 안내',
    url: 'https://dormi.kongju.ac.kr',
    category: 'support',
    keywords: ['기숙사', '생활관', '입사', '퇴사', '상벌점', '드림하우스', '비전하우스']
  },
  {
    id: 'job',
    title: '진로취업지원실',
    description: '채용 정보 · 진로 상담 · 취업 프로그램',
    url: 'https://job.kongju.ac.kr',
    category: 'support',
    keywords: ['취업', '진로', '채용', '인턴', '현장실습', '잡카페']
  },
  {
    id: 'certpia',
    title: '증명서 발급 안내',
    description: '재학 · 성적 · 졸업증명서 발급 방법 안내',
    category: 'support',
    notice: {
      title: '증명서 발급 안내',
      description: '인터넷 증명발급 사이트는 PC 전용이라 모바일 브라우저에서는 이용할 수 없어요.',
      items: [
        {
          label: '모바일 발급 (유료)',
          detail: '써트피아(Certpia) 앱에서 전자증명서(PDF) 발급'
        },
        {
          label: 'PC 출력 (무료)',
          detail: 'kongju.certpia.com 접속 후 프린터 출력'
        }
      ],
      campusKiosk: {
        [Campuses.SINGWAN]: '대학본부 2층, 웅비학생회관 1층',
        [Campuses.CHEONAN]: '제9공학관 1층',
        [Campuses.YESAN]: '대학본부(본관) 1층 행정실'
      }
    },
    keywords: ['증명서', '재학증명서', '성적증명서', '졸업증명서', '발급', '무인발급기', '써트피아']
  },
  {
    id: 'webmail',
    title: '학생메일 (Office 365)',
    description: '@smail.kongju.ac.kr 메일 · Office 365 이용',
    url: 'https://outlook.office.com',
    category: 'support',
    keywords: ['학생메일', '웹메일', '메일', 'smail', '오피스', 'office', '아웃룩']
  },
  {
    id: 'college-sabum',
    title: '사범대학',
    description: '교육계열 학과 안내 및 공지',
    url: 'https://sabum.kongju.ac.kr',
    category: 'college',
    campus: Campuses.SINGWAN,
    keywords: ['사범대', '사대', '교직', '신관']
  },
  {
    id: 'college-insa',
    title: '인문사회과학대학',
    description: '인문 · 사회 · 경상계열 학과 안내 및 공지',
    url: 'https://insa.kongju.ac.kr',
    category: 'college',
    campus: Campuses.SINGWAN,
    keywords: ['인사대', '인문사회', '경영', '경제', '행정', '신관']
  },
  {
    id: 'college-natural',
    title: '자연과학대학',
    description: '기초과학계열 학과 안내 및 공지',
    url: 'https://natural.kongju.ac.kr',
    category: 'college',
    campus: Campuses.SINGWAN,
    keywords: ['자과대', '자연대', '자연과학', '신관']
  },
  {
    id: 'college-cnh',
    title: '간호보건대학',
    description: '간호 · 보건 · 의료계열 학과 안내 및 공지',
    url: 'https://cnh.kongju.ac.kr',
    category: 'college',
    campus: Campuses.SINGWAN,
    keywords: ['간호대', '간호보건', '보건', '응급구조', '의료정보', '신관']
  },
  {
    id: 'college-art',
    title: '예술대학',
    description: '디자인 · 만화 · 영상 · 무용계열 학과 안내 및 공지',
    url: 'https://art.kongju.ac.kr',
    category: 'college',
    campus: Campuses.SINGWAN,
    keywords: ['예대', '예술대', '게임디자인', '가구리빙', '만화애니', '신관']
  },
  {
    id: 'college-engineering',
    title: '공과대학',
    description: '공학계열 학부 · 학과 안내 및 공지',
    url: 'https://brain.kongju.ac.kr',
    category: 'college',
    campus: Campuses.CHEONAN,
    keywords: ['공대', '천안공대', '컴퓨터공학', '소프트웨어', '전기', '기계', '화학공학', '천안']
  },
  {
    id: 'college-industrial',
    title: '산업과학대학',
    description: '농생명 · 식품 · 동물자원계열 학과 안내 및 공지',
    url: 'https://indu.kongju.ac.kr',
    category: 'college',
    campus: Campuses.YESAN,
    keywords: ['산과대', '산업과학', '식품', '동물', '원예', '산림', '예산']
  }
];
