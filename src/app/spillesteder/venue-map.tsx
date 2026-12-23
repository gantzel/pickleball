"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useRef } from "react";
import { useT } from "@/lib/i18n-react";
import { contactLine, placeLine } from "./place-line";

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
  lat: number;
  lng: number;
  pending: boolean;
  mine: boolean;
}

const DENMARK: L.LatLngBoundsExpression = [[54.55, 8.0], [57.75, 12.7]];

const dot = (pending: boolean, active: boolean) =>
  L.divIcon({
    className: "",
    iconSize: [22, 22],
    iconAnchor: [11, 11],
    html: `<span style="display:block;width:${active ? 22 : 18}px;height:${active ? 22 : 18}px;margin:${active ? 0 : 2}px;border-radius:50%;background:${pending ? "#fbefdc" : "#1f5c4a"};border:3px solid ${pending ? "#8f560b" : active ? "#d7e54b" : "#ffffff"};box-shadow:0 1px 4px rgba(0,0,0,.35)"></span>`,
  });

const pinIcon = L.divIcon({
  className: "",
  iconSize: [26, 26],
  iconAnchor: [13, 13],
  html: `<span style="display:block;width:26px;height:26px;border-radius:50%;background:#d7e54b;border:3px solid #13221c;box-shadow:0 1px 6px rgba(0,0,0,.4)"></span>`,
});

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function VenueMap({
  venues,
  selected,
  onSelect,
  picking,
  pin,
  onPick,
}: {
  venues: Venue[];
  selected: string | null;
  onSelect: (id: string) => void;
  picking: boolean;
  pin: { lat: number; lng: number } | null;
  onPick: (p: { lat: number; lng: number }) => void;
}) {
  const t = useT();
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const markers = useRef(new Map<string, L.Marker>());
  const pinMarker = useRef<L.Marker | null>(null);
  const pickRef = useRef({ picking, onPick });
  pickRef.current = { picking, onPick };

  useEffect(() => {
    if (!box.current || map.current) return;
    const m = L.map(box.current, { zoomControl: true, scrollWheelZoom: true }).fitBounds(DENMARK);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
      className: "venue-tiles",
    }).addTo(m);
    m.on("click", (e) => {
      if (pickRef.current.picking) pickRef.current.onPick({ lat: +e.latlng.lat.toFixed(5), lng: +e.latlng.lng.toFixed(5) });
    });
    layer.current = L.layerGroup().addTo(m);
    map.current = m;
    return () => {
      m.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    const g = layer.current;
    if (!g) return;
    g.clearLayers();
    markers.current.clear();
    for (const v of venues) {
      const lines = [
        `<strong>${esc(v.name)}</strong>`,
        placeLine(v) ? `<br>${esc(placeLine(v))}` : "",
        v.description ? `<br><span style="color:#52625b">${esc(v.description)}</span>` : "",
        contactLine(v) ? `<br>${esc(contactLine(v))}` : "",
        v.website ? `<br><a href="${esc(v.website)}" target="_blank" rel="noopener noreferrer">${esc(t("Hjemmeside"))}</a>` : "",
        v.pending ? `<br><em>${esc(t("Afventer godkendelse"))}</em>` : "",
      ];
      const mk = L.marker([v.lat, v.lng], { icon: dot(v.pending, v.id === selected), title: v.name, alt: v.name, riseOnHover: true })
        .bindPopup(lines.join(""))
        .on("click", () => onSelect(v.id));
      mk.addTo(g);
      markers.current.set(v.id, mk);
    }
  }, [venues, selected, onSelect, t]);

  useEffect(() => {
    if (!selected || !map.current) return;
    const mk = markers.current.get(selected);
    if (!mk) return;
    map.current.flyTo(mk.getLatLng(), Math.max(map.current.getZoom(), 11), { duration: 0.6 });
    mk.openPopup();
  }, [selected]);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    m.getContainer().style.cursor = picking ? "crosshair" : "";
    if (pin) {
      if (!pinMarker.current) pinMarker.current = L.marker([pin.lat, pin.lng], { icon: pinIcon, draggable: true, zIndexOffset: 1000 }).addTo(m);
      else pinMarker.current.setLatLng([pin.lat, pin.lng]);
      pinMarker.current.off("dragend").on("dragend", (e) => {
        const ll = (e.target as L.Marker).getLatLng();
        pickRef.current.onPick({ lat: +ll.lat.toFixed(5), lng: +ll.lng.toFixed(5) });
      });
    } else if (pinMarker.current) {
      pinMarker.current.remove();
      pinMarker.current = null;
    }
  }, [picking, pin]);

  return (
    <>
      {/* Quiet, greyish map so the club's green markers stand out. */}
      <style>{`.venue-tiles{filter:grayscale(.85) contrast(.92) brightness(1.06)}`}</style>
      <div ref={box} className="h-full w-full" role="application" aria-label={t("Kort over spillesteder i Danmark")} />
    </>
  );
}
