// import { useState, useCallback, useEffect } from "react";
// import axios from "axios";
// // import { toast } from "react-toastify";
// import { DhanStock } from "../interfaces";
// import { host } from "../../utilities/util";
// import { addToWatchListDhanFormatAPI } from "../apis/post";
// import { GetWatchListDhanFormat } from "../components/apis/get";
// import { useAuth } from "../features/AuthContext";
// import { deleteStockFromWatchList } from "../apis/delete";

// export const UseWatchlistManager = () => {
//   const { authorized, user, token, loading: authLoading } = useAuth();
//   const [addedStocks, setAddedStocks] = useState<DhanStock[]>([]);
//   const [stocksData, setStocksData] = useState<DhanStock[]>([]);
//   const [loadingWatchlist, setLoadingWatchlist] = useState(false);

//   const fetchWatchlist = useCallback(async () => {
//     // First verify authentication


//     setLoadingWatchlist(true);
//     toast.info("📥 Fetching watchlist...");

//     try {
//       const response = await GetWatchListDhanFormat();
//       const watchlist: DhanStock[] = response || [];

//       setAddedStocks(watchlist);
//       setStocksData(watchlist);
//       toast.success("✅ Watchlist loaded successfully!");
//     } catch (error: any) {
//       console.error(
//         "❌ Error fetching watchlist:",
//         error.response?.data || error.message
//       );
//       toast.error("Failed to load watchlist.");
//     } finally {
//       setLoadingWatchlist(false);
//     }
//   }, [authorized]);

//   const addToWatchlist = async (stocks: DhanStock[]) => {
//     if (!authorized) {
//       toast.error("Please login to modify watchlist");
//       return;
//     }

//     if (stocks.length === 0) {
//       toast.warning("No stocks selected to add.");
//       return;
//     }

//     toast.info("📤 Adding stocks to watchlist...");
//     try {
//       const response = await addToWatchListDhanFormatAPI(stocks);
//       if (response.ids.length > 0) {
//         setAddedStocks((prev) => {
//           const all = [...prev, ...stocks];
//           const unique = all.filter(
//             (stock, index, self) =>
//               index ===
//               self.findIndex((s) => s.security_id === stock.security_id)
//           );
//           return unique;
//         });
//         toast.success("✅ Stocks added to watchlist!");
//       } else {
//         toast.warning("⚠️ Unexpected response while adding stocks.");
//       }
//     } catch (error: any) {
//       console.error(
//         "❌ Error adding to watchlist:",
//         error.response?.data || error.message
//       );
//       toast.error("Failed to add stocks.");
//     }
//   };


//   const removeFromWatchlist = async (securityId: string) => {
//     if (!authorized) {
//       toast.error("Please login to modify watchlist");
//       return;
//     }

//     try {
//       let data  = [securityId]
//       const response = await deleteStockFromWatchList(data)

//       if (response.status === "success") {
//         setAddedStocks((prev) =>
//           prev.filter((stock) => stock.security_id !== securityId)
//         );
//         toast.success("✅ Stock removed from watchlist.");
//       } else {
//         toast.warning("⚠️ Failed to remove stock.");
//       }
//     } catch (error: any) {
//       console.error(
//         "❌ Error removing stock:",
//         error.response?.data || error.message
//       );
//       toast.error("Failed to remove stock.");
//     }
//   };

//   useEffect(() => {
//     if (!authLoading) { // Only fetch if auth check is complete
//       fetchWatchlist();
//     }
//   }, [fetchWatchlist, authLoading]);

//   return {
//     addedStocks,
//     stocksData,
//     loadingWatchlist: loadingWatchlist || authLoading, // Combine loading states
//     fetchWatchlist,
//     addToWatchlist,
//     removeFromWatchlist,
//   };
// };

export const um = 0