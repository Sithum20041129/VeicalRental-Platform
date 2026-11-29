import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "72px",
          background: "linear-gradient(135deg, #1E40AF 0%, #0F172A 100%)",
          color: "#FFFFFF",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ fontSize: 32, fontWeight: 700, color: "#6EE7B7" }}>
          RideFlow Sri Lanka
        </div>
        <div
          style={{
            marginTop: 20,
            fontSize: 64,
            fontWeight: 800,
            lineHeight: 1.1,
          }}
        >
          Rent a car or hire a driver, in minutes
        </div>
        <div style={{ marginTop: 28, fontSize: 28, color: "#CBD5E1" }}>
          Verified drivers · Upfront LKR rates · Instant confirmation
        </div>
      </div>
    ),
    { ...size }
  );
}
