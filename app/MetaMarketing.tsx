"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

type MetaQueue = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[][];
  push?: MetaQueue;
  loaded: boolean;
  version: string;
};
type PixelWindow = Window & { fbq?: MetaQueue; _fbq?: MetaQueue };

const consentKey = "itamar-marketing-consent-v1";
const slug = "(adicional-periculosidade|adicional-insalubridade)";
const publicRoute = new RegExp("^/(?:(livros/" + slug + "))?/?$");
const allowedQuery = /^(utm_(source|medium|campaign|id|term|content)|fbclid)$/;
let lastPage: string | null = null;

function safeToLoad(pathname: string) {
  if (!publicRoute.test(pathname)) return false;
  if (Array.from(new URLSearchParams(location.search).entries()).some(([name,value]) =>
    !allowedQuery.test(name) || !/^[a-zA-Z0-9_.~-]{1,180}$/.test(value))) return false;
  if (document.referrer) {
    try {
      const ref = new URL(document.referrer);
      if (ref.origin === location.origin && (!publicRoute.test(ref.pathname) || ref.search)) return false;
    } catch { return false; }
  }
  return !location.hash || location.hash === "#biblioteca";
}

function activate(pixelId: string, path: string) {
  if (!safeToLoad(path)) return;
  const w = window as PixelWindow;
  if (!w.fbq) {
    const q = ((...args: unknown[]) => {
      if (q.callMethod) q.callMethod(...args);
      else q.queue.push(args);
    }) as MetaQueue;
    q.queue = [];
    q.loaded = true;
    q.version = "2.0";
    q.push = q;
    w.fbq = w._fbq = q;
    q("set", "autoConfig", false, pixelId);
    q("init", pixelId);
    q("consent", "grant");
    const script = document.createElement("script");
    script.async = true;
    script.referrerPolicy = "no-referrer";
    script.src = "https://connect.facebook.net/en_US/fbevents.js";
    document.head.appendChild(script);
  }
  if (lastPage === path) return;
  lastPage = path;
  w.fbq("trackSingle", pixelId, "PageView");
  const contentId = path.split("/")[2];
  if (contentId && path.startsWith("/livros/")) {
    w.fbq("trackSingle", pixelId, "ViewContent", {content_ids:[contentId], content_type:"product"});
  }

}

export default function MetaMarketing({ pixelId }: { pixelId: string }) {
  const path = usePathname();
  const [choice,setChoice] = useState<"yes"|"no"|null>(null);
  const [ready,setReady] = useState(false);
  const [manage,setManage] = useState(false);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(consentKey);
      if (saved === "yes" || saved === "no") setChoice(saved);
    } catch {}
    setReady(true);
  },[]);
  useEffect(() => {
    if (!path) return;
    if (choice !== "yes" || !safeToLoad(path)) {
      (window as PixelWindow).fbq?.("consent", "revoke");
      lastPage = null;
      return;
    }
    (window as PixelWindow).fbq?.("consent", "grant");
    activate(pixelId,path);
    function checkoutClick(event: MouseEvent) {
      if (!(event.target instanceof Element)) return;
      const anchor = event.target.closest("a[href]");
      const href = anchor?.getAttribute("href") || "";
      const match = new RegExp("^/comprar/" + slug + "/?$").exec(href);
      if (!match || !path || !safeToLoad(path)) return;
      (window as PixelWindow).fbq?.("trackSingle", pixelId, "InitiateCheckout",
        {content_ids:[match[1]], content_type:"product"});
    }
    document.addEventListener("click",checkoutClick,true);
    return () => document.removeEventListener("click",checkoutClick,true);
  },[choice,path,pixelId]);
  if (!ready || !path || !publicRoute.test(path)) return null;
  function decide(value: "yes"|"no") {
    try { localStorage.setItem(consentKey,value); }
    catch { if (value === "yes") return; }
    if (location.protocol === "https:") {
      document.cookie = "itamar_meta_optin=" + value + "; Path=/; Max-Age=15552000; Secure; SameSite=Lax";
    }
    setChoice(value);
    setManage(false);
  }
  const style = {position:"fixed",bottom:12,right:12,maxWidth:"min(420px, calc(100vw - 24px))",zIndex:50,background:"#fff",color:"#111d2f",padding:"12px",border:"1px solid #b3bac6",borderRadius:8} as const;
  return choice === null || manage ? (
    <section aria-label="Preferências de cookies" style={style}>
      <p>Se você aceitar, usamos o Pixel da Meta para medir visitas e resultados de anúncios. Você pode recusar ou mudar de ideia. A compra funciona sem esses cookies.</p>
      <button type="button" onClick={()=>decide("no")}>Recusar publicidade</button>{" "}
      <button type="button" onClick={()=>decide("yes")}>Aceitar publicidade</button>
    </section>
  ) : (
    <button type="button" style={style} onClick={()=>setManage(true)}>Preferências de cookies</button>
  );
}

