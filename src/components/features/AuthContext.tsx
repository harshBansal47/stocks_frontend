import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { encryptData,decryptData } from "../../utilities/cryptoUtils";
import { GetAuthMe } from "../apis/get";
import {jwtDecode} from "jwt-decode";

interface User {
  email: string;
  phone: string;
  role: string;
  userId: string;
}

interface JwtPayload {
  userId: string;
  exp:number;
}

interface AuthContextType {
  token: string | null;
  user: User | null;
  loading: boolean;
  authorized: boolean;
  setToken: (token: string | null) => void;
  setUser: (user: User | null) => void;
  logout: () => void;
  login:(token:string,user:User)=>void;
  verifyAuth: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [token, setTokenState] = useState<string | null>(null);
  const [user, setUserState] = useState<User | null>(null);
  const [loading, setLoading] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  // const navigate = useNavigate();
  // const location = useLocation();

  const login = (token: string, user: User) => {
    if (!token || !user) return;
    try {
      const decoded = jwtDecode<JwtPayload>(token);
      console.log("decoded",decoded)
      if (decoded.userId !== user.userId) throw new Error("User ID mismatch");
  
      setToken(token);
      setUser(user);
      setAuthorized(true);
    } catch (error) {
      console.error("Login failed: Invalid token or user.", error);
    }
  };
  

  const setToken  =(value: string | null) => {
    console.log("funct called settoken ",value)
    if (value) {
      localStorage.setItem("token", value);
      setTokenState(value);
    } else {
      localStorage.removeItem("token");
      setTokenState(null);
    }
  }

  const setUser = (value: User | null) => {
    console.log("func called setuser",value)
    let en_data = encryptData(value)
    if (en_data) {
      localStorage.setItem("user", en_data);
      setUserState(value);
    } else {
      localStorage.removeItem("user");
      setUserState(null);
    }
  }

  const logout =() => {
    setToken(null);
    setUser(null);
    setAuthorized(false);
    // navigate("/login", { state: { from: location.pathname } });
  }

  const verifyAuth = async () => {
    try {
      const response = await GetAuthMe();
      if (response.status === 401) {
        throw new Error("Unauthorized");
      }
      const result = await response.json();
      if (result.status === "success") {
        const userData = result.data;
        setToken(userData.token);
        setUser({
          email: userData.email,
          phone: userData.phone,
          role: userData.role,
          userId: userData.userId,
        });
        setAuthorized(true);
        return true;
      }
      throw new Error("Authentication failed");
    } catch (error) {
      logout();
      return false;
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let isMounted = true;
    const validate_token = async () => {
      const storedToken = localStorage.getItem("token");
      const storedUser = localStorage.getItem("user");

      if (storedToken && storedUser) {
        try {
          const decoded = jwtDecode<JwtPayload>(storedToken);
          const decrypted = decryptData(storedUser) as User;

          if (Date.now() > decoded.exp * 1000) {
            throw new Error("Token is expired");
          }          
  
          if (!decrypted?.userId || !decoded?.userId || decrypted.userId !== decoded.userId) {
            throw new Error("Token-user mismatch");
          }
  
          if (isMounted) {
            setTokenState(storedToken);
            setUserState(decrypted);
            setAuthorized(true);
          }
        } catch (error) {
          console.error("Auth validation error:", error);
          await verifyAuth(); 
        }
      } else {
        if (isMounted) {
          setTokenState(null);
          setUserState(null);
          setAuthorized(false);
        }
      }
  
      if (isMounted) {
        setLoading(false);
      }
    };
  
    validate_token();
    return () => { isMounted = false; };
  }, []);

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        loading,
        authorized,
        setToken,
        setUser,
        logout,
        login,
        verifyAuth
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};