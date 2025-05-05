import { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { host } from "../../utilities/util";
import { saveTokenAPI } from "../apis/post";

type TokenType = "operational" | "broker";

interface FormState {
  operationalToken: string;
  brokerName: string;
  tokenValue: string;
  targetUserId: string;
  clientId?: string; // ✅ Added
}

export function useTokenManager(currentUserId: string, userRole: string) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isAdmin = userRole === "admin";

  const [formData, setFormData] = useState<FormState>({
    operationalToken: "",
    brokerName: "",
    tokenValue: "",
    targetUserId: currentUserId,
    clientId: "", // ✅ Initialized
  });

  useEffect(() => {
    setFormData((prev) => ({
      ...prev,
      targetUserId: currentUserId,
    }));
  }, [currentUserId]);

  const openModal = () => setIsModalOpen(true);

  const closeModal = () => {
    setFormData({
      operationalToken: "",
      brokerName: "",
      tokenValue: "",
      targetUserId: currentUserId,
      clientId: "", // ✅ Reset
    });
    setIsModalOpen(false);
  };

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const updateFormField = (field: keyof FormState, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const submitToken = async (tokenType: TokenType) => {
    setIsSubmitting(true);

    try {
      const token = localStorage.getItem("token");
      if (!token) {
        toast.error("Not authenticated.");
        return;
      }

      if (
        (tokenType === "operational" && !formData.operationalToken.trim()) ||
        (tokenType === "broker" &&
          (!formData.brokerName || !formData.tokenValue.trim()))
      ) {
        toast.error("Please fill in the required fields.");
        return;
      }

      if (formData.brokerName === "dhan" && !formData.clientId?.trim()) {
        toast.error("Client ID is required for Dhan.");
        return;
      }

      const payload = {
        tokenType,
        userId: isAdmin
          ? formData.targetUserId || currentUserId
          : currentUserId,
        tokenValue:
          tokenType === "operational"
            ? formData.operationalToken
            : formData.tokenValue,
        ...(tokenType === "broker"
          ? {
              brokerName: formData.brokerName,
              ...(formData.brokerName === "dhan"
                ? { clientId: formData.clientId }
                : {}),
            }
          : {}),
      };

      const headers = {
        "Content-Type": "application/json",
        // Authorization: `Bearer ${token}`,
      };

      console.log("Payload", payload, { headers });

      const response = await saveTokenAPI(payload);

      if (response.status === 200) {
        toast.success("✅ Token saved successfully!");
        setTimeout(closeModal, 1000);
      }
    } catch (err: any) {
      console.error(
        "❌ Failed to save token:",
        err?.response?.data || err.message
      );
      toast.error("Failed to save token.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    isModalOpen,
    openModal,
    closeModal,
    formData,
    handleChange,
    submitToken,
    isAdmin,
    isSubmitting,
    updateFormField,
  };
}
