import { Link } from "react-router-dom";


const Footer = () => {
  return (
    <footer className="bg-gray-800 text-white p-4 shadow-lg shadow-gray-700">
      <div className="container mx-auto text-center">
        <p>&copy; {new Date().getFullYear()} HMG x Tournament. All rights reserved.</p>
        <div className="flex justify-center space-x-4 mt-2">
          <Link to="/terms-and-conditions" className="hover:text-blue-400">Terms & Conditions</Link>
          <Link to="/privacy-policy" className="hover:text-blue-400">Privacy Policy</Link>
          <Link to="/contact" className="hover:text-blue-400">Contact Us</Link>
        </div>
      </div>
    </footer>
  );
};


export default Footer;