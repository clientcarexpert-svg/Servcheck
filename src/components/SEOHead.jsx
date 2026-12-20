import { useEffect, useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";
import { headMarkup, pages } from "@/lib/search";

export function RouteMetadata() {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    const path = pathname.replace(/\/+$/, "") || "/";
    document.head.querySelectorAll("[data-sc]").forEach(node => node.remove());
    document.head.insertAdjacentHTML("beforeend", headMarkup(path));
  }, [pathname]);
  return null;
}

// Private screens can keep their own tab titles, never their own crawl policy.
export default function SEOHead({ title, ..._options }) {
  const { pathname } = useLocation();
  useEffect(() => {
    if (title && !pages.has(pathname.replace(/\/+$/, "") || "/")) document.title = title;
  }, [title, pathname]);
  return null;
}
