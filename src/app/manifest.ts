import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "RideFlow — Vehicle Rental & Driver Trips",
    short_name: "RideFlow",
    description:
      "Rent verified cars, SUVs, vans, and chauffeur-driven vehicles across Sri Lanka.",
    start_url: "/",
    display: "standalone",
    background_color: "#F8FAFC",
    theme_color: "#1E40AF",
  };
}
