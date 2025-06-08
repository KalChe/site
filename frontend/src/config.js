const PRODUCTION_API = 'https://neuralgraph-backend.kcherukuri.workers.dev';
const LOCAL_API = 'http://127.0.0.1:8787';

// only a production build talks to the live worker by default
const fallback = import.meta.env.PROD ? PRODUCTION_API : LOCAL_API;
const API_BASE_URL = (import.meta.env.VITE_API_BASE || fallback).replace(/\/$/, '');

export default API_BASE_URL;
