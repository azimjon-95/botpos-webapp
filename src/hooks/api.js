import axios from "axios";

export const API_BASE = process.env.REACT_APP_API_BASE_URL || "https://cake.medme.uz";

// shopId URL dan olish: ?shop=ID  yoki localStorage
function getShopId() {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get("shop") || params.get("shopId");
    if (fromUrl) { localStorage.setItem("shopId", fromUrl); return fromUrl; }
    return localStorage.getItem("shopId") || "";
}

function getTelegramInitData() {
    return window.Telegram?.WebApp?.initData || "";
}

const api = axios.create({ baseURL: API_BASE, timeout: 20000 });

api.interceptors.request.use((config) => {
    const initData = getTelegramInitData();
    const shopId   = getShopId();
    if (initData) config.headers["x-telegram-init-data"] = initData;
    if (shopId)   config.headers["x-shop-id"]            = shopId;
    return config;
});

api.interceptors.response.use(
    (res) => res,
    (err) => {
        const msg = err?.response?.data?.error || err?.response?.data?.message || err?.message || "API_ERROR";
        return Promise.reject(new Error(msg));
    }
);

function buildUrl(path) { return `/api/webapp${path}`; }

export function isInTelegram() { return !!window.Telegram?.WebApp?.initData; }
export async function apiGet(path, params)  { const r = await api.get(buildUrl(path), { params }); if (r.data?.ok === false) throw new Error(r.data?.error); return r.data?.data ?? r.data; }
export async function apiPost(path, body)   { const r = await api.post(buildUrl(path), body ?? {}); if (r.data?.ok === false) throw new Error(r.data?.error); return r.data?.data ?? r.data; }
export async function apiPut(path, body)    { const r = await api.put(buildUrl(path), body ?? {});  if (r.data?.ok === false) throw new Error(r.data?.error); return r.data?.data ?? r.data; }
export async function apiDel(path)          { const r = await api.delete(buildUrl(path));            if (r.data?.ok === false) throw new Error(r.data?.error); return r.data?.data ?? r.data; }

export default api;
