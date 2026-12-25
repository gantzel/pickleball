"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import maplibregl from "maplibre-gl";
import { useEffect, useRef } from "react";
import { useT } from "@/lib/i18n-react";

export interface Venue {
  id: string;
  name: string;
  city: string | null;
  address: string | null;
  website: string | null;
  description: string | null;
  contactName: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
  /** The place has a contact person (shown to logged-in members only). */
  hasContact?: boolean;
  image: string | null;
  /** Share image from the club's own website, shown from there. */
  preview: string | null;
  previewIsLogo: boolean;
  previewCredit: string | null;
  lat: number;
  lng: number;
  pending: boolean;
  mine: boolean;
}

/** OpenFreeMap: free vector tiles from OpenStreetMap data, no key or account needed. */
const STYLE = "https://tiles.openfreemap.org/styles/positron";
const DENMARK: [[number, number], [number, number]] = [[7.9, 54.5], [15.3, 57.8]];

function paintDot(el: HTMLElement, pending: boolean, active: boolean) {
  const size = active ? 24 : 18;
  Object.assign(el.style, {
    width: `${size}px`,
    height: `${size}px`,
    borderRadius: "50%",
    background: pending ? "#fbefdc" : "#1f5c4a",
    border: `3px solid ${pending ? "#8f560b" : active ? "#d7e54b" : "#ffffff"}`,
    boxShadow: "0 1px 4px rgba(0,0,0,.35)",
    cursor: "pointer",
    zIndex: active ? "2" : "1",
  });
}

/** Tint the base map towards the club's colours: soft green land, quiet water. */
function brand(map: maplibregl.Map) {
  for (const layer of map.getStyle().layers ?? []) {
    try {
      if (layer.id === "background") map.setPaintProperty(layer.id, "background-color", "#f2f5f3");
      else if (layer.id.startsWith("water") && layer.type === "fill") map.setPaintProperty(layer.id, "fill-color", "#d7e3e6");
      else if (layer.id.startsWith("park") && layer.type === "fill") map.setPaintProperty(layer.id, "fill-color", "#e3eee9");
    } catch {
      /* a style without that layer */
    }
  }
}

/** Desktop (md and up): place cards open above their dot on the map. */
const isDesktop = () => typeof window !== "undefined" && window.innerWidth >= 768;

export function VenueMap({
  venues,
  selected,
  onSelect,
  picking,
  pin,
  onPick,
  onBackground,
  onAnchor,
}: {
  venues: Venue[];
  selected: string | null;
  onSelect: (id: string) => void;
  picking: boolean;
  pin: { lat: number; lng: number } | null;
  onPick: (p: { lat: number; lng: number }) => void;
  onBackground: () => void;
  /** Screen position (in the map box) of the selected place, kept up to date while the map moves. */
  onAnchor?: (p: { x: number; y: number } | null) => void;
}) {
  const t = useT();
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const markers = useRef(new Map<string, { m: maplibregl.Marker; el: HTMLElement; pending: boolean }>());
  const pinMarker = useRef<maplibregl.Marker | null>(null);
  const cb = useRef({ picking, onPick, onBackground, onSelect, onAnchor });
  cb.current = { picking, onPick, onBackground, onSelect, onAnchor };

  useEffect(() => {
    if (!box.current || map.current) return;
    const m = new maplibregl.Map({
      container: box.current,
      style: STYLE,
      bounds: DENMARK,
      fitBoundsOptions: { padding: 24 },
      attributionControl: { compact: true },
      cooperativeGestures: false,
    });
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    m.on("load", () => brand(m));
    m.on("click", (e: maplibregl.MapMouseEvent) => {
      if (cb.current.picking) cb.current.onPick({ lat: +e.lngLat.lat.toFixed(5), lng: +e.lngLat.lng.toFixed(5) });
      else cb.current.onBackground();
    });
    map.current = m;
    return () => {
      m.remove();
      map.current = null;
    };
  }, []);

  // Markers: rebuilt when the list changes.
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    for (const { m: mk } of markers.current.values()) mk.remove();
    markers.current.clear();
    for (const v of venues) {
      const el = document.createElement("button");
      el.type = "button";
      el.setAttribute("aria-label", v.name);
      el.title = v.name;
      paintDot(el, v.pending, false);
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        cb.current.onSelect(v.id);
      });
      const mk = new maplibregl.Marker({ element: el }).setLngLat([v.lng, v.lat]).addTo(m);
      markers.current.set(v.id, { m: mk, el, pending: v.pending });
    }
  }, [venues]);

  // Highlight and fly to the selected place.
  useEffect(() => {
    for (const [id, { el, pending }] of markers.current) paintDot(el, pending, id === selected);
    const hit = selected ? markers.current.get(selected) : null;
    const m = map.current;
    if (!hit || !m) {
      cb.current.onAnchor?.(null);
      return;
    }
    // On desktop the card opens above the dot, so the dot goes in the lower part of the view.
    m.flyTo({ center: hit.m.getLngLat(), zoom: Math.max(m.getZoom(), 11), duration: 700, offset: isDesktop() ? [0, 150] : [0, 0] });
    const update = () => {
      const p = m.project(hit.m.getLngLat());
      cb.current.onAnchor?.({ x: p.x, y: p.y });
    };
    update();
    m.on("move", update);
    return () => {
      m.off("move", update);
    };
  }, [selected, venues]);

  // The pin a member places when suggesting a new place.
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    m.getCanvas().style.cursor = picking ? "crosshair" : "";
    if (pin) {
      if (!pinMarker.current) {
        const el = document.createElement("div");
        Object.assign(el.style, { width: "26px", height: "26px", borderRadius: "50%", background: "#d7e54b", border: "3px solid #13221c", boxShadow: "0 1px 6px rgba(0,0,0,.4)" });
        pinMarker.current = new maplibregl.Marker({ element: el, draggable: true }).setLngLat([pin.lng, pin.lat]).addTo(m);
        pinMarker.current.on("dragend", () => {
          const ll = pinMarker.current!.getLngLat();
          cb.current.onPick({ lat: +ll.lat.toFixed(5), lng: +ll.lng.toFixed(5) });
        });
      } else pinMarker.current.setLngLat([pin.lng, pin.lat]);
    } else if (pinMarker.current) {
      pinMarker.current.remove();
      pinMarker.current = null;
    }
  }, [picking, pin]);

  return <div ref={box} className="h-full w-full" role="region" aria-label={t("Kort over spillesteder i Danmark")} />;
}
