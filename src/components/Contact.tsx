import React from "react";
import { FaWhatsapp, FaEnvelope, FaPhone } from "react-icons/fa"; // Icons for contact details

const Contact: React.FC = () => {
  return (
    <div className="bg-gray-900 text-white min-h-screen flex flex-col items-center justify-center px-6">
      {/* Contact Header */}
      <h1 className="text-4xl font-bold text-blue-400 mb-6">Contact Us</h1>
      <p className="text-lg text-gray-400 text-center max-w-2xl">
        Have any questions or need support? Feel free to reach out to us via WhatsApp, Email, or Call.
      </p>

      {/* Contact Icons */}
      <div className="flex space-x-6 mt-6">
        <a href="https://wa.me/+917017231643" target="_blank" rel="noopener noreferrer">
          <FaWhatsapp className="text-green-500 text-4xl hover:text-green-400 transition duration-300" />
        </a>
        {/* <a href="mailto:hmgxcarryadder@gmail.com"> */}
          <FaEnvelope className="text-blue-400 text-4xl hover:text-blue-300 transition duration-300" />
        {/* </a> */}
        <a href="tel:+917017231643">
          <FaPhone className="text-yellow-400 text-4xl hover:text-yellow-300 transition duration-300" />
        </a>
      </div>

      {/* About Us Section */}
      <div className="mt-12 text-center max-w-3xl">
        <h2 className="text-2xl font-semibold text-blue-400">About Us</h2>
        <p className="text-gray-400 mt-4">
          We are passionate about competitive gaming and organizing the best BGMI tournaments for players worldwide.
          Our mission is to provide a fair and thrilling esports experience with exciting rewards and intense battles.
          Join us, compete with the best, and become the champion!
        </p>
      </div>
      
      {/* Contact Form */}
      {/* <div className="mt-12 bg-gray-800 p-6 rounded-lg shadow-md w-full max-w-lg">
        <h3 className="text-xl font-semibold text-center text-blue-400">Send Us a Message</h3>
        <form className="mt-6 space-y-4">
          <input
            type="text"
            placeholder="Your Name"
            className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400"
            required
          />
          <input
            type="email"
            placeholder="Your Email"
            className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400"
            required
          />
          <textarea
            placeholder="Your Message"
            className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 h-32"
            required
          ></textarea>
          <button
            type="submit"
            className="w-full bg-blue-500 hover:bg-blue-600 text-white font-semibold py-3 rounded-lg shadow-md transition duration-300"
          >
            Send Message
          </button>
        </form>
      </div> */}
    </div>
  );
};

export default Contact;
