import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { zodResolver } from "@hookform/resolvers/zod"
import { Download, Search, ArrowUpDown } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Badge } from "../components/ui/badge";
import { Card, CardContent } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";

export default function OrderHistory() {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [sortField, setSortField] = useState<string>("createdAt");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  const { data: orders, isLoading } = useQuery({
    queryKey: ["/api/order-history"],
    queryFn:()=>{
      return []
    }
  });

  const { data: filters } = useQuery({
    queryKey: ["/api/filters"],
    queryFn:()=>{
      return []
    }
  });

  const handleExport = () => {
    // Mock export functionality
    const csvContent = "data:text/csv;charset=utf-8," + 
      "Time,Pair,Side,Size,Price,Filter,P&L,Status\n" +
      (filteredOrders?.map((order: any) => 
        `${new Date(order.createdAt).toLocaleString()},${order.pair},${order.side},${order.size},${order.price},${getFilterName(order.filterId)},${order.pnl || ""},${order.status}`
      ).join("\n") || "");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "order_history.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getFilterName = (filterId: number) => {
    return "fname"
    // return filters?.find((f: any) => f.id === filterId)?"Fname" || "Unknown";
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "filled": return "bg-success text-white";
      case "partial": return "bg-warning text-white";
      case "failed": return "bg-error text-white";
      case "pending": return "bg-gray-500 text-white";
      default: return "bg-gray-500 text-white";
    }
  };

  const getSideColor = (side: string) => {
    return side === "buy" ? "bg-success text-white" : "bg-error text-white";
  };

  const getPnLColor = (pnl: string) => {
    if (!pnl) return "text-gray-500";
    const value = parseFloat(pnl);
    if (value > 0) return "text-success";
    if (value < 0) return "text-error";
    return "text-gray-500";
  };

  // Filter and sort orders
  const filteredOrders = orders?.filter((order: any) => {
    const matchesStatus = statusFilter === "all" || order.status === statusFilter;
    const matchesSearch = searchTerm === "" || 
      order.pair.toLowerCase().includes(searchTerm.toLowerCase()) ||
      getFilterName(order.filterId).toLowerCase().includes(searchTerm.toLowerCase());
    return matchesStatus && matchesSearch;
  }).sort((a: any, b: any) => {
    let aValue = a[sortField];
    let bValue = b[sortField];
    
    if (sortField === "createdAt") {
      aValue = new Date(aValue).getTime();
      bValue = new Date(bValue).getTime();
    } else if (sortField === "pnl") {
      aValue = parseFloat(aValue || "0");
      bValue = parseFloat(bValue || "0");
    } else if (sortField === "price" || sortField === "size") {
      aValue = parseFloat(aValue);
      bValue = parseFloat(bValue);
    }
    
    if (sortDirection === "asc") {
      return aValue > bValue ? 1 : -1;
    } else {
      return aValue < bValue ? 1 : -1;
    }
  });

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("desc");
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="h-96 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-semibold text-gray-900">Order History</h2>
              <p className="text-sm text-gray-600">View all trading activity and results</p>
            </div>
            <div className="flex space-x-3">
              <Button variant="outline" onClick={handleExport}>
                <Download className="w-4 h-4 mr-2" />
                Export
              </Button>
            </div>
          </div>

          {/* Filters */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Search by pair or filter..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Orders</SelectItem>
                <SelectItem value="filled">Filled</SelectItem>
                <SelectItem value="partial">Partial</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
              </SelectContent>
            </Select>

            <div className="text-sm text-gray-500 flex items-center">
              Showing {filteredOrders?.length || 0} of {orders?.length || 0} orders
            </div>
          </div>

          {/* Orders Table */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th 
                    className="text-left py-3 px-4 font-medium text-gray-700 cursor-pointer hover:bg-gray-50"
                    onClick={() => handleSort("pair")}
                  >
                    <div className="flex items-center space-x-1">
                      <span>Security Name</span>
                      <ArrowUpDown className="w-4 h-4" />
                    </div>
                  </th>
                  <th 
                    className="text-left py-3 px-4 font-medium text-gray-700 cursor-pointer hover:bg-gray-50"
                    onClick={() => handleSort("createdAt")}
                  >
                    <div className="flex items-center space-x-1">
                      <span>Timing</span>
                      <ArrowUpDown className="w-4 h-4" />
                    </div>
                  </th>
                  <th 
                    className="text-left py-3 px-4 font-medium text-gray-700 cursor-pointer hover:bg-gray-50"
                    onClick={() => handleSort("size")}
                  >
                    <div className="flex items-center space-x-1">
                      <span>Quantity</span>
                      <ArrowUpDown className="w-4 h-4" />
                    </div>
                  </th>
                  <th 
                    className="text-left py-3 px-4 font-medium text-gray-700 cursor-pointer hover:bg-gray-50"
                    onClick={() => handleSort("price")}
                  >
                    <div className="flex items-center space-x-1">
                      <span>Price</span>
                      <ArrowUpDown className="w-4 h-4" />
                    </div>
                  </th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Side</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Status</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Filter</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredOrders && filteredOrders.length > 0 ? (
                  filteredOrders.map((order: any) => (
                    <tr key={order.id} className="hover:bg-gray-50">
                      <td className="py-3 px-4 font-medium">{order.pair}</td>
                      <td className="py-3 px-4 text-sm text-gray-600">
                        <div>
                          <div>{new Date(order.createdAt).toLocaleDateString()}</div>
                          <div className="text-xs text-gray-400">
                            {new Date(order.createdAt).toLocaleTimeString()}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">{order.size}</td>
                      <td className="py-3 px-4">${parseFloat(order.price).toLocaleString()}</td>
                      <td className="py-3 px-4">
                        <Badge className={getSideColor(order.side)}>
                          {order.side.toUpperCase()}
                        </Badge>
                      </td>
                      <td className="py-3 px-4">
                        <Badge className={getStatusColor(order.status)}>
                          {order.status}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-sm">{getFilterName(order.filterId)}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-gray-500">
                      {orders && orders?.length === 0 ? "No orders found" : "No orders match your filters"}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Summary Statistics */}
          {filteredOrders && filteredOrders.length > 0 && (
            <div className="mt-6 grid grid-cols-1 md:grid-cols-4 gap-4 p-4 bg-gray-50 rounded-lg">
              <div className="text-center">
                <p className="text-sm text-gray-600">Total Orders</p>
                <p className="text-xl font-bold text-gray-900">{filteredOrders.length}</p>
              </div>
              <div className="text-center">
                <p className="text-sm text-gray-600">Successful</p>
                <p className="text-xl font-bold text-success">
                  {filteredOrders.filter((o: any) => o.status === "filled").length}
                </p>
              </div>
              <div className="text-center">
                <p className="text-sm text-gray-600">Failed</p>
                <p className="text-xl font-bold text-error">
                  {filteredOrders.filter((o: any) => o.status === "failed").length}
                </p>
              </div>
              <div className="text-center">
                <p className="text-sm text-gray-600">Total P&L</p>
                <p className={`text-xl font-bold ${
                  filteredOrders.reduce((sum: number, o: any) => sum + parseFloat(o.pnl || "0"), 0) >= 0
                    ? "text-success" : "text-error"
                }`}>
                  {filteredOrders.reduce((sum: number, o: any) => sum + parseFloat(o.pnl || "0"), 0) >= 0 ? "+" : ""}$
                  {filteredOrders.reduce((sum: number, o: any) => sum + parseFloat(o.pnl || "0"), 0).toFixed(2)}
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
