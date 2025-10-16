"use client";

import { useEffect, useState } from "react";
import { Play, Square, Pause, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useAuth } from "@/lib/auth-context";
import api from "@/lib/api";

interface StreamStatus {
  isRunning: boolean;
  currentSource: string | null;
  framesProcessed: number;
  detectionsCount: number;
}

interface YoloModel {
  id: number;
  name: string;
  is_active: boolean;
}

interface Detection {
  id: number;
  vehicleType: string;
  plateNumber: string | null;
  confidence: number;
  ocrConfidence: number | null;
  timestamp: string;
}

export default function StreamPage() {
  const { token } = useAuth();
  const [status, setStatus] = useState<StreamStatus | null>(null);
  const [models, setModels] = useState<YoloModel[]>([]);
  const [detections, setDetections] = useState<Detection[]>([]);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [stopping, setStopping] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [videoError, setVideoError] = useState("");

  // Form states
  const [rtspUrl, setRtspUrl] = useState("");
  const [selectedModel, setSelectedModel] = useState<number | null>(null);
  const [frameSkip, setFrameSkip] = useState(5);
  const [streamFps, setStreamFps] = useState(30);

  useEffect(() => {
    fetchStatus();
    fetchModels();

    // Poll status and detections every 2 seconds
    const interval = setInterval(() => {
      fetchStatus();
      if (status?.isRunning) {
        fetchLatestDetections();
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [status?.isRunning]);

  const fetchStatus = async () => {
    try {
      const response = await api.get("/api/stream/status");
      setStatus(response.data);
      setLoading(false);
    } catch (error) {
      console.error("Failed to fetch status:", error);
      setLoading(false);
    }
  };

  const fetchModels = async () => {
    try {
      const response = await api.get("/api/models");
      setModels(response.data);

      // Auto-select first active model
      const activeModel = response.data.find((m: YoloModel) => m.is_active);
      if (activeModel) {
        setSelectedModel(activeModel.id);
      }
    } catch (error) {
      console.error("Failed to fetch models:", error);
    }
  };

  const fetchLatestDetections = async () => {
    try {
      const response = await api.get("/api/video/latest-detections?limit=10");
      setDetections(response.data);
    } catch (error) {
      console.error("Failed to fetch detections:", error);
    }
  };

  const handleStartStream = async () => {
    if (!selectedModel) {
      alert("Please select a model first");
      return;
    }

    setStarting(true);
    try {
      await api.post("/api/stream/start", {
        modelId: selectedModel,
        rtspUrl: rtspUrl || undefined,
        frameSkip: frameSkip,
        streamFps: streamFps,
      });

      setIsPaused(false);
      setVideoError("");
      setTimeout(fetchStatus, 1000);
    } catch (error: unknown) {
      const err = error as { response?: { data?: { detail?: string } } };
      alert("Failed to start stream: " + (err.response?.data?.detail || "Unknown error"));
    } finally {
      setStarting(false);
    }
  };

  const handleStopStream = async () => {
    setStopping(true);
    try {
      await api.post("/api/stream/stop");
      setIsPaused(false);
      setTimeout(fetchStatus, 1000);
    } catch (error: unknown) {
      const err = error as { response?: { data?: { detail?: string } } };
      alert("Failed to stop stream: " + (err.response?.data?.detail || "Unknown error"));
    } finally {
      setStopping(false);
    }
  };

  const togglePause = () => {
    setIsPaused(!isPaused);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Stream Control & Live Detection</h1>
        <p className="text-muted-foreground">Manage video streams and view real-time detections</p>
      </div>

      {/* Stream Status */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Stream Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Badge variant={status?.isRunning ? "default" : "secondary"} className="text-sm">
                {status?.isRunning ? (isPaused ? "⏸ Paused" : "🟢 Running") : "⭕ Stopped"}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-2">{status?.currentSource ? (status.currentSource.startsWith("rtsp") ? "📡 RTSP Stream" : "🎥 Local Video") : "No source"}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Frames Processed</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{status?.framesProcessed.toLocaleString() || 0}</p>
            <p className="text-xs text-muted-foreground mt-1">Total frames analyzed</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Detections</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{status?.detectionsCount.toLocaleString() || 0}</p>
            <p className="text-xs text-muted-foreground mt-1">Vehicles detected</p>
          </CardContent>
        </Card>
      </div>

      {/* Live Video Feed */}
      {status?.isRunning && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Live Video Feed</CardTitle>
                <CardDescription>Real-time detection with bounding boxes</CardDescription>
              </div>
              <Button variant={isPaused ? "default" : "outline"} size="sm" onClick={togglePause}>
                {isPaused ? <Play className="h-4 w-4 mr-2" /> : <Pause className="h-4 w-4 mr-2" />}
                {isPaused ? "Resume" : "Pause"} Display
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {!isPaused ? (
              <div className="relative w-full bg-black rounded-lg overflow-hidden" style={{ paddingBottom: "56.25%" }}>
                <img
                  src={`http://localhost:8000/api/video/stream?token=${token}`}
                  alt="Live Stream"
                  className="absolute top-0 left-0 w-full h-full object-contain"
                  style={{ imageRendering: "auto" }}
                  onError={() => {
                    console.error("Video stream failed to load");
                    setVideoError("Failed to load video stream. Check if detection is running.");
                  }}
                  onLoad={() => {
                    console.log("Video stream loaded successfully");
                    setVideoError("");
                  }}
                />
                {!videoError && <div className="absolute bottom-4 left-4 bg-black/70 text-white px-3 py-1 rounded text-xs">🔴 LIVE</div>}
              </div>
            ) : (
              <div className="w-full bg-gray-100 rounded-lg flex items-center justify-center" style={{ paddingBottom: "56.25%", position: "relative" }}>
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-center">
                    <Pause className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500 font-medium">Display Paused</p>
                    <p className="text-sm text-gray-400 mt-2">Detection continues in background</p>
                  </div>
                </div>
              </div>
            )}

            {videoError && (
              <Alert variant="destructive" className="mt-4">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{videoError}</AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      )}

      {/* Stream Controls */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Stream Configuration</CardTitle>
            <CardDescription>Configure and start video stream detection</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Model Selection */}
            <div className="space-y-2">
              <Label htmlFor="model">Detection Model</Label>
              <select id="model" className="w-full px-3 py-2 border rounded-md" value={selectedModel || ""} onChange={(e) => setSelectedModel(Number(e.target.value))} disabled={status?.isRunning}>
                <option value="">Select a model</option>
                {models.map((model) => (
                  <option key={model.id} value={model.id}>
                    {model.name} {model.is_active ? "✓" : ""}
                  </option>
                ))}
              </select>
            </div>

            {/* RTSP URL */}
            <div className="space-y-2">
              <Label htmlFor="rtsp">RTSP URL (Optional)</Label>
              <Input id="rtsp" placeholder="rtsp://username:password@ip:port/stream" value={rtspUrl} onChange={(e) => setRtspUrl(e.target.value)} disabled={status?.isRunning} />
              <p className="text-sm text-muted-foreground">Leave empty to use local video fallback automatically</p>
            </div>

            {/* Frame Skip */}
            <div className="space-y-2">
              <Label htmlFor="frameSkip">Frame Skip: {frameSkip}</Label>
              <input
                id="frameSkip"
                type="range"
                min="1"
                max="10"
                step="1"
                value={frameSkip}
                onChange={(e) => setFrameSkip(Number(e.target.value))}
                disabled={status?.isRunning}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
              />
              <p className="text-sm text-muted-foreground">Process every {frameSkip} frame(s) - Higher values = faster but less detections</p>
            </div>

            {/* Stream FPS */}
            <div className="space-y-2">
              <Label htmlFor="streamFps">Target FPS: {streamFps}</Label>
              <input
                id="streamFps"
                type="range"
                min="10"
                max="60"
                step="5"
                value={streamFps}
                onChange={(e) => setStreamFps(Number(e.target.value))}
                disabled={status?.isRunning}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
              />
              <p className="text-sm text-muted-foreground">Target display rate - Higher values = smoother but more CPU usage</p>
            </div>

            {/* Control Buttons */}
            <div className="flex gap-2">
              {!status?.isRunning ? (
                <Button onClick={handleStartStream} disabled={starting || !selectedModel} className="flex-1">
                  <Play className="mr-2 h-4 w-4" />
                  {starting ? "Starting..." : "Start Stream"}
                </Button>
              ) : (
                <Button onClick={handleStopStream} disabled={stopping} variant="destructive" className="flex-1">
                  <Square className="mr-2 h-4 w-4" />
                  {stopping ? "Stopping..." : "Stop Stream"}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Latest Detections */}
        <Card>
          <CardHeader>
            <CardTitle>Latest Detections</CardTitle>
            <CardDescription>Recent vehicle detections (auto-refresh)</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-[400px] overflow-y-auto">
              {detections.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">No detections yet</p>
              ) : (
                detections.map((detection) => (
                  <div key={detection.id} className="flex items-center justify-between border-b pb-3 last:border-0">
                    <div className="flex items-center gap-3">
                      <Badge variant="outline">{detection.vehicleType}</Badge>
                      <div>
                        <p className="font-medium text-sm">{detection.plateNumber || "No plate"}</p>
                        <p className="text-xs text-muted-foreground">
                          {(detection.confidence * 100).toFixed(1)}%{detection.ocrConfidence && <> | OCR: {(detection.ocrConfidence * 100).toFixed(1)}%</>}
                        </p>
                      </div>
                    </div>
                    <div className="text-xs text-muted-foreground">{new Date(detection.timestamp).toLocaleTimeString()}</div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
