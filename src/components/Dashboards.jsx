import { useState, useEffect, useCallback, useRef } from 'react'
import axios from 'axios'
import { ArrowUp, ArrowDown, TrendingUp, Bell } from 'lucide-react';
import { Plus, Clock, Settings, X, Loader, User } from "lucide-react"
import { FixedSizeList as List } from "react-window";
import { Route, useNavigate } from 'react-router-dom'
import { host, IsNull, localStoreObjects } from '../utilities/util'
import debounce from "lodash.debounce";
import { toast, ToastContainer } from "react-toastify";  // ✅ Import Toastify
import "react-toastify/dist/ReactToastify.css";

export default function ProfessionalInterface() {
    const [windowReference, setWindowReference] = useState(null);
    const [requestToken, setRequestToken] = useState("");
    const fetchDataCalled = useRef(false); // ✅ Prevent multiple calls
    const [showAddStocks, setShowAddStocks] = useState(false)
    const [showSettings, setShowSettings] = useState(false)
    const [isRunning, setIsRunning] = useState(false)
    const [showLogicBuilder, setShowLogicBuilder] = useState(false)
    const [showAlertSystem, setShowAlertSystem] = useState(false)
    const [searchQuery, setSearchQuery] = useState('')
    const [selectedStocks, setSelectedStocks] = useState([])
    const [filteredStocks, setFilteredStocks] = useState([]);
    const [addedStocks, setAddedStocks] = useState([])
    const [stocksData, setStocksData] = useState([])
    const [prices, setPrices] = useState([
        { label: 'Nifty 50', currentPrice: 17652.9, previousPrice: 17600.0 },
        { label: 'India VIX', currentPrice: 13.48, previousPrice: 14.5 },
        { label: 'US Dollar', currentPrice: 82.36, previousPrice: 82.50 },
        { label: 'BTC', currentPrice: 27890.12, previousPrice: 27700.12 },
        {label:'GOLD',currentPrice:89200, previousPrice:87300}
    ]);
    const [recentOrders, setRecentOrders] = useState([
        { id: 1, orderId: 'ORD12345', stock: 'AAPL', quantity: 10, orderType: 'Buy', time: '09:15 AM' },
        { id: 2, orderId: 'ORD12346', stock: 'GOOGL', quantity: 5, orderType: 'Sell', time: '09:32 AM' },
        { id: 3, orderId: 'ORD12347', stock: 'MSFT', quantity: 8, orderType: 'Buy', time: '09:45 AM' },
        { id: 4, orderId: 'ORD12348', stock: 'AMZN', quantity: 12, orderType: 'Sell', time: '10:01 AM' },
      ]);
      
      const [pendingOrders, setPendingOrders] = useState([
        { id: 5, orderId: 'ORD12349', stock: 'TSLA', quantity: 7, orderType: 'Buy', time: '10:14 AM' },
        { id: 6, orderId: 'ORD12350', stock: 'INFY', quantity: 15, orderType: 'Sell', time: '10:20 AM' },
      ]);
      
      const [failedOrders, setFailedOrders] = useState([
        { id: 7, orderId: 'ORD12351', stock: 'NFLX', quantity: 4, orderType: 'Buy', time: '10:28 AM' },
        { id: 8, orderId: 'ORD12352', stock: 'TCS', quantity: 9, orderType: 'Sell', time: '10:30 AM' },
      ]);
      
    const [loadingStocks, setLoadingStocks] = useState(false);
    const [loadingWatchlist, setLoadingWatchlist] = useState(false);
    const [loadingAddStocks, setLoadingAddStocks] = useState(false);
    const [loading, setLoading] = useState(true)

    const showToast = (message, type = "info") => {
        if (type === "success") toast.success(message);
        else if (type === "error") toast.error(message);
        else if (type === "warning") toast.warning(message);
        else toast.info(message);
    };


    // useEffect(() => {handleLogout()}, [])


    // Function to fetch stocks and watchlist together
    const fetchData = useCallback(async () => {
        if (fetchDataCalled.current) return; // ✅ Skip if already called
        fetchDataCalled.current = true;

        setLoading(true);
        showToast("Fetching stock data...", "info");

        try {
            const [stockResponse, watchlistResponse] = await Promise.all([
                axios.get(`${host}get-instruments-data`),
                axios.get(`${host}get-watchlist`),
            ]);

            setStocksData(stockResponse.data || []);
            setAddedStocks(watchlistResponse.data.map((stock) => stock._id) || []);

            showToast("Stocks and watchlist loaded successfully!", "success");
        } catch (error) {
            showToast("Error fetching stock data!", "error");
            console.error("❌ Error fetching data:", error.message);
        } finally {
            setLoading(false);
        }
    }, []);

    // Debounced version of fetchData to avoid multiple calls
    const debouncedFetchData = useCallback(debounce(fetchData, 500), []);

    // Fetch data on component mount
    useEffect(() => {
        debouncedFetchData();
    }, [debouncedFetchData]);


    // const filteredStocks = stocksData.filter(stock =>
    //     stock.tradingsymbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
    //     stock.name.toLowerCase().includes(searchQuery.toLowerCase())
    // )
    const handleSearch = useCallback(
        debounce((query) => {
            if (!query) {
                setFilteredStocks([]);
                return;
            }
            const result = stocksData.filter(
                (stock) =>
                    stock.tradingsymbol.toLowerCase().includes(query.toLowerCase()) ||
                    stock.name.toLowerCase().includes(query.toLowerCase())
            );
            setFilteredStocks(result);
        }, 300),
        [stocksData]
    );
    const handleLogout = () => {
        console.log('Logging out...');
        // Perform your actual logout logic here (e.g., clearing auth tokens, redirect)
    };

    // Updated Add Stocks Handler
    const handleAddStocks = async () => {
        if (selectedStocks.length === 0) {
            showToast("No stocks selected!", "warning");
            return;
        }

        showToast("Adding selected stocks...", "info");

        try {
            const response = await axios.post(host + "add-to-watchlist", selectedStocks, {
                headers: { "Content-Type": "application/json" },
            });

            if (response.status === 201) {
                showToast("Stocks added successfully!", "success");

                // Merge new stocks with existing ones
                setAddedStocks((prev) => {
                    const updatedStocks = new Set([...prev, ...selectedStocks]);
                    return Array.from(updatedStocks);
                });

                // Clear selections after successful API call
                setSelectedStocks([]);
                setSearchQuery('');
                setShowAddStocks(false);
            } else {
                showToast("Unexpected response while adding stocks!", "warning");
            }
        } catch (error) {
            showToast("Error adding stocks!", "error");
            console.error("❌ Error adding stocks:", error.response?.data || error.message);
        }
    };

    const GenerateRequestTokenUrl = async () => {
        try {
            showToast("Fetching Request token url...")
            const response = await axios.get(host + "generate-request-token", {
                headers: { "Content-Type": "application/json" },
            });
            console.log(response.data)
            if (response.status === 200) {
                console.log("✅ Tokne url generated successfull:", response.data.token_url);
                showToast(`✅ ${response.data.message}`)
                // (response.data.token_url);
                return response.data.token_url
            } else {
                console.error("⚠️ Unexpected response:", response.data.message);
                showToast(`⚠️ Unexpected response: ${response.data.message}`)
                return ""
            }
        } catch (error) {
            showToast("❌ Error generating token url")
            console.error("❌ Error adding stock:", error.response?.data || error.message);
            return ""
        }
    };


    const removeStock = async (instoken) => {
        try {
            const response = await axios.delete(host + "remove-from-watchlist", {
                data: [instoken],
                headers: { "Content-Type": "application/json" },
            });

            if (response.status === 200) {
                console.log("✅ Stock removed:", response.data.message);
                setAddedStocks((prev) => prev.filter((stock) => stock != instoken));
            } else {
                console.error("⚠️ Unexpected response:", response.data);
            }
        } catch (error) {
            console.error("❌ Error removing stock:", error.response?.data || error.message);
        }
    };

    const handleShowAddStocks = () => {
        setLoadingAddStocks(true); // Start loading

        // Simulate a small delay before opening the popup
        setTimeout(() => {
            setShowAddStocks(true);
            setLoadingAddStocks(false); // Stop loading once popup appears
        }, 1000); // 1 second delay for effect
    };
    // Handle search input change
    const handleInputChange = (e) => {
        setSearchQuery(e.target.value);
        handleSearch(e.target.value);
    };

    // Handle stock selection
    const handleStockSelection = (id) => {
        setSelectedStocks((prev) =>
            prev.includes(id) ? prev.filter((stockId) => stockId !== id) : [...prev, id]
        );
    };


    const handleGenerateRequestToken = async (url = "") => {
        // Open the login URL in a new window
        const token_url = await GenerateRequestTokenUrl()
        console.log("TOKNE URL:", token_url)

        if (!token_url) return;

        const newWindow = window.open("http://localhost:3000/", "_blank", "width=600,height=400");
        setWindowReference(newWindow);


        window.addEventListener("message", (event) => {
            try {
                console.log("📩 Received message:", event);

                // ✅ Ensure the message comes from the correct origin
                if (event.origin !== "http://localhost:3000") return;

                // Get the current URL from the event data
                let currentURL = event.data.url;
                console.log("🌍 Current URL:", currentURL);

                console.log("🔴 Login not found initially, redirecting user...");
                newWindow.location.href = token_url;

                newWindow.postMessage({ action: "navigate" }, "http://localhost:3000"); // Ask the child to send its URL
                setTimeout(() => {
                    newWindow.location.href = "https://waliachandan.com/?action=login&type=login&status=success&request_token=jdb43RzZpEYgJXt4g4CBB4pOgH78Q7xA"
                }, 5000)




                if (currentURL.includes("request_token")) {
                    console.log("🔄 request_token not detected, waiting for request token...");

                    // Set an interval to keep checking the URL in the new window
                    const checkRequestTokenComplete = setInterval(() => {
                        try {
                            newWindow.postMessage({ action: "request_token_check" }, "http://localhost:3000"); // Ask the child to send its URL
                        } catch (err) {
                            console.warn("⚠️ Cannot send message to new window.");
                            clearInterval(checkRequestTokenComplete);
                        }
                    }, 3000); // Check every 2 seconds
                }

                // ✅ If "login" is in the URL, start monitoring until it disappears
                if (currentURL.includes("login")) {
                    console.log("🔄 Login detected, waiting for completion...");

                    // Set an interval to keep checking the URL in the new window
                    const checkLoginComplete = setInterval(() => {
                        try {
                            newWindow.postMessage({ action: "check_url" }, "http://localhost:3000"); // Ask the child to send its URL
                        } catch (err) {
                            console.warn("⚠️ Cannot send message to new window.");
                            clearInterval(checkLoginComplete);
                        }
                    }, 2000); // Check every 2 seconds
                }
                // else {
                //     console.log("🔴 Login not found initially, redirecting user...");
                //     newWindow.location.href = token_url;

                //     newWindow.postMessage({ action: "navigate" }, "http://localhost:3000"); // Ask the child to send its URL
                //     setTimeout(() => {
                //         newWindow.location.href = "https://waliachandan.com/?action=login&type=login&status=success&request_token=jdb43RzZpEYgJXt4g4CBB4pOgH78Q7xA"
                //     }, 5000)

                // // ✅ Monitor when "request_token" appears in the URL
                // const checkRequestToken = setInterval(() => {
                //     try {
                //         let updatedURL = newWindow.location.href;
                //         console.log("🔍 Checking updated URL:", updatedURL);

                //         // Extract request_token from the URL
                //         const urlParams = new URL(updatedURL).searchParams;
                //         const requestToken = urlParams.get("request_token");

                //         if (requestToken) {
                //             console.log("✅ Request Token Found:", requestToken);
                //             setRequestToken(requestToken)
                //             // Send token to parent window (optional)
                //             window.opener.postMessage({ request_token: requestToken }, "http://localhost:3000");

                //             // Close the window after 2 seconds
                //             setTimeout(() => {
                //                 newWindow.close();
                //                 console.log("🛑 Window closed after retrieving token.");
                //             }, 2000);

                //             clearInterval(checkRequestToken); // Stop checking
                //         }
                //     } catch (err) {
                //         console.warn("⚠️ Cannot access window location due to cross-origin policy.");
                //         clearInterval(checkRequestToken);
                //     }
                // }, 2000); // Check every 2 seconds
                // }
            } catch (error) {
                console.warn("⚠️ Error processing message:", error);
            }
        }, false);
    };

    const navigate = useNavigate();

    const [showAlertPanel, setShowAlertPanel] = useState(false);

    // Example alert data
    const allAlerts = [
        {
            id: 1,
            type: 'Order Executed',
            message: 'Order #12345 was executed.',
            timestamp: '2025-03-10 10:30:00',
        },
        {
            id: 2,
            type: 'Order Canceled',
            message: 'Order #54321 was canceled.',
            timestamp: '2025-03-10 11:00:00',
        },
        {
            id: 3,
            type: 'Filter Applied',
            message: 'Applied filter: "Nifty 50".',
            timestamp: '2025-03-10 11:05:00',
        },
    ];

    // Alert filtering
    const alertTypes = ['All', 'Order Executed', 'Order Canceled', 'Filter Applied'];
    const [selectedType, setSelectedType] = useState('All');

    const openAlert = () => setShowAlertPanel(true);
    const closeAlert = () => setShowAlertPanel(false);


    return (
        <div className="flex h-screen bg-gray-50">
            {/* Sidebar */}
            <div className="w-64 bg-white border-r">
                <nav className="p-3 space-y-4">
                    {/* ➕ Add Stocks Section */}
                    <section>
                        <button
                            className="w-full flex items-center px-4 py-2 text-sm font-medium rounded-md hover:bg-gray-100 mt-4"
                            onClick={handleShowAddStocks}
                            disabled={loadingAddStocks}
                        >
                            {loadingAddStocks ? (
                                <span className="flex items-center">
                                    <Loader className="mr-2 h-4 w-4 animate-spin" /> Loading...
                                </span>
                            ) : (
                                <span className="flex items-center">
                                    <Plus className="mr-2 h-4 w-4" /> Add Stocks - <span className='text-gray-500'>Selected ({addedStocks.length})</span>
                                </span>
                            )}
                        </button>

                        {/* Added Stocks List */}
                        <div className="mt-2 max-h-64 overflow-y-auto">
                            <div className="space-y-1">
                                {(addedStocks.length > 0 && stocksData.length > 0) ? (
                                    addedStocks.map(stockId => {
                                        const stock = stocksData.find(s => s.instrument_token == stockId);
                                        if (!stock) return null;
                                        return (
                                            <div
                                                key={stock.instrument_token}
                                                className="flex items-center justify-between p-1 rounded-md hover:bg-gray-50 text-xs"
                                            >
                                                <div className="leading-tight">
                                                    <div className="font-medium">{stock.tradingsymbol}</div>
                                                    <div className="text-gray-500">{stock.name}</div>
                                                </div>
                                                <button
                                                    className="p-0.5 rounded-full hover:bg-gray-200"
                                                    onClick={() => removeStock(stock.instrument_token)}
                                                >
                                                    <X className="h-3 w-3 text-gray-500" />
                                                </button>
                                            </div>
                                        );
                                    })
                                ) : (
                                    <div className="p-2 text-sm text-gray-400">No stocks added yet</div>
                                )}
                            </div>
                        </div>
                    </section>

                    <div className="border-t my-2"></div>

                    {/* 🕒 Recent Orders Section */}
                    <div className="space-y-4 text-[11px] text-gray-800 font-medium">
  {/* 🔄 Recent Orders */}
  <section>
    <div className="text-gray-500 font-semibold mb-1 uppercase">Recent Orders</div>
    <div className="max-h-32 overflow-y-auto divide-y divide-gray-200 pr-1">
      {recentOrders.length > 0 ? (
        recentOrders.map(order => (
          <div key={order.id} className="py-1.5">
            <div className="flex justify-between items-center">
              <span className="text-gray-600">{order.time}</span>
              <span
                className={`w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center
                  ${order.orderType === 'Buy' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}
              >
                {order.orderType === 'Buy' ? 'B' : 'S'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-900">{order.stock}</span>
              <span className="text-gray-700">{order.quantity} Shares</span>
            </div>
          </div>
        ))
      ) : (
        <div className="text-gray-400 italic py-2">No recent orders</div>
      )}
    </div>
  </section>

  {/* ⏳ Pending Orders */}
  <section>
    <div className="text-gray-500 font-semibold mb-1 uppercase">Pending Orders</div>
    <div className="max-h-32 overflow-y-auto divide-y divide-gray-200 pr-1">
      {pendingOrders.length > 0 ? (
        pendingOrders.map(order => (
          <div key={order.id} className="py-1.5">
            <div className="flex justify-between items-center">
              <span className="text-yellow-600">{order.time}</span>
              <span
                className={`w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center
                  ${order.orderType === 'Buy' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}
              >
                {order.orderType === 'Buy' ? 'B' : 'S'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-900">{order.stock}</span>
              <span className="text-yellow-700">{order.quantity} Shares</span>
            </div>
          </div>
        ))
      ) : (
        <div className="text-gray-400 italic py-2">No pending orders</div>
      )}
    </div>
  </section>

  {/* ❌ Failed Orders */}
  <section>
    <div className="text-gray-500 font-semibold mb-1 uppercase">Failed Orders</div>
    <div className="max-h-32 overflow-y-auto divide-y divide-gray-200 pr-1">
      {failedOrders.length > 0 ? (
        failedOrders.map(order => (
          <div key={order.id} className="py-1.5">
            <div className="flex justify-between items-center">
              <span className="text-red-600">{order.time}</span>
              <span
                className={`w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center
                  ${order.orderType === 'Buy' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}
              >
                {order.orderType === 'Buy' ? 'B' : 'S'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-900">{order.stock}</span>
              <span className="text-red-700">{order.quantity} Shares</span>
            </div>
          </div>
        ))
      ) : (
        <div className="text-gray-400 italic py-2">No failed orders</div>
      )}
    </div>
  </section>
</div>




                    <div className="border-t my-2"></div>

                    {/* ⚙️ Settings Button */}
                    <section>
                        <button
                            className="w-full flex items-center px-4 py-2 text-sm font-medium rounded-md hover:bg-gray-100"
                            onClick={() => setShowSettings(true)}
                        >
                            <Settings className="mr-2 h-4 w-4" />
                            Settings
                        </button>
                    </section>
                </nav>
            </div>


            {/* Main Content */}
            <div className="flex-1 ">
                <div className="h-full bg-white  shadow">
                    {/* <div className="px-6 py-4 border-b flex justify-between items-center">
                        <h2 className="text-xl font-semibold">Dashboard</h2>
                        <button className="bg-blue-500 text-white px-4 py-2 rounded" onClick={() => { handleGenerateRequestToken() }}>Generate Request Token</button>
                    </div> */}
                    <div className="border-b px-6 py-3 flex items-center justify-between">
                        {/* Left side: Price Indicators */}
                        <div className="flex space-x-4 overflow-auto">
                            {prices.map((item) => {
                                const change = item.currentPrice - item.previousPrice;
                                const percentageChange = (change / item.previousPrice) * 100;
                                return (
                                    <PriceIndicator
                                        key={item.label}
                                        label={item.label}
                                        currentPrice={item.currentPrice}
                                        priceChange={change}
                                        percentageChange={percentageChange}
                                    />
                                );
                            })}
                        </div>

                        {/* Right side: Profile Icon + Logout Menu */}
                        <ProfileMenu onLogout={handleLogout} />
                    </div>
                    <div className="flex flex-wrap gap-2 ">
                        {/* Left: Trending Stocks Section */}
                        <div className="flex-1  max-w-[45%]">
                            <TrendingStocksSection />
                        </div>

                        {/* Right: Start/Stop Button Section */}
                        <div className="w-full md:w-[40%] max-w-sm  mt-6 px-6">
                            <div className="h-full flex items-start justify-center">
                                <div className="w-full px-4 py-6 bg-white border border-gray-200 rounded-lg shadow">
                                    <h3 className="text-md font-semibold text-gray-800 mb-4 text-center">Control Panel</h3>

                                    <div className="flex flex-col space-y-3">
                                        <button
                                            className={`w-full px-4 py-2 text-sm font-medium rounded-md transition ${isRunning
                                                    ? 'bg-gray-300 cursor-not-allowed text-gray-700'
                                                    : 'bg-blue-600 hover:bg-blue-700 text-white'
                                                }`}
                                            onClick={() => setIsRunning(true)}
                                            disabled={isRunning}
                                        >
                                            Start
                                        </button>

                                        <button
                                            className={`w-full px-4 py-2 text-sm font-medium rounded-md transition ${!isRunning
                                                    ? 'bg-gray-300 cursor-not-allowed text-gray-700'
                                                    : 'bg-red-600 hover:bg-red-700 text-white'
                                                }`}
                                            onClick={() => setIsRunning(false)}
                                            disabled={!isRunning}
                                        >
                                            Stop
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>

                    </div>

                </div>
            </div>

            {/* Right Side Action Buttons */}
            <div className="fixed right-16 bottom-16 flex space-x-4">
                <button
                    className="w-44 px-6 py-3 text-sm font-medium text-white rounded-lg shadow-lg bg-gradient-to-r from-blue-500 to-blue-700 hover:from-blue-600 hover:to-blue-800 transition duration-300"
                    onClick={() => navigate('/logic-builder')}
                >
                    🔍 Logic Builder
                </button>

                <button
                    className="w-44 px-6 py-3 text-sm font-medium text-white rounded-lg shadow-lg bg-gradient-to-r from-red-500 to-red-700 hover:from-red-600 hover:to-red-800 transition duration-300"
                    onClick={openAlert}
                >
                    🚨 Alert System
                </button>
            </div>

            {/* Alert Panel (compact) */}
            <AlertPanel
                show={showAlertPanel}
                onClose={closeAlert}
                alerts={allAlerts}
                alertTypes={alertTypes}
                selectedType={selectedType}
                setSelectedType={setSelectedType}
            />


            {/* Add Stocks Popup */}
            {showAddStocks && (
                <PopupModal title="Add Stocks" width="500px" onClose={() => setShowAddStocks(false)}>
                    <input
                        type="text"
                        placeholder="Search stocks..."
                        className="w-full p-2 border rounded"
                        value={searchQuery}
                        onChange={handleInputChange}
                    />

                    {/* Virtualized List Rendering */}
                    <div className="h-64 overflow-y-auto border mt-2">
                        {filteredStocks.length > 0 ? (
                            <List
                                height={250} // Adjust height as needed
                                itemCount={filteredStocks.length}
                                itemSize={50} // Row height
                                width="100%"
                            >
                                {({ index, style }) => {
                                    const stock = filteredStocks[index];
                                    return (
                                        <div
                                            key={stock.instrument_token}
                                            style={style}
                                            className={`flex items-center justify-between px-4 py-2 ${selectedStocks.includes(stock.instrument_token)
                                                ? "bg-blue-50"
                                                : "hover:bg-gray-50"
                                                }`}
                                        >
                                            <div>
                                                <div className="font-medium">{stock.tradingsymbol}</div>
                                                <div className="text-sm text-gray-500">{stock.name}</div>
                                            </div>
                                            <input
                                                type="checkbox"
                                                checked={selectedStocks.includes(stock.instrument_token)}
                                                onChange={() => handleStockSelection(stock.instrument_token)}
                                            />
                                        </div>
                                    );
                                }}
                            </List>
                        ) : (
                            <div className="text-sm text-gray-400 text-center p-4">No results found.</div>
                        )}
                    </div>

                    <div className="flex justify-end space-x-2 mt-4">
                        <button className="px-4 py-2 text-sm bg-gray-100 rounded-md hover:bg-gray-200" onClick={() => setShowAddStocks(false)}>Cancel</button>
                        <button
                            className="px-4 py-2 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700"
                            disabled={selectedStocks.length === 0}
                            onClick={handleAddStocks}>
                            Add Selected ({selectedStocks.length})
                        </button>
                    </div>
                </PopupModal>
            )}


            {/* Settings Popup */}
            {showSettings && (
                <PopupModal
                    title="Settings"
                    onClose={() => setShowSettings(false)}
                >
                    <div className="space-y-4">
                        {/* Replace with actual settings content */}
                        <div className="text-sm text-gray-500">Settings content goes here.</div>
                    </div>
                </PopupModal>
            )}

            <ToastContainer position="top-right" autoClose={3000} hideProgressBar />
        </div>
    )
}


function PopupModal({ title, width = "500px", onClose, children }) {
    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-lg" style={{ width }}>
                <div className="px-6 py-4 border-b flex justify-between items-center">
                    <h2 className="text-xl font-semibold">{title}</h2>
                    <button className="p-1 rounded-full hover:bg-gray-200" onClick={onClose}>
                        <X className="h-5 w-5 text-gray-500" />
                    </button>
                </div>
                <div className="p-6">{children}</div>
            </div>
        </div>
    );
}


const PriceIndicator = ({ label, currentPrice, priceChange, percentageChange }) => {
    const isUp = priceChange >= 0;
    const absoluteChange = Math.abs(priceChange).toFixed(2);
    const absolutePercent = Math.abs(percentageChange).toFixed(2);

    return (
        <div className="flex flex-col bg-white shadow rounded-md px-3 py-2">
            {/* First line: Symbol name + small arrow */}
            <div className="flex items-center space-x-1">
                {isUp ? (
                    <ArrowUp className="w-3 h-3 text-green-500" />
                ) : (
                    <ArrowDown className="w-3 h-3 text-red-500" />
                )}
                <span className="text-sm font-bold text-gray-800">{label}</span>
            </div>

            {/* Second line: Price, Change, and Percent */}
            <div className="flex items-center space-x-2 mt-1">
                <span className="text-sm text-gray-600">{currentPrice.toFixed(2)}</span>
                <span
                    className={`text-xs font-medium ${isUp ? 'text-green-600' : 'text-red-600'
                        }`}
                >
                    {isUp ? '+' : '-'}
                    {absoluteChange} ({isUp ? '+' : '-'}
                    {absolutePercent}%)
                </span>
            </div>
        </div>
    );
};


const TABS = [
    'Gainers',
    'Losers',
    'Movers by volume',
    '52 week low',
    '52 week high',
];

// Filter options
const FILTERS = [
    'Nifty 50',
    'Nifty 100',
    'Nifty 200',
    'Nifty 500',
    'Nifty Auto',
    'Nifty IT',
    'Nifty Energy',
    'Nifty Pharma',
    'Nifty FMCG',
    'Bank Nifty',
    'Nifty Metal',
    'Nifty Midcap',
    'Nifty Smallcap',
];

// Mock data for demonstration
const MOCK_DATA = [
    {
        name: 'Reliance Industries',
        price: 2434.9,
        change: 12.5,
        percentage: 0.5,
        volume: '10.54M',
    },
    {
        name: 'TCS',
        price: 3083.75,
        change: -25.3,
        percentage: -0.81,
        volume: '4.23M',
    },
    {
        name: 'Infosys',
        price: 1398.2,
        change: 8.1,
        percentage: 0.58,
        volume: '2.98M',
    },
    {
        name: 'ICICI Bank',
        price: 891.6,
        change: 4.5,
        percentage: 0.51,
        volume: '2.72M',
    },
    {
        name: 'HDFC Bank',
        price: 1590.9,
        change: -10.2,
        percentage: -0.64,
        volume: '3.51M',
    },
    {
        name: 'Maruti Suzuki',
        price: 8743.0,
        change: 18.7,
        percentage: 0.21,
        volume: '1.12M',
    },
];

const TrendingStocksSection = () => {
    const [selectedFilter, setSelectedFilter] = useState(FILTERS[0]);
    const [showModal, setShowModal] = useState(false);
    const [activeTab, setActiveTab] = useState(TABS[0]);

    // Show only the top 5 in the main card
    const topFiveStocks = MOCK_DATA.slice(0, 5);

    const handleViewAll = () => setShowModal(true);
    const closeModal = () => setShowModal(false);

    return (
        <div className="mt-6 px-6 w-full">
            {/* Card Container */}
            <div className="bg-white border border-gray-200 shadow rounded-lg p-4">
                {/* Header with Icon */}
                <div className="flex items-center space-x-2 mb-3">
                    <h2 className="text-lg font-semibold text-gray-800">Trending Stocks</h2>
                    <TrendingUp className="w-5 h-5 text-blue-500" />
                </div>

                {/* Filter + View All Row */}
                <div className="flex items-center justify-between mb-3">
                    <div>
                        <label
                            htmlFor="indexFilter"
                            className="mr-2 text-sm font-medium text-gray-700"
                        >
                            Select Index/Category:
                        </label>
                        <select
                            id="indexFilter"
                            value={selectedFilter}
                            onChange={(e) => setSelectedFilter(e.target.value)}
                            className="text-sm border rounded-md px-2 py-1 focus:outline-none"
                        >
                            {FILTERS.map((filterOption) => (
                                <option key={filterOption} value={filterOption}>
                                    {filterOption}
                                </option>
                            ))}
                        </select>
                    </div>
                    <button
                        onClick={handleViewAll}
                        className="bg-emerald-400 text-white px-3 py-1.5 rounded text-sm"
                    >
                        View All
                    </button>
                </div>

                {/* Tabs in Main View */}
                <div className="flex items-center space-x-4 border-b border-gray-200 mb-3">
                    {TABS.map((tab) => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`text-sm py-2 px-1 font-medium border-b-2 ${activeTab === tab
                                ? 'border-blue-500 text-blue-600'
                                : 'border-transparent text-gray-500 hover:text-gray-700'
                                }`}
                        >
                            {tab}
                        </button>
                    ))}
                </div>

                {/* Compact Table (Top 5) */}
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 text-sm">
                        <tbody>
                            {topFiveStocks.map((stock) => {
                                const isUp = stock.change >= 0;
                                const priceClass = isUp ? 'text-green-600' : 'text-red-600';
                                const absChange = Math.abs(stock.change).toFixed(2);
                                const absPercent = Math.abs(stock.percentage).toFixed(2);

                                return (
                                    <tr
                                        key={stock.name}
                                        className="border-b last:border-none hover:bg-gray-50"
                                    >
                                        <td className="px-2 py-1">
                                            <div className="font-semibold text-gray-800">
                                                {stock.name}
                                            </div>
                                            <div className="text-xs text-gray-500">
                                                Volume: {stock.volume}
                                            </div>
                                        </td>

                                        <td className="px-2 py-1 text-right">
                                            <div className="text-gray-700 font-medium">
                                                {stock.price.toFixed(2)}
                                            </div>
                                            <div className={`text-xs font-semibold ${priceClass}`}>
                                                {isUp ? '+' : '-'}
                                                {absChange} ({isUp ? '+' : '-'}
                                                {absPercent}%)
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Modal (Full List + Tabs + Filter) */}
            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center">
                    {/* Overlay */}
                    <div
                        className="absolute inset-0 bg-black bg-opacity-50"
                        onClick={closeModal}
                    />

                    {/* Modal Content */}
                    <div className="relative bg-white w-full max-w-4xl mx-auto rounded shadow-lg z-50">
                        {/* Modal Header */}
                        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
                            <h3 className="font-semibold text-gray-800">All Trending Stocks</h3>
                            <button
                                onClick={closeModal}
                                className="text-gray-400 hover:text-gray-500"
                            >
                                ✕
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="p-4 max-h-[75vh] overflow-y-auto">
                            {/* Modal Filter + Tabs */}
                            <div className="mb-4">
                                <label
                                    htmlFor="modalIndexFilter"
                                    className="mr-2 text-sm font-medium text-gray-700"
                                >
                                    Select Index/Category:
                                </label>
                                <select
                                    id="modalIndexFilter"
                                    value={selectedFilter}
                                    onChange={(e) => setSelectedFilter(e.target.value)}
                                    className="text-sm border rounded-md px-2 py-1 focus:outline-none mr-6"
                                >
                                    {FILTERS.map((filterOption) => (
                                        <option key={filterOption} value={filterOption}>
                                            {filterOption}
                                        </option>
                                    ))}
                                </select>

                                <div className="flex items-center space-x-4 border-b border-gray-200 mt-3">
                                    {TABS.map((tab) => (
                                        <button
                                            key={tab}
                                            onClick={() => setActiveTab(tab)}
                                            className={`text-sm py-2 px-1 font-medium border-b-2 ${activeTab === tab
                                                ? 'border-blue-500 text-blue-600'
                                                : 'border-transparent text-gray-500 hover:text-gray-700'
                                                }`}
                                        >
                                            {tab}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Full Table */}
                            <table className="min-w-full divide-y divide-gray-200 text-sm">
                                <tbody>
                                    {MOCK_DATA.map((stock, idx) => {
                                        const isUp = stock.change >= 0;
                                        const priceClass = isUp ? 'text-green-600' : 'text-red-600';
                                        const absChange = Math.abs(stock.change).toFixed(2);
                                        const absPercent = Math.abs(stock.percentage).toFixed(2);

                                        return (
                                            <tr
                                                key={`${stock.name}-${idx}`}
                                                className="border-b last:border-none hover:bg-gray-50"
                                            >
                                                <td className="px-4 py-3">
                                                    <div className="font-semibold text-gray-800">
                                                        {stock.name}
                                                    </div>
                                                    <div className="text-xs text-gray-500">
                                                        Volume: {stock.volume}
                                                    </div>
                                                </td>

                                                <td className="px-4 py-3 text-right">
                                                    <div className="text-gray-700 font-medium">
                                                        {stock.price.toFixed(2)}
                                                    </div>
                                                    <div className={`text-xs font-semibold ${priceClass}`}>
                                                        {isUp ? '+' : '-'}
                                                        {absChange} ({isUp ? '+' : '-'}
                                                        {absPercent}%)
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        {/* Modal Footer */}
                        <div className="flex justify-end px-4 py-3 border-t border-gray-200">
                            <button
                                onClick={closeModal}
                                className="text-sm font-medium px-4 py-2 border rounded hover:bg-gray-100"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

const ProfileMenu = ({ onLogout }) => {
    const [isOpen, setIsOpen] = useState(false);
    const menuRef = useRef(null);

    // Optional: Close the dropdown if user clicks outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (menuRef.current && !menuRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    const toggleMenu = () => {
        setIsOpen((prev) => !prev);
    };

    return (
        <div className="relative" ref={menuRef}>
            <button
                type="button"
                onClick={toggleMenu}
                className="inline-flex items-center p-1 rounded hover:bg-gray-100 focus:outline-none"
            >
                <User className="w-5 h-5 text-[#334155]" />
            </button>

            {isOpen && (
                <div className="absolute right-0 mt-2 w-32 bg-white border border-gray-200 rounded shadow-md">
                    <button
                        onClick={onLogout}
                        className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 focus:outline-none"
                    >
                        Logout
                    </button>
                </div>
            )}
        </div>
    );
};


const AlertPanel = ({
    show,
    onClose,
    alertTypes,
    selectedType,
    setSelectedType,
    alerts,
}) => {
    if (!show) return null; // Don't render anything if not open

    // Filter the alerts
    const filteredAlerts = alerts.filter((alert) =>
        selectedType === 'All' ? true : alert.type === selectedType
    );

    return (
        <div className="fixed inset-0 z-50 flex">
            {/* Overlay - clicking closes panel */}
            <div
                className="absolute inset-0 bg-black bg-opacity-40"
                onClick={onClose}
            />

            {/* Side Panel */}
            {/* Add a transition class for a subtle slide-in effect: translate-x-full -> translate-x-0 */}
            <div className="relative w-72 bg-white shadow-2xl ml-auto h-full transform transition-transform duration-300 ease-in-out">
                {/* Header */}
                <div className="flex items-center justify-between px-3 py-3 bg-gray-50 text-white">
                    <div className="flex items-center space-x-2">
                        <Bell className="w-4 h-4 text-gray-800" />
                        <h2 className="text-sm font-semibold text-gray-800">Alerts</h2>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-gray-600 hover:text-gray-800 text-sm"
                    >
                        ✕
                    </button>
                </div>

                {/* Filter Dropdown */}
                <div className="px-3 py-2 border-b bg-gray-50">
                    <label
                        htmlFor="alertFilter"
                        className="block text-xs font-medium text-gray-700 mb-1"
                    >
                        Filter Alerts:
                    </label>
                    <select
                        id="alertFilter"
                        value={selectedType}
                        onChange={(e) => setSelectedType(e.target.value)}
                        className="w-full border border-gray-200 rounded px-2 py-1 text-xs 
                         focus:outline-none focus:ring-1 focus:ring-[#334155] 
                         hover:border-gray-300 transition"
                    >
                        {alertTypes.map((type) => (
                            <option key={type} value={type}>
                                {type}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Alerts List */}
                <div className="px-3 py-2 overflow-y-auto h-[calc(100%-100px)] bg-white">
                    {filteredAlerts.length === 0 ? (
                        <div className="text-xs text-gray-500 mt-2">No alerts found.</div>
                    ) : (
                        filteredAlerts.map((alert) => (
                            <div
                                key={alert.id}
                                className="border-b border-gray-100 py-3 last:border-none flex items-start"
                            >
                                {/* Optional left color bar or icon for each alert type */}
                                <div
                                    className={`w-1.5 h-6 mr-2 rounded-r-sm mt-0.5 ${alert.type === 'Order Executed'
                                        ? 'bg-green-400'
                                        : alert.type === 'Order Canceled'
                                            ? 'bg-red-400'
                                            : alert.type === 'Filter Applied'
                                                ? 'bg-blue-400'
                                                : 'bg-gray-300'
                                        }`}
                                />
                                {/* Alert Details */}
                                <div className="flex-1">
                                    <div className="text-xs font-semibold text-gray-700">
                                        {alert.type}
                                    </div>
                                    <div className="text-xs text-gray-600">{alert.message}</div>
                                    <div className="text-[10px] text-gray-400 mt-1">
                                        {alert.timestamp}
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}; 