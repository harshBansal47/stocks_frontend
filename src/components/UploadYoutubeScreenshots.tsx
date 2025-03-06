import { useEffect, useState } from "react";
import { Card, CardContent } from "./ui/card";
import { Button } from "./ui/button";
import { Label } from "./ui/label";
import { Input } from "./ui/input";
import { X } from "lucide-react";
import axios from "axios";
import { PostScreenshots, PostScreenshotVerify } from "./apis/post";
import { useNavigate } from "react-router-dom";
import { IsNull, localStoreObjects } from "../utilities/util";

export function UploadYouTubeScreenshots() {
  const navigate = useNavigate()
  const [screenshots, setScreenshots] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState("");
  const [showError, setShowError] = useState(false);
  const [resMessage, setResMessage] = useState("");
  const [showSnack, setShowSnack] = useState(false);
  const [userId, setUserId] = useState<string>(""); // Replace with actual userId
  const [uploadStatus, setUploadStatus] = useState("");

  const handleLogout = () => {
    let _userId = localStorage.getItem(localStoreObjects.userId)
    if (_userId) {
      console.log(_userId)
      setUserId(_userId)
    } else {
      localStorage.removeItem(localStoreObjects.userId)
      localStorage.removeItem(localStoreObjects.bgmiProfile)
      localStorage.removeItem(localStoreObjects.profilePic)
      localStorage.removeItem(localStoreObjects.step)
      navigate('/login')
      window.location.reload()
    }
  }
  useEffect(() => {
    handleLogout()
  }, [])

  const triggerError = (message: string) => {
    if (IsNull(errorMessage)) {

      setErrorMessage(message);
      setShowError(true);

      // Clear previous timeout before setting a new one
      setTimeout(() => {
        setShowError(false);
        setTimeout(() => setErrorMessage(""), 500); // Ensure removal after fade-out
      }, 3000);
    }
  };

  const triggerSnackBar = (message: string) => {
    setErrorMessage(message);
    setShowError(true);

    // Clear previous timeout before setting a new one
    setTimeout(() => {
      setShowError(false);
      setTimeout(() => setErrorMessage(""), 500); // Ensure removal after fade-out
    }, 3000);
  };

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      const filesArray = Array.from(event.target.files);
      const totalImages = screenshots.length + filesArray.length;

      console.log("OWkin", totalImages)
      if (totalImages >= 5) {
        triggerError("❌ You can only upload up to 4 images.");
        return;
      }

      const newPreviews = filesArray.map((file) => URL.createObjectURL(file));

      setScreenshots([...screenshots, ...filesArray].slice(0, 4)); // Keep only 4 images
      setImagePreviews([...imagePreviews, ...newPreviews].slice(0, 4));
    }
  };

  const removeImage = (index: number) => {
    setScreenshots(screenshots.filter((_, i) => i !== index));
    setImagePreviews(imagePreviews.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    console.log("wokring")


    if (screenshots.length < 4) {
      triggerError("4 Screenshot required to upload.")
      return;
    }

    try {
      const formData = new FormData();
      screenshots.forEach((file, index) => {
        formData.append(`photos`, file); // Append multiple files
      }); // Append the file
      formData.append("userId", userId);  // Append userId

      const response = await PostScreenshotVerify(formData);

      if (response.errors.length == 0) {
        console.log("🎉 All images uploaded successfully");
        // const response2 = await PostScreenshots(formData);
      } else {
        // Remove invalid images from the list
        const invalidImageNames = response.errors;

        const validScreenshots = screenshots.filter(
          (file) => !invalidImageNames.includes(file.name)
        );

        const validImagePreviews = imagePreviews.filter((preview, index) =>
          validScreenshots.includes(screenshots[index])
        );

        // Update the state with valid images only
        setScreenshots(validScreenshots);
        setImagePreviews(validImagePreviews);

        // Show error message for the first invalid image
        triggerError(`❌ Not a valid screenshot: ${invalidImageNames[0]}`);
      }

      triggerSnackBar(`🎉 ${response.message}`);

      return response;
    } catch (error) {
      console.error("❌ Error uploading image:", error);
      triggerError("❌ Error uploading image. Please try again.");

    }
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-900 relative">
      {/* 🔥 Top Positioned Snackbar Alert (Properly Working) */}
      <div
        className={`fixed top-5 left-1/2 transform -translate-x-1/2 w-[90%] max-w-md text-center font-semibold py-3 px-5 rounded-lg shadow-lg z-50
                    transition-all duration-1000 ease-in-out
                    ${showError ? "opacity-100 scale-100 translate-y-0" : "opacity-0 scale-90 -translate-y-4"} 
                    bg-red-500 text-white`}
      >
        {errorMessage}
      </div>

      <div
        className={`fixed top-5 left-1/2 transform -translate-x-1/2 w-[90%] max-w-md text-center font-semibold py-3 px-5 rounded-lg shadow-lg z-50
                    transition-all duration-1000 ease-in-out
                    ${showSnack ? "opacity-100 scale-100 translate-y-0" : "opacity-0 scale-90 -translate-y-4"} 
                    bg-green-500 text-white`}
      >
        {resMessage}
      </div>

      <Card className="w-full max-w-md p-6 bg-gray-800 text-white shadow-lg rounded-2xl mt-10 mb-10 m-5">
        <CardContent>
          <h2 className="text-2xl font-bold text-center mb-4">Upload YouTube Subscription Screenshots</h2>
          <p className="text-gray-400 text-center mb-4">Please upload up to 4 screenshots showing your YouTube subscription.</p>

          <div className="border border-gray-700 p-4 rounded-lg bg-gray-900 text-center relative">
            <input
              id="screenshot-upload"
              type="file"
              multiple
              accept="image/*"
              onChange={handleImageChange}
              className="hidden"
            />
            <label htmlFor="screenshot-upload" className="cursor-pointer text-blue-400 hover:underline">
              Upload Screenshots
            </label>
          </div>

          {/* Preview Images */}
          <div className="grid grid-cols-2 gap-4 mt-4">
            {imagePreviews.map((src, index) => (
              <div key={index} className="relative">
                <img src={src} alt={`screenshot-${index}`} className="rounded-lg w-full max-h-40 object-cover" />
                <button
                  type="button"
                  onClick={() => removeImage(index)}
                  className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1"
                >
                  <X size={16} />
                </button>
              </div>
            ))}
          </div>

          {/* Submit Button */}
          <Button
            type="submit"
            className="w-full bg-blue-500 hover:bg-blue-600 mt-4 disabled:bg-gray-400 disabled:cursor-not-allowed"
            disabled={screenshots.length < 1}
            onClick={handleSubmit}
          >
            Submit Screenshots
          </Button>
        </CardContent>
      </Card>
      {uploadStatus && <p className="mt-3">{uploadStatus}</p>}
    </div>
  );
}
