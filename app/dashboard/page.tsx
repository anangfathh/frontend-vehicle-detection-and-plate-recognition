"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Box, Video, Database, Activity } from "lucide-react";

export default function DashboardPage() {
  const [stats, setStats] = useState({
    totalModels: 0,
    activeStreams: 0,
    todayDetections: 0,
    isLoading: true,
  });

  useEffect(() => {
    let mounted = true;

    const loadStats = async () => {
      try {
        const [modelsRes, streamRes, detectionsRes] = await Promise.all([api.get("/api/models"), api.get("/api/stream/status"), api.get("/api/stream/detections", { params: { limit: 1000 } })]);

        if (mounted) {
          setStats({
            totalModels: modelsRes.data.length,
            activeStreams: streamRes.data.isRunning ? 1 : 0,
            todayDetections: detectionsRes.data.length,
            isLoading: false,
          });
        }
      } catch (error) {
        console.error("Failed to fetch stats:", error);
        if (mounted) {
          setStats((prev) => ({ ...prev, isLoading: false }));
        }
      }
    };

    loadStats();

    return () => {
      mounted = false;
    };
  }, []);

  const statCards = [
    {
      title: "Total Models",
      value: stats.totalModels,
      icon: Box,
      color: "text-blue-600",
      bgColor: "bg-blue-50",
    },
    {
      title: "Active Streams",
      value: stats.activeStreams,
      icon: Video,
      color: "text-green-600",
      bgColor: "bg-green-50",
    },
    {
      title: "Today Detections",
      value: stats.todayDetections,
      icon: Database,
      color: "text-purple-600",
      bgColor: "bg-purple-50",
    },
    {
      title: "System Status",
      value: "Online",
      icon: Activity,
      color: "text-emerald-600",
      bgColor: "bg-emerald-50",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-gray-500 mt-2">Welcome to Vehicle Detection System</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
              <div className={`${stat.bgColor} p-2 rounded-lg`}>
                <stat.icon className={`h-4 w-4 ${stat.color}`} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.isLoading ? "..." : stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <a href="/dashboard/models" className="block p-3 rounded-lg border hover:bg-gray-50 transition">
              <div className="font-medium">Manage Models</div>
              <div className="text-sm text-gray-500">Upload and configure YOLO models</div>
            </a>
            <a href="/dashboard/stream" className="block p-3 rounded-lg border hover:bg-gray-50 transition">
              <div className="font-medium">Start Detection</div>
              <div className="text-sm text-gray-500">Begin real-time vehicle detection</div>
            </a>
            <a href="/dashboard/detections" className="block p-3 rounded-lg border hover:bg-gray-50 transition">
              <div className="font-medium">View Detections</div>
              <div className="text-sm text-gray-500">Browse detection history</div>
            </a>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>System Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Backend API</span>
              <span className="font-medium text-green-600">Connected</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Database</span>
              <span className="font-medium text-green-600">Online</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">OCR Service</span>
              <span className="font-medium text-green-600">Ready</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
