import { ImageResponse } from "next/og";

// The picture that chats and social sites show next to a link to this site.
export const alt = "Tutorial Hell Breaker. The video stops. You start.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  const cells = Array.from({ length: 24 }, (_, i) => i);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 80,
          background: "#11151d",
          color: "#e8ecf4",
        }}
      >
        <div style={{ display: "flex", fontSize: 36, color: "#a0abbf" }}>Tutorial Hell Breaker</div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 108, lineHeight: 1.1 }}>
          <span>The video stops.</span>
          <span>You start.</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          {cells.map((i) => (
            <div
              key={i}
              style={{
                width: 34,
                height: i % 8 === 7 ? 72 : 30,
                background: i % 8 === 7 && i < 16 ? "#f0b54a" : i < 15 ? "#e8ecf4" : "#364156",
              }}
            />
          ))}
        </div>
      </div>
    ),
    size,
  );
}
