import { API_URL } from '@/utils/http';
import axios from 'axios';

/** 동아리 API는 응답 형식이 달라 http.ts와 따로 둔다. */
const univClubHttp = axios.create({
  baseURL: `${API_URL}/univ-club`,
  timeout: 15_000
});

export default univClubHttp;
