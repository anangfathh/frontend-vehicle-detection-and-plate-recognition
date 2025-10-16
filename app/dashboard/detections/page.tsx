"use client";

import { useEffect, useState } from "react";
import { Search, Filter, Download, Car, Bike, Bus, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import api from "@/lib/api";
import { format } from "date-fns";

interface Detection {
  id: number;
  vehicle_id: number;
  vehicle_type: string;
  license_plate: string | null;
  confidence: number;
  created_at: string;
}

const vehicleIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  car: Car,
  motorcycle: Bike,
  bus: Bus,
  truck: Truck,
};

const vehicleColors: Record<string, string> = {
  car: "bg-blue-500",
  motorcycle: "bg-green-500",
  bus: "bg-purple-500",
  truck: "bg-orange-500",
};

export default function DetectionsPage() {
  const [detections, setDetections] = useState<Detection[]>([]);
  const [filteredDetections, setFilteredDetections] = useState<Detection[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string>("all");

  useEffect(() => {
    fetchDetections();

    // Auto-refresh every 5 seconds
    const interval = setInterval(fetchDetections, 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    let filtered = [...detections];

    // Filter by vehicle type
    if (selectedType !== "all") {
      filtered = filtered.filter((d) => d.vehicle_type === selectedType);
    }

    // Filter by search query (license plate or vehicle type)
    if (searchQuery) {
      filtered = filtered.filter((d) => d.license_plate?.toLowerCase().includes(searchQuery.toLowerCase()) || d.vehicle_type.toLowerCase().includes(searchQuery.toLowerCase()));
    }

    setFilteredDetections(filtered);
  }, [detections, searchQuery, selectedType]);

  const fetchDetections = async () => {
    try {
      const response = await api.get("/api/stream/detections", {
        params: { limit: 100 },
      });
      setDetections(response.data);
    } catch (error) {
      console.error("Failed to fetch detections:", error);
    } finally {
      setLoading(false);
    }
  };

  const exportToCSV = () => {
    const headers = ["ID", "Vehicle Type", "License Plate", "Confidence", "Detected At"];
    const rows = filteredDetections.map((d) => [d.id, d.vehicle_type, d.license_plate || "N/A", `${(d.confidence * 100).toFixed(1)}%`, format(new Date(d.created_at), "yyyy-MM-dd HH:mm:ss")]);

    const csvContent = [headers.join(","), ...rows.map((row) => row.map((cell) => `"${cell}"`).join(","))].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `detections_${format(new Date(), "yyyy-MM-dd_HH-mm")}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const getVehicleStats = () => {
    const stats = {
      total: detections.length,
      car: detections.filter((d) => d.vehicle_type === "car").length,
      motorcycle: detections.filter((d) => d.vehicle_type === "motorcycle").length,
      bus: detections.filter((d) => d.vehicle_type === "bus").length,
      truck: detections.filter((d) => d.vehicle_type === "truck").length,
    };
    return stats;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  const stats = getVehicleStats();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Detection History</h1>
          <p className="text-muted-foreground mt-1">Review all detected vehicles and their license plates</p>
        </div>
        <Button onClick={exportToCSV} variant="outline">
          <Download className="mr-2 h-4 w-4" />
          Export CSV
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-3xl font-bold">{stats.total}</p>
              <p className="text-sm text-muted-foreground mt-1">Total</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="flex items-center justify-center mb-2">
                <Car className="h-6 w-6 text-blue-500" />
              </div>
              <p className="text-2xl font-bold">{stats.car}</p>
              <p className="text-sm text-muted-foreground mt-1">Cars</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="flex items-center justify-center mb-2">
                <Bike className="h-6 w-6 text-green-500" />
              </div>
              <p className="text-2xl font-bold">{stats.motorcycle}</p>
              <p className="text-sm text-muted-foreground mt-1">Motorcycles</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="flex items-center justify-center mb-2">
                <Bus className="h-6 w-6 text-purple-500" />
              </div>
              <p className="text-2xl font-bold">{stats.bus}</p>
              <p className="text-sm text-muted-foreground mt-1">Buses</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="flex items-center justify-center mb-2">
                <Truck className="h-6 w-6 text-orange-500" />
              </div>
              <p className="text-2xl font-bold">{stats.truck}</p>
              <p className="text-sm text-muted-foreground mt-1">Trucks</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Filters</CardTitle>
          <CardDescription>Search and filter detection results</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search by license plate or vehicle type..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9" />
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant={selectedType === "all" ? "default" : "outline"} size="sm" onClick={() => setSelectedType("all")}>
                All ({stats.total})
              </Button>
              <Button variant={selectedType === "car" ? "default" : "outline"} size="sm" onClick={() => setSelectedType("car")}>
                <Car className="mr-1 h-4 w-4" />
                Cars
              </Button>
              <Button variant={selectedType === "motorcycle" ? "default" : "outline"} size="sm" onClick={() => setSelectedType("motorcycle")}>
                <Bike className="mr-1 h-4 w-4" />
                Motorcycles
              </Button>
              <Button variant={selectedType === "bus" ? "default" : "outline"} size="sm" onClick={() => setSelectedType("bus")}>
                <Bus className="mr-1 h-4 w-4" />
                Buses
              </Button>
              <Button variant={selectedType === "truck" ? "default" : "outline"} size="sm" onClick={() => setSelectedType("truck")}>
                <Truck className="mr-1 h-4 w-4" />
                Trucks
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Detections Table */}
      <Card>
        <CardHeader>
          <CardTitle>Detection Results</CardTitle>
          <CardDescription>
            Showing {filteredDetections.length} of {detections.length} detections
          </CardDescription>
        </CardHeader>
        <CardContent>
          {filteredDetections.length === 0 ? (
            <div className="text-center py-12">
              <Filter className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-4 text-lg font-semibold">No detections found</h3>
              <p className="mt-2 text-sm text-muted-foreground">{detections.length === 0 ? "Start a detection stream to see results here" : "Try adjusting your search or filter criteria"}</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>Vehicle Type</TableHead>
                    <TableHead>License Plate</TableHead>
                    <TableHead>Confidence</TableHead>
                    <TableHead>Detected At</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredDetections.map((detection) => {
                    const Icon = vehicleIcons[detection.vehicle_type] || Car;
                    const colorClass = vehicleColors[detection.vehicle_type] || "bg-gray-500";

                    return (
                      <TableRow key={detection.id}>
                        <TableCell className="font-medium">#{detection.id}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className={`p-2 rounded-full ${colorClass} bg-opacity-10`}>
                              <Icon className={`h-4 w-4 ${colorClass.replace("bg-", "text-")}`} />
                            </div>
                            <span className="capitalize">{detection.vehicle_type}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          {detection.license_plate ? (
                            <Badge variant="outline" className="font-mono">
                              {detection.license_plate}
                            </Badge>
                          ) : (
                            <span className="text-muted-foreground">Not detected</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant={detection.confidence >= 0.7 ? "default" : "secondary"}>{(detection.confidence * 100).toFixed(1)}%</Badge>
                        </TableCell>
                        <TableCell>{format(new Date(detection.created_at), "MMM dd, yyyy HH:mm:ss")}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
