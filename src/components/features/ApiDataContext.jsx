import React, { createContext, useContext, useEffect, useState } from "react";

const ApiDataContext = createContext();

export const ApiDataProvider = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    
  }, []);

  return (
    <ApiDataContext.Provider value={{ searchData, loading, error }}>
      {children}
    </ApiDataContext.Provider>
  );
};

export const useApiData = () => useContext(ApiDataContext);
