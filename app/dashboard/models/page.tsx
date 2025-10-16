"use client";

import { useEffect, useState } from "react";
import { Plus, Upload, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import api from "@/lib/api";
import { format } from "date-fns";

interface YoloModel {
  id: number;
  name: string;
  description: string | null;
  model_path: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export default function ModelsPage() {
  const [models, setModels] = useState<YoloModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Form states
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);

  useEffect(() => {
    fetchModels();
  }, []);

  const fetchModels = async () => {
    try {
      const response = await api.get("/api/models");
      setModels(response.data);
    } catch (error) {
      console.error("Failed to fetch models:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async () => {
    if (!name || !file) {
      alert("Please provide model name and file");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("name", name);
      if (description) {
        formData.append("description", description);
      }

      await api.post("/api/models", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      // Reset form
      setName("");
      setDescription("");
      setFile(null);
      setIsDialogOpen(false);
      fetchModels();
    } catch (error) {
      console.error("Failed to upload model:", error);
      const errorMessage = error instanceof Error && "response" in error ? (error as { response?: { data?: { detail?: string } } }).response?.data?.detail : "Failed to upload model";
      alert(errorMessage || "Failed to upload model");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this model?")) {
      return;
    }

    try {
      await api.delete(`/api/models/${id}`);
      fetchModels();
    } catch (error) {
      console.error("Failed to delete model:", error);
      const errorMessage = error instanceof Error && "response" in error ? (error as { response?: { data?: { detail?: string } } }).response?.data?.detail : "Failed to delete model";
      alert(errorMessage || "Failed to delete model");
    }
  };

  const handleSetActive = async (id: number) => {
    try {
      await api.put(`/api/models/${id}/set-active`);
      fetchModels();
    } catch (error) {
      console.error("Failed to set active model:", error);
      const errorMessage = error instanceof Error && "response" in error ? (error as { response?: { data?: { detail?: string } } }).response?.data?.detail : "Failed to set active model";
      alert(errorMessage || "Failed to set active model");
    }
  };

  const openUploadDialog = () => {
    setName("");
    setDescription("");
    setFile(null);
    setIsDialogOpen(true);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">YOLO Models</h1>
          <p className="text-muted-foreground mt-1">Manage your YOLO detection models</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={openUploadDialog}>
              <Plus className="mr-2 h-4 w-4" />
              Upload Model
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Upload YOLO Model</DialogTitle>
              <DialogDescription>Upload a new YOLO model file (.pt or .onnx)</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">Model Name *</Label>
                <Input id="name" placeholder="e.g., YOLOv8n Vehicle Detection" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Input id="description" placeholder="Model description (optional)" value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="file">Model File *</Label>
                <Input id="file" type="file" accept=".pt,.onnx" onChange={(e) => setFile(e.target.files?.[0] || null)} />
                <p className="text-sm text-muted-foreground">Supported formats: .pt (PyTorch), .onnx</p>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDialogOpen(false)} disabled={uploading}>
                Cancel
              </Button>
              <Button onClick={handleUpload} disabled={uploading}>
                {uploading ? (
                  <>
                    <Upload className="mr-2 h-4 w-4 animate-pulse" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="mr-2 h-4 w-4" />
                    Upload
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Uploaded Models</CardTitle>
          <CardDescription>
            {models.length} model{models.length !== 1 ? "s" : ""} available
          </CardDescription>
        </CardHeader>
        <CardContent>
          {models.length === 0 ? (
            <div className="text-center py-12">
              <Upload className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-4 text-lg font-semibold">No models uploaded</h3>
              <p className="mt-2 text-sm text-muted-foreground">Upload your first YOLO model to get started with vehicle detection</p>
              <Button className="mt-4" onClick={openUploadDialog}>
                <Plus className="mr-2 h-4 w-4" />
                Upload Model
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Uploaded</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {models.map((model) => (
                  <TableRow key={model.id}>
                    <TableCell className="font-medium">{model.name}</TableCell>
                    <TableCell>{model.description || <span className="text-muted-foreground">No description</span>}</TableCell>
                    <TableCell>{model.is_active ? <Badge>Active</Badge> : <Badge variant="outline">Inactive</Badge>}</TableCell>
                    <TableCell>{format(new Date(model.created_at), "MMM dd, yyyy")}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        {!model.is_active && (
                          <Button variant="outline" size="sm" onClick={() => handleSetActive(model.id)}>
                            Set Active
                          </Button>
                        )}
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(model.id)} disabled={model.is_active}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
