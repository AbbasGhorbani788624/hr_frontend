"use client";

import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import L from "leaflet";
import type { ContentBlock } from "../types/content";
import "leaflet/dist/leaflet.css";

const defaultIcon = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

type Props = {
  block: Extract<ContentBlock, { type: "map" }>;
};

export default function MapRendererInner({ block }: Props) {
  const center: [number, number] = [block.center.lat, block.center.lng];
  const zoom = block.zoom ?? 12;

  return (
    <MapContainer
      center={center}
      zoom={zoom}
      scrollWheelZoom={false}
      className="gui-map"
      aria-label="Map"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {block.markers.map((marker, index) => (
        <Marker
          key={`${marker.lat}-${marker.lng}-${index}`}
          position={[marker.lat, marker.lng]}
          icon={defaultIcon}
        >
          <Popup>
            <strong>{marker.label}</strong>
            {marker.description ? <p className="gui-mt-xs">{marker.description}</p> : null}
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
