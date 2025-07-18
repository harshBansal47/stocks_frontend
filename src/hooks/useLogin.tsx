// import { useState } from "react";
// import axios from "axios";
// import { useAuth } from "../features/AuthContext";
// import { host } from "../../utilities/util";
// import { requestOTPAPI } from "../apis/post";
// import { verifyOTPAPI } from "../apis/post";
// import { hasPinAPI } from "../apis/post";
// import { verifyPinAPI } from "../apis/post";
// import { setPinAPI } from "../apis/post";

// export function useLoginFlow() {

//   const [step, setStep] = useState<"phone" | "otp" | "pin" | "setPin">("phone");
//   const [phone, setPhone] = useState("");
//   const [otp, setOtp] = useState("");
//   const [pin, setPin] = useState("");
//   const [confirmPin, setConfirmPin] = useState("");
//   const [error, setError] = useState("");
//   const [loading, setLoading] = useState(false);
//   const [showSetPinLink, setShowSetPinLink] = useState(false);

//   const handleOtpRequest = async () => {
//     setError("");
//     setLoading(true);
//     try {
//       const { data } = await requestOTPAPI({ phone });
//       if (data.status === "success") setStep("otp");
//       else setError(data.message);
//     } catch {
//       setError("Failed to send OTP. Please try again.");
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleOtpVerify = async () => {
//     setError("");
//     setLoading(true);
//     try {
//       const res = await verifyOTPAPI({ phone, otp });
//       if (res.data.status === "success") {
//         const pinRes = await hasPinAPI({ phone });
//         setStep(pinRes.data.data.hasPin ? "pin" : "setPin");
//       } else {
//         setError(res.data.message);
//       }
//     } catch {
//       setError("OTP verification failed.");
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handlePinVerify = async () => {
//     setError("");
//     setLoading(true);
//     setShowSetPinLink(false); // reset on every attempt
//     try {
//       const res = await verifyPinAPI({ phone, pin });
//       console.log("sdfsdfsdf");
//       if (res.data.status === "success") {
//         // login(res.data.data.token, res.data.data.user);
//       } else {
//         console.log("Came here");
//         setError(res.data.message);
//         const msg = res.data.message?.toLowerCase();
//         console.log("msg", msg);
//         if (
//           msg?.includes("pin verification failed") ||
//           msg?.includes("wrong pin")
//         ) {
//           setShowSetPinLink(true);
//         }
//       }
//     } catch {
//       setError("Login failed.");
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handlePinSet = async () => {
//     setError("");
//     if (pin !== confirmPin) {
//       setError("PINs do not match. Please try again.");
//       return;
//     }
//     setLoading(true);
//     try {
//       const res = await setPinAPI({ phone, pin });
//       if (res.data.status === "success") {
//         await handlePinVerify();
//       } else {
//         setError(res.data.message);
//       }
//     } catch {
//       setError("Failed to set PIN.");
//     } finally {
//       setLoading(false);
//     }
//   };

//   return {
//     step,
//     phone,
//     otp,
//     pin,
//     confirmPin,
//     error,
//     loading,
//     setStep,
//     setPhone,
//     setOtp,
//     setPin,
//     setConfirmPin,
//     handleOtpRequest,
//     handleOtpVerify,
//     handlePinVerify,
//     handlePinSet,
//     showSetPinLink,
//     setShowSetPinLink,
//   };
// }

export const ul = 0