import Axios from "axios";
import Swal from "sweetalert2";
import { getAccurateLocation } from "./geoService";

/**
 * Triggers an Emergency SOS alert for the logged-in woman user.
 * Captures live GPS coordinates and broadcasts them to volunteers.
 */
export const activateSOSAlert = () => {
  const rawData = localStorage.getItem("mydata");

  // 1. Check if user is logged in
  if (!rawData) {
    Swal.fire({
      icon: "warning",
      title: "Login Required",
      text: "Please log in first so volunteers can receive your live location.",
      showCancelButton: true,
      confirmButtonText: "Go to Login",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#dc2626",
    }).then((res) => {
      if (res.isConfirmed) {
        window.location.href = "/login";
      }
    });
    return;
  }

  let user;
  try {
    user = JSON.parse(rawData);
  } catch {
    localStorage.removeItem("mydata");
    window.location.href = "/login";
    return;
  }

  // 2. Confirmation modal
  Swal.fire({
    title: "🚨 ACTIVATE EMERGENCY SOS?",
    text: "Your live GPS location will be shared with volunteers immediately.",
    icon: "warning",
    showCancelButton: true,
    confirmButtonColor: "#dc2626",
    cancelButtonColor: "#4b5563",
    confirmButtonText: "Yes, Activate SOS Now!",
    cancelButtonText: "Cancel",
  }).then((res) => {
    if (!res.isConfirmed) return;

    Swal.fire({
      title: "Fetching GPS Live Location...",
      text: "Checking your live location...",
      allowOutsideClick: false,
      didOpen: () => {
        Swal.showLoading();
      },
    });

    const sendSOS = (lat, lng, address, accuracy) => {
      Axios.post(
        "http://localhost:3000/api/sos/create",
        {
          womanId: user.user_id,
          womanName: user.fullName,
          womanEmail: user.email,
          womanPhone: user.phoneNumber || "",
          womanLat: lat,
          womanLng: lng,
          womanAccuracy: accuracy,
          womanAddress: address || "Current GPS Live Location",
          emergencyType: "Emergency SOS Assistance",
        },
        {
          headers: {
            Authorization: `Bearer ${user.token || ""}`,
          },
        },
      )
        .then((resp) => {
          localStorage.setItem("activeSosId", resp.data.sos._id);

          Swal.fire({
            icon: "success",
            title: "🚨 SOS Alert Sent!",
            text: "Your live location has been shared with volunteers and trusted contacts. Opening the tracking map...",
            timer: 2000,
            showConfirmButton: false,
          }).then(() => {
            window.location.href = "/sostracking";
          });
        })
        .catch((err) => {
          Swal.fire({
            icon: "error",
            title: "SOS Error",
            text:
              err.response?.data?.message ||
              "Failed to trigger SOS. Call Emergency Helpline 112.",
            confirmButtonColor: "#dc2626",
          });
        });
    };

    getAccurateLocation(user)
      .then((loc) => {
        sendSOS(loc.lat, loc.lng, loc.address, loc.accuracy);
      })
      .catch((error) => {
        Swal.fire({
          icon: "error",
          title: "Unable to Get GPS Location",
          text:
            error.message ||
            "Please allow device location and try again. Call 112 if you need immediate assistance.",
          confirmButtonColor: "#dc2626",
        });
      });
  });
};
