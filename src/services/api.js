import axios from "axios";
import { toast } from "react-hot-toast";

/**
 * Function to handle API requests with loading and error handling.
 * @param {string} method - HTTP method (GET, POST, PUT, DELETE)
 * @param {string} url - API endpoint URL
 * @param {object} [data] - Request body (for POST/PUT)
 * @returns {Promise<any>} - API response
 */
export async function apiRequest(
  method,
  endpoint,
  data = null,
  headers = null,
  params = null
) {
  try {
    const toastId = toast.loading("Processing...");
    const isLocalhost =
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";

    const host = isLocalhost
      ? "http://localhost:5000/"
      : "https://waliachandan.com/";

    const url = host + endpoint;
    const token = localStorage.getItem("token") || null;
    const response = await axios({
      method,
      url,
      data,
      headers:
        headers == null
          ? {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            }
          : headers,
      params: params != null && params
    });
    
    if (response.status == 401) {
      toast.error("Session expired, please login again");
      localStorage.removeItem("token");
      window.location.href = "/login";
      return;
    }

    toast.success("Success!", { id: toastId });
    return response.data;
  } catch (error) {

    toast.error(error.response?.data?.message || "Something went wrong");
    throw error;
  }
}