import { Campuses } from '@/constants/campus';
import {
  WEBSITE_CATEGORIES,
  WebsiteCategory,
  WebsiteItem,
  WebsiteNotice
} from '@/constants/websites';
import http, { extractBodyFromResponse } from '@/utils/http';
import useSWR from 'swr';

interface WebsiteResponseDto {
  id: string;
  title: string;
  description: string;
  url?: string | null;
  notice?: WebsiteNotice | null;
  category: string;
  campus?: string | null;
  keywords?: string[] | null;
}

const VALID_CATEGORIES = new Set<string>(WEBSITE_CATEGORIES.map((category) => category.key));
const VALID_CAMPUSES = new Set<string>(Object.values(Campuses));

const normalizeWebsite = (dto: WebsiteResponseDto): WebsiteItem | null => {
  if (!dto.id || !dto.title || !VALID_CATEGORIES.has(dto.category)) {
    return null;
  }

  return {
    id: dto.id,
    title: dto.title,
    description: dto.description ?? '',
    url: dto.url ?? undefined,
    notice: dto.notice ?? undefined,
    category: dto.category as WebsiteCategory,
    campus: dto.campus && VALID_CAMPUSES.has(dto.campus) ? (dto.campus as Campuses) : undefined,
    keywords: Array.isArray(dto.keywords) ? dto.keywords : []
  };
};

export const useWebsites = () => {
  const fetchWebsites = async (uri: string): Promise<WebsiteItem[]> => {
    const response = await http.get<WebsiteResponseDto[]>(uri);
    const body = extractBodyFromResponse<WebsiteResponseDto[]>(response) ?? [];
    return body
      .map(normalizeWebsite)
      .filter((item): item is WebsiteItem => item !== null);
  };

  return useSWR('/api/websites', fetchWebsites);
};
