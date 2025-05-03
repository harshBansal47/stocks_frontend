import CryptoJS from "crypto-js";

// const SECRET_KEY =
//   import.meta.env.VITE_SECRET_ENCRYPT_KEY || "default-secret-key"; // Use env for production
const SECRET_KEY = "waliachandan";
/**
 * Encrypts a JavaScript object or string into ciphertext.
 * @param {any} data - The data to encrypt (object or string).
 * @returns {string} Encrypted string.
 */
export function encryptData(data: any) {
  try {
    const dataString = typeof data === "string" ? data : JSON.stringify(data);
    return CryptoJS.AES.encrypt(dataString, SECRET_KEY).toString();
  } catch (error) {
    console.error("Encryption error:", error);
    return null;
  }
}

/**
 * Decrypts an encrypted string back into its original form.
 * @param {string} encryptedData - The encrypted ciphertext string.
 * @returns {any} Decrypted object or string, or null on failure.
 */
export function decryptData(encryptedData: any) {
  try {
    const bytes = CryptoJS.AES.decrypt(encryptedData, SECRET_KEY);
    const decryptedString = bytes.toString(CryptoJS.enc.Utf8);
    return JSON.parse(decryptedString);
  } catch (error) {
    console.error("Decryption error:", error);
    return null;
  }
}
