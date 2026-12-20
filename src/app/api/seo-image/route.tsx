import { ImageResponse } from "next/og";

const size = {
  width: 1200,
  height: 630,
};

export async function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "58px 68px",
          color: "#f7f2ed",
          background:
            "linear-gradient(130deg, #15121a 0%, #211826 65%, #171821 100%)",
          fontFamily: "Arial, sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "18px",
          }}
        >
          <div
            style={{
              width: "60px",
              height: "60px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: "1px solid #c6a36a",
              borderRadius: "50%",
              color: "#e9b8cf",
              fontSize: "22px",
              letterSpacing: "2px",
            }}
          >
            MS
          </div>
          <div
            style={{
              color: "#e4d7c2",
              fontSize: "20px",
              letterSpacing: "2px",
            }}
          >
            MIA&apos;S SERVICES
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              color: "#e2bd73",
              fontSize: "17px",
              letterSpacing: "3px",
            }}
          >
            SOFTWARE ENGINEER · DOUALA, CAMEROON
          </div>
          <div
            style={{
              maxWidth: "1000px",
              fontSize: "64px",
              fontWeight: 600,
              lineHeight: 1.12,
            }}
          >
            Gwanmesia Emma Julienne Bidmia
          </div>
          <div
            style={{
              color: "#c5bac8",
              fontSize: "27px",
              letterSpacing: "0.5px",
            }}
          >
            Software Engineer · Full-Stack Developer
          </div>
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            borderTop: "1px solid #514554",
            paddingTop: "20px",
            color: "#c6a36a",
            fontSize: "16px",
            letterSpacing: "2px",
          }}
        >
          <span>WEB · MOBILE · SOFTWARE</span>
          <span>MIA&apos;S SERVICES</span>
        </div>
      </div>
    ),
    size,
  );
}
