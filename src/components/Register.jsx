import { set, useForm } from "react-hook-form";
import { useState, useEffect } from "react";
import { Card, CardContent } from "./ui/card";
import { Input } from "./ui/input";
import { Button } from "./ui/button";
import { Label } from "./ui/label";
import { X } from "lucide-react";
import { PostRegister, PostUploadProfile } from "./apis/post";
import { Loader } from "./Loader";
import { Link, useNavigate } from "react-router-dom";
import { GetRegistrationStep } from "./apis/get";
import { IsNull, localStoreObjects } from "../utilities/util";

export default function Register() {
  // const { register, handleSubmit, reset, setValue } = useForm();
  const navigate = useNavigate()
  const [formData, setFormData] = useState({
    ign: "",
    uid: "",
    tier: "",
    city: "",
    state: "",
    phone: "",
    device: "",
    userId: "",
    // screenshot: null,
  });
  const [screenshot, setScreenshot] = useState(null);
  const [loading, setLoading] = useState(false);
  const [profiePic, setProfilePic] = useState(null);
  const [step, setStep] = useState(1);
  const [submitted, setSubmitted] = useState(false);
  const [screenshotPreview, setScreenshotPreview] = useState(null);
  const [profilePicPreview, setProfilePicPreview] = useState(null);
  const [errors, setErrors] = useState({});
  const [userId, setUserId] = useState(null)

  const handleLogout = () => {
    let _userId = localStorage.getItem(localStoreObjects.userId)
    if (_userId) {
      setUserId(_userId)
      setFormData({ ...formData, userId: _userId });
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

    const _handlingStep = async () => {
      let _step = localStorage.getItem(localStoreObjects.step)
      console.log("STEP:", _step)
      if (_step != 0 & _step != NaN) {
        console.log("SEtting COUNT ", _step)
        hanldeStepCount(parseInt(_step))
      } else {
        console.log("SEtting COUNT ", 1)
        hanldeStepCount(1)
      }
    }

    _handlingStep()
    // let _profilePic = localStorage.getItem(localStoreObjects.profilePic)
    // let _bgmiProfile = localStorage.getItem(localStoreObjects.bgmiProfile)

    // if (_profilePic) {
    //   console.log("setting..", _profilePic)
    //   setProfilePicPreview(_profilePic);  // Directly set URL
    //   setProfilePic(_profilePic);
    // }

    // if (_bgmiProfile) {
    //   console.log("setting..", _bgmiProfile)
    //   setScreenshotPreview(_bgmiProfile);  // Directly set URL
    //   setScreenshot(_bgmiProfile);
    // }

  }, []);

  useEffect(() => {
    let _userId = localStorage.getItem(localStoreObjects.userId)

    const fetchRegistrationStep = async () => {
      try {
        setLoading(true);
        const response = await GetRegistrationStep(_userId)
        console.log(response)
        hanldeStepCount(response.step)
      } catch {
        if (IsNull(userId) & userId == NaN) {

          localStorage.removeItem(localStoreObjects.userId)
          localStorage.removeItem(localStoreObjects.bgmiProfile)
          localStorage.removeItem(localStoreObjects.profilePic)
          localStorage.removeItem(localStoreObjects.step)
          navigate('/login')
          window.location.reload()
        }
      }
      setLoading(false);
    }
    fetchRegistrationStep();
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const validateEmail = (email) => {
    const re = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    return re.test(String(email).toLowerCase());
  };

  const validatePhoneNumber = (phone) => {
    const re = /^[0-9]{10}$/;
    return re.test(phone);
  };

  const ValidateNextStep = (count) => {
    console.log("Form Submitted", step)
    let newErrors = {};
    if (step === 3) {
      if (!formData.ign) newErrors.ign = "In-Game Name is required";
      if (!formData.uid) newErrors.uid = "BGMI UID is required";
      if (!formData.tier) newErrors.tier = "Tier is required";
    } else if (step === 4) {
      if (!formData.city) newErrors.city = "City is required";
      if (!formData.state) newErrors.state = "State is required";
      // if (!formData.screenshot) newErrors.screenshot = "Profile Screenshot is required";
    } else if (step === 5) {
      if (!formData.phone || !validatePhoneNumber(formData.phone)) newErrors.phone = "Valid Phone Number is required";
      if (!formData.device) newErrors.device = "Device Name is required";
    } else if (step === 1) {
      if (!screenshot) newErrors.screenshot = "BGMI Profile Screenshot is required";
    } else if (step === 2) {
      if (!profiePic) newErrors.profiePic = "Profile Picture is required";
    }
    console.log("Form", count)
    setErrors(newErrors);

    if (step > count) hanldeStepCount(count)

    if (Object.keys(newErrors).length === 0) hanldeStepCount(count)
    // hanldeStepCount(count)
    return Object.keys(newErrors).length === 0;

  }

  const handleScreenshotChange = (event) => {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => setScreenshotPreview(reader.result);
      reader.readAsDataURL(file);
      setScreenshot(file);
    }
  };

  const handleProfilePicChange = (event) => {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => setProfilePicPreview(reader.result);
      reader.readAsDataURL(file);
      setProfilePic(file);
    }
  };

  const removeScreenshot = () => {
    console.log("Removing Screenshot", screenshot)
    setScreenshot(null)
    setScreenshotPreview(null);
  };

  const removeProfilePic = () => {
    console.log("Removing Subscribed Screenshot Proof", profiePic)
    setProfilePic(null)
    setProfilePicPreview(null)
  }

  const hanldeStepCount = (count) => {
    setStep(count)
    localStorage.setItem(localStoreObjects.step, count)
  }

  const validateForm = () => {
    let newErrors = {};
    console.log("Form Submitted", formData)
    if (step === 3) {
      if (!formData.ign) newErrors.ign = "In-Game Name is required";
      if (!formData.uid) newErrors.uid = "BGMI UID is required";
      if (!formData.tier) newErrors.tier = "Tier is required";
    } else if (step === 4) {
      if (!formData.city) newErrors.city = "City is required";
      if (!formData.state) newErrors.state = "State is required";
      // if (!formData.screenshot) newErrors.screenshot = "Profile Screenshot is required";
    } else if (step === 5) {
      if (!formData.phone || !validatePhoneNumber(formData.phone)) newErrors.phone = "Valid Phone Number is required";
      if (!formData.device) newErrors.device = "Device Name is required";
    } else if (step === 1) {
      if (!screenshot) newErrors.screenshot = "BGMI Profile Screenshot is required";
    } else if (step === 2) {
      if (!profiePic) newErrors.profiePic = "Subscribed Screenshot Proof is required";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    let newErrors = {};
    if (validateForm()) {
      try {

        // await UploadProfilePic(e)
        setLoading(true)
        const response = await PostRegister(formData)
        if (IsNull(response?.step) == false) {
          hanldeStepCount(response.step)
        }
        setSubmitted(true);
        removeProfilePic();
        removeScreenshot();
        setTimeout(() => {
          setSubmitted(false);
          hanldeStepCount(1)
          navigate('/create-join-team')
        }, 2000)
      } catch (error) {
        console.log("Error occurred:", error);
        if (IsNull(error.response?.data?.step) == false) {
          console.log(error.response?.data?.step)
          hanldeStepCount(error.response.data.step)
        }
        newErrors.error = error?.response?.data?.message ?? "Some Error";
        console.log(newErrors);
        setErrors(newErrors); // Correct state update
      }
      console.log("Form Submitted", formData);
    }
    setLoading(false);
  };

  const UploadScreenshot = async (e, count) => {
    e.preventDefault()
    setLoading(true);
    if (validateForm()) {
      let fileData = new FormData()
      fileData.append("file", screenshot);
      fileData.append("userId", userId);

      // console.log(fileData, screenshot)
      try {
        // console.log(profiePic.includes('data:') == false)
        // if (profiePic.includes('data:') == false){
        //   console.log(profiePic)
        //   setLoading(false);
        //   ValidateNextStep(count)
        //   return;
        // }
        const response = await PostUploadProfile(fileData)
        // localStorage.setItem(localStoreObjects.bgmiProfile, response.filename)
        console.log(response)
        ValidateNextStep(count)
      }
      catch (error) {
        console.error("Updation failed:", error.response?.data?.message || error.message);
        setErrors({ error: error.response?.data?.message || "An error occurred. Please try again." });
      }
    }
    setLoading(false);
  }

  const UploadProfilePic = async (e, count) => {
    e.preventDefault()
    setLoading(true);

    if (validateForm()) {
      let fileData = new FormData()
      fileData.append("file", profiePic);
      fileData.append("userId", userId);
      fileData.append("profile", 1)
      try {

        // if (screenshot.includes('data:')== false){
        //   console.log(screenshot)
        //   setLoading(false);
        //   return;
        // }
        const response = await PostUploadProfile(fileData)
        console.log(response)
        ValidateNextStep(count)
        // localStorage.setItem(localStoreObjects.profilePic, response.filename)
      }
      catch (error) {
        console.error(error)
      }
    }
    setLoading(false);
  }

  if (errors?.error) {

    return <div className="flex items-center justify-center min-h-screen bg-gray-900">
      <Card className="w-full max-w-md p-6 bg-gray-800 text-white shadow-lg rounded-2xl mt-10 mb-10 m-5">
        <CardContent>
          <h2 className="text-2xl font-bold text-center mb-4">Please Try.</h2>
          {errors.error && (<div>
            <p className="text-red-500 text-center">{errors.error}</p>
            <div className="w-full text-center mt-10 ">
              <Link to="#" className="w-full text-center bg-green-500 hover:bg-green-900 hover:text-gray-300 mt-10 p-3 rounded-md cursor-pointer" onClick={() => { setErrors({}) }}>Try Again !</Link>
            </div>
          </div>

          )}
        </CardContent>
      </Card>
    </div>
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-900 p-10">
      {loading && <Loader />}
      <Card className="w-full max-w-lg p-6 bg-gray-800 text-white shadow-lg rounded-2xl mt-20 mb-20 m-5">
        <CardContent>
          <h2 className="text-2xl font-bold text-center mb-4">BGMI Custom Room Registration</h2>
          {/* Step Progress Bar */}
          <div className="flex gap-4 justify-between mb-6">
            {!submitted && [1, 2, 3, 4, 5].map((s) => (
              <div
                key={s}
                className={`flex-1 pl-7 rounded-full ${step >= s ? 'bg-blue-500  text-white-500' : 'bg-gray-600 text-gray-500'}`}
              >
                <div
                  className={`flex-1 rounded  -full mt-5 pl-7 ${step >= s ? 'bg-blue-500' : 'bg-gray-600'}`}
                ></div>
              </div>
            ))}
          </div>

          {submitted ? (<div>
            <p className="text-green-400 text-center">Registration successful!</p>
            <p className="text-gray-300 text-center">Redirecting... </p>
          </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">

              {/* Step 3: BGMI Game Details */}
              {step === 3 && (
                <>
                  <div>
                    <Label className="text-gray-300" htmlFor="ign">In-Game Name</Label>
                    <Input id="ign" name="ign" value={formData.ign} onChange={handleChange} placeholder="Enter your in-game name" className={`text-gray-800`} />
                    {errors.ign && <p className="text-red-500 text-sm">{errors.ign}</p>}
                  </div>
                  <div>
                    <Label className="text-gray-300" htmlFor="uid">BGMI UID</Label>
                    <Input id="uid" name="uid" value={formData.uid} onChange={handleChange} placeholder="Enter your BGMI UID" className={`text-gray-800`} />
                    {errors.uid && <p className="text-red-500 text-sm">{errors.uid}</p>}
                  </div>
                  <div>
                    <Label className="text-gray-300" htmlFor="tier">Tier</Label>
                    <Input id="tier" name="tier" value={formData.tier} onChange={handleChange} placeholder="Enter your current tier" className={`text-gray-800`} />
                    {errors.tier && <p className="text-red-500 text-sm">{errors.tier}</p>}
                  </div>
                  {/* <div>
                    <Label className="text-gray-300" htmlFor="squadType">Squad Type</Label>
                    <select id="squadType" {...register("squadType")} required className="w-full p-2 border border-gray-700 bg-gray-900 text-white rounded-md">
                      <option value="solo">Solo</option>
                      <option value="duo">Duo</option>
                      <option value="squad">Squad</option>
                    </select>
                  </div> */}
                  <div className="flex justify-between">
                    <Button type="button" onClick={() => ValidateNextStep(2)} className="bg-gray-500 hover:bg-gray-600">Back</Button>
                    <Button type="button" onClick={() => ValidateNextStep(4)} className="bg-blue-500 hover:bg-blue-600">Next</Button>
                  </div>
                  {/* <Button type="button" onClick={() => ValidateNextStep(2)} className="w-full bg-blue-500 hover:bg-blue-600">Next</Button> */}
                </>
              )}

              {/* Step 4: Location Details */}
              {step === 4 && (
                <>
                  <div>
                    <Label className="text-gray-300" htmlFor="city">City</Label>
                    <Input id="city" name="city" value={formData.city} onChange={handleChange} placeholder="Your Current City" className={`text-gray-800`} />
                    {errors.city && <p className="text-red-500 text-sm">{errors.city}</p>}
                  </div>
                  <div>
                    <Label className="text-gray-300" htmlFor="state">State</Label>
                    <Input id="state" name="state" value={formData.state} onChange={handleChange} placeholder="Your Current State" className={`text-gray-800`} />
                    {errors.state && <p className="text-red-500 text-sm">{errors.state}</p>}
                  </div>
                  {/* <div>
                    <Label className="text-gray-300" htmlFor="screenshot">Profile ID Screenshot</Label>
                    <div className="border border-gray-700 p-4 rounded-lg bg-gray-900 text-center relative">
                      <input id="screenshot" type="file" className="hidden" onChange={handleImageChange} />
                      <label htmlFor="screenshot" className="cursor-pointer text-blue-400 hover:underline">Upload Screenshot</label>
                      {imagePreview && (
                        <div className="relative mt-4">
                          <img src={imagePreview} alt="Profile Screenshot" className="rounded-lg w-full max-h-40 object-cover" />
                          <button type="button" onClick={removeImage} className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1">
                            <X size={16} />
                          </button>
                        </div>
                      )}
                    </div>
                  </div> */}
                  <div className="flex justify-between">
                    {/* <Button type="button" onClick={() => ValidateNextStep(3)} className="bg-gray-500 hover:bg-gray-600">Back</Button>
                    <Button type="button" onClick={(e) => UploadScreenshot(e, 5)} className="bg-blue-500 hover:bg-blue-600">Upload & Next</Button> */}
                    <Button type="button" onClick={() => ValidateNextStep(3)} className="bg-gray-500 hover:bg-gray-600">Back</Button>
                    <Button type="button" onClick={() => ValidateNextStep(5)} className="bg-blue-500 hover:bg-blue-600">Next</Button>
                  </div>
                </>
              )}

              {/* Step 5: Contact & User Info */}
              {step === 5 && (
                <>
                  <div>
                    <Label className="text-gray-300" htmlFor="phone">Phone Number</Label>
                    <Input id="phone" name="phone" value={formData.phone} onChange={handleChange} placeholder="Enter your phone number" className={`text-gray-800`} />
                    {errors.phone && <p className="text-red-500 text-sm">{errors.phone}</p>}
                  </div>
                  <div>
                    <Label className="text-gray-300" htmlFor="device">Device Name</Label>
                    <Input id="device" name="device" value={formData.device} onChange={handleChange} placeholder="Enter your device name" className={`text-gray-800`} />
                    {errors.device && <p className="text-red-500 text-sm">{errors.device}</p>}
                  </div>
                  {/* <div>
                    <Label className="text-gray-300" htmlFor="email">Email</Label>
                    <Input id="email" {...register("email")} placeholder="Enter your email" required />
                  </div> */}
                  <div className="flex justify-between">
                    <Button type="button" onClick={() => ValidateNextStep(4)} className="bg-gray-500 hover:bg-gray-600">Back</Button>
                    <Button type="submit" className="bg-green-500 hover:bg-green-600">Submit</Button>
                    {/* <Button type="button" onClick={() => ValidateNextStep(2)} className="bg-gray-500 hover:bg-gray-600">Back</Button>
                    <Button type="button" onClick={() => ValidateNextStep(4)} className="bg-blue-500 hover:bg-blue-600">Next</Button> */}
                  </div>
                </>
              )}

              {step === 1 && (
                <>
                  <div>
                    <Label className="text-gray-300" htmlFor="screenshot">BGMI Profile ID Screenshot</Label>
                    <div className="border border-gray-700 p-4 rounded-lg bg-gray-900 text-center relative">
                      <input id="screenshot" type="file" className="hidden" onChange={handleScreenshotChange} />
                      <label htmlFor="screenshot" className="cursor-pointer text-blue-400 hover:underline">Upload Screenshot</label>
                      {screenshotPreview && (
                        <div className="relative mt-4">
                          <img src={screenshotPreview} alt="Profile Screenshot" className="rounded-lg w-full max-h-40 object-cover" />
                          <button type="button" onClick={removeScreenshot} className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1">
                            <X size={16} />
                          </button>
                        </div>
                      )}
                    </div>
                    {errors.screenshot && <p className="text-red-500 text-sm">{errors.screenshot}</p>}
                  </div>
                  {/* <div className="flex justify-between"> */}
                  {/* <Button type="button" onClick={() => ValidateNextStep(2)} className="w-full bg-blue-500 hover:bg-blue-600">Next</Button> */}
                  <Button type="button" onClick={(e) => UploadScreenshot(e, 2)} className="w-full bg-blue-500 hover:bg-blue-600">Upload & Next</Button>
                  {/* <Button type="button" onClick={() => ValidateNextStep(2)} className="bg-gray-500 hover:bg-gray-600">Back</Button>
                    <Button type="submit" className="bg-green-500 hover:bg-green-600">Submit</Button> */}
                  {/* </div> */}
                </>
              )}

              {step === 2 && (
                <>
                  <div>
                    <Label className="text-gray-300" htmlFor="profilePicture">Subscribed Screenshot Proof</Label>
                    <div className="border border-gray-700 p-4 rounded-lg bg-gray-900 text-center relative">
                      <input id="profilePicture" type="file" className="hidden" onChange={handleProfilePicChange} />
                      <label htmlFor="profilePicture" className="cursor-pointer text-blue-400 hover:underline">Upload</label>
                      {(profilePicPreview) && (
                        <div className="relative mt-4">
                          <img src={profilePicPreview} alt="Profile Picture" className="rounded-lg w-full max-h-40 object-cover" />
                          <button type="button" onClick={removeProfilePic} className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1">
                            <X size={16} />
                          </button>
                        </div>
                      )}
                    </div>
                    {errors.profiePic && <p className="text-red-500 text-sm">{errors.profiePic}</p>}
                  </div>
                  <div className="flex justify-between">
                    <Button type="button" onClick={() => ValidateNextStep(1)} className="bg-gray-500 hover:bg-gray-600">Back</Button>
                    {/* <Button type="button" onClick={() => ValidateNextStep(3)} className="bg-blue-500 hover:bg-blue-600">Next</Button> */}
                    <Button type="button" onClick={(e) => UploadProfilePic(e, 3)} className="bg-blue-500 hover:bg-blue-600">Upload & Next</Button>
                    {/* <Button type="button" onClick={() => ValidateNextStep(4)} className="bg-gray-500 hover:bg-gray-600">Back</Button>
                    <Button type="submit" className="bg-green-500 hover:bg-green-600">Submit</Button> */}
                  </div>
                </>
              )}

              {step === 6 && (
                <>
                  <div>
                    <p className="text-green-400 text-center">Thank You for Completed Your Profile.</p>
                    <p className="text-gray-300 text-center">  Registration successful! </p>
                  </div>
                  <div className="flex justify-between">

                    <Button type="button" onClick={() => ValidateNextStep(1)} className="bg-gray-500 hover:bg-gray-600">Edit</Button>
                    <Button type="button" onClick={() => navigate('/')} className="bg-blue-500 hover:bg-blue-600">Go To HomePage</Button>
                  </div>

                </>
              )}
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
