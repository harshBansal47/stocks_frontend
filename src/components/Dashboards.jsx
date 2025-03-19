import { useState, useEffect } from 'react'
import axios from 'axios'
import { Plus, Clock, Settings, X } from "lucide-react"
import { Route, useNavigate } from 'react-router-dom'
import { host, IsNull, localStoreObjects } from '../utilities/util'

export default function ProfessionalInterface() {
    const [showAddStocks, setShowAddStocks] = useState(false)
    const [showSettings, setShowSettings] = useState(false)
    const [isRunning, setIsRunning] = useState(false)
    const [showLogicBuilder, setShowLogicBuilder] = useState(false)
    const [showAlertSystem, setShowAlertSystem] = useState(false)
    const [searchQuery, setSearchQuery] = useState('')
    const [selectedStocks, setSelectedStocks] = useState([])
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

    // useEffect(() => {handleLogout()}, [])


    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            try {
                const stockResponse = await axios.get(host+"get-instruments-data");
                console.log("Fetched stocksData:", stockResponse.data);
                const fetchedStocks = [...stockResponse.data];

                const watchlistResponse = await axios.get(host+"get-watchlist");
                const watchlistSymbols = watchlistResponse.data.map(stock => stock._id);
                console.log("Fetched watchlist:", watchlistSymbols);

                setStocksData(fetchedStocks);
                setAddedStocks(() => {
                    console.log("Updated addedStocks:", watchlistSymbols);
                    return [...watchlistSymbols];
                });

            } catch (error) {
                console.error("Error fetching data:", error);
            }
            setLoading(false);
        };
        fetchData();
    }, []);


    const filteredStocks = stocksData.filter(stock =>
        stock.tradingsymbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
        stock.name.toLowerCase().includes(searchQuery.toLowerCase())
    )

    const handleStockSelection = (id) => {
        setSelectedStocks((prev) =>
            prev.includes(id) ? prev.filter((stockId) => stockId !== id) : [...prev, id]
        );
    };

    // Updated Add Stocks Handler
    const handleAddStocks = async () => {
        if (selectedStocks.length === 0) return;

        try {
            // Call Flask API to add stocks
            const response = await axios.post("http://127.0.0.1:5000/add-to-watchlist", selectedStocks, {
                headers: { "Content-Type": "application/json" },
            });

            if (response.status === 201) {
                console.log("✅ Stocks added:", response.data.message);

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
                console.error("⚠️ Unexpected response:", response.data);
            }
        } catch (error) {
            console.error("❌ Error adding stocks:", error.response?.data || error.message);
        }
    };


    const removeStock = async (instoken) => {
        try {
            const response = await axios.delete("http://127.0.0.1:5000/remove-from-watchlist", {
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


    const navigate = useNavigate();

    return (
        <div className="flex h-screen bg-gray-50">
            {/* Sidebar */}
            <div className="w-64 bg-white border-r">
                <nav className="p-4 space-y-2">
                    <button
                        className="w-full flex items-center px-4 py-2 text-sm font-medium rounded-md hover:bg-gray-100 mt-8"
                        onClick={() => setShowAddStocks(true)}
                    >
                        <Plus className="mr-2 h-4 w-4" />
                        Add Stocks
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
                    <div className="px-6 py-4 border-b">
                        <h2 className="text-xl font-semibold">Control Panel</h2>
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
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center">
                    <div className="w-[500px] bg-white rounded-lg shadow">
                        <div className="px-6 py-4 border-b flex justify-between items-center">
                            <h2 className="text-xl font-semibold">Add Stocks</h2>
                            <button
                                className="p-1 rounded-full hover:bg-gray-200"
                                onClick={() => {
                                    setShowAddStocks(false);
                                    setSearchQuery('');
                                    setSelectedStocks([]);
                                }}
                            >
                                <X className="h-5 w-5 text-gray-500" />
                            </button>
                        </div>

                        <div className="p-6 space-y-4">
                            <input
                                type="text"
                                placeholder="Search stocks..."
                                className="w-full p-2 border rounded"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />

                            <div className="max-h-64 overflow-y-auto space-y-2">
                                {filteredStocks.map((stock) => (
                                    <label
                                        key={stock.instrument_token}
                                        className={`flex items-center justify-between cursor-pointer p-2 rounded ${selectedStocks.includes(stock.tradingsymbol)
                                            ? 'bg-blue-50'
                                            : 'hover:bg-gray-50'
                                            }`}
                                    >
                                        <div>
                                            <div className="font-medium">{stock.tradingsymbol}</div>
                                            <div className="text-sm text-gray-500">{stock.name}</div>
                                        </div>
                                        <input
                                            type="checkbox"
                                            className="cursor-pointer"
                                            checked={selectedStocks.includes(stock.instrument_token)}
                                            onChange={() => handleStockSelection(stock.instrument_token)}
                                        />
                                    </label>
                                ))}
                                {filteredStocks.length === 0 && (
                                    <div className="text-sm text-gray-400 text-center">
                                        No stocks found.
                                    </div>
                                )}
                            </div>

                            <div className="flex justify-end space-x-2">
                                <button
                                    className="px-4 py-2 text-sm font-medium bg-gray-100 rounded-md hover:bg-gray-200"
                                    onClick={() => {
                                        setShowAddStocks(false);
                                        setSearchQuery('');
                                        setSelectedStocks([]);
                                    }}
                                >
                                    Cancel
                                </button>
                                <button
                                    className={`px-4 py-2 text-sm font-medium text-white rounded-md ${selectedStocks.length === 0
                                        ? 'bg-blue-300 cursor-not-allowed'
                                        : 'bg-blue-600 hover:bg-blue-700'
                                        }`}
                                    disabled={selectedStocks.length === 0}
                                    onClick={handleAddStocks}
                                >
                                    Add Selected ({selectedStocks.length})
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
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
        </div>
    )
}


export function PopupModal({ title, width = '500px', onClose, children }) {
    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className={`bg-white rounded-lg shadow-lg`} style={{ width }}>
                <div className="px-6 py-4 border-b flex justify-between items-center">
                    <h2 className="text-xl font-semibold">{title}</h2>
                    <button
                        className="p-1 rounded-full hover:bg-gray-200"
                        onClick={onClose}
                    >
                        <X className="h-5 w-5 text-gray-500" />
                    </button>
                </div>
                <div className="p-6">
                    {children}
                </div>
            </div>
        </div>
    );
}