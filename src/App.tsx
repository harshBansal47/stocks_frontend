import "./App.css";
import { Index } from "./components/features/RouteManager";
import { AuthProvider } from "./components/features/AuthContext";



const App = () => (
  <AuthProvider>
     <Index/>
  </AuthProvider>
);

export default App;