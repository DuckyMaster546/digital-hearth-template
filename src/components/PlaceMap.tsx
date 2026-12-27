import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";

export type MapPin = {
  id: string;
  name: string;
  kind: string;
  lat: number;
  lng: number;
};

/**
 * Real OpenStreetMap tiles with our own soft pins.
 * Leaflet touches `window`, so it is imported lazily inside the effect.
 */
export default function PlaceMap({
  pins,
  onSelect,
  height = "clamp(280px, 46vw, 460px)",
  onPick,
}: {
  pins: MapPin[];
  onSelect?: ((id: string) => void) | undefined;
  height?: string | undefined;
  onPick?: ((lat: number, lng: number) => void) | undefined;
}) {
  const holder = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<unknown>(null);
  const layerRef = useRef<unknown>(null);
  const pickRef = useRef(onPick);
  pickRef.current = onPick;
  const selectRef = useRef(onSelect);
  selectRef.current = onSelect;

  useEffect(() => {
    let disposed = false;
    let cleanup = () => {};

    void (async () => {
      const L = (await import("leaflet")).default;
      if (disposed || !holder.current) return;

      const map = L.map(holder.current, {
        center: [20, 10],
        zoom: 2,
        scrollWheelZoom: false,
        attributionControl: true,
      });
      mapRef.current = map;

      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "&copy; OpenStreetMap",
      }).addTo(map);

      const group = L.layerGroup().addTo(map);
      layerRef.current = group;

      map.on("click", (e: { latlng: { lat: number; lng: number } }) => {
        pickRef.current?.(e.latlng.lat, e.latlng.lng);
      });

      const draw = () => {
        group.clearLayers();
        const bounds: [number, number][] = [];
        for (const pin of pins) {
          const visited = pin.kind === "visited";
          const marker = L.marker([pin.lat, pin.lng], {
            icon: L.divIcon({
              className: "",
              html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translateY(-6px)">
                <span style="background:rgba(255,255,255,.92);border-radius:999px;padding:2px 8px;font:500 10px/1.4 Manrope,system-ui;color:#7b4a41;box-shadow:0 2px 8px rgba(120,90,80,.18);white-space:nowrap">${pin.name.replace(/[<>&]/g, "")}</span>
                <span style="width:10px;height:10px;border-radius:999px;margin-top:3px;background:${visited ? "#b4675c" : "#e0a37a"};box-shadow:0 0 0 3px rgba(255,255,255,.75)"></span>
              </div>`,
              iconSize: [1, 1],
              iconAnchor: [0, 0],
            }),
          }).addTo(group);
          marker.on("click", () => selectRef.current?.(pin.id));
          bounds.push([pin.lat, pin.lng]);
        }
        if (bounds.length === 1 && bounds[0]) map.setView(bounds[0], 11);
        else if (bounds.length > 1) map.fitBounds(bounds, { padding: [48, 48], maxZoom: 12 });
      };
      draw();
      setTimeout(() => map.invalidateSize(), 60);

      cleanup = () => {
        map.remove();
        mapRef.current = null;
        layerRef.current = null;
      };
    })();

    return () => {
      disposed = true;
      cleanup();
    };
    // Re-create on pin changes: cheap here (a handful of pins) and keeps the code simple.
  }, [pins]);

  return (
    <div
      ref={holder}
      style={{ height }}
      className="w-full overflow-hidden rounded-2xl bg-frost-2"
      aria-label="Map of our places"
    />
  );
}
