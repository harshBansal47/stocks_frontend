import { useState, useEffect, useCallback, useRef } from 'react'
import axios from 'axios'
import { Plus, Clock, Settings, X, Loader } from "lucide-react"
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
    const [recentOrders, setRecentOrders] = useState([
        { id: 1, orderId: 'ORD12345', stock: 'AAPL', quantity: 10 },
        { id: 2, orderId: 'ORD12346', stock: 'GOOGL', quantity: 5 },
        { id: 3, orderId: 'ORD12347', stock: 'MSFT', quantity: 8 },
        { id: 4, orderId: 'ORD12348', stock: 'AMZN', quantity: 12 },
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

    return (
        <div className="flex h-screen bg-gray-50">
            {/* Sidebar */}
            <div className="w-64 bg-white border-r">
                <nav className="p-3 space-y-2">
                    <button
                        className="w-full flex items-center px-4 py-2 text-sm font-medium rounded-md hover:bg-gray-100 mt-8"
                        onClick={handleShowAddStocks}
                        disabled={loadingAddStocks} // Disable button while loading
                    >
                        {loadingAddStocks ? (
                            <span className="flex items-center">
                                <Loader className="mr-2 h-4 w-4 animate-spin" /> Loading...
                            </span>
                        ) : (
                            <span className="flex items-center">
                                <Plus className="mr-2 h-4 w-4" /> Add Stocks - <span className='text-gray-500'> Selected {"(" + addedStocks.length + ")"}</span>
                            </span>
                        )}
                    </button>

                    <div className="mt-4 max-h-64 overflow-y-auto">
                        <div className="space-y-1">
                            {(addedStocks.length > 0 && stocksData.length > 0) ? (
                                addedStocks.map(stockId => {
                                    console.log("Added Stocks", stockId)
                                    const stock = stocksData.find(s => s.instrument_token == stockId);
                                    console.log("Stock", stock)
                                    if (!stock) return null; // safeguard against missing stocks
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
                    <div className="border-t my-2"></div>
                    <button className="w-full flex items-center px-4 py-2 text-sm font-medium rounded-md hover:bg-gray-100">
                        <Clock className="mr-2 h-4 w-4" />
                        Recent Orders
                    </button>
                    <div className="flex bg-gray-50">
                        <div className="w-64 bg-white border-r p-2">
                            <div className=" max-h-64 overflow-y-auto space-y-2">
                                {recentOrders.length > 0 ? (
                                    recentOrders.map(order => (
                                        <div key={order.id} className="px-2 py-1 bg-gray-100 rounded-md">
                                            <div className="text-xs font-medium">{order.orderId}</div>
                                            <div className="text-xs text-gray-500">{order.stock} - {order.quantity} Shares</div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="p-2 text-sm text-gray-400">No recent orders</div>
                                )}
                            </div>
                        </div>
                    </div>
                    <div className="border-t my-2"></div>
                    <button
                        className="w-full flex items-center px-4 py-2 text-sm font-medium rounded-md hover:bg-gray-100"
                        onClick={() => setShowSettings(true)}
                    >
                        <Settings className="mr-2 h-4 w-4" />
                        Settings
                    </button>
                </nav>
            </div>

            {/* Main Content */}
            <div className="flex-1 p-8">
                <div className="h-full bg-white rounded-lg shadow">
                    <div className="px-6 py-4 border-b flex justify-between items-center">
                        <h2 className="text-xl font-semibold">Control Panel</h2>
                        <button className="bg-blue-500 text-white px-4 py-2 rounded" onClick={() => { handleGenerateRequestToken() }}>Generate Request Token</button>
                    </div>
                    <div className="flex items-center justify-center h-[calc(100%-100px)]">
                        <div className="space-x-4">
                            <button
                                className={`px-6 py-2 text-sm font-medium rounded-md ${isRunning
                                    ? 'bg-gray-300 cursor-not-allowed'
                                    : 'bg-blue-600 hover:bg-blue-700 text-white'
                                    }`}
                                onClick={() => setIsRunning(true)}
                                disabled={isRunning}
                            >
                                Start
                            </button>
                            <button
                                className={`px-6 py-2 text-sm font-medium rounded-md ${!isRunning
                                    ? 'bg-gray-300 cursor-not-allowed'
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

            {/* Right Side Action Buttons */}
            <div className="fixed right-16 bottom-16 flex space-x-4">
                <button
                    className="w-44 px-6 py-3 text-sm font-medium text-white rounded-lg shadow-lg bg-gradient-to-r from-blue-500 to-blue-700 hover:from-blue-600 hover:to-blue-800 transition duration-300"
                    onClick={() => navigate("/logic-builder")}
                >
                    🔍 Logic Builder
                </button>

                <button
                    className="w-44 px-6 py-3 text-sm font-medium text-white rounded-lg shadow-lg bg-gradient-to-r from-red-500 to-red-700 hover:from-red-600 hover:to-red-800 transition duration-300"
                    onClick={() => setShowAlertSystem(true)}
                >
                    🚨 Alert System
                </button>
            </div>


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


            {/* Alert System Popup */}
            {showAlertSystem && (
                <PopupModal
                    title="Alert System"
                    width="800px"
                    onClose={() => setShowAlertSystem(false)}
                >
                    <div className="space-y-4">
                        {/* Replace with actual alert system content */}
                        <div className="text-sm text-gray-500">Alert system content goes here.</div>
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